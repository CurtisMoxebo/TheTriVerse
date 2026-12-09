import fs from 'fs';
import path from 'path';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  scope: string;
  message: string;
  meta?: Record<string, unknown>;
}

export interface LoggerOptions {
  logFilePath?: string;
  silent?: boolean;
  maxBufferSize?: number;
}

export class Logger {
  private readonly buffer: LogEntry[] = [];
  private readonly maxBufferSize: number;
  private readonly silent: boolean;
  private readonly logFilePath?: string;

  constructor(options: LoggerOptions = {}) {
    this.logFilePath = options.logFilePath;
    this.silent = options.silent ?? Boolean(process.env.VITEST);
    this.maxBufferSize = options.maxBufferSize ?? 500;

    if (this.logFilePath) {
      fs.mkdirSync(path.dirname(this.logFilePath), { recursive: true });
    }
  }

  log(level: LogLevel, scope: string, message: string, meta?: Record<string, unknown>): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      scope,
      message,
      ...(meta && Object.keys(meta).length > 0 ? { meta } : {}),
    };

    this.buffer.push(entry);
    if (this.buffer.length > this.maxBufferSize) {
      this.buffer.shift();
    }

    const line = this.formatLine(entry);

    if (this.logFilePath) {
      try {
        fs.appendFileSync(this.logFilePath, `${line}\n`, 'utf8');
      } catch {
        // Avoid crashing requests if disk log write fails
      }
    }

    if (!this.silent) {
      if (level === 'error') {
        console.error(line);
      } else if (level === 'warn') {
        console.warn(line);
      } else {
        console.log(line);
      }
    }

    return entry;
  }

  formatLine(entry: LogEntry): string {
    const metaStr = entry.meta ? ` ${JSON.stringify(entry.meta)}` : '';
    return `[${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.scope}] ${entry.message}${metaStr}`;
  }

  debug(scope: string, message: string, meta?: Record<string, unknown>): LogEntry {
    return this.log('debug', scope, message, meta);
  }

  info(scope: string, message: string, meta?: Record<string, unknown>): LogEntry {
    return this.log('info', scope, message, meta);
  }

  warn(scope: string, message: string, meta?: Record<string, unknown>): LogEntry {
    return this.log('warn', scope, message, meta);
  }

  error(scope: string, message: string, meta?: Record<string, unknown>): LogEntry {
    return this.log('error', scope, message, meta);
  }

  getRecent(limit = 200): LogEntry[] {
    return this.buffer.slice(-Math.max(1, limit));
  }
}

export const defaultLogger = new Logger({
  logFilePath: process.env.VITEST
    ? undefined
    : path.resolve(process.cwd(), 'storage', 'logs', 'backend.log'),
});
