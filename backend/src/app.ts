import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import express, { Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { COPY, formatTemplate } from './config/copy';
import { VIDEO_DEFAULTS } from './config/defaults';
import { SERVER_DEFAULTS } from './config/server';
import { RendererRegistry } from './plugins/renderers';
import { TtsRegistry } from './plugins/tts';
import { VideoTypeRegistry } from './plugins/video-types';
import { JobManager } from './services/jobManager';
import { AssetProvider } from './types/plugins';
import { defaultLogger, Logger } from './utils/logger';

export interface AppDependencies {
  videoTypes: VideoTypeRegistry;
  ttsProviders: TtsRegistry;
  renderers: RendererRegistry;
  assets: AssetProvider;
  jobManager: JobManager;
  storageRoot: string;
  logger?: Logger;
}

function getBaseUrl(req: Request): string {
  const protocol = req.protocol || 'http';
  const host = req.get('host') || `localhost:${SERVER_DEFAULTS.PORT}`;
  return `${protocol}://${host}`;
}

export function createApp(deps: AppDependencies) {
  const logger = deps.logger ?? defaultLogger;
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  // Complete HTTP request/response logging
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
      logger.log(level, 'HTTP', `${req.method} ${req.originalUrl}`, {
        status: res.statusCode,
        elapsedMs: Date.now() - start,
      });
    });
    next();
  });

  const uploadsDir = path.join(deps.storageRoot, 'uploads');
  const outputsDir = path.join(deps.storageRoot, 'outputs');
  const ttsPreviewDir = path.join(deps.storageRoot, 'tts-previews');

  // Static serving for generated media, TTS audio, uploads, and rendered MP4 previews
  app.use('/media', express.static(deps.storageRoot));
  app.use('/outputs', express.static(outputsDir));

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => {
        fs.mkdirSync(uploadsDir, { recursive: true });
        cb(null, uploadsDir);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || '';
        const safeBase = path
          .basename(file.originalname, ext)
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .slice(0, 40);
        cb(null, `${Date.now()}-${safeBase}${ext}`);
      },
    }),
    limits: { fileSize: SERVER_DEFAULTS.MAX_UPLOAD_SIZE_BYTES },
  });

  // Health & Logs
  app.get('/api/logs', (req: Request, res: Response) => {
    const limit = Math.min(500, Math.max(1, Number(req.query.limit ?? 200)));
    res.json({ logs: logger.getRecent(limit) });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      videoTypes: deps.videoTypes.listIds(),
      ttsProviders: deps.ttsProviders.listIds(),
      renderers: deps.renderers.listIds(),
      defaults: {
        countdownSeconds: VIDEO_DEFAULTS.COUNTDOWN_SECONDS,
        backgroundId: VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID,
        audioId: VIDEO_DEFAULTS.DEFAULT_AUDIO_ID,
        ttsProviderId: VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID,
        ttsVoiceId: VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID,
        rendererId: VIDEO_DEFAULTS.DEFAULT_RENDERER_ID,
      },
    });
  });

  // Pluggable Video Types
  app.get('/api/video-types', (_req: Request, res: Response) => {
    res.json({
      videoTypes: deps.videoTypes.list().map((plugin) => plugin.metadata),
    });
  });

  // Assets (Backgrounds & Audio)
  app.get('/api/assets/backgrounds', (req: Request, res: Response) => {
    res.json({
      backgrounds: deps.assets.listBackgrounds(getBaseUrl(req)),
    });
  });

  app.get('/api/assets/audio', (req: Request, res: Response) => {
    res.json({
      audioTracks: deps.assets.listAudioTracks(getBaseUrl(req)),
    });
  });

  app.post('/api/assets/upload', upload.single('file'), (req: Request, res: Response) => {
    const kind = String(req.query.kind ?? req.body?.kind ?? '').toLowerCase();
    if (!req.file) {
      res.status(400).json({ error: COPY.errors.missingUploadFile });
      return;
    }

    const baseUrl = getBaseUrl(req);
    if (kind === 'background') {
      const asset = deps.assets.registerUploadedBackground(
        {
          originalName: req.file.originalname,
          filePath: req.file.path,
          mimeType: req.file.mimetype,
        },
        baseUrl
      );
      res.status(201).json({ asset });
      return;
    }

    if (kind === 'audio') {
      const asset = deps.assets.registerUploadedAudio(
        {
          originalName: req.file.originalname,
          filePath: req.file.path,
        },
        baseUrl
      );
      res.status(201).json({ asset });
      return;
    }

    res.status(400).json({
      error: formatTemplate(COPY.errors.unsupportedUploadType, { kind }),
    });
  });

  // Pluggable TTS Providers & Voice Preview
  app.get('/api/tts/providers', (_req: Request, res: Response) => {
    res.json({
      providers: deps.ttsProviders.list().map((p) => ({
        id: p.id,
        displayName: p.displayName,
        voices: p.listVoices(),
      })),
    });
  });

  app.get('/api/tts/voices', (req: Request, res: Response) => {
    const providerId = req.query.providerId ? String(req.query.providerId) : undefined;
    if (providerId) {
      const provider = deps.ttsProviders.get(providerId);
      if (!provider) {
        res.status(404).json({
          error: formatTemplate(COPY.errors.unknownTtsProvider, { id: providerId }),
        });
        return;
      }
      res.json({ voices: provider.listVoices() });
      return;
    }

    const voices = deps.ttsProviders.list().flatMap((p) => p.listVoices());
    res.json({ voices });
  });

  app.post('/api/tts/preview', async (req: Request, res: Response) => {
    try {
      const providerId = String(req.body?.providerId ?? VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID);
      const voiceId = String(req.body?.voiceId ?? VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID);
      const text = String(req.body?.text ?? COPY.tts.voicePreviewSample).trim();

      const provider = deps.ttsProviders.getOrThrow(providerId);
      const hash = crypto
        .createHash('sha1')
        .update(`${providerId}:${voiceId}:${VIDEO_DEFAULTS.TTS_SPEED}:${text}`)
        .digest('hex')
        .slice(0, 16);
      const fileName = `${providerId}-${voiceId}-${hash}.wav`;
      const filePath = path.join(ttsPreviewDir, fileName);

      let durationSec: number;
      if (fs.existsSync(filePath)) {
        const { getWavDurationSeconds } = await import('./utils/wav');
        durationSec = await getWavDurationSeconds(filePath);
      } else {
        const result = await provider.synthesizeToWav(text, voiceId, filePath);
        durationSec = result.durationSec;
      }

      const cleanBase = getBaseUrl(req).replace(/\/+$/, '');
      res.json({
        providerId,
        voiceId,
        text,
        durationSec,
        previewUrl: `${cleanBase}/media/tts-previews/${fileName}`,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Video Generation Jobs
  const handleCreateJob = (req: Request, res: Response, forcedVideoType?: string) => {
    try {
      const body = req.body ?? {};
      const videoType = forcedVideoType ?? body.videoType;
      const payload = forcedVideoType ? (body.payload ?? body) : body.payload;
      const settings = body.settings;
      const job = deps.jobManager.startJob({ videoType, payload, settings }, getBaseUrl(req));
      res.status(202).json({ job });
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: COPY.errors.invalidPayload,
          issues: err.issues,
        });
        return;
      }
      res.status(400).json({
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  app.post('/api/jobs', (req: Request, res: Response) => handleCreateJob(req, res));
  app.post('/api/jobs/:videoType', (req: Request, res: Response) =>
    handleCreateJob(req, res, String(req.params.videoType))
  );

  const sendJobDownload = (res: Response, job: ReturnType<JobManager['getJob']>, refId: string) => {
    if (!job) {
      res.status(404).json({ error: formatTemplate(COPY.errors.jobNotFound, { id: refId }) });
      return;
    }

    if (job.status !== 'completed' || !job.outputFilePath || !fs.existsSync(job.outputFilePath)) {
      res.status(409).json({
        error: formatTemplate(COPY.errors.jobNotReady, { id: job.id, status: job.status }),
      });
      return;
    }

    const fileName = `triverse-${job.videoType}-${job.id.slice(0, 8)}.mp4`;
    res.download(job.outputFilePath, fileName);
  };

  app.get('/api/jobs', (_req: Request, res: Response) => {
    res.json({ jobs: deps.jobManager.listJobs() });
  });

  app.get('/api/jobs/latest', (_req: Request, res: Response) => {
    const latest = deps.jobManager.listJobs()[0];
    if (!latest) {
      res.status(404).json({ error: formatTemplate(COPY.errors.jobNotFound, { id: 'latest' }) });
      return;
    }
    res.json({ job: latest });
  });

  app.get('/api/jobs/latest/download', (_req: Request, res: Response) => {
    const latest = deps.jobManager.listJobs()[0];
    sendJobDownload(res, latest, 'latest');
  });

  app.get('/api/jobs/:id', (req: Request, res: Response) => {
    const id = String(req.params.id);
    const job = deps.jobManager.getJob(id);
    if (!job) {
      res.status(404).json({ error: formatTemplate(COPY.errors.jobNotFound, { id }) });
      return;
    }
    res.json({ job });
  });

  // Server-Sent Events stream for real-time pipeline updates
  app.get('/api/jobs/:id/events', (req: Request, res: Response) => {
    const id = String(req.params.id);
    const job = deps.jobManager.getJob(id);
    if (!job) {
      res.status(404).json({ error: formatTemplate(COPY.errors.jobNotFound, { id }) });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendEvent = (currentJob: typeof job) => {
      res.write(`data: ${JSON.stringify(currentJob)}\n\n`);
      if (currentJob.status === 'completed' || currentJob.status === 'failed') {
        res.end();
      }
    };

    sendEvent(job);
    if (job.status === 'completed' || job.status === 'failed') {
      return;
    }

    const unsubscribe = deps.jobManager.subscribe(id, sendEvent);
    req.on('close', () => {
      unsubscribe();
    });
  });

  // Dedicated Video Download Endpoint
  app.get('/api/jobs/:id/download', (req: Request, res: Response) => {
    const id = String(req.params.id);
    const job = deps.jobManager.getJob(id);
    sendJobDownload(res, job, id);
  });

  return app;
}
