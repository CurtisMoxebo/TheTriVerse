import { describe, expect, it } from 'vitest';
import { buildWordTimings, getActiveCaptionWindow } from './captions';

describe('buildWordTimings', () => {
  it('allocates contiguous non-overlapping timings spanning the full clip duration', () => {
    const timings = buildWordTimings('What is the capital of France?', 3.0);
    expect(timings).toHaveLength(6);
    expect(timings[0].startSec).toBe(0);
    expect(timings[timings.length - 1].endSec).toBeCloseTo(3.0, 5);

    for (let i = 1; i < timings.length; i++) {
      expect(timings[i].startSec).toBeCloseTo(timings[i - 1].endSec, 5);
      expect(timings[i].endSec).toBeGreaterThan(timings[i].startSec);
    }
  });

  it('returns an empty array for blank text or non-positive duration', () => {
    expect(buildWordTimings('   ', 2)).toEqual([]);
    expect(buildWordTimings('Hello', 0)).toEqual([]);
  });

  it('highlights the exact active word and paginates caption windows cleanly', () => {
    const text = 'One two three four five six seven eight nine';
    const words = buildWordTimings(text, 4.5);
    const clip = {
      id: 'c1',
      text,
      filePath: '',
      publicUrl: '',
      durationSec: 4.5,
      words,
    };

    const startWin = getActiveCaptionWindow(clip, 0.05, 4);
    expect(startWin?.activeGlobalIndex).toBe(0);
    expect(startWin?.windowStart).toBe(0);
    expect(startWin?.words).toHaveLength(4);

    const endWin = getActiveCaptionWindow(clip, 4.49, 4);
    expect(endWin?.activeGlobalIndex).toBe(8);
    expect(endWin?.windowStart).toBe(8);
    expect(endWin?.words[0].word).toBe('nine');
  });
});
