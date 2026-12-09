import fs from 'fs';
import path from 'path';
import { RenderProgress, VideoRenderer } from '../../types/plugins';
import { RenderTimeline } from '../../types/video';

export class MockVideoRenderer implements VideoRenderer {
  readonly id = 'mock';
  readonly displayName = 'Mock Video Renderer (Fast Test)';

  async render(
    timeline: RenderTimeline,
    outputPath: string,
    onProgress?: (progress: RenderProgress) => void
  ): Promise<{ outputPath: string }> {
    onProgress?.({ stage: 'bundling', progress: 1 });
    await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });
    onProgress?.({ stage: 'rendering', progress: 0.5 });

    // Minimal valid MP4 ftyp box header for fast test downloads
    const header = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02,
      0x00, 0x69, 0x73, 0x6f, 0x6d, 0x6d, 0x70, 0x34, 0x31,
    ]);
    const metadata = Buffer.from(
      JSON.stringify({
        videoType: timeline.videoType,
        title: timeline.title,
        totalFrames: timeline.totalFrames,
        width: timeline.width,
        height: timeline.height,
      })
    );
    await fs.promises.writeFile(outputPath, Buffer.concat([header, metadata]));
    onProgress?.({ stage: 'rendering', progress: 1 });
    return { outputPath };
  }
}
