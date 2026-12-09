import React from 'react';
import { Composition } from 'remotion';
import { COPY } from '../config/copy';
import { VIDEO_DEFAULTS } from '../config/defaults';
import { RenderTimeline } from '../types/video';
import { TriviaComposition } from './TriviaComposition';

export const TRIVIA_COMPOSITION_ID = 'TriviaVideo';

const DEFAULT_TIMELINE: RenderTimeline = {
  fps: VIDEO_DEFAULTS.FPS,
  width: VIDEO_DEFAULTS.WIDTH,
  height: VIDEO_DEFAULTS.HEIGHT,
  totalFrames: VIDEO_DEFAULTS.FPS * 5,
  videoType: 'quiz',
  layoutMode: 'list-card',
  badgeText: COPY.overlay.quizBadge,
  title: 'Trivia Preview',
  items: [],
  scenes: [],
  background: {
    id: VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID,
    name: 'Midnight Pulse',
    mediaType: 'gradient',
    gradientColors: ['#0F172A', '#1E1B4B', '#312E81'],
    isDefault: true,
  },
  backgroundAudio: {
    id: VIDEO_DEFAULTS.DEFAULT_AUDIO_ID,
    name: 'Default',
    filePath: '',
    publicUrl: '',
    isDefault: true,
  },
  sfx: {
    tickUrl: '',
    revealUrl: '',
    ctaUrl: '',
  },
  countdownSeconds: VIDEO_DEFAULTS.COUNTDOWN_SECONDS,
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id={TRIVIA_COMPOSITION_ID}
      component={TriviaComposition as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={DEFAULT_TIMELINE.totalFrames}
      fps={VIDEO_DEFAULTS.FPS}
      width={VIDEO_DEFAULTS.WIDTH}
      height={VIDEO_DEFAULTS.HEIGHT}
      defaultProps={{ timeline: DEFAULT_TIMELINE }}
      calculateMetadata={({ props }) => {
        const timeline = (props as { timeline?: RenderTimeline }).timeline ?? DEFAULT_TIMELINE;
        return {
          durationInFrames: Math.max(1, timeline.totalFrames),
          fps: timeline.fps,
          width: timeline.width,
          height: timeline.height,
        };
      }}
    />
  );
};
