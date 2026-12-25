export const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function smoothstep(edge0: number, edge1: number, v: number): number {
  const t = clamp((v - edge0) / (edge1 - edge0 || 1e-6));
  return t * t * (3 - 2 * t);
}

/** Deterministic 0..1 noise for an integer. */
export function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return s - Math.floor(s);
}

export type Rgb = [number, number, number];

export function parseHex(hex: string): Rgb {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  let h = m?.[1];
  if (!h) return [0, 0, 0];
  if (h.length === 3) h = h.replace(/./g, '$&$&');
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const SPRING_OMEGA = 17;
export const SPRING_ZETA = 0.72;

/** Semi-implicit Euler step of a damped spring held in typed arrays. dt in seconds, at most 1/30. */
export function springStep(
  pos: Float32Array,
  vel: Float32Array,
  i: number,
  target: number,
  dt: number,
): void {
  const x = pos[i] as number;
  const v =
    (vel[i] as number) +
    (SPRING_OMEGA * SPRING_OMEGA * (target - x) -
      2 * SPRING_ZETA * SPRING_OMEGA * (vel[i] as number)) *
      dt;
  vel[i] = v;
  pos[i] = x + v * dt;
}

/**
 * 0 while the stage top is at or below `startTop`, 1 once it reaches `restTop` (or passes above it).
 * All values are viewport y coordinates.
 */
export function scrollProgress(stageTop: number, startTop: number, restTop: number): number {
  if (startTop <= restTop) return stageTop <= restTop ? 1 : 0;
  return smoothstep(0, 1, (startTop - stageTop) / (startTop - restTop));
}

/** Per-pin flight progress: each pin leaves after its own delay (0..1) and all land at t = 1. */
export function staggered(t: number, delay: number, spread: number): number {
  return smoothstep(0, 1, (t - delay * spread) / (1 - spread));
}
