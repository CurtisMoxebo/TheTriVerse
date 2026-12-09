import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { VIDEO_DEFAULTS } from '../../config/defaults';
import { LocalAssetProvider } from './local-asset.provider';

describe('LocalAssetProvider', () => {
  it('generates default backgrounds, audio tracks, and SFX pack on initialize', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-assets-'));
    const provider = new LocalAssetProvider(tempDir);
    await provider.initialize();

    const baseUrl = 'http://localhost:4000';
    const backgrounds = provider.listBackgrounds(baseUrl);
    const audioTracks = provider.listAudioTracks(baseUrl);
    const sfx = provider.getSfxPack(baseUrl);

    expect(backgrounds.length).toBeGreaterThanOrEqual(4);
    expect(provider.getBackground(VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID, baseUrl)).toBeDefined();
    expect(audioTracks.length).toBeGreaterThanOrEqual(3);
    expect(provider.getAudioTrack(VIDEO_DEFAULTS.DEFAULT_AUDIO_ID, baseUrl)).toBeDefined();
    expect(sfx.tickUrl).toContain('/media/defaults/sfx/tick.wav');
    expect(fs.existsSync(audioTracks[0].filePath)).toBe(true);

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });

  it('persists uploaded backgrounds and audio tracks across provider reloads', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-uploads-'));
    const provider = new LocalAssetProvider(tempDir);
    await provider.initialize();

    const bgFile = path.join(tempDir, 'uploads', 'custom-bg.mp4');
    await fs.promises.writeFile(bgFile, 'fake-mp4');
    const savedBg = provider.registerUploadedBackground(
      { originalName: 'Neon City.mp4', filePath: bgFile, mimeType: 'video/mp4' },
      'http://localhost:4000'
    );

    const audioFile = path.join(tempDir, 'uploads', 'custom-track.wav');
    await fs.promises.writeFile(audioFile, 'fake-wav');
    const savedAudio = provider.registerUploadedAudio(
      { originalName: 'Chill Beat.wav', filePath: audioFile },
      'http://localhost:4000'
    );

    const reloaded = new LocalAssetProvider(tempDir);
    await reloaded.initialize();

    expect(reloaded.getBackground(savedBg.id, 'http://localhost:4000')?.mediaType).toBe('video');
    expect(reloaded.getAudioTrack(savedAudio.id, 'http://localhost:4000')?.name).toBe('Chill Beat');

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });
});
