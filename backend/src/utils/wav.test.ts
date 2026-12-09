import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SAMPLE_RATE,
  encodeMonoPcm16Wav,
  generateToneSamples,
  getWavDurationFromBuffer,
  getWavDurationSeconds,
  writeMonoWavFile,
} from './wav';

describe('wav utility', () => {
  it('encodes valid WAV headers and computes accurate duration', () => {
    const samples = generateToneSamples({
      durationSec: 1.5,
      frequencies: [440, 660],
      sampleRate: DEFAULT_SAMPLE_RATE,
    });
    const wav = encodeMonoPcm16Wav(samples, DEFAULT_SAMPLE_RATE);

    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.toString('ascii', 8, 12)).toBe('WAVE');
    expect(getWavDurationFromBuffer(wav)).toBeCloseTo(1.5, 2);
  });

  it('writes a WAV file to disk and reads back its duration', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-wav-'));
    const filePath = path.join(tempDir, 'nested', 'clip.wav');
    const samples = generateToneSamples({ durationSec: 0.75, frequencies: [523.25] });

    const writtenDuration = await writeMonoWavFile(filePath, samples);
    const readDuration = await getWavDurationSeconds(filePath);

    expect(writtenDuration).toBeCloseTo(0.75, 2);
    expect(readDuration).toBeCloseTo(0.75, 2);

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });
});
