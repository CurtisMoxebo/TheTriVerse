import { EventEmitter } from 'events';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { COPY, formatTemplate } from '../config/copy';
import { PIPELINE_STAGES, PipelineStageId, VIDEO_DEFAULTS } from '../config/defaults';
import { RendererRegistry } from '../plugins/renderers';
import { TtsRegistry } from '../plugins/tts';
import { VideoTypeRegistry } from '../plugins/video-types';
import { videoSettingsSchema } from '../plugins/video-types/shared';
import { AssetProvider } from '../types/plugins';
import { PipelineStageState, TtsClip, VideoJob, VideoSettings } from '../types/video';
import { defaultLogger, Logger } from '../utils/logger';
import { buildWordTimings } from './captions';
import { buildRenderTimeline, extractScriptSegments } from './timeline';

export interface CreateJobInput {
  videoType: string;
  payload: unknown;
  settings?: Partial<VideoSettings>;
}

export interface JobManagerDependencies {
  videoTypes: VideoTypeRegistry;
  ttsProviders: TtsRegistry;
  renderers: RendererRegistry;
  assets: AssetProvider;
  storageRoot: string;
  logger?: Logger;
}

function createInitialStages(): PipelineStageState[] {
  return PIPELINE_STAGES.map((stage) => ({
    id: stage.id,
    label: stage.label,
    status: 'pending',
  }));
}

function computeProgress(stageId: PipelineStageId, withinStageFraction: number): number {
  let completedWeight = 0;
  for (const stage of PIPELINE_STAGES) {
    if (stage.id === stageId) {
      const clamped = Math.max(0, Math.min(1, withinStageFraction));
      return Math.min(100, Math.round(completedWeight + stage.weight * clamped));
    }
    completedWeight += stage.weight;
  }
  return 100;
}

export class JobManager {
  private readonly jobs = new Map<string, VideoJob>();
  private readonly emitter = new EventEmitter();
  private readonly logger: Logger;

  constructor(private readonly deps: JobManagerDependencies) {
    this.logger = deps.logger ?? defaultLogger;
    this.emitter.setMaxListeners(100);
  }

  getJob(id: string): VideoJob | undefined {
    const job = this.jobs.get(id);
    return job ? structuredClone(job) : undefined;
  }

