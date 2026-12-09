import { COPY } from '../../config/copy';
import { PluginRegistry } from '../../core/registry';
import { VideoRenderer } from '../../types/plugins';
import { MockVideoRenderer } from './mock.renderer';
import { RemotionVideoRenderer } from './remotion.renderer';

export type RendererRegistry = PluginRegistry<VideoRenderer>;

export function createDefaultRendererRegistry(
  renderers: VideoRenderer[] = [new RemotionVideoRenderer(), new MockVideoRenderer()]
): RendererRegistry {
  const registry = new PluginRegistry<VideoRenderer>(COPY.errors.unknownRenderer);
  for (const renderer of renderers) {
    registry.register(renderer);
  }
  return registry;
}

export { RemotionVideoRenderer, MockVideoRenderer };
