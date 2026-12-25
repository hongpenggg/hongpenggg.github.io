import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useTheme } from '../../src/lib/theme';
import { installMatchMedia } from './media';

const DARK = '(prefers-color-scheme: dark)';
const root = document.documentElement;

describe('theme', () => {
  it('follows the system when nothing has been chosen', () => {
    const setMedia = installMatchMedia([DARK]);
    const { result } = renderHook(() => useTheme());
    expect(result.current[0]).toBe('dark');
    expect(root.dataset.theme).toBe('dark');

    act(() => setMedia(DARK, false));
    expect(result.current[0]).toBe('light');
    expect(root.dataset.theme).toBe('light');
  });

  it('prefers a stored choice over the system', () => {
    installMatchMedia([DARK]);
    localStorage.setItem('theme', 'light');
    const { result } = renderHook(() => useTheme());
    expect(result.current[0]).toBe('light');
  });

  it('ignores a stored value that is not a theme', () => {
    installMatchMedia([DARK]);
    localStorage.setItem('theme', 'purple');
    const { result } = renderHook(() => useTheme());
    expect(result.current[0]).toBe('dark');
  });

  it('keeps a toggled choice, even when the system changes', () => {
    const setMedia = installMatchMedia();
    const { result } = renderHook(() => useTheme());
    act(() => result.current[1]());
    expect(result.current[0]).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    act(() => {
      setMedia(DARK, true);
      setMedia(DARK, false);
    });
    expect(result.current[0]).toBe('dark');
  });

  it('still toggles when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useTheme());
    act(() => result.current[1]());
    expect(root.dataset.theme).toBe('dark');
  });
});
