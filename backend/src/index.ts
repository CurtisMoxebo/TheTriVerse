import { createApp } from './app';
import { SERVER_DEFAULTS } from './config/defaults';
import { LocalAssetProvider } from './plugins/assets/local-asset.provider';
import { createDefaultRendererRegistry } from './plugins/renderers';
import { createDefaultTtsRegistry } from './plugins/tts';
import { createDefaultVideoTypeRegistry } from './plugins/video-types';
import { JobManager } from './services/jobManager';
import { defaultLogger } from './utils/logger';

async function bootstrap() {
  const storageRoot = SERVER_DEFAULTS.STORAGE_ROOT;
  defaultLogger.info('Server', 'Initializing default assets', { storageRoot });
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
    logger: defaultLogger,
  });

  const app = createApp({
    videoTypes,
    ttsProviders,
    renderers,
    assets,
    jobManager,
    storageRoot,
    logger: defaultLogger,
  });

  app.listen(SERVER_DEFAULTS.PORT, SERVER_DEFAULTS.HOST, () => {
    defaultLogger.info('Server', `Listening on http://localhost:${SERVER_DEFAULTS.PORT}`, {
      videoTypes: videoTypes.listIds(),
      ttsProviders: ttsProviders.listIds(),
      renderers: renderers.listIds(),
      logFile: 'backend/storage/logs/backend.log',
    });
  });
}

bootstrap().catch((err) => {
  defaultLogger.error('Server', 'Fatal startup error', {
    error: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  });
  process.exit(1);
});
