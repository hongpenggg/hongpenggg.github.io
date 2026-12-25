import { clamp, lerp, smoothstep } from './math';

export interface Layout {
  /** Pin base positions in screen px, relative to the slot centre. */
  x: Float32Array;
  y: Float32Array;
  /** 0 hides the pin; below 1 it is shrunk. */
  scale: Float32Array;
  /** Six neighbour indices per pin, -1 where none. */
  near: Int32Array;
  /** Four pins marching toward the light (up-left), -1 where none. */
  cast: Int32Array;
  /** Horizontal pin pitch in px. */
  spacing: number;
}

interface Cell {
  r: number;
  c: number;
  x: number;
  y: number;
  scale: number;
}

const ROW = Math.sqrt(3) / 2;
const FADE_ROWS = 5;

/** Pins are ordered by x then y, so index i in two layouts is a matched pair. */
export function byPosition(x: ArrayLike<number>, y: ArrayLike<number>): number[] {
  return Array.from({ length: x.length }, (_, i) => i).sort(
    (a, b) => (x[a] as number) - (x[b] as number) || (y[a] as number) - (y[b] as number) || a - b,
  );
}

function assemble(cells: Cell[], n: number, spacing: number): Layout {
  // Surplus pins hide beneath evenly spread visible ones.
  const all = cells.slice(0, n);
  const spare = n - all.length;
  for (let i = 0; i < spare; i++) {
    const host = cells[Math.floor((i * cells.length) / spare)];
    all.push({ r: -99, c: i, x: host?.x ?? 0, y: host?.y ?? 0, scale: 0 });
  }
  const order = byPosition(
    all.map((p) => p.x),
    all.map((p) => p.y),
  );
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const scale = new Float32Array(n);
  const near = new Int32Array(n * 6).fill(-1);
  const cast = new Int32Array(n * 4).fill(-1);
  const sorted = order.map((i) => all[i] as Cell);
  const index = new Map<string, number>();
  sorted.forEach((p, i) => {
    x[i] = p.x;
    y[i] = p.y;
    scale[i] = p.scale;
    if (p.r !== -99) index.set(`${p.r},${p.c}`, i);
  });
  const at = (r: number, c: number): number => index.get(`${r},${c}`) ?? -1;
  sorted.forEach((p, i) => {
    if (p.r === -99) return;
    const odd = p.r & 1;
    near.set(
      [
        at(p.r, p.c - 1),
        at(p.r, p.c + 1),
        at(p.r - 1, p.c - 1 + odd),
        at(p.r - 1, p.c + odd),
        at(p.r + 1, p.c - 1 + odd),
        at(p.r + 1, p.c + odd),
      ],
      i * 6,
    );
    let r = p.r;
    let c = p.c;
    for (let k = 0; k < 4; k++) {
      c -= 1 - (r & 1);
      r -= 1;
      cast[i * 4 + k] = at(r, c);
    }
  });
  return { x, y, scale, near, cast, spacing };
}

/** Largest pin count not above n, found by bisecting the pitch. */
function fit(n: number, hi: number, build: (s: number) => Cell[]): [Cell[], number] {
  let lo = 1;
  let best: [Cell[], number] = [build(hi), hi];
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    const cells = build(mid);
    if (cells.length <= n) {
      best = [cells, mid];
      hi = mid;
    } else lo = mid;
  }
  return best;
}

/** Offset-row grid covering the slot, bleeding past the left and right edges. */
export function heroLayout(n: number, width: number, height: number, tilt: number): Layout {
  const w = Math.max(width, 1);
  const h = Math.max(height, 1);
  const [cells, s] = fit(n, Math.max(w, h), (pitch) => {
    const rowH = pitch * ROW * Math.cos(tilt);
    const rows = Math.max(1, Math.floor(h / rowH));
    const cols = Math.ceil(w / pitch) + 3;
    if (rows * cols > n * 2) return new Array<Cell>(rows * cols);
    const out: Cell[] = [];
    for (let r = 0; r < rows; r++) {
      const edge = Math.min(r, rows - 1 - r);
      const scale = lerp(0.2, 1, smoothstep(0, 1, clamp((edge + 0.3) / FADE_ROWS)));
      for (let c = 0; c < cols; c++) {
        out.push({
          r,
          c,
          x: (c - (cols - 1) / 2 + (r & 1 ? 0.25 : -0.25)) * pitch,
          y: (r - (rows - 1) / 2) * rowH,
          scale,
        });
      }
    }
    return out;
  });
  return assemble(cells, n, s);
}

/** Hex grid clipped to the circle inscribed in the slot. */
export function stageLayout(n: number, width: number, height: number, tilt: number): Layout {
  const radius = Math.max(Math.min(width, height) / 2, 1);
  const [cells, s] = fit(n, radius, (pitch) => {
    const rowH = pitch * ROW * Math.cos(tilt);
    const R = Math.floor((radius - pitch / 2) / rowH);
    const C = Math.ceil(radius / pitch) + 1;
    if (R * C > n * 3) return new Array<Cell>(n + 1);
    const out: Cell[] = [];
    for (let r = -R; r <= R; r++) {
      for (let c = -C; c <= C; c++) {
        const x = (c + (r & 1 ? 0.25 : -0.25)) * pitch;
        const y = r * rowH;
        if (Math.hypot(x, y) <= radius - pitch * 0.45) out.push({ r, c, x, y, scale: 1 });
      }
    }
    return out;
  });
  return assemble(cells, n, s);
}
