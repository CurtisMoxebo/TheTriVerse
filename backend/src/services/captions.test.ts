import { describe, expect, it } from 'vitest';
import { buildWordTimings } from './captions';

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
});