  listJobs(): VideoJob[] {
    return Array.from(this.jobs.values())
      .map((j) => structuredClone(j))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  subscribe(jobId: string, listener: (job: VideoJob) => void): () => void {
    const eventName = `job:${jobId}`;
    this.emitter.on(eventName, listener);
    return () => this.emitter.off(eventName, listener);
  }

  private emit(job: VideoJob): void {
    job.updatedAt = new Date().toISOString();
    this.emitter.emit(`job:${job.id}`, structuredClone(job));
  }

  private setStage(
    job: VideoJob,
    stageId: PipelineStageId,
    withinStageFraction: number,
    detail?: string
  ): void {
    let seenTarget = false;
    job.currentStage = stageId;
    job.stages = job.stages.map((s) => {
      if (s.id === stageId) {
        seenTarget = true;
        return { ...s, status: 'active', detail };
      }
      if (!seenTarget) {
        return { ...s, status: 'completed' };
      }
      return { ...s, status: 'pending' };
    });
    job.progress = computeProgress(stageId, withinStageFraction);
    this.emit(job);
  }

  startJob(input: CreateJobInput, baseUrl: string): VideoJob {
    // Validate synchronously so invalid requests fail immediately with HTTP 400
    const plugin = this.deps.videoTypes.getOrThrow(input.videoType);
    const parsedPayload = plugin.payloadSchema.parse(input.payload);
    const settings = videoSettingsSchema.parse(input.settings ?? {});

    const ttsProvider = this.deps.ttsProviders.getOrThrow(settings.ttsProviderId);
    if (!ttsProvider.hasVoice(settings.ttsVoiceId)) {
      throw new Error(
        `Voice "${settings.ttsVoiceId}" is not supported by provider "${ttsProvider.id}".`
      );
    }

    const rendererId = settings.rendererId ?? VIDEO_DEFAULTS.DEFAULT_RENDERER_ID;
    const renderer = this.deps.renderers.getOrThrow(rendererId);

    const background = this.deps.assets.getBackground(settings.backgroundId, baseUrl);
    if (!background) {
      throw new Error(formatTemplate(COPY.errors.unknownAsset, { id: settings.backgroundId }));
    }

    const backgroundAudio = this.deps.assets.getAudioTrack(settings.audioId, baseUrl);
    if (!backgroundAudio) {
      throw new Error(formatTemplate(COPY.errors.unknownAsset, { id: settings.audioId }));
    }

    const now = new Date().toISOString();
    const job: VideoJob = {
      id: uuidv4(),
      videoType: plugin.id,
      status: 'queued',
      progress: 0,
      currentStage: 'validating',
      stages: createInitialStages(),
      createdAt: now,
      updatedAt: now,
    };

    this.jobs.set(job.id, job);
    this.logger.info('JobManager', 'Job queued', {
      jobId: job.id,
      videoType: plugin.id,
      ttsProviderId: ttsProvider.id,
      ttsVoiceId: settings.ttsVoiceId,
      rendererId: renderer.id,
      countdownSeconds: settings.countdownSeconds,
    });

    // Run pipeline asynchronously
    void this.runPipeline({
      job,
      plugin,
      parsedPayload,
      settings,
      ttsProviderId: ttsProvider.id,
      rendererId: renderer.id,
      baseUrl,
    });

    return structuredClone(job);
  }

  private async runPipeline(ctx: {
    job: VideoJob;
    plugin: ReturnType<VideoTypeRegistry['getOrThrow']>;
    parsedPayload: unknown;
    settings: VideoSettings;
    ttsProviderId: string;
    rendererId: string;
    baseUrl: string;
  }): Promise<void> {
    const { job, plugin, parsedPayload, settings, baseUrl } = ctx;
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const pipelineStart = Date.now();
    let lastLoggedRenderBucket = -1;

    try {
      job.status = 'processing';
      this.logger.info('JobManager', 'Stage 1/6: Validating payload and assets', { jobId: job.id });
      this.setStage(job, 'validating', 1, 'Validated quiz payload and media assets');

      const plan = plugin.buildPlan(parsedPayload, settings);
      const segments = extractScriptSegments(plan);

      // Stage 2: TTS synthesis
      this.logger.info('JobManager', 'Stage 2/6: Synthesizing TTS clips', {
        jobId: job.id,
        clipCount: segments.length,
        provider: ctx.ttsProviderId,
        voice: settings.ttsVoiceId,
      });
      const ttsProvider = this.deps.ttsProviders.getOrThrow(ctx.ttsProviderId);
      const jobTtsDir = path.join(this.deps.storageRoot, 'tts', job.id);
      await fs.promises.mkdir(jobTtsDir, { recursive: true });

      const ttsClips = new Map<string, TtsClip>();
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        this.setStage(
          job,
          'generating_tts',
          i / Math.max(1, segments.length),
          `Synthesizing clip ${i + 1} of ${segments.length}`
        );
        const fileName = `${seg.id}.wav`;
        const filePath = path.join(jobTtsDir, fileName);
        const synth = await ttsProvider.synthesizeToWav(seg.text, settings.ttsVoiceId, filePath);
        ttsClips.set(seg.id, {
          id: seg.id,
          text: seg.text,
          filePath: synth.filePath,
          publicUrl: `${cleanBase}/media/tts/${job.id}/${fileName}`,
          durationSec: synth.durationSec,
          words: buildWordTimings(seg.text, synth.durationSec),
        });
        this.logger.info('JobManager', `TTS clip ${i + 1}/${segments.length} ready`, {
          jobId: job.id,
          clipId: seg.id,
          durationSec: Number(synth.durationSec.toFixed(2)),
        });
      }
      this.setStage(job, 'generating_tts', 1, `Generated ${segments.length} narration clips`);

      // Stage 3: Build timeline
      this.logger.info('JobManager', 'Stage 3/6: Building scene timeline', { jobId: job.id });
      this.setStage(job, 'building_timeline', 0.5, 'Assembling scenes and synced captions');
      const background = this.deps.assets.getBackground(settings.backgroundId, baseUrl)!;
      const backgroundAudio = this.deps.assets.getAudioTrack(settings.audioId, baseUrl)!;
      const sfx = this.deps.assets.getSfxPack(baseUrl);

      const timeline = buildRenderTimeline({
        plan,
        ttsClips,
        background,
        backgroundAudio,
        sfx,
        countdownSeconds: settings.countdownSeconds,
      });
      this.logger.info('JobManager', 'Timeline ready', {
        jobId: job.id,
        scenes: timeline.scenes.length,
        totalFrames: timeline.totalFrames,
        durationSec: Number((timeline.totalFrames / timeline.fps).toFixed(2)),
      });
      this.setStage(job, 'building_timeline', 1, `${timeline.scenes.length} scenes ready`);

      // Stage 4 & 5: Bundle + Render
      this.logger.info('JobManager', 'Stage 4-5/6: Bundling & rendering 9:16 video', {
        jobId: job.id,
        renderer: ctx.rendererId,
      });
      this.setStage(job, 'bundling_video', 0, 'Preparing video bundle');
      const renderer = this.deps.renderers.getOrThrow(ctx.rendererId);
      const outputDir = path.join(this.deps.storageRoot, 'outputs');
      await fs.promises.mkdir(outputDir, { recursive: true });
      const outputFileName = `${job.id}.mp4`;
      const outputPath = path.join(outputDir, outputFileName);

      await renderer.render(timeline, outputPath, ({ stage, progress }) => {
        if (stage === 'bundling') {
          this.setStage(
            job,
            'bundling_video',
            progress,
            `Bundling composition (${Math.round(progress * 100)}%)`
          );
        } else {
          const pct = Math.round(progress * 100);
          const bucket = Math.floor(pct / 10);
          if (bucket > lastLoggedRenderBucket) {
            lastLoggedRenderBucket = bucket;
            this.logger.info('JobManager', `Rendering progress: ${pct}%`, { jobId: job.id });
          }
          this.setStage(
            job,
            'rendering_video',
            progress,
            `Rendering 9:16 frames (${pct}%)`
          );
        }
      });

      // Stage 6: Finalize
      this.logger.info('JobManager', 'Stage 6/6: Finalizing output & social caption', {
        jobId: job.id,
      });
      this.setStage(job, 'finalizing', 0.5, 'Generating social media description');
      job.outputFilePath = outputPath;
      job.videoUrl = `${cleanBase}/outputs/${outputFileName}`;
      job.downloadUrl = `${cleanBase}/api/jobs/${job.id}/download`;
      job.socialDescription = plugin.buildSocialDescription(parsedPayload);
      job.status = 'completed';
      job.progress = 100;
      job.stages = job.stages.map((s) => ({ ...s, status: 'completed' }));
      const stat = fs.existsSync(outputPath) ? fs.statSync(outputPath) : undefined;
      this.logger.info('JobManager', 'Job completed', {
        jobId: job.id,
        elapsedMs: Date.now() - pipelineStart,
        sizeBytes: stat?.size ?? 0,
        downloadUrl: job.downloadUrl,
      });
      this.emit(job);
    } catch (err) {
      job.status = 'failed';
      job.error = err instanceof Error ? err.message : String(err);
      job.stages = job.stages.map((s) =>
        s.id === job.currentStage ? { ...s, status: 'failed', detail: job.error } : s
      );
      this.logger.error('JobManager', 'Job failed', {
        jobId: job.id,
        stage: job.currentStage,
        elapsedMs: Date.now() - pipelineStart,
        error: job.error,
        stack: err instanceof Error ? err.stack : undefined,
      });
      this.emit(job);
    }
  }
}
