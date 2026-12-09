import { describe, expect, it } from 'vitest';
import { createDefaultVideoTypeRegistry } from './index';

describe('createDefaultVideoTypeRegistry', () => {
  it('registers all 3 built-in video types by default', () => {
    const registry = createDefaultVideoTypeRegistry();
    expect(registry.listIds()).toEqual(['quiz', 'image-guess', 'tiered-quiz']);
  });

  it('supports unplugging a video type cleanly', () => {
    const registry = createDefaultVideoTypeRegistry();
    registry.unregister('image-guess');
    expect(registry.listIds()).toEqual(['quiz', 'tiered-quiz']);
    expect(() => registry.getOrThrow('image-guess')).toThrow('Unknown video type "image-guess".');
  });
});
