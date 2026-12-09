import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { COPY, formatTemplate } from './copy';
import {
  DIFFICULTY_TIERS,
  PIPELINE_STAGES,
  SOCIAL_HASHTAGS,
  TIER_THEME,
  VIDEO_DEFAULTS,
} from './defaults';

describe('config defaults and copy templates', () => {
  it('keeps browser-shared defaults.ts and copy.ts free of Node built-in imports for Remotion bundling', () => {
    const defaultsSrc = fs.readFileSync(path.join(__dirname, 'defaults.ts'), 'utf8');
    const copySrc = fs.readFileSync(path.join(__dirname, 'copy.ts'), 'utf8');
    expect(defaultsSrc).not.toMatch(/from\s+['"](path|fs|os|crypto)['"]/);
    expect(copySrc).not.toMatch(/from\s+['"](path|fs|os|crypto)['"]/);
  });
  it('enforces 9:16 portrait video defaults and 5-second default timer', () => {
    expect(VIDEO_DEFAULTS.WIDTH).toBe(1080);
    expect(VIDEO_DEFAULTS.HEIGHT).toBe(1920);
    expect(VIDEO_DEFAULTS.WIDTH / VIDEO_DEFAULTS.HEIGHT).toBeCloseTo(9 / 16, 4);
    expect(VIDEO_DEFAULTS.COUNTDOWN_SECONDS).toBe(5);
  });

  it('defines pipeline stage weights summing to 100', () => {
    const totalWeight = PIPELINE_STAGES.reduce((acc, s) => acc + s.weight, 0);
    expect(totalWeight).toBe(100);
  });

  it('includes all required social hashtags in exact order', () => {
    expect(SOCIAL_HASHTAGS).toEqual(['#quiz', '#trivia', '#viral', '#fyp']);
    expect(COPY.social.hashtagLine).toBe('#quiz #trivia #viral #fyp');
  });

  it('provides themes for all 4 difficulty tiers', () => {
    for (const tier of DIFFICULTY_TIERS) {
      expect(TIER_THEME[tier]).toBeDefined();
      expect(TIER_THEME[tier].label.length).toBeGreaterThan(0);
    }
  });

  it('interpolates template variables and leaves unknown placeholders intact', () => {
    expect(formatTemplate(COPY.tts.questionPrefix, { index: 3, question: 'Capital of Japan?' })).toBe(
      'Number 3. Capital of Japan?'
    );
    expect(formatTemplate('Hello {{name}} {{missing}}', { name: 'World' })).toBe(
      'Hello World {{missing}}'
    );
  });

  it('speaks only the answer on reveal without "The answer is" prefix', () => {
    expect(formatTemplate(COPY.tts.answerReveal, { answer: 'Jupiter' })).toBe('Jupiter');
  });
});
