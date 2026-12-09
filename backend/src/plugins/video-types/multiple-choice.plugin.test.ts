import { describe, expect, it } from 'vitest';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import { multipleChoiceVideoTypePlugin } from './multiple-choice.plugin';

const validSettings = {
  backgroundId: VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID,
  audioId: VIDEO_DEFAULTS.DEFAULT_AUDIO_ID,
  ttsProviderId: VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID,
  ttsVoiceId: VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID,
  countdownSeconds: 5,
};

describe('multipleChoiceVideoTypePlugin', () => {
  it('validates 5-20 A/B/C questions and rejects invalid correctOption values', () => {
    expect(
      multipleChoiceVideoTypePlugin.payloadSchema.safeParse(
        multipleChoiceVideoTypePlugin.metadata.sampleJson
      ).success
    ).toBe(true);

    const invalidOption = {
      title: 'Bad Choice',
      questions: Array.from({ length: 5 }, (_, i) => ({
        question: `Q${i + 1}?`,
        options: { a: 'One', b: 'Two', c: 'Three' },
        correctOption: i === 0 ? 'd' : 'a',
      })),
    };
    expect(multipleChoiceVideoTypePlugin.payloadSchema.safeParse(invalidOption).success).toBe(
      false
    );
  });

  it('builds a normalized plan with A/B/C options, formatted answer, and last-item flag', () => {
    const payload = multipleChoiceVideoTypePlugin.payloadSchema.parse(
      multipleChoiceVideoTypePlugin.metadata.sampleJson
    );
    const plan = multipleChoiceVideoTypePlugin.buildPlan(payload, validSettings);

    expect(plan.videoType).toBe('multiple-choice');
    expect(plan.items).toHaveLength(5);
    expect(plan.items[0].options).toEqual({ a: 'Jupiter', b: 'Saturn', c: 'Uranus' });
    expect(plan.items[0].correctOption).toBe('b');
    expect(plan.items[0].answer).toBe('B. Saturn');
    expect(plan.items[4].isLast).toBe(true);
  });

  it('generates a social description ending with required hashtags', () => {
    const payload = multipleChoiceVideoTypePlugin.payloadSchema.parse(
      multipleChoiceVideoTypePlugin.metadata.sampleJson
    );
    const desc = multipleChoiceVideoTypePlugin.buildSocialDescription(payload);
    expect(desc.endsWith('#quiz #trivia #viral #fyp')).toBe(true);
  });
});
