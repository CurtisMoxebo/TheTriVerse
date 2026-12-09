import { COPY } from '../../config/copy';
import { PluginRegistry } from '../../core/registry';
import { TtsProvider } from '../../types/plugins';
import { KokoroTtsProvider } from './kokoro.provider';
import { MockTtsProvider } from './mock.provider';

export type TtsRegistry = PluginRegistry<TtsProvider>;

export function createDefaultTtsRegistry(
  providers: TtsProvider[] = [new KokoroTtsProvider(), new MockTtsProvider()]
): TtsRegistry {
  const registry = new PluginRegistry<TtsProvider>(COPY.errors.unknownTtsProvider);
  for (const provider of providers) {
    registry.register(provider);
  }
  return registry;
}

export { KokoroTtsProvider, MockTtsProvider };
