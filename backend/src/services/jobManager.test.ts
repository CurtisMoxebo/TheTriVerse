import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { LocalAssetProvider } from '../plugins/assets/local-asset.provider';
import { createDefaultRendererRegistry, MockVideoRenderer } from '../plugins/renderers';
import { createDefaultTtsRegistry, MockTtsProvider } from '../plugins/tts';
import { createDefaultVideoTypeRegistry, quizVideoTypePlugin } from '../plugins/video-types';
import { VideoJob } from '../types/video';
import { JobManager } from './jobManager';

function waitForCompletion(manager: JobManager, jobId: string): Promise<VideoJob> {
  return new Promise((resolve, reject) => {
    const existing = manager.getJob(jobId);
    if (existing?.status === 'completed' || existing?.status === 'failed') {
      resolve(existing);
      return;
    }
    const unsub = manager.subscribe(jobId, (job) => {
      if (job.status === 'completed' || job.status === 'failed') {
        unsub();
        resolve(job);
      }
    });
    setTimeout(() => {
      unsub();
      reject(new Error('Timed out waiting for job completion'));
    }, 5000);
  });
}

describe('JobManager pipeline', () => {
  it('runs the full pipeline from validation through rendering and produces downloadUrl + socialDescription', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-jobs-'));
    const assets = new LocalAssetProvider(tempDir);
    await assets.initialize();

    const manager = new JobManager({
      videoTypes: createDefaultVideoTypeRegistry(),
      ttsProviders: createDefaultTtsRegistry([new MockTtsProvider()]),
      renderers: createDefaultRendererRegistry([new MockVideoRenderer()]),
      assets,
      storageRoot: tempDir,
    });

    const progressHistory: number[] = [];
    const job = manager.startJob(
      {
        videoType: 'quiz',
        payload: quizVideoTypePlugin.metadata.sampleJson,
        settings: {
          ttsProviderId: 'mock',
          ttsVoiceId: 'mock_default',
          rendererId: 'mock',
          countdownSeconds: 5,
        },
      },
      'http://localhost:4000'
    );

    const unsub = manager.subscribe(job.id, (u) => progressHistory.push(u.progress));
    const finished = await waitForCompletion(manager, job.id);
    unsub();

    expect(finished.status).toBe('completed');
    expect(finished.progress).toBe(100);
    expect(finished.stages.every((s) => s.status === 'completed')).toBe(true);
    expect(finished.videoUrl).toBe(`http://localhost:4000/outputs/${job.id}.mp4`);
    expect(finished.downloadUrl).toBe(`http://localhost:4000/api/jobs/${job.id}/download`);
    expect(finished.socialDescription?.endsWith('#quiz #trivia #viral #fyp')).toBe(true);
    expect(finished.outputFilePath && fs.existsSync(finished.outputFilePath)).toBe(true);
    expect(progressHistory[progressHistory.length - 1]).toBe(100);

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });

  it('rejects unknown video types or invalid payloads synchronously before queueing', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-jobs-err-'));
    const assets = new LocalAssetProvider(tempDir);
    await assets.initialize();

    const manager = new JobManager({
      videoTypes: createDefaultVideoTypeRegistry(),
      ttsProviders: createDefaultTtsRegistry([new MockTtsProvider()]),
      renderers: createDefaultRendererRegistry([new MockVideoRenderer()]),
      assets,
      storageRoot: tempDir,
    });

    expect(() =>
      manager.startJob(
        { videoType: 'does-not-exist', payload: {} },
        'http://localhost:4000'
      )
    ).toThrow('Unknown video type "does-not-exist".');

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });
});
