import fs from 'fs';
import path from 'path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { TRIVIA_COMPOSITION_ID } from '../../remotion/Root';
import { RenderProgress, VideoRenderer } from '../../types/plugins';
import { RenderTimeline } from '../../types/video';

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

  constructor(private readonly entryPoint: string = resolveDefaultEntryPoint()) {}

  private async getServeUrl(onProgress?: (progress: RenderProgress) => void): Promise<string> {
    if (!this.serveUrlPromise) {
      this.serveUrlPromise = bundle({
        entryPoint: this.entryPoint,
        onProgress: (p) => {
          onProgress?.({ stage: 'bundling', progress: p / 100 });
        },
      }).catch((err) => {
        this.serveUrlPromise = null;
        throw err;
      });
    } else {
      onProgress?.({ stage: 'bundling', progress: 1 });
    }
    return this.serveUrlPromise;
  }

  async render(
    timeline: RenderTimeline,
    outputPath: string,
    onProgress?: (progress: RenderProgress) => void
  ): Promise<{ outputPath: string }> {
    await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });

    const serveUrl = await this.getServeUrl(onProgress);
    const inputProps = { timeline };

    const composition = await selectComposition({
      serveUrl,
      id: TRIVIA_COMPOSITION_ID,
      inputProps,
    });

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

    return { outputPath };
  }
}
