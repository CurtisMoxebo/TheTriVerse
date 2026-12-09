import { describe, expect, it } from 'vitest';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import { imageGuessVideoTypePlugin } from './image-guess.plugin';

const validSettings = {
  backgroundId: VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID,
  audioId: VIDEO_DEFAULTS.DEFAULT_AUDIO_ID,
  ttsProviderId: VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID,
  ttsVoiceId: VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID,
  countdownSeconds: 5,
};

describe('imageGuessVideoTypePlugin', () => {
  it('validates title, description, and 5-20 valid image URLs', () => {
    const valid = imageGuessVideoTypePlugin.payloadSchema.safeParse(
      imageGuessVideoTypePlugin.metadata.sampleJson
    );
    expect(valid.success).toBe(true);

    const badUrl = imageGuessVideoTypePlugin.payloadSchema.safeParse({
      title: 'Flags',
      description: 'Guess the country flag',
      items: Array.from({ length: 5 }, (_, i) => ({
        imageUrl: i === 0 ? 'not-a-url' : `https://example.com/${i}.png`,
        answer: `Country ${i}`,
      })),
    });
    expect(badUrl.success).toBe(false);
  });

  it('includes description in introScript and marks the final item', () => {
    const payload = imageGuessVideoTypePlugin.payloadSchema.parse(
      imageGuessVideoTypePlugin.metadata.sampleJson
    );
    const plan = imageGuessVideoTypePlugin.buildPlan(payload, validSettings);

    expect(plan.description).toBe(payload.description);
    expect(plan.introScript).toContain(payload.description);
    expect(plan.items).toHaveLength(5);
    expect(plan.items[4].isLast).toBe(true);
    expect(plan.items[0].imageUrl).toBe('https://flagcdn.com/w640/jp.png');
  });

  it('generates a social description ending with required hashtags', () => {
    const payload = imageGuessVideoTypePlugin.payloadSchema.parse(
      imageGuessVideoTypePlugin.metadata.sampleJson
    );
    const desc = imageGuessVideoTypePlugin.buildSocialDescription(payload);
    expect(desc).toContain(payload.description);
    expect(desc.endsWith('#quiz #trivia #viral #fyp')).toBe(true);
  });
});
