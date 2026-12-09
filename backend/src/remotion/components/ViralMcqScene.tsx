import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COPY } from '../../config/copy';
import { CHOICE_KEYS } from '../../config/defaults';
import { getActiveCaptionWindow } from '../../services/captions';
import { TimelineScene } from '../../types/video';
import { CaptionOverlay } from './CaptionOverlay';
import { CountdownTimer } from './CountdownTimer';

interface ViralMcqSceneProps {
  scene: TimelineScene;
}

const OUTLINE_SHADOW =
  '0 4px 14px rgba(0, 0, 0, 0.92), -2.5px -2.5px 0 #000000, 2.5px -2.5px 0 #000000, -2.5px 2.5px 0 #000000, 2.5px 2.5px 0 #000000';

export const ViralMcqScene: React.FC<ViralMcqSceneProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter =
    scene.kind === 'question'
      ? spring({ frame, fps, config: { damping: 16, stiffness: 180 } })
      : 1;

  const revealPop =
    scene.kind === 'reveal'
      ? spring({ frame, fps, config: { damping: 12, stiffness: 220 } })
      : 1;

  const activeWordWindow =
    scene.kind === 'question' && scene.ttsClip
      ? getActiveCaptionWindow(scene.ttsClip, frame / fps, 999)
      : null;

  const questionWords = (scene.questionText ?? '').trim().split(/\s+/).filter(Boolean);

  return (
    <AbsoluteFill>
      {/* Question Box with floating yellow '?' badge */}
      <div
        style={{
          position: 'absolute',
          top: 355,
          left: 90,
          right: 90,
          transform: `scale(${0.92 + cardEnter * 0.08})`,
          opacity: cardEnter,
        }}
      >
        <div
          style={{
            position: 'relative',
            backgroundColor: 'rgba(18, 22, 34, 0.78)',
            border: '2px solid rgba(255, 255, 255, 0.16)',
            borderRadius: 34,
            padding: '50px 44px',
            boxShadow: '0 22px 55px rgba(0, 0, 0, 0.5)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '8px 16px',
          }}
        >
          {/* Floating yellow question-number badge (top-right) */}
          <div
            style={{
              position: 'absolute',
              top: -42,
              right: -24,
              width: 96,
              height: 96,
              borderRadius: '50%',
              backgroundColor: '#FACC15',
              border: '5px solid #1E293B',
              boxShadow: '0 10px 24px rgba(0, 0, 0, 0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
              fontSize: 52,
              fontWeight: 900,
              color: '#0F172A',
            }}
          >
            {scene.itemIndex ?? 1}
          </div>

          {questionWords.map((word, idx) => {
            const isHighlighted =
              activeWordWindow !== null && idx === activeWordWindow.activeGlobalIndex;
            return (
              <span
                key={`${idx}-${word}`}
                style={{
                  display: 'inline-block',
                  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                  fontSize: 58,
                  fontWeight: 900,
                  lineHeight: 1.22,
                  color: isHighlighted ? '#FACC15' : '#FFFFFF',
                  textShadow: OUTLINE_SHADOW,
                  transform: isHighlighted ? 'scale(1.06)' : 'scale(1)',
                }}
              >
                {word}
              </span>
            );
          })}
        </div>
      </div>

      {/* Floating a), b), c) options */}
      {scene.options ? (
        <div
          style={{
            position: 'absolute',
            top: 865,
            left: 155,
            right: 90,
            display: 'flex',
            flexDirection: 'column',
            gap: 44,
          }}
        >
          {CHOICE_KEYS.map((key, idx) => {
            const staggerStart = idx * 8;
            const optionOpacity =
              scene.kind === 'question'
                ? interpolate(frame, [staggerStart, staggerStart + 10], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 1;
            const optionOffsetY =
              scene.kind === 'question'
                ? interpolate(frame, [staggerStart, staggerStart + 10], [22, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 0;

            const isCorrect = scene.kind === 'reveal' && scene.revealedOption === key;
            const optionScale = isCorrect ? 1 + (revealPop - 0.5) * 0.12 : 1;

            return (
              <div
                key={key}
                style={{
                  opacity: optionOpacity,
                  transform: `translateY(${optionOffsetY}px) scale(${optionScale})`,
                  transformOrigin: 'left center',
                  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                  fontSize: 64,
                  fontWeight: 900,
                  lineHeight: 1.15,
                  color: isCorrect ? '#FACC15' : '#FFFFFF',
                  textShadow: isCorrect
                    ? `${OUTLINE_SHADOW}, 0 0 28px rgba(250, 204, 21, 0.75)`
                    : OUTLINE_SHADOW,
                }}
              >
                {`${key}) ${scene.options?.[key] ?? ''}`}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Lower-third Countdown Ring OR Final Question Comment CTA */}
      <div
        style={{
          position: 'absolute',
          bottom: 270,
          left: 80,
          right: 80,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {scene.kind === 'countdown' && scene.countdownSeconds ? (
          <CountdownTimer
            totalSeconds={scene.countdownSeconds}
            accentColor="#EF4444"
            urgentColor="#EF4444"
            size={164}
            showUnit={false}
          />
        ) : null}

        {scene.kind === 'comment-cta' ? (
          <div
            style={{
              backgroundColor: 'rgba(18, 22, 34, 0.86)',
              border: '3px solid #FACC15',
              borderRadius: 28,
              padding: '24px 36px',
              textAlign: 'center',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
            }}
          >
            <div
              style={{
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                fontSize: 44,
                fontWeight: 900,
                color: '#FACC15',
              }}
            >
              {scene.title ?? COPY.overlay.commentCtaTitle}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                fontSize: 30,
                fontWeight: 700,
                color: '#FFFFFF',
              }}
            >
              {scene.subtitle ?? COPY.overlay.commentCtaSubtitle}
            </div>
          </div>
        ) : null}
      </div>

      {/* Synced TTS caption bar for reveal & comment-cta */}
      {scene.kind === 'reveal' || scene.kind === 'comment-cta' ? (
        <CaptionOverlay clip={scene.ttsClip} accentColor="#FACC15" />
      ) : null}
    </AbsoluteFill>
  );
};
