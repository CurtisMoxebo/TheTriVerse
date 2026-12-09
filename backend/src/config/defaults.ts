import path from 'path';

export const SERVER_DEFAULTS = {
  PORT: Number(process.env.PORT ?? 4000),
  HOST: process.env.HOST ?? '0.0.0.0',
  STORAGE_ROOT: process.env.STORAGE_ROOT
    ? path.resolve(process.env.STORAGE_ROOT)
    : path.resolve(process.cwd(), 'storage'),
  MAX_UPLOAD_SIZE_BYTES: 100 * 1024 * 1024, // 100 MB
} as const;

export const VIDEO_DEFAULTS = {
  WIDTH: 1080,
  HEIGHT: 1920,
  FPS: 30,
  ASPECT_RATIO: '9:16',
  COUNTDOWN_SECONDS: 5,
  MIN_COUNTDOWN_SECONDS: 2,
  MAX_COUNTDOWN_SECONDS: 15,
  INTRO_MIN_DURATION_SEC: 2.2,
  INTRO_PADDING_SEC: 0.4,
  QUESTION_PADDING_SEC: 0.35,
  REVEAL_MIN_DURATION_SEC: 2.0,
  REVEAL_PADDING_SEC: 0.5,
  COMMENT_CTA_MIN_DURATION_SEC: 3.0,
  COMMENT_CTA_PADDING_SEC: 0.5,
  TIER_INTRO_DURATION_SEC: 1.8,
  OUTRO_DURATION_SEC: 1.4,
  BG_MUSIC_VOLUME: 0.16,
  TTS_VOLUME: 1.0,
  SFX_VOLUME: 0.55,
  DEFAULT_BACKGROUND_ID: 'bg-midnight-pulse',
  DEFAULT_AUDIO_ID: 'audio-lofi-pulse',
  DEFAULT_TTS_PROVIDER_ID: 'kokoro',
  DEFAULT_TTS_VOICE_ID: 'af_heart',
  DEFAULT_RENDERER_ID: 'remotion',
} as const;

export const QUIZ_LIMITS = {
  STANDARD_MIN_ITEMS: 5,
  STANDARD_MAX_ITEMS: 20,
  IMAGE_GUESS_MIN_ITEMS: 5,
  IMAGE_GUESS_MAX_ITEMS: 20,
  TIER_MIN_ITEMS: 2,
  TIER_MAX_ITEMS: 5,
  MAX_TITLE_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 280,
  MAX_QUESTION_LENGTH: 240,
  MAX_ANSWER_LENGTH: 120,
} as const;

export const DIFFICULTY_TIERS = ['easy', 'medium', 'hard', 'expert'] as const;
export type DifficultyTier = (typeof DIFFICULTY_TIERS)[number];

export const TIER_THEME: Record<
  DifficultyTier,
  { label: string; accent: string; badgeBg: string; glow: string }
> = {
  easy: {
    label: 'EASY',
    accent: '#34D399',
    badgeBg: 'rgba(16, 185, 129, 0.22)',
    glow: 'rgba(52, 211, 153, 0.45)',
  },
  medium: {
    label: 'MEDIUM',
    accent: '#FBBF24',
    badgeBg: 'rgba(245, 158, 11, 0.22)',
    glow: 'rgba(251, 191, 36, 0.45)',
  },
  hard: {
    label: 'HARD',
    accent: '#FB7185',
    badgeBg: 'rgba(244, 63, 94, 0.22)',
    glow: 'rgba(251, 113, 133, 0.45)',
  },
  expert: {
    label: 'EXPERT',
    accent: '#C084FC',
    badgeBg: 'rgba(168, 85, 247, 0.24)',
    glow: 'rgba(192, 132, 252, 0.48)',
  },
};

export const SOCIAL_HASHTAGS = ['#quiz', '#trivia', '#viral', '#fyp'] as const;

export const PIPELINE_STAGES = [
  { id: 'validating', label: 'Validating quiz & media', weight: 5 },
  { id: 'generating_tts', label: 'Synthesizing voice narration', weight: 30 },
  { id: 'building_timeline', label: 'Building scenes & captions', weight: 10 },
  { id: 'bundling_video', label: 'Preparing video composition', weight: 15 },
  { id: 'rendering_video', label: 'Rendering 9:16 video', weight: 35 },
  { id: 'finalizing', label: 'Packaging video & description', weight: 5 },
] as const;

export type PipelineStageId = (typeof PIPELINE_STAGES)[number]['id'];
