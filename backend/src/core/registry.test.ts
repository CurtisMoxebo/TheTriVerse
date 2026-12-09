import { describe, expect, it } from 'vitest';
import { PluginRegistry } from './registry';

describe('PluginRegistry', () => {
  it('registers, retrieves, lists, and unregisters plugins cleanly', () => {
    const registry = new PluginRegistry<{ id: string; label: string }>('Missing "{{id}}"');
    registry.register({ id: 'alpha', label: 'Alpha' }).register({ id: 'beta', label: 'Beta' });

    expect(registry.has('alpha')).toBe(true);
    expect(registry.get('alpha')?.label).toBe('Alpha');
    expect(registry.listIds()).toEqual(['alpha', 'beta']);
    expect(registry.list()).toHaveLength(2);

    expect(registry.unregister('alpha')).toBe(true);
    expect(registry.has('alpha')).toBe(false);
    expect(registry.unregister('alpha')).toBe(false);
  });

  it('throws formatted error from getOrThrow when plugin is not registered', () => {
    const registry = new PluginRegistry<{ id: string }>('Unknown item "{{id}}".');
    expect(() => registry.getOrThrow('nope')).toThrow('Unknown item "nope".');
  });
});
