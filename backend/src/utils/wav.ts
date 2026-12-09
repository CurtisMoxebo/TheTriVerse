import fs from 'fs';
import path from 'path';

export const DEFAULT_SAMPLE_RATE = 24000;

export function encodeMonoPcm16Wav(samples: Float32Array, sampleRate = DEFAULT_SAMPLE_RATE): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    buffer.writeInt16LE(int16, 44 + i * 2);
  }

  return buffer;
}

export async function writeMonoWavFile(
  filePath: string,
  samples: Float32Array,
  sampleRate = DEFAULT_SAMPLE_RATE
): Promise<number> {
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  const wav = encodeMonoPcm16Wav(samples, sampleRate);
  await fs.promises.writeFile(filePath, wav);
  return samples.length / sampleRate;
}

export function getWavDurationFromBuffer(buffer: Buffer): number {
  if (buffer.length < 44 || buffer.toString('ascii', 0, 4) !== 'RIFF') {
    throw new Error('Invalid WAV header');
  }
  const byteRate = buffer.readUInt32LE(28);
  if (byteRate <= 0) {
    throw new Error('Invalid WAV byteRate');
  }

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (chunkId === 'data') {
      return chunkSize / byteRate;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return Math.max(0, (buffer.length - 44) / byteRate);
}

export async function getWavDurationSeconds(filePath: string): Promise<number> {
  const buffer = await fs.promises.readFile(filePath);
  return getWavDurationFromBuffer(buffer);
}

export function generateToneSamples(options: {
  durationSec: number;
  frequencies: number[];
  amplitude?: number;
  decay?: number;
  sampleRate?: number;
}): Float32Array {
  const sampleRate = options.sampleRate ?? DEFAULT_SAMPLE_RATE;
  const totalSamples = Math.max(1, Math.floor(options.durationSec * sampleRate));
  const amplitude = options.amplitude ?? 0.25;
  const decay = options.decay ?? 0;
  const out = new Float32Array(totalSamples);
  const perFreqAmp = amplitude / Math.max(1, options.frequencies.length);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 0.015);
    const fadeOut = Math.min(1, Math.max(0, (options.durationSec - t) / 0.03));
    const envelope = fadeIn * fadeOut * (decay > 0 ? Math.exp(-decay * t) : 1);
    let sample = 0;
    for (const freq of options.frequencies) {
      sample += Math.sin(2 * Math.PI * freq * t) * perFreqAmp;
    }
    out[i] = sample * envelope;
  }

  return out;
}
