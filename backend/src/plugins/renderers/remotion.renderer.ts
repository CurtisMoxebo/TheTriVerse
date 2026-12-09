import fs from 'fs';
import path from 'path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { TRIVIA_COMPOSITION_ID } from '../../remotion/Root';
import { RenderProgress, VideoRenderer } from '../../types/plugins';
import { RenderTimeline } from '../../types/video';
import { defaultLogger, Logger } from '../../utils/logger';

function resolveDefaultEntryPoint(): string {
  const tsEntry = path.resolve(__dirname, '../../remotion/index.ts');
  if (fs.existsSync(tsEntry)) {
    return tsEntry;
  }
  return path.resolve(__dirname, '../../remotion/index.js');
}

export class RemotionVideoRenderer implements VideoRenderer {
  readonly id = 'remotion';
  readonly displayName = 'Remotion 9:16 Video Renderer';
  private serveUrlPromise: Promise<string> | null = null;

  constructor(
    private readonly entryPoint: string = resolveDefaultEntryPoint(),
    private readonly logger: Logger = defaultLogger
  ) {}

  private async getServeUrl(onProgress?: (progress: RenderProgress) => void): Promise<string> {
    if (!this.serveUrlPromise) {
      const start = Date.now();
      this.logger.info('Renderer:Remotion', 'Bundling Remotion composition', {
        entryPoint: this.entryPoint,
      });
      this.serveUrlPromise = bundle({
        entryPoint: this.entryPoint,
        onProgress: (p) => {
          onProgress?.({ stage: 'bundling', progress: p / 100 });
        },
      })
        .then((serveUrl) => {
          this.logger.info('Renderer:Remotion', 'Composition bundle ready', {
            elapsedMs: Date.now() - start,
          });
          return serveUrl;
        })
        .catch((err) => {
          this.logger.error('Renderer:Remotion', 'Bundling failed', {
            error: err instanceof Error ? err.message : String(err),
          });
          this.serveUrlPromise = null;
          throw err;
        });
    } else {
      this.logger.debug('Renderer:Remotion', 'Reusing cached Remotion bundle');
      onProgress?.({ stage: 'bundling', progress: 1 });
    }
    return this.serveUrlPromise;
  }

  async render(
    timeline: RenderTimeline,
    outputPath: string,
    onProgress?: (progress: RenderProgress) => void
  ): Promise<{ outputPath: string }> {
    const start = Date.now();
    await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });

    const serveUrl = await this.getServeUrl(onProgress);
    const inputProps = { timeline };

    this.logger.info('Renderer:Remotion', 'Selecting composition metadata', {
      totalFrames: timeline.totalFrames,
      fps: timeline.fps,
      resolution: `${timeline.width}x${timeline.height}`,
    });
    const composition = await selectComposition({
      serveUrl,
      id: TRIVIA_COMPOSITION_ID,
      inputProps,
    });

    this.logger.info('Renderer:Remotion', 'Starting H.264 render', { outputPath });
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      outputLocation: outputPath,
      inputProps,
      onProgress: ({ progress }) => {
        onProgress?.({ stage: 'rendering', progress });
      },
    });

    this.logger.info('Renderer:Remotion', 'Render finished', {
      outputPath,
      elapsedMs: Date.now() - start,
    });
    return { outputPath };
  }
}
