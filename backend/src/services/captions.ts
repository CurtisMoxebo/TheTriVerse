import { TtsClip, WordTiming } from '../types/video';

export interface CaptionWindow {
  windowStart: number;
  activeGlobalIndex: number;
  words: WordTiming[];
}

export function buildWordTimings(text: string, durationSec: number): WordTiming[] {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);

  if (words.length === 0 || durationSec <= 0) {
    return [];
  }

  const weights = words.map((word) => {
    const cleanLen = Math.max(2, word.replace(/[^a-zA-Z0-9]/g, '').length);
    const pauseBonus = /[.!?]$/.test(word) ? 3 : /[,;:]$/.test(word) ? 1.5 : 0;
    return cleanLen + pauseBonus;
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  const timings: WordTiming[] = [];
  let cursor = 0;

  for (let i = 0; i < words.length; i++) {
    const slice = (weights[i] / totalWeight) * durationSec;
    const startSec = cursor;
    const endSec = i === words.length - 1 ? durationSec : cursor + slice;
    timings.push({ word: words[i], startSec, endSec });
    cursor = endSec;
  }

  return timings;
}

export function getActiveCaptionWindow(
  clip: TtsClip | undefined,
  currentSec: number,
  maxWordsPerWindow = 7
): CaptionWindow | null {
  if (!clip || clip.words.length === 0) {
    return null;
  }

  let activeIndex = clip.words.findIndex(
    (w) => currentSec >= w.startSec && currentSec < w.endSec
  );
  if (activeIndex === -1) {
    activeIndex = currentSec >= clip.durationSec ? clip.words.length - 1 : 0;
  }

  const windowStart = Math.floor(activeIndex / maxWordsPerWindow) * maxWordsPerWindow;
  return {
    windowStart,
    activeGlobalIndex: activeIndex,
    words: clip.words.slice(windowStart, windowStart + maxWordsPerWindow),
  };
}
