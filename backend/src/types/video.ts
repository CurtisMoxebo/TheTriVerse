import { ChoiceKey, DifficultyTier, PipelineStageId } from '../config/defaults';

export type ChoiceOptions = Record<ChoiceKey, string>;
export type VideoLayoutMode = 'list-card' | 'viral-mcq';

export interface VideoSettings {
  backgroundId: string;
  audioId: string;
  ttsProviderId: string;
  ttsVoiceId: string;
  countdownSeconds: number;
  rendererId?: string;
}

export interface NormalizedTriviaItem {
  index: number; // 1-based
  question?: string;
  imageUrl?: string;
  options?: ChoiceOptions;
  correctOption?: ChoiceKey;
  answer: string;
  revealSpeech?: string;
  tier?: DifficultyTier;
  isLast: boolean;
}

export interface NormalizedVideoPlan {
  videoType: string;
  layoutMode?: VideoLayoutMode;
  badgeText: string;
  title: string;
  description?: string;
  introScript: string;
  outroScript: string;
  showListLayout: boolean;
  skipIntro?: boolean;
  skipOutro?: boolean;
  includeNumberPrefix?: boolean;
  items: NormalizedTriviaItem[];
}

export interface WordTiming {
  word: string;
  startSec: number;
  endSec: number;
}

export interface TtsClip {
  id: string;
  text: string;
  filePath: string;
  publicUrl: string;
  durationSec: number;
  words: WordTiming[];
}

export type SceneKind = 'intro' | 'tier-banner' | 'question' | 'countdown' | 'reveal' | 'comment-cta' | 'outro';

export interface TimelineScene {
  id: string;
  kind: SceneKind;
  startFrame: number;
  durationFrames: number;
  itemIndex?: number; // 1-based index of the active item
  tier?: DifficultyTier;
  title?: string;
  subtitle?: string;
  questionText?: string;
  answerText?: string;
  imageUrl?: string;
  options?: ChoiceOptions;
  revealedOption?: ChoiceKey;
  ttsClip?: TtsClip;
  countdownSeconds?: number;
  revealedUpToIndex: number; // items 1..revealedUpToIndex are revealed
  commentCtaOnLast?: boolean;
}

export interface ResolvedBackground {
  id: string;
  name: string;
  mediaType: 'gradient' | 'image' | 'video';
  filePath?: string;
  publicUrl?: string;
  gradientColors?: [string, string, string];
  isDefault: boolean;
}

export interface ResolvedAudio {
  id: string;
  name: string;
  filePath: string;
  publicUrl: string;
  durationSec?: number;
  isDefault: boolean;
}

export interface SfxPack {
  tickUrl: string;
  revealUrl: string;
  ctaUrl: string;
}

export interface RenderTimeline {
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  videoType: string;
  layoutMode: VideoLayoutMode;
  badgeText: string;
  title: string;
  description?: string;
  items: NormalizedTriviaItem[];
  scenes: TimelineScene[];
  background: ResolvedBackground;
  backgroundAudio: ResolvedAudio;
  sfx: SfxPack;
  countdownSeconds: number;
}

export type PipelineStageStatus = 'pending' | 'active' | 'completed' | 'failed';

export interface PipelineStageState {
  id: PipelineStageId;
  label: string;
  status: PipelineStageStatus;
  detail?: string;
}

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface VideoJob {
  id: string;
  videoType: string;
  status: JobStatus;
  progress: number; // 0..100
  currentStage: PipelineStageId;
  stages: PipelineStageState[];
  createdAt: string;
  updatedAt: string;
  outputFilePath?: string;
  videoUrl?: string;
  downloadUrl?: string;
  socialDescription?: string;
  error?: string;
}

export interface VideoTypeMetadata {
  id: string;
  name: string;
  shortDescription: string;
  badgeText: string;
  itemLimits: {
    min: number;
    max: number;
    perTierMin?: number;
    perTierMax?: number;
  };
  sampleJson: Record<string, unknown>;
}
