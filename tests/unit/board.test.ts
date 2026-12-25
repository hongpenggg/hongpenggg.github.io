import { describe, expect, it } from 'vitest';
import { byPosition, heroLayout, stageLayout, type Layout } from '../../src/board/layout';
import { clamp, hash, parseHex, scrollProgress, springStep, staggered } from '../../src/board/math';

const TILT = 0.6;
// The pin budgets the board uses on narrow and wide screens, with typical slot sizes.
const CASES = [
  { n: 2600, hero: [390, 420], stage: [358, 300] },
  { n: 5400, hero: [1440, 560], stage: [560, 560] },
  { n: 5400, hero: [1920, 700], stage: [700, 640] },
] as const;

const visible = (l: Layout) => Array.from(l.scale.keys()).filter((i) => l.scale[i]! > 0);

function expectComplete(layout: Layout, n: number) {
  expect(layout.x).toHaveLength(n);
  expect(layout.y).toHaveLength(n);
  expect(layout.scale).toHaveLength(n);
  expect([...layout.x, ...layout.y, ...layout.scale].every(Number.isFinite)).toBe(true);
  expect(layout.spacing).toBeGreaterThan(0);
  for (const index of [...layout.near, ...layout.cast]) {
    expect(index >= -1 && index < n).toBe(true);
  }
  // Most pins should be on show; the rest hide beneath them.
  expect(visible(layout).length).toBeGreaterThan(n * 0.85);
}

describe('layouts', () => {
  it.each(CASES)('hero uses exactly $n pins at $hero', ({ n, hero: [w, h] }) => {
    expectComplete(heroLayout(n, w, h, TILT), n);
  });

  it.each(CASES)('stage keeps all $n pins inside the disc at $stage', ({ n, stage: [w, h] }) => {
    const layout = stageLayout(n, w, h, TILT);
    expectComplete(layout, n);
    const radius = Math.min(w, h) / 2;
    const reach = Math.max(...layout.x.map((x, i) => Math.hypot(x, layout.y[i]!)));
    expect(reach).toBeLessThanOrEqual(radius);
  });

  it('survives an empty slot', () => {
    expect(heroLayout(0, 0, 0, TILT).x).toHaveLength(0);
    expect(stageLayout(100, 0, 0, TILT).x).toHaveLength(100);
  });

  it('matches pins between layouts as a permutation, ordered left to right', () => {
    const x = Array.from({ length: 500 }, (_, i) => Math.round(hash(i) * 20));
    const y = Array.from({ length: 500 }, (_, i) => Math.round(hash(i + 500) * 20));
    const order = byPosition(x, y);

    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 500 }, (_, i) => i));
    for (let i = 1; i < order.length; i++) {
      const [a, b] = [order[i - 1]!, order[i]!];
      expect(x[a]! - x[b]! || y[a]! - y[b]!).toBeLessThanOrEqual(0);
    }
  });
});

describe('motion maths', () => {
  it.each([1 / 30, 1 / 60, 1 / 144])('the spring settles on its target at dt %f', (dt) => {
    const pos = new Float32Array(1);
    const vel = new Float32Array(1);
    let peak = 0;
    for (let t = 0; t < 2; t += dt) {
      springStep(pos, vel, 0, 1, dt);
      peak = Math.max(peak, pos[0]!);
    }
    expect(pos[0]).toBeCloseTo(1, 3);
    expect(vel[0]).toBeCloseTo(0, 2);
    expect(peak).toBeLessThan(1.15);
  });

  it('scroll progress runs from 0 to 1 and never leaves that range', () => {
    expect(scrollProgress(2000, 800, 100)).toBe(0);
    expect(scrollProgress(800, 800, 100)).toBe(0);
    expect(scrollProgress(450, 800, 100)).toBeCloseTo(0.5);
    expect(scrollProgress(100, 800, 100)).toBe(1);
    expect(scrollProgress(-500, 800, 100)).toBe(1);
    // A stage that starts where it rests has nowhere to travel.
    expect(scrollProgress(101, 100, 100)).toBe(0);
    expect(scrollProgress(100, 100, 100)).toBe(1);
  });

  it('every pin starts and finishes its flight, whatever its delay', () => {
    for (const delay of [0, 0.5, 1]) {
      expect(staggered(0, delay, 0.38)).toBe(0);
      expect(staggered(1, delay, 0.38)).toBe(1);
    }
    expect(staggered(0.3, 0, 0.38)).toBeGreaterThan(staggered(0.3, 1, 0.38));
  });

  it('clamps and parses colours', () => {
    expect([clamp(-1), clamp(0.4), clamp(2)]).toEqual([0, 0.4, 1]);
    expect(parseHex('#ff8000')).toEqual([1, 128 / 255, 0]);
    expect(parseHex('#f00')).toEqual([1, 0, 0]);
    expect(parseHex('nonsense')).toEqual([0, 0, 0]);
  });
});
