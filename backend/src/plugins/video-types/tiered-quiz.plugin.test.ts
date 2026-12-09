import { describe, expect, it } from 'vitest';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import { tieredQuizVideoTypePlugin } from './tiered-quiz.plugin';

const validSettings = {
  backgroundId: VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID,
  audioId: VIDEO_DEFAULTS.DEFAULT_AUDIO_ID,
  ttsProviderId: VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID,
  ttsVoiceId: VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID,
  countdownSeconds: 5,
};

describe('tieredQuizVideoTypePlugin', () => {
  it('validates 2-5 questions per tier and rejects tiers outside that range', () => {
    expect(
      tieredQuizVideoTypePlugin.payloadSchema.safeParse(
        tieredQuizVideoTypePlugin.metadata.sampleJson
      ).success
    ).toBe(true);

    const tooFewInEasy = {
      title: 'Invalid',
      tiers: {
        easy: [{ question: 'Only 1?', answer: 'Nope' }],
        medium: [
          { question: 'M1', answer: 'A' },
          { question: 'M2', answer: 'B' },
        ],
        hard: [
          { question: 'H1', answer: 'A' },
          { question: 'H2', answer: 'B' },
        ],
        expert: [
          { question: 'E1', answer: 'A' },
          { question: 'E2', answer: 'B' },
        ],
      },
    };
    expect(tieredQuizVideoTypePlugin.payloadSchema.safeParse(tooFewInEasy).success).toBe(false);
  });

  it('flattens tiers in order (easy -> medium -> hard -> expert) and marks only the final expert item', () => {
    const payload = tieredQuizVideoTypePlugin.payloadSchema.parse(
      tieredQuizVideoTypePlugin.metadata.sampleJson
    );
    const plan = tieredQuizVideoTypePlugin.buildPlan(payload, validSettings);

    expect(plan.items).toHaveLength(8);
    expect(plan.items.map((i) => i.tier)).toEqual([
      'easy',
      'easy',
      'medium',
      'medium',
      'hard',
      'hard',
      'expert',
      'expert',
    ]);
    expect(plan.items[7].isLast).toBe(true);
    expect(plan.items[6].isLast).toBe(false);
  });

  it('generates a social description with total count and required hashtags', () => {
    const payload = tieredQuizVideoTypePlugin.payloadSchema.parse(
      tieredQuizVideoTypePlugin.metadata.sampleJson
    );
    const desc = tieredQuizVideoTypePlugin.buildSocialDescription(payload);
    expect(desc).toContain('8 questions');
    expect(desc.endsWith('#quiz #trivia #viral #fyp')).toBe(true);
  });
});
