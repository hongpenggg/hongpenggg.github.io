import { vi } from 'vitest';

/** jsdom has no matchMedia. This one lets a test choose and change which queries match. */
export function installMatchMedia(initial: string[] = []) {
  const matching = new Set(initial);
  const listeners = new Map<string, Set<() => void>>();

  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    get matches() {
      return matching.has(query);
    },
    addEventListener: (_: string, listener: () => void) => {
      listeners.set(query, (listeners.get(query) ?? new Set()).add(listener));
    },
    removeEventListener: (_: string, listener: () => void) => {
      listeners.get(query)?.delete(listener);
    },
  }));

  return (query: string, matches: boolean) => {
    if (matches) matching.add(query);
    else matching.delete(query);
    listeners.get(query)?.forEach((listener) => listener());
  };
}
