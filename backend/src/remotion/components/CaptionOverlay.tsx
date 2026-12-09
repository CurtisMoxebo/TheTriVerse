import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { getActiveCaptionWindow } from '../../services/captions';
import { TtsClip } from '../../types/video';

interface CaptionOverlayProps {
  clip?: TtsClip;
  accentColor?: string;
}

const MAX_WORDS_PER_WINDOW = 7;

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({
  clip,
  accentColor = '#38BDF8',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const windowData = getActiveCaptionWindow(clip, frame / fps, MAX_WORDS_PER_WINDOW);
  if (!windowData) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 105,
        left: 44,
        right: 44,
        zIndex: 50,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(2, 6, 23, 0.9)',
          border: `2.5px solid ${accentColor}88`,
          borderRadius: 28,
          padding: '20px 28px',
          maxWidth: '100%',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px 10px',
          boxShadow: '0 18px 44px rgba(0, 0, 0, 0.6)',
        }}
      >
        {windowData.words.map((wordTiming, idx) => {
          const globalIdx = windowData.windowStart + idx;
          const isCurrent = globalIdx === windowData.activeGlobalIndex;
          const isSpoken = globalIdx < windowData.activeGlobalIndex;
          return (
            <span
              key={`${globalIdx}-${wordTiming.word}`}
              style={{
                display: 'inline-block',
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                fontSize: 40,
                fontWeight: isCurrent ? 900 : 700,
                lineHeight: 1.2,
                padding: isCurrent ? '6px 16px' : '6px 6px',
                borderRadius: 14,
                backgroundColor: isCurrent ? accentColor : 'transparent',
                color: isCurrent
                  ? '#020617'
                  : isSpoken
                    ? '#F8FAFC'
                    : 'rgba(226, 232, 240, 0.58)',
                transform: isCurrent ? 'scale(1.08)' : 'scale(1)',
                boxShadow: isCurrent ? `0 0 24px ${accentColor}99` : 'none',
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
