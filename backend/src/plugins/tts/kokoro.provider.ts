import fs from 'fs';
import path from 'path';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import { TtsProvider, TtsSynthesisOptions, TtsSynthesisResult, TtsVoice } from '../../types/plugins';
import { defaultLogger, Logger } from '../../utils/logger';
import { getWavDurationSeconds, writeMonoWavFile } from '../../utils/wav';

export const KOKORO_VOICES: TtsVoice[] = [
  {
    id: 'af_heart',
    providerId: 'kokoro',
    name: 'Heart',
    gender: 'female',
    accent: 'American English',
    description: 'Warm, engaging narrator — ideal for viral trivia.',
  },
  {
    id: 'af_bella',
    providerId: 'kokoro',
    name: 'Bella',
    gender: 'female',
    accent: 'American English',
    description: 'Bright and energetic social media presenter.',
  },
  {
    id: 'af_nova',
    providerId: 'kokoro',
    name: 'Nova',
    gender: 'female',
    accent: 'American English',
    description: 'Crisp, modern voice with clear pacing.',
  },
  {
    id: 'am_adam',
    providerId: 'kokoro',
    name: 'Adam',
    gender: 'male',
    accent: 'American English',
    description: 'Deep, confident quiz show host.',
  },
  {
    id: 'am_michael',
    providerId: 'kokoro',
    name: 'Michael',
    gender: 'male',
    accent: 'American English',
    description: 'Friendly and upbeat storyteller.',
  },
  {
    id: 'bf_emma',
    providerId: 'kokoro',
    name: 'Emma',
    gender: 'female',
    accent: 'British English',
    description: 'Polished British trivia host.',
  },
  {
    id: 'bm_george',
    providerId: 'kokoro',
    name: 'George',
    gender: 'male',
    accent: 'British English',
    description: 'Authoritative British quizmaster.',
  },
];

export interface KokoroModelLike {
  generate(
    text: string,
    options: { voice: string; speed?: number }
  ): Promise<{
    save?: (filePath: string) => Promise<void> | void;
    audio?: Float32Array;
    sampling_rate?: number;
  }>;
}

export type KokoroLoader = () => Promise<KokoroModelLike>;

const defaultKokoroLoader: KokoroLoader = async () => {
  // Use dynamic import so ESM-only kokoro-js loads cleanly in CommonJS runtime
  const dynamicImport = new Function('specifier', 'return import(specifier)') as (
    specifier: string
  ) => Promise<{ KokoroTTS: { from_pretrained: (modelId: string, opts: Record<string, unknown>) => Promise<KokoroModelLike> } }>;
  const mod = await dynamicImport('kokoro-js');
  const modelId = process.env.KOKORO_MODEL_ID ?? 'onnx-community/Kokoro-82M-v1.0-ONNX';
  const dtype = process.env.KOKORO_DTYPE ?? 'q8';
  return mod.KokoroTTS.from_pretrained(modelId, { dtype });
};

export class KokoroTtsProvider implements TtsProvider {
  readonly id = 'kokoro';
  readonly displayName = 'Kokoro TTS (Local ONNX)';
  private modelPromise: Promise<KokoroModelLike> | null = null;

  constructor(
    private readonly loader: KokoroLoader = defaultKokoroLoader,
    private readonly voices: TtsVoice[] = KOKORO_VOICES,
    private readonly logger: Logger = defaultLogger
  ) {}

  listVoices(): TtsVoice[] {
    return [...this.voices];
  }

  hasVoice(voiceId: string): boolean {
    return this.voices.some((v) => v.id === voiceId);
  }

  private getModel(): Promise<KokoroModelLike> {
    if (!this.modelPromise) {
      const start = Date.now();
      this.logger.info('TTS:Kokoro', 'Loading Kokoro ONNX model (first call may download ~80MB)');
      this.modelPromise = this.loader()
        .then((model) => {
          this.logger.info('TTS:Kokoro', 'Kokoro model ready', { elapsedMs: Date.now() - start });
          return model;
        })
        .catch((err) => {
          this.logger.error('TTS:Kokoro', 'Failed to load Kokoro model', {
            error: err instanceof Error ? err.message : String(err),
          });
          this.modelPromise = null;
          throw err;
        });
    }
    return this.modelPromise;
  }

  async synthesizeToWav(
    text: string,
    voiceId: string,
    outputPath: string,
    options?: TtsSynthesisOptions
  ): Promise<TtsSynthesisResult> {
    if (!this.hasVoice(voiceId)) {
      throw new Error(`Voice "${voiceId}" is not supported by provider "${this.id}".`);
    }

    const speed = options?.speed ?? VIDEO_DEFAULTS.TTS_SPEED;
    const start = Date.now();
    await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });
    const model = await this.getModel();
    const result = await model.generate(text, { voice: voiceId, speed });

    if (typeof result.save === 'function') {
      await result.save(outputPath);
      const durationSec = await getWavDurationSeconds(outputPath);
      this.logger.debug('TTS:Kokoro', 'Synthesized clip', {
        voiceId,
        durationSec: Number(durationSec.toFixed(2)),
        elapsedMs: Date.now() - start,
      });
      return { filePath: outputPath, durationSec };
    }

    if (result.audio && result.sampling_rate) {
      const durationSec = await writeMonoWavFile(outputPath, result.audio, result.sampling_rate);
      this.logger.debug('TTS:Kokoro', 'Synthesized clip', {
        voiceId,
        durationSec: Number(durationSec.toFixed(2)),
        elapsedMs: Date.now() - start,
      });
      return { filePath: outputPath, durationSec };
    }

    throw new Error('Kokoro model returned an unsupported audio payload.');
  }
}
