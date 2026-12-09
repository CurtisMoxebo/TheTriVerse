import { createApp } from './app';
import { SERVER_DEFAULTS } from './config/defaults';
import { LocalAssetProvider } from './plugins/assets/local-asset.provider';
import { createDefaultRendererRegistry } from './plugins/renderers';
import { createDefaultTtsRegistry } from './plugins/tts';
import { createDefaultVideoTypeRegistry } from './plugins/video-types';
import { JobManager } from './services/jobManager';

async function bootstrap() {
  const storageRoot = SERVER_DEFAULTS.STORAGE_ROOT;
  const assets = new LocalAssetProvider(storageRoot);
  await assets.initialize();

  const videoTypes = createDefaultVideoTypeRegistry();
  const ttsProviders = createDefaultTtsRegistry();
  const renderers = createDefaultRendererRegistry();

  const jobManager = new JobManager({
    videoTypes,
    ttsProviders,
    renderers,
    assets,
    storageRoot,
  });

  const app = createApp({
    videoTypes,
    ttsProviders,
    renderers,
    assets,
    jobManager,
    storageRoot,
  });

  app.listen(SERVER_DEFAULTS.PORT, SERVER_DEFAULTS.HOST, () => {
    console.log(
      `[TheTriVerse Backend] Listening on http://localhost:${SERVER_DEFAULTS.PORT}`
    );
    console.log(`  Video Types  : ${videoTypes.listIds().join(', ')}`);
    console.log(`  TTS Providers: ${ttsProviders.listIds().join(', ')}`);
    console.log(`  Renderers    : ${renderers.listIds().join(', ')}`);
  });
}

bootstrap().catch((err) => {
  console.error('[TheTriVerse Backend] Fatal startup error:', err);
  process.exit(1);
});
