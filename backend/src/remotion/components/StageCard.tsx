import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COPY, formatTemplate } from '../../config/copy';
import { TIER_THEME } from '../../config/defaults';
import { TimelineScene } from '../../types/video';
import { CountdownTimer } from './CountdownTimer';

interface StageCardProps {
  scene: TimelineScene;
  totalItems: number;
}

export const StageCard: React.FC<StageCardProps> = ({ scene, totalItems }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 180 },
  });
  const translateY = interpolate(enter, [0, 1], [36, 0]);
  const accent = scene.tier ? TIER_THEME[scene.tier].accent : '#38BDF8';

  if (scene.kind === 'intro') {
    return (
      <div
        style={{
          transform: `translateY(${translateY}px)`,
          opacity: enter,
          backgroundColor: 'rgba(15, 23, 42, 0.76)',
          border: '2px solid rgba(255, 255, 255, 0.2)',
          borderRadius: 36,
          padding: '48px 40px',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
        }}
      >
        <div
          style={{
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            fontSize: 64,
            fontWeight: 900,
            color: '#FFFFFF',
            lineHeight: 1.15,
          }}
        >
          {scene.title}
        </div>
        {scene.subtitle ? (
          <div
            style={{
              marginTop: 22,
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
              fontSize: 34,
              fontWeight: 600,
              color: '#CBD5E1',
              lineHeight: 1.35,
            }}
          >
            {scene.subtitle}
          </div>
        ) : null}
      </div>
    );
  }

  if (scene.kind === 'tier-banner' && scene.tier) {
    const theme = TIER_THEME[scene.tier];
    return (
      <div
        style={{
          transform: `scale(${0.86 + enter * 0.14})`,
          opacity: enter,
          backgroundColor: theme.badgeBg,
          border: `3px solid ${theme.accent}`,
          borderRadius: 36,
          padding: '48px 40px',
          textAlign: 'center',
          boxShadow: `0 0 50px ${theme.glow}`,
        }}
      >
        <div
          style={{
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            fontSize: 78,
            fontWeight: 900,
            letterSpacing: 6,
            color: theme.accent,
          }}
        >
          {theme.label}
        </div>
      </div>
    );
  }

  if (scene.kind === 'outro') {
    return (
      <div
        style={{
          transform: `translateY(${translateY}px)`,
          opacity: enter,
          backgroundColor: 'rgba(15, 23, 42, 0.82)',
          border: '2.5px solid #38BDF8',
          borderRadius: 36,
          padding: '42px 36px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            fontSize: 54,
            fontWeight: 900,
            color: '#FFFFFF',
          }}
        >
          {scene.title}
        </div>
        {scene.subtitle ? (
          <div
            style={{
              marginTop: 14,
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
              fontSize: 32,
              fontWeight: 700,
              color: '#38BDF8',
            }}
          >
            {scene.subtitle}
          </div>
        ) : null}
      </div>
    );
  }

  const counterText = scene.tier
    ? formatTemplate(COPY.overlay.tierCounter, {
        tierLabel: TIER_THEME[scene.tier].label,
        index: scene.itemIndex ?? 1,
        total: totalItems,
      })
    : formatTemplate(COPY.overlay.questionCounter, {
        index: scene.itemIndex ?? 1,
        total: totalItems,
      });

  const imgScale = interpolate(frame, [0, Math.max(1, scene.durationFrames)], [1.0, 1.08], {
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.78)',
        border: `2.5px solid ${scene.kind === 'comment-cta' ? '#FB7185' : accent}`,
        borderRadius: 34,
        padding: '30px 32px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 22,
        boxShadow: '0 22px 50px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        style={{
          padding: '8px 22px',
          borderRadius: 999,
          backgroundColor: scene.tier ? TIER_THEME[scene.tier].badgeBg : 'rgba(56, 189, 248, 0.2)',
          color: accent,
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: 1.5,
        }}
      >
        {counterText}
      </div>

      {scene.imageUrl ? (
        <div
          style={{
            width: '100%',
            height: 360,
            borderRadius: 24,
            overflow: 'hidden',
            border: '2px solid rgba(255,255,255,0.18)',
            backgroundColor: 'rgba(2,6,23,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={scene.imageUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              transform: `scale(${imgScale})`,
            }}
          />
        </div>
      ) : null}

      {scene.questionText ? (
        <div
          style={{
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            fontSize: 42,
            fontWeight: 800,
            color: '#FFFFFF',
            textAlign: 'center',
            lineHeight: 1.25,
          }}
        >
          {scene.questionText}
        </div>
      ) : null}

      {scene.kind === 'countdown' && scene.countdownSeconds ? (
        <CountdownTimer totalSeconds={scene.countdownSeconds} accentColor={accent} />
      ) : null}

      {scene.kind === 'reveal' && scene.answerText ? (
        <div
          style={{
            transform: `scale(${0.85 + enter * 0.15})`,
            padding: '18px 36px',
            borderRadius: 22,
            backgroundColor: 'rgba(16, 185, 129, 0.24)',
            border: '3px solid #34D399',
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            fontSize: 48,
            fontWeight: 900,
            color: '#6EE7B7',
            textAlign: 'center',
            boxShadow: '0 0 32px rgba(52, 211, 153, 0.4)',
          }}
        >
          {scene.answerText}
        </div>
      ) : null}

      {scene.kind === 'comment-cta' ? (
        <div
          style={{
            transform: `scale(${0.88 + enter * 0.12})`,
            padding: '22px 34px',
            borderRadius: 24,
            backgroundColor: 'rgba(244, 63, 94, 0.24)',
            border: '3px solid #FB7185',
            textAlign: 'center',
            boxShadow: '0 0 36px rgba(244, 63, 94, 0.4)',
          }}
        >
          <div
            style={{
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
              fontSize: 44,
              fontWeight: 900,
              color: '#FDA4AF',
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
  );
};
