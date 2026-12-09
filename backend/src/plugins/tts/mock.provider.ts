import { TtsProvider, TtsSynthesisResult, TtsVoice } from '../../types/plugins';
import { generateToneSamples, writeMonoWavFile } from '../../utils/wav';

const MOCK_VOICES: TtsVoice[] = [
  {
    id: 'mock_default',
    providerId: 'mock',
    name: 'Mock Narrator',
    gender: 'neutral',
    accent: 'Synthetic',
    description: 'Deterministic fast synthetic audio provider for tests and dry runs.',
  },
];

export class MockTtsProvider implements TtsProvider {
  readonly id = 'mock';
  readonly displayName = 'Mock TTS (Deterministic)';

  listVoices(): TtsVoice[] {
    return [...MOCK_VOICES];
  }

  hasVoice(voiceId: string): boolean {
    return MOCK_VOICES.some((v) => v.id === voiceId);
  }

  async synthesizeToWav(
    text: string,
    voiceId: string,
    outputPath: string
  ): Promise<TtsSynthesisResult> {
    if (!this.hasVoice(voiceId)) {
      throw new Error(`Voice "${voiceId}" is not supported by provider "${this.id}".`);
    }
    const wordCount = Math.max(1, text.trim().split(/\s+/).length);
    const durationSec = Math.max(0.8, Math.min(8, wordCount * 0.34));
    const samples = generateToneSamples({
      durationSec,
      frequencies: [220, 330],
      amplitude: 0.04,
    });
    const actualDuration = await writeMonoWavFile(outputPath, samples);
    return { filePath: outputPath, durationSec: actualDuration };
  }
}
