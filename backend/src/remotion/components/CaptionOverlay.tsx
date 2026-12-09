import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { TtsClip } from '../../types/video';

interface CaptionOverlayProps {
  clip?: TtsClip;
  accentColor?: string;
}

const MAX_WORDS_PER_WINDOW = 8;

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({
  clip,
  accentColor = '#38BDF8',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!clip || clip.words.length === 0) {
    return null;
  }

  const currentSec = frame / fps;
  let activeIndex = clip.words.findIndex(
    (w) => currentSec >= w.startSec && currentSec <= w.endSec
  );
  if (activeIndex === -1) {
    activeIndex = currentSec > clip.durationSec ? clip.words.length - 1 : 0;
  }

  const windowStart = Math.floor(activeIndex / MAX_WORDS_PER_WINDOW) * MAX_WORDS_PER_WINDOW;
  const visibleWords = clip.words.slice(windowStart, windowStart + MAX_WORDS_PER_WINDOW);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 140,
        left: 52,
        right: 52,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(2, 6, 23, 0.82)',
          border: '2px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 28,
          padding: '22px 32px',
          maxWidth: '100%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '10px 14px',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
        }}
      >
        {visibleWords.map((wordTiming, idx) => {
          const globalIdx = windowStart + idx;
          const isCurrent = globalIdx === activeIndex;
          const isSpoken = globalIdx < activeIndex;
          return (
            <span
              key={`${globalIdx}-${wordTiming.word}`}
              style={{
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                fontSize: 40,
                fontWeight: isCurrent ? 900 : 700,
                lineHeight: 1.2,
                color: isCurrent ? accentColor : isSpoken ? '#F8FAFC' : 'rgba(226, 232, 240, 0.65)',
                transform: isCurrent ? 'scale(1.08)' : 'scale(1)',
                textShadow: isCurrent ? `0 0 18px ${accentColor}66` : 'none',
              }}
            >
              {wordTiming.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
