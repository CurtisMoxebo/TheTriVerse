import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { AssetProvider } from '../../types/plugins';
import { ResolvedAudio, ResolvedBackground, SfxPack } from '../../types/video';
import {
  DEFAULT_SAMPLE_RATE,
  generateToneSamples,
  getWavDurationSeconds,
  writeMonoWavFile,
} from '../../utils/wav';

interface DefaultBackgroundSpec {
  id: string;
  name: string;
  gradientColors: [string, string, string];
}

interface DefaultAudioSpec {
  id: string;
  name: string;
  fileName: string;
  chords: number[][];
  bpm: number;
  durationSec: number;
}

export const DEFAULT_BACKGROUND_SPECS: DefaultBackgroundSpec[] = [
  {
    id: 'bg-midnight-pulse',
    name: 'Midnight Pulse',
    gradientColors: ['#0F172A', '#1E1B4B', '#312E81'],
  },
  {
    id: 'bg-cyber-neon',
    name: 'Cyber Neon',
    gradientColors: ['#09090B', '#3B0764', '#0F766E'],
  },
  {
    id: 'bg-sunset-arena',
    name: 'Sunset Arena',
    gradientColors: ['#1C1917', '#7C2D12', '#9D174D'],
  },
  {
    id: 'bg-emerald-studio',
    name: 'Emerald Studio',
    gradientColors: ['#022C22', '#064E3B', '#0F172A'],
  },
];

export const DEFAULT_AUDIO_SPECS: DefaultAudioSpec[] = [
  {
    id: 'audio-lofi-pulse',
    name: 'Lo-Fi Trivia Pulse',
    fileName: 'audio-lofi-pulse.wav',
    chords: [
      [220, 261.63, 329.63],
      [196, 246.94, 293.66],
      [174.61, 220, 261.63],
      [164.81, 246.94, 329.63],
    ],
    bpm: 96,
    durationSec: 16,
  },
  {
    id: 'audio-quiz-tension',
    name: 'Quiz Show Tension',
    fileName: 'audio-quiz-tension.wav',
    chords: [
      [146.83, 220, 293.66],
      [155.56, 233.08, 311.13],
      [130.81, 196, 261.63],
      [146.83, 220, 329.63],
    ],
    bpm: 112,
    durationSec: 16,
  },
  {
    id: 'audio-upbeat-synth',
    name: 'Upbeat Arcade Synth',
    fileName: 'audio-upbeat-synth.wav',
    chords: [
      [261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0],
      [246.94, 329.63, 392.0],
      [220.0, 261.63, 329.63],
    ],
    bpm: 120,
    durationSec: 16,
  },
];

