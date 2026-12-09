import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import { createDefaultRendererRegistry, MockVideoRenderer } from './index';

describe('pluggable video renderers', () => {
  it('registers default renderers and supports unplugging', () => {
    const registry = createDefaultRendererRegistry();
    expect(registry.listIds()).toEqual(['remotion', 'mock']);
    registry.unregister('remotion');
    expect(registry.listIds()).toEqual(['mock']);
  });

  it('reports bundling and rendering progress and writes output file with MockVideoRenderer', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-render-'));
    const outputPath = path.join(tempDir, 'out.mp4');
    const renderer = new MockVideoRenderer();
    const onProgress = vi.fn();

    await renderer.render(
      {
        fps: VIDEO_DEFAULTS.FPS,
        width: VIDEO_DEFAULTS.WIDTH,
        height: VIDEO_DEFAULTS.HEIGHT,
        totalFrames: 300,
        videoType: 'quiz',
        layoutMode: 'list-card',
        badgeText: 'TRIVIA QUIZ',
        title: 'Test',
        items: [],
        scenes: [],
        background: { id: 'bg', name: 'bg', mediaType: 'gradient', isDefault: true },
        backgroundAudio: { id: 'a', name: 'a', filePath: '', publicUrl: '', isDefault: true },
        sfx: { tickUrl: '', revealUrl: '', ctaUrl: '' },
        countdownSeconds: 5,
      },
      outputPath,
      onProgress
    );

    expect(fs.existsSync(outputPath)).toBe(true);
    expect(onProgress).toHaveBeenCalledWith({ stage: 'bundling', progress: 1 });
    expect(onProgress).toHaveBeenCalledWith({ stage: 'rendering', progress: 1 });

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });
});
