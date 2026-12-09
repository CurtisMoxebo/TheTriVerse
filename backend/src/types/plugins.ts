import { z } from 'zod';
import {
  NormalizedVideoPlan,
  RenderTimeline,
  ResolvedAudio,
  ResolvedBackground,
  SfxPack,
  VideoSettings,
  VideoTypeMetadata,
} from './video';

export interface VideoTypePlugin<TPayload = unknown> {
  readonly id: string;
  readonly metadata: VideoTypeMetadata;
  readonly payloadSchema: z.ZodType<TPayload>;
  buildPlan(payload: TPayload, settings: VideoSettings): NormalizedVideoPlan;
  buildSocialDescription(payload: TPayload): string;
}

export interface TtsVoice {
  id: string;
  providerId: string;
  name: string;
  gender: 'female' | 'male' | 'neutral';
  accent: string;
  description: string;
}

export interface TtsSynthesisResult {
  filePath: string;
  durationSec: number;
}

export interface TtsSynthesisOptions {
  speed?: number;
}

export interface TtsProvider {
  readonly id: string;
  readonly displayName: string;
  listVoices(): TtsVoice[];
  hasVoice(voiceId: string): boolean;
  synthesizeToWav(
    text: string,
    voiceId: string,
    outputPath: string,
    options?: TtsSynthesisOptions
  ): Promise<TtsSynthesisResult>;
}

export interface RenderProgress {
  progress: number; // 0..1
  stage: 'bundling' | 'rendering';
}

export interface VideoRenderer {
  readonly id: string;
  readonly displayName: string;
  render(
    timeline: RenderTimeline,
    outputPath: string,
    onProgress?: (progress: RenderProgress) => void
  ): Promise<{ outputPath: string }>;
}

export interface AssetProvider {
  initialize(): Promise<void>;
  listBackgrounds(baseUrl: string): ResolvedBackground[];
  getBackground(id: string, baseUrl: string): ResolvedBackground | undefined;
  listAudioTracks(baseUrl: string): ResolvedAudio[];
  getAudioTrack(id: string, baseUrl: string): ResolvedAudio | undefined;
  getSfxPack(baseUrl: string): SfxPack;
  registerUploadedBackground(params: {
    originalName: string;
    filePath: string;
    mimeType: string;
  }, baseUrl: string): ResolvedBackground;
  registerUploadedAudio(params: {
    originalName: string;
    filePath: string;
  }, baseUrl: string): ResolvedAudio;
}
