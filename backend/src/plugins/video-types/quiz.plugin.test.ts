import { describe, expect, it } from 'vitest';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import { quizVideoTypePlugin } from './quiz.plugin';

const validSettings = {
  backgroundId: VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID,
  audioId: VIDEO_DEFAULTS.DEFAULT_AUDIO_ID,
  ttsProviderId: VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID,
  ttsVoiceId: VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID,
  countdownSeconds: 5,
};

const makeQuestions = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    question: `Question ${i + 1}?`,
    answer: `Answer ${i + 1}`,
  }));

describe('quizVideoTypePlugin', () => {
  it('validates 5 to 20 questions and rejects out-of-range counts', () => {
    expect(
      quizVideoTypePlugin.payloadSchema.safeParse({
        title: 'Quick Quiz',
        questions: makeQuestions(5),
      }).success
    ).toBe(true);

    expect(
      quizVideoTypePlugin.payloadSchema.safeParse({
        title: 'Too Short',
        questions: makeQuestions(4),
      }).success
    ).toBe(false);

    expect(
      quizVideoTypePlugin.payloadSchema.safeParse({
        title: 'Too Long',
        questions: makeQuestions(21),
      }).success
    ).toBe(false);
  });

  it('builds a normalized plan with sequential indices and last-question flag', () => {
    const payload = quizVideoTypePlugin.payloadSchema.parse(quizVideoTypePlugin.metadata.sampleJson);
    const plan = quizVideoTypePlugin.buildPlan(payload, validSettings);

    expect(plan.videoType).toBe('quiz');
    expect(plan.items).toHaveLength(5);
    expect(plan.items[4].isLast).toBe(true);
    expect(plan.items[0].isLast).toBe(false);
    expect(plan.introScript).toContain(payload.title);
    expect(plan.introScript).toContain('5 seconds');
  });

  it('generates a social description ending with required hashtags', () => {
    const payload = quizVideoTypePlugin.payloadSchema.parse(quizVideoTypePlugin.metadata.sampleJson);
    const desc = quizVideoTypePlugin.buildSocialDescription(payload);
    expect(desc.endsWith('#quiz #trivia #viral #fyp')).toBe(true);
  });
});
