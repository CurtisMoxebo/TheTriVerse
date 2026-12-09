import { describe, expect, it } from 'vitest';
import { COPY } from '../../config/copy';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import {
  buildSocialCaption,
  markSequentialItems,
  videoSettingsSchema,
} from './shared';

describe('shared video type helpers', () => {
  it('applies default video settings when omitted', () => {
    const parsed = videoSettingsSchema.parse({});
    expect(parsed.countdownSeconds).toBe(VIDEO_DEFAULTS.COUNTDOWN_SECONDS);
    expect(parsed.backgroundId).toBe(VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID);
    expect(parsed.audioId).toBe(VIDEO_DEFAULTS.DEFAULT_AUDIO_ID);
    expect(parsed.ttsProviderId).toBe(VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID);
    expect(parsed.ttsVoiceId).toBe(VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID);
  });

  it('indexes items 1..N and marks only the final item as isLast', () => {
    const items = markSequentialItems([
      { question: 'Q1', answer: 'A1' },
      { question: 'Q2', answer: 'A2' },
      { question: 'Q3', answer: 'A3' },
    ]);

    expect(items.map((i) => i.index)).toEqual([1, 2, 3]);
    expect(items.map((i) => i.isLast)).toEqual([false, false, true]);
  });

  it('always puts required hashtags on the last line of social descriptions', () => {
    const caption = buildSocialCaption(COPY.social.quizBody, {
      title: 'World Capitals',
      count: 10,
    });
    const lines = caption.split('\n');
    expect(lines[lines.length - 1]).toBe('#quiz #trivia #viral #fyp');
    expect(caption).toContain('World Capitals');
    expect(caption).toContain('10');
  });
});
