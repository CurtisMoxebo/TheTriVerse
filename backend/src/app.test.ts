import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { LocalAssetProvider } from './plugins/assets/local-asset.provider';
import { createDefaultRendererRegistry, MockVideoRenderer } from './plugins/renderers';
import { createDefaultTtsRegistry, MockTtsProvider } from './plugins/tts';
import {
  createDefaultVideoTypeRegistry,
  imageGuessVideoTypePlugin,
  multipleChoiceVideoTypePlugin,
  quizVideoTypePlugin,
  tieredQuizVideoTypePlugin,
} from './plugins/video-types';
import { JobManager } from './services/jobManager';

describe('Express API integration tests', () => {
  let tempDir: string;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-api-'));
    const assets = new LocalAssetProvider(tempDir);
    await assets.initialize();

    const videoTypes = createDefaultVideoTypeRegistry();
    const ttsProviders = createDefaultTtsRegistry([new MockTtsProvider()]);
    const renderers = createDefaultRendererRegistry([new MockVideoRenderer()]);
    const jobManager = new JobManager({
      videoTypes,
      ttsProviders,
      renderers,
      assets,
      storageRoot: tempDir,
    });

    app = createApp({
      videoTypes,
      ttsProviders,
      renderers,
      assets,
      jobManager,
      storageRoot: tempDir,
    });
  });

  afterAll(async () => {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });

  async function pollUntilDone(jobId: string) {
    for (let i = 0; i < 40; i++) {
      const res = await request(app).get(`/api/jobs/${jobId}`);
      if (res.body.job.status === 'completed' || res.body.job.status === 'failed') {
        return res.body.job;
      }
      await new Promise((r) => setTimeout(r, 40));
    }
    throw new Error('Job polling timed out');
  }

  it('lists health, pluggable video types, assets, and TTS voices', async () => {
    const health = await request(app).get('/api/health').expect(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.videoTypes).toEqual([
      'quiz',
      'image-guess',
      'tiered-quiz',
      'multiple-choice',
    ]);

    const types = await request(app).get('/api/video-types').expect(200);
    expect(types.body.videoTypes).toHaveLength(4);

    const bgs = await request(app).get('/api/assets/backgrounds').expect(200);
    expect(bgs.body.backgrounds.length).toBeGreaterThanOrEqual(4);

    const audio = await request(app).get('/api/assets/audio').expect(200);
    expect(audio.body.audioTracks.length).toBeGreaterThanOrEqual(3);

    const voices = await request(app).get('/api/tts/voices').expect(200);
    expect(voices.body.voices).toHaveLength(1);

    const logs = await request(app).get('/api/logs').expect(200);
    expect(Array.isArray(logs.body.logs)).toBe(true);
    expect(logs.body.logs.length).toBeGreaterThan(0);
  });

  it('generates and caches a TTS voice preview', async () => {
    const res = await request(app)
      .post('/api/tts/preview')
      .send({ providerId: 'mock', voiceId: 'mock_default' })
      .expect(200);

    expect(res.body.previewUrl).toContain('/media/tts-previews/');
    expect(res.body.durationSec).toBeGreaterThan(0);
  });

  it('uploads custom background and audio files', async () => {
    const bgRes = await request(app)
      .post('/api/assets/upload?kind=background')
      .attach('file', Buffer.from('fake-png-data'), 'my-bg.png')
      .expect(201);
    expect(bgRes.body.asset.mediaType).toBe('image');

    const audioRes = await request(app)
      .post('/api/assets/upload?kind=audio')
      .attach('file', Buffer.from('fake-wav-data'), 'my-beat.wav')
      .expect(201);
    expect(audioRes.body.asset.id).toContain('audio-upload-');
  });

  it.each([
    ['quiz', quizVideoTypePlugin.metadata.sampleJson],
    ['image-guess', imageGuessVideoTypePlugin.metadata.sampleJson],
    ['tiered-quiz', tieredQuizVideoTypePlugin.metadata.sampleJson],
    ['multiple-choice', multipleChoiceVideoTypePlugin.metadata.sampleJson],
  ])('creates, renders, and downloads a %s video via /api/jobs/:id/download', async (videoType, payload) => {
    const createRes = await request(app)
      .post('/api/jobs')
      .send({
        videoType,
        payload,
        settings: {
          ttsProviderId: 'mock',
          ttsVoiceId: 'mock_default',
          rendererId: 'mock',
          countdownSeconds: 5,
        },
      })
      .expect(202);

    const jobId = createRes.body.job.id as string;
    const finished = await pollUntilDone(jobId);

    expect(finished.status).toBe('completed');
    expect(finished.progress).toBe(100);
    expect(finished.socialDescription.endsWith('#quiz #trivia #viral #fyp')).toBe(true);
    expect(finished.downloadUrl).toContain(`/api/jobs/${jobId}/download`);

    const downloadRes = await request(app).get(`/api/jobs/${jobId}/download`).expect(200);
    expect(downloadRes.headers['content-disposition']).toContain('attachment');
    expect(downloadRes.headers['content-disposition']).toContain(`triverse-${videoType}-`);
    expect(downloadRes.body.length).toBeGreaterThan(20);
  });

  it('supports dynamic per-video-type creation endpoint POST /api/jobs/:videoType', async () => {
    const res = await request(app)
      .post('/api/jobs/quiz')
      .send({
        payload: quizVideoTypePlugin.metadata.sampleJson,
        settings: {
          ttsProviderId: 'mock',
          ttsVoiceId: 'mock_default',
          rendererId: 'mock',
        },
      })
      .expect(202);

    expect(res.body.job.videoType).toBe('quiz');
    const finished = await pollUntilDone(res.body.job.id);
    expect(finished.status).toBe('completed');

    const latestRes = await request(app).get('/api/jobs/latest').expect(200);
    expect(latestRes.body.job.id).toBe(res.body.job.id);

    const latestDownload = await request(app).get('/api/jobs/latest/download').expect(200);
    expect(latestDownload.headers['content-disposition']).toContain('attachment');
  });

  it('returns 400 on invalid payloads and 404 on unknown job IDs', async () => {
    await request(app)
      .post('/api/jobs')
      .send({ videoType: 'quiz', payload: { title: 'Short', questions: [] } })
      .expect(400);

    await request(app).get('/api/jobs/non-existent').expect(404);
    await request(app).get('/api/jobs/non-existent/download').expect(404);
  });
});
