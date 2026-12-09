import path from 'path';

export const SERVER_DEFAULTS = {
  PORT: Number(process.env.PORT ?? 4000),
  HOST: process.env.HOST ?? '0.0.0.0',
  STORAGE_ROOT: process.env.STORAGE_ROOT
    ? path.resolve(process.env.STORAGE_ROOT)
    : path.resolve(process.cwd(), 'storage'),
  MAX_UPLOAD_SIZE_BYTES: 100 * 1024 * 1024, // 100 MB
} as const;
