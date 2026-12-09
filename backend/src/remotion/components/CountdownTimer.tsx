import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COPY } from '../../config/copy';

interface CountdownTimerProps {
  totalSeconds: number;
  accentColor?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  totalSeconds,
  accentColor = '#38BDF8',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const elapsedSec = frame / fps;
  const remainingSec = Math.max(0, totalSeconds - elapsedSec);
  const displayNumber = Math.max(1, Math.ceil(remainingSec));
  const progress = Math.max(0, Math.min(1, remainingSec / Math.max(1, totalSeconds)));
  const isUrgent = remainingSec <= 2.0;
  const ringColor = isUrgent ? '#FB7185' : accentColor;

  const secondFrame = frame % fps;
  const pulse = spring({
    frame: secondFrame,
    fps,
    config: { damping: 14, stiffness: 220 },
  });
  const scale = 1 + (1 - pulse) * 0.14;

  const size = 186;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: size,
          height: size,
          transform: `scale(${scale})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="rgba(15, 23, 42, 0.78)"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            fontSize: 74,
            fontWeight: 900,
            color: '#FFFFFF',
            textShadow: `0 0 24px ${ringColor}`,
          }}
        >
          {displayNumber}
          <span style={{ fontSize: 34, opacity: 0.8 }}>{COPY.overlay.countdownUnit}</span>
        </div>
      </div>
    </div>
  );
};
