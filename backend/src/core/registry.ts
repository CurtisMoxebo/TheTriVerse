import { formatTemplate } from '../config/copy';

export interface Identifiable {
  readonly id: string;
}

export class PluginRegistry<T extends Identifiable> {
  private readonly items = new Map<string, T>();

  constructor(private readonly notFoundTemplate: string) {}

  register(plugin: T): this {
    this.items.set(plugin.id, plugin);
    return this;
  }

  unregister(id: string): boolean {
    return this.items.delete(id);
  }

  has(id: string): boolean {
    return this.items.has(id);
  }

  get(id: string): T | undefined {
    return this.items.get(id);
  }

  getOrThrow(id: string): T {
    const found = this.items.get(id);
    if (!found) {
      throw new Error(formatTemplate(this.notFoundTemplate, { id }));
    }
    return found;
  }

  list(): T[] {
    return Array.from(this.items.values());
  }

  listIds(): string[] {
    return Array.from(this.items.keys());
  }
}
