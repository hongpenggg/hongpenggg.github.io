import { EMBLEMS } from './emblems';
import type { Layout } from './layout';
import { smoothstep } from './math';
import type { EmblemId } from './Pinboard';

const FAMILY = '"Mona Sans Variable", "Mona Sans", system-ui, sans-serif';
const RES = 0.5;

export function loadFont(): Promise<unknown> {
  const load = document.fonts.load(`800 100px "Mona Sans Variable"`).catch(() => []);
  return Promise.race([load, new Promise((done) => setTimeout(done, 1500))]);
}

function surface(width: number, height: number): CanvasRenderingContext2D | null {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(width * RES));
  c.height = Math.max(1, Math.ceil(height * RES));
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.scale(RES, RES);
  return g;
}

/** Grey levels an emblem can take; anything drawn snaps to the nearest. */
const LEVELS = [0, 0.3, 0.45, 0.65, 0.85, 1];

export function nearestLevel(v: number): number {
  let best = 0;
  for (let k = 1; k < LEVELS.length; k++) {
    if (Math.abs(v - (LEVELS[k] as number)) < Math.abs(v - (LEVELS[best] as number))) best = k;
  }
  return best;
}

/**
 * Looks under every pin. `discrete` pins take the commonest drawn level, so edges stay crisp;
 * otherwise coverage is steepened until pins are almost all up or down.
 */
function sample(
  g: CanvasRenderingContext2D,
  layout: Layout,
  width: number,
  height: number,
  discrete: boolean,
  out: Float32Array,
): void {
  const { width: w, height: h } = g.canvas;
  const data = g.getImageData(0, 0, w, h).data;
  const d = layout.spacing * 0.32;
  const dy = d * 0.75;
  const taps = [0, 0, -d, 0, d, 0, -d / 2, -dy, d / 2, -dy, -d / 2, dy, d / 2, dy];
  const count = taps.length / 2;
  const votes = new Uint8Array(LEVELS.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = 0;
    if ((layout.scale[i] as number) <= 0) continue;
    const px = (layout.x[i] as number) + width / 2;
    const py = (layout.y[i] as number) + height / 2;
    let sum = 0;
    votes.fill(0);
    for (let k = 0; k < taps.length; k += 2) {
      const x = Math.floor((px + (taps[k] as number)) * RES);
      const y = Math.floor((py + (taps[k + 1] as number)) * RES);
      const v = x >= 0 && y >= 0 && x < w && y < h ? (data[(y * w + x) * 4] as number) / 255 : 0;
      sum += v;
      const level = nearestLevel(v);
      votes[level] = (votes[level] as number) + 1;
    }
    if (!discrete) {
      out[i] = smoothstep(0.47, 0.53, sum / count);
    } else if ((votes[0] as number) * 2 < count) {
      let best = 1;
      for (let k = 2; k < LEVELS.length; k++) {
        if ((votes[k] as number) >= (votes[best] as number)) best = k;
      }
      out[i] = LEVELS[best] as number;
    }
  }
}

type StretchCtx = CanvasRenderingContext2D & { fontStretch?: string };

export const isPortrait = (width: number, height: number): boolean => width / height < 1.3;

/** Portrait slots use the normal width: taller letters give their counters more pins. */
function setFont(g: StretchCtx, size: number, portrait: boolean): void {
  g.font = `${portrait ? 780 : 800} ${size}px ${FAMILY}`;
  if ('fontStretch' in g) g.fontStretch = portrait ? 'normal' : 'expanded';
  if ('letterSpacing' in g) g.letterSpacing = `${size * (portrait ? 0.035 : 0.018)}px`;
}

/** "Hongpeng" reads as two syllables on a tall slot. */
export function splitLines(text: string, width: number, height: number): string[] {
  const t = text.trim();
  if (!isPortrait(width, height) || t.length < 6) return [t];
  const space = t.indexOf(' ');
  if (space > 0) return [t.slice(0, space), t.slice(space + 1)];
  const half = Math.ceil(t.length / 2);
  return [t.slice(0, half), t.slice(half)];
}

export function wordRelief(
  text: string,
  layout: Layout,
  width: number,
  height: number,
  lift: number,
  out: Float32Array,
): void {
  const g = surface(width, height) as StretchCtx | null;
  if (!g) return;
  const lines = splitLines(text, width, height);
  const portrait = isPortrait(width, height);
  setFont(g, 100, portrait);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const m = lines.map((line) => g.measureText(line));
  const widest = Math.max(1, ...m.map((v) => v.width));
  const first = m[0] as TextMetrics;
  const last = m[m.length - 1] as TextMetrics;
  const lead = 90;
  const block =
    first.actualBoundingBoxAscent + last.actualBoundingBoxDescent + lead * (lines.length - 1);
  const room = height - layout.spacing * 7;
  const size = Math.min((width * (lines.length > 1 ? 0.92 : 0.88)) / widest, room / block) * 100;
  setFont(g, size, portrait);
  const k = size / 100;
  // Raised pins project upward, so the word is pressed in slightly low.
  let y = (height - block * k) / 2 + first.actualBoundingBoxAscent * k + lift * 0.6;
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  g.lineJoin = 'round';
  // Embolden by a fraction of a pin; less on small slots so counters stay open.
  g.lineWidth = layout.spacing * (portrait ? 0.15 : 0.25);
  for (const line of lines) {
    g.fillText(line, width / 2, y);
    g.strokeText(line, width / 2, y);
    y += lead * k;
  }
  sample(g, layout, width, height, false, out);
}

export function emblemRelief(
  id: EmblemId,
  layout: Layout,
  width: number,
  height: number,
  lift: number,
  out: Float32Array,
): void {
  const g = surface(width, height);
  if (!g) return;
  const side = Math.min(width, height) * 0.72;
  g.translate((width - side) / 2, (height - side) / 2 + lift * 0.6);
  g.scale(side / 100, side / 100);
  EMBLEMS[id](g);
  sample(g, layout, width, height, true, out);
}
