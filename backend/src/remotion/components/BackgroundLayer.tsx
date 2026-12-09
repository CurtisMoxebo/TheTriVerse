import React from 'react';
import { AbsoluteFill, Img, interpolate, OffthreadVideo, useCurrentFrame } from 'remotion';
import { ResolvedBackground } from '../../types/video';

interface BackgroundLayerProps {
  background: ResolvedBackground;
  totalFrames: number;
}

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ background, totalFrames }) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 45) * 35;
  const driftAlt = Math.cos(frame / 60) * 40;
  const zoom = interpolate(frame, [0, Math.max(1, totalFrames)], [1.0, 1.1], {
    extrapolateRight: 'clamp',
  });

  const [c1, c2, c3] = background.gradientColors ?? ['#0F172A', '#1E1B4B', '#312E81'];

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: c1 }}>
      {background.mediaType === 'video' && background.publicUrl ? (
        <OffthreadVideo
          src={background.publicUrl}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      ) : background.mediaType === 'image' && background.publicUrl ? (
        <Img
          src={background.publicUrl}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoom})`,
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background: `linear-gradient(155deg, ${c1} 0%, ${c2} 52%, ${c3} 100%)`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: 720,
              height: 720,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(99,102,241,0.34) 0%, rgba(99,102,241,0) 70%)',
              top: 120 + drift,
              left: -140 + driftAlt,
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: 680,
              height: 680,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(236,72,153,0.28) 0%, rgba(236,72,153,0) 70%)',
              bottom: 180 - drift,
              right: -160 - driftAlt,
            }}
          />
        </AbsoluteFill>
      )}

      {/* Subtle dark vignette for crisp text legibility */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.58) 0%, rgba(2,6,23,0.32) 45%, rgba(2,6,23,0.78) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
