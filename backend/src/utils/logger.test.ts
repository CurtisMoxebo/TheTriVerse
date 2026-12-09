import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { Logger } from './logger';

describe('Logger', () => {
  it('records structured entries in memory, respects buffer limit, and writes to disk', async () => {
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'triverse-log-'));
    const logPath = path.join(tempDir, 'backend.log');
    const logger = new Logger({ logFilePath: logPath, silent: true, maxBufferSize: 3 });

    logger.info('HTTP', 'Request started', { method: 'GET', url: '/api/health' });
    logger.debug('TTS', 'Generating clip', { clipId: 'intro' });
    logger.warn('RENDER', 'Slow frame', { frame: 42 });
    logger.error('JOB', 'Failed', { jobId: '123' });

    const recent = logger.getRecent(10);
    expect(recent).toHaveLength(3);
    expect(recent[0].scope).toBe('TTS');
    expect(recent[2].level).toBe('error');

    const fileContent = await fs.promises.readFile(logPath, 'utf8');
    expect(fileContent).toContain('[INFO] [HTTP] Request started');
    expect(fileContent).toContain('[ERROR] [JOB] Failed');

    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });
});
