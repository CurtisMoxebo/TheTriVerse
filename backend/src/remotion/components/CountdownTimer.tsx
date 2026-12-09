import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COPY } from '../../config/copy';

interface CountdownTimerProps {
  totalSeconds: number;
  accentColor?: string;
  urgentColor?: string;
  size?: number;
  showUnit?: boolean;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  totalSeconds,
  accentColor = '#38BDF8',
  urgentColor = '#FB7185',
  size = 186,
  showUnit = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const elapsedSec = frame / fps;
  const remainingSec = Math.max(0, totalSeconds - elapsedSec);
  const displayNumber = Math.max(1, Math.ceil(remainingSec));
  const progress = Math.max(0, Math.min(1, remainingSec / Math.max(1, totalSeconds)));
  const isUrgent = remainingSec <= 2.0;
  const ringColor = isUrgent ? urgentColor : accentColor;

  const secondFrame = frame % fps;
  const pulse = spring({
    frame: secondFrame,
    fps,
    config: { damping: 14, stiffness: 220 },
  });
  const scale = 1 + (1 - pulse) * 0.14;

  const strokeWidth = Math.round(size * 0.075);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const numberFontSize = Math.round(size * 0.4);
  const unitFontSize = Math.round(size * 0.18);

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
            fontSize: numberFontSize,
            fontWeight: 900,
            color: '#FFFFFF',
            textShadow: `0 0 24px ${ringColor}`,
          }}
        >
          {displayNumber}
          {showUnit ? (
            <span style={{ fontSize: unitFontSize, opacity: 0.8 }}>{COPY.overlay.countdownUnit}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
};
