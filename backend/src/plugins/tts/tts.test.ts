import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SAMPLE_RATE, generateToneSamples } from '../../utils/wav';
import { createDefaultTtsRegistry, KokoroTtsProvider, MockTtsProvider } from './index';

describe('pluggable TTS providers', () => {
  it('synthesizes audio via KokoroTtsProvider using injected loader and caches model instance', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-tts-'));
    const generate = vi.fn().mockResolvedValue({
      audio: generateToneSamples({ durationSec: 1.2, frequencies: [300], sampleRate: DEFAULT_SAMPLE_RATE }),
      sampling_rate: DEFAULT_SAMPLE_RATE,
    });
    const loader = vi.fn().mockResolvedValue({ generate });

    const provider = new KokoroTtsProvider(loader);
    const out1 = path.join(tempDir, 'one.wav');
    const out2 = path.join(tempDir, 'two.wav');

    const res1 = await provider.synthesizeToWav('Hello world', 'af_heart', out1);
    const res2 = await provider.synthesizeToWav('Second line', 'am_adam', out2);

    expect(loader).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate).toHaveBeenNthCalledWith(1, 'Hello world', { voice: 'af_heart', speed: 1.2 });
    expect(generate).toHaveBeenNthCalledWith(2, 'Second line', { voice: 'am_adam', speed: 1.2 });
    expect(res1.durationSec).toBeCloseTo(1.2, 2);
    expect(res2.durationSec).toBeCloseTo(1.2, 2);
    expect(fs.existsSync(out1)).toBe(true);

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });

  it('rejects unknown voice IDs', async () => {
    const provider = new KokoroTtsProvider(async () => ({
      generate: async () => ({}),
    }));
    await expect(provider.synthesizeToWav('Hi', 'invalid_voice', 'unused.wav')).rejects.toThrow(
      'Voice "invalid_voice"'
    );
  });

  it('synthesizes deterministic WAV files with MockTtsProvider and supports registry swapping', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-mock-tts-'));
    const registry = createDefaultTtsRegistry([new MockTtsProvider()]);

    expect(registry.listIds()).toEqual(['mock']);
    const provider = registry.getOrThrow('mock');
    const outPath = path.join(tempDir, 'sample.wav');
    const res = await provider.synthesizeToWav('One two three four five', 'mock_default', outPath);

    expect(res.durationSec).toBeGreaterThan(1.0);
    expect(fs.existsSync(outPath)).toBe(true);

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });
});