function buildGradientPreviewSvg(spec: DefaultBackgroundSpec): string {
  const [c1, c2, c3] = spec.gradientColors;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="50%" stop-color="${c2}" />
      <stop offset="100%" stop-color="${c3}" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="35%" r="55%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.14" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="540" height="960" fill="url(#g)" />
  <rect width="540" height="960" fill="url(#glow)" />
</svg>`;
}

function generateAmbientLoopSamples(spec: DefaultAudioSpec): Float32Array {
  const sampleRate = DEFAULT_SAMPLE_RATE;
  const totalSamples = Math.floor(spec.durationSec * sampleRate);
  const out = new Float32Array(totalSamples);
  const barSec = (60 / spec.bpm) * 4;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const barIndex = Math.floor(t / barSec) % spec.chords.length;
    const chord = spec.chords[barIndex];
    const beatPhase = (t * (spec.bpm / 60)) % 1;
    const pulse = 0.72 + 0.28 * Math.exp(-beatPhase * 4.5);

    let sample = 0;
    for (const freq of chord) {
      sample += Math.sin(2 * Math.PI * freq * t) * 0.08;
      sample += Math.sin(2 * Math.PI * (freq / 2) * t) * 0.04;
    }

    const fade =
      Math.min(1, t / 0.15) * Math.min(1, Math.max(0, (spec.durationSec - t) / 0.15));
    out[i] = sample * pulse * fade;
  }

  return out;
}

interface StoredUploadRecord {
  id: string;
  name: string;
  relativePath: string;
  mediaType: 'image' | 'video' | 'audio';
  durationSec?: number;
}

export class LocalAssetProvider implements AssetProvider {
  private readonly defaultsDir: string;
  private readonly uploadsDir: string;
  private readonly manifestPath: string;
  private uploadedBackgrounds: StoredUploadRecord[] = [];
  private uploadedAudio: StoredUploadRecord[] = [];
  private defaultAudioDurations = new Map<string, number>();

  constructor(private readonly storageRoot: string) {
    this.defaultsDir = path.join(storageRoot, 'defaults');
    this.uploadsDir = path.join(storageRoot, 'uploads');
    this.manifestPath = path.join(this.uploadsDir, 'manifest.json');
  }

  async initialize(): Promise<void> {
    await fs.promises.mkdir(path.join(this.defaultsDir, 'backgrounds'), { recursive: true });
    await fs.promises.mkdir(path.join(this.defaultsDir, 'audio'), { recursive: true });
    await fs.promises.mkdir(path.join(this.defaultsDir, 'sfx'), { recursive: true });
    await fs.promises.mkdir(this.uploadsDir, { recursive: true });

    // Generate default SVG previews
    for (const bg of DEFAULT_BACKGROUND_SPECS) {
      const svgPath = path.join(this.defaultsDir, 'backgrounds', `${bg.id}.svg`);
      if (!fs.existsSync(svgPath)) {
        await fs.promises.writeFile(svgPath, buildGradientPreviewSvg(bg), 'utf8');
      }
    }

    // Generate default ambient audio tracks
    for (const track of DEFAULT_AUDIO_SPECS) {
      const wavPath = path.join(this.defaultsDir, 'audio', track.fileName);
      if (!fs.existsSync(wavPath)) {
        const samples = generateAmbientLoopSamples(track);
        const dur = await writeMonoWavFile(wavPath, samples);
        this.defaultAudioDurations.set(track.id, dur);
      } else {
        this.defaultAudioDurations.set(track.id, await getWavDurationSeconds(wavPath));
      }
    }

    // Generate SFX pack (tick, reveal chime, CTA sting)
    const tickPath = path.join(this.defaultsDir, 'sfx', 'tick.wav');
    if (!fs.existsSync(tickPath)) {
      await writeMonoWavFile(
        tickPath,
        generateToneSamples({ durationSec: 0.12, frequencies: [980, 1480], amplitude: 0.35, decay: 28 })
      );
    }

    const revealPath = path.join(this.defaultsDir, 'sfx', 'reveal.wav');
    if (!fs.existsSync(revealPath)) {
      await writeMonoWavFile(
        revealPath,
        generateToneSamples({
          durationSec: 0.45,
          frequencies: [523.25, 659.25, 783.99, 1046.5],
          amplitude: 0.38,
          decay: 5.5,
        })
      );
    }

    const ctaPath = path.join(this.defaultsDir, 'sfx', 'cta.wav');
    if (!fs.existsSync(ctaPath)) {
      await writeMonoWavFile(
        ctaPath,
        generateToneSamples({
          durationSec: 0.55,
          frequencies: [440, 554.37, 659.25, 880],
          amplitude: 0.36,
          decay: 4.2,
        })
      );
    }

    await this.loadManifest();
  }

  private async loadManifest(): Promise<void> {
    if (!fs.existsSync(this.manifestPath)) {
      return;
    }
    try {
      const raw = await fs.promises.readFile(this.manifestPath, 'utf8');
      const parsed = JSON.parse(raw) as {
        backgrounds?: StoredUploadRecord[];
        audio?: StoredUploadRecord[];
      };
      this.uploadedBackgrounds = (parsed.backgrounds ?? []).filter((r) =>
        fs.existsSync(path.join(this.storageRoot, r.relativePath))
      );
      this.uploadedAudio = (parsed.audio ?? []).filter((r) =>
        fs.existsSync(path.join(this.storageRoot, r.relativePath))
      );
    } catch {
      this.uploadedBackgrounds = [];
      this.uploadedAudio = [];
    }
  }

  private saveManifestSync(): void {
    fs.mkdirSync(this.uploadsDir, { recursive: true });
    fs.writeFileSync(
      this.manifestPath,
      JSON.stringify(
        { backgrounds: this.uploadedBackgrounds, audio: this.uploadedAudio },
        null,
        2
      ),
      'utf8'
    );
  }

  private toMediaUrl(baseUrl: string, relativePath: string): string {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    return `${cleanBase}/media/${normalized}`;
  }

  listBackgrounds(baseUrl: string): ResolvedBackground[] {
    const defaults: ResolvedBackground[] = DEFAULT_BACKGROUND_SPECS.map((spec) => ({
      id: spec.id,
      name: spec.name,
      mediaType: 'gradient',
      gradientColors: spec.gradientColors,
      filePath: path.join(this.defaultsDir, 'backgrounds', `${spec.id}.svg`),
      publicUrl: this.toMediaUrl(baseUrl, `defaults/backgrounds/${spec.id}.svg`),
      isDefault: true,
    }));

    const uploads: ResolvedBackground[] = this.uploadedBackgrounds.map((rec) => ({
      id: rec.id,
      name: rec.name,
      mediaType: rec.mediaType === 'video' ? 'video' : 'image',
      filePath: path.join(this.storageRoot, rec.relativePath),
      publicUrl: this.toMediaUrl(baseUrl, rec.relativePath),
      isDefault: false,
    }));

    return [...defaults, ...uploads];
  }

  getBackground(id: string, baseUrl: string): ResolvedBackground | undefined {
    return this.listBackgrounds(baseUrl).find((b) => b.id === id);
  }

  listAudioTracks(baseUrl: string): ResolvedAudio[] {
    const defaults: ResolvedAudio[] = DEFAULT_AUDIO_SPECS.map((spec) => ({
      id: spec.id,
      name: spec.name,
      filePath: path.join(this.defaultsDir, 'audio', spec.fileName),
      publicUrl: this.toMediaUrl(baseUrl, `defaults/audio/${spec.fileName}`),
      durationSec: this.defaultAudioDurations.get(spec.id) ?? spec.durationSec,
      isDefault: true,
    }));

    const uploads: ResolvedAudio[] = this.uploadedAudio.map((rec) => ({
      id: rec.id,
      name: rec.name,
      filePath: path.join(this.storageRoot, rec.relativePath),
      publicUrl: this.toMediaUrl(baseUrl, rec.relativePath),
      durationSec: rec.durationSec,
      isDefault: false,
    }));

    return [...defaults, ...uploads];
  }

  getAudioTrack(id: string, baseUrl: string): ResolvedAudio | undefined {
    return this.listAudioTracks(baseUrl).find((a) => a.id === id);
  }

  getSfxPack(baseUrl: string): SfxPack {
    return {
      tickUrl: this.toMediaUrl(baseUrl, 'defaults/sfx/tick.wav'),
      revealUrl: this.toMediaUrl(baseUrl, 'defaults/sfx/reveal.wav'),
      ctaUrl: this.toMediaUrl(baseUrl, 'defaults/sfx/cta.wav'),
    };
  }

  registerUploadedBackground(
    params: { originalName: string; filePath: string; mimeType: string },
    baseUrl: string
  ): ResolvedBackground {
    const id = `bg-upload-${uuidv4().slice(0, 8)}`;
    const mediaType = params.mimeType.startsWith('video/') ? 'video' : 'image';
    const relativePath = path.relative(this.storageRoot, params.filePath);
    const record: StoredUploadRecord = {
      id,
      name: path.parse(params.originalName).name || id,
      relativePath,
      mediaType,
    };
    this.uploadedBackgrounds.push(record);
    this.saveManifestSync();
    return {
      id: record.id,
      name: record.name,
      mediaType,
      filePath: params.filePath,
      publicUrl: this.toMediaUrl(baseUrl, relativePath),
      isDefault: false,
    };
  }

  registerUploadedAudio(
    params: { originalName: string; filePath: string },
    baseUrl: string
  ): ResolvedAudio {
    const id = `audio-upload-${uuidv4().slice(0, 8)}`;
    const relativePath = path.relative(this.storageRoot, params.filePath);
    const record: StoredUploadRecord = {
      id,
      name: path.parse(params.originalName).name || id,
      relativePath,
      mediaType: 'audio',
    };
    this.uploadedAudio.push(record);
    this.saveManifestSync();
    return {
      id: record.id,
      name: record.name,
      filePath: params.filePath,
      publicUrl: this.toMediaUrl(baseUrl, relativePath),
      isDefault: false,
    };
  }
}
