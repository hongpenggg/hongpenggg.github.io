import { heroLayout, stageLayout, type Layout } from './layout';
import {
  clamp,
  hash,
  lerp,
  parseHex,
  scrollProgress,
  smoothstep,
  springStep,
  staggered,
} from './math';
import type { Rgb } from './math';
import { emblemRelief, isPortrait, loadFont, wordRelief } from './relief';
import { PIN_FS, PIN_VS, SHADOW_FS, SHADOW_VS } from './shaders';

export type EmblemId =
  | 'playground'
  | 'phoenix'
  | 'echoes'
  | 'scentworld'
  | 'consigliere'
  | 'arcana'
  | 'bbb'
  | 'towok'
  | 'traineffective'
  | 'troopdrop'
  | 'landing';
export type Shaft = readonly [base: string, top: string];
export type BoardTheme = { ground: string; cap: string; dark: boolean };
export interface BoardOptions {
  canvas: HTMLCanvasElement;
  hero: HTMLElement;
  stage: HTMLElement;
  text: string;
  heroShaft: Shaft;
  theme: BoardTheme;
  reducedMotion: boolean;
  onReady?(): void;
  onLost?(): void;
}
export interface Pinboard {
  setEmblem(id: EmblemId, shaft: Shaft): void;
  setTheme(t: BoardTheme): void;
  setReducedMotion(v: boolean): void;
  destroy(): void;
}

const DEG = Math.PI / 180;
const HERO_TILT = 38 * DEG;
const STAGE_TILT = 34 * DEG;
const YAW = -6 * DEG;
const PARALLAX = 3 * DEG;
const CAP = 0.45;
const FLAT = 0.2;
const TALL = 2.8;
// The word is shorter than the emblems so raised rows do not close the eyes of e and g.
const TALL_HERO = 2.3;
// Shorter on portrait slots, where tall pins would hide the counters of small letters.
const TALL_PORTRAIT = 2.1;
const SPREAD = 0.38;
const SWEEP = 1.0;
const RIPPLE_LIFE = 0.9;
const SEGMENTS = 10;
// Below about 14 frames a second the motion hurts more than it helps.
const SLOW_MS = 70;
const FLOATS = 8;

/** Colour that eases from its current value to a new one. */
class Fade {
  readonly now: Float32Array;
  private from: Float32Array;
  private to: Float32Array;
  private at = 1;

  constructor(colours: Rgb[]) {
    this.now = new Float32Array(colours.flat());
    this.from = this.now.slice();
    this.to = this.now.slice();
  }

  set(colours: Rgb[], instant: boolean): void {
    this.from.set(this.now);
    this.to.set(colours.flat());
    this.at = instant ? 1 : 0;
    if (instant) this.now.set(this.to);
  }

  step(dt: number): boolean {
    if (this.at >= 1) return false;
    this.at = Math.min(1, this.at + dt / 0.4);
    const k = smoothstep(0, 1, this.at);
    for (let i = 0; i < this.now.length; i++) {
      this.now[i] = lerp(this.from[i] as number, this.to[i] as number, k);
    }
    return this.at < 1;
  }
}

/** Unit pin: shaft, cap skirt and a domed top, as interleaved position and normal. */
function pinMesh(): { vertices: Float32Array; indices: Uint16Array } {
  const v: number[] = [];
  const idx: number[] = [];
  // radius, height fraction, offset in radii, normal radial, normal z, cap
  type Ring = [number, number, number, number, number, number];
  const band = (rings: Ring[]): void => {
    const start = v.length / 8;
    for (const [rad, hz, off, nr, nz, cap] of rings) {
      for (let s = 0; s <= SEGMENTS; s++) {
        const a = (s / SEGMENTS) * Math.PI * 2;
        const c = Math.cos(a);
        const n = Math.sin(a);
        v.push(c * rad, n * rad, hz, off, c * nr, n * nr, nz, cap);
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      for (let s = 0; s < SEGMENTS; s++) {
        const a = start + r * (SEGMENTS + 1) + s;
        const b = a + SEGMENTS + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  };
  band([
    [0.7, 0, 0, 1, 0, 0],
    [0.7, 1, -0.3, 1, 0, 0],
  ]);
  band([
    [0.9, 1, -0.42, 0.8, -0.3, 1],
    [1, 1, -0.16, 1, 0.1, 1],
  ]);
  band([
    [1, 1, -0.16, 0.8, 0.6, 1],
    [0.84, 1, 0.04, 0.42, 0.9, 1],
    [0.45, 1, 0.16, 0.2, 0.98, 1],
    [0, 1, 0.2, 0, 1, 1],
  ]);
  return { vertices: new Float32Array(v), indices: new Uint16Array(idx) };
}

interface Gl {
  pin: WebGLProgram;
  shadow: WebGLProgram;
  pinVao: WebGLVertexArrayObject;
  shadowVao: WebGLVertexArrayObject;
  instances: WebGLBuffer;
  count: number;
  u: Record<string, WebGLUniformLocation | null>;
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram | null {
  const p = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn('pinboard:', gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}

function setup(gl: WebGL2RenderingContext): Gl | null {
  const pin = program(gl, PIN_VS, PIN_FS);
  const shadow = program(gl, SHADOW_VS, SHADOW_FS);
  if (!pin || !shadow) return null;
  const mesh = pinMesh();
  const instances = gl.createBuffer();
  const instanceAttribs = (): void => {
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    for (const [loc, offset] of [
      [2, 0],
      [3, 16],
    ] as const) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, FLOATS * 4, offset);
      gl.vertexAttribDivisor(loc, 1);
    }
  };

  const pinVao = gl.createVertexArray();
  gl.bindVertexArray(pinVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  instanceAttribs();

  const shadowVao = gl.createVertexArray();
  gl.bindVertexArray(shadowVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
  instanceAttribs();
  gl.bindVertexArray(null);

  const u: Gl['u'] = {};
  for (const name of [
    'uView',
    'uRot',
    'uTan',
    'uCap',
    'uGround',
    'uHeroBase',
    'uHeroTop',
    'uEmBase',
    'uEmTop',
    'uDark',
  ]) {
    u[name] = gl.getUniformLocation(pin, name);
  }
  u.sView = gl.getUniformLocation(shadow, 'uView');
  u.sDark = gl.getUniformLocation(shadow, 'uDark');
  return { pin, shadow, pinVao, shadowVao, instances, count: mesh.indices.length, u };
}

function createState(n: number) {
  return {
    n,
    pos: new Float32Array(n),
    vel: new Float32Array(n),
    shown: new Float32Array(n),
    word: new Float32Array(n),
    emblem: new Float32Array(n),
    previous: new Float32Array(n),
    switchAt: new Float32Array(n),
    flight: new Float32Array(n),
    delay: new Float32Array(n),
    seed: new Float32Array(n),
    sweepAt: new Float32Array(n),
    data: new Float32Array(n * FLOATS),
  };
}

export function createPinboard(o: BoardOptions): Pinboard | null {
  const { canvas } = o;
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
  });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  let res = setup(gl);
  if (!res) return null;

  let reduced = o.reducedMotion;
  let theme = o.theme;
  let emblemId: EmblemId = 'playground';
  const capFade = new Fade([parseHex(theme.cap), parseHex(theme.ground)]);
  const heroFade = new Fade([parseHex(o.heroShaft[0]), parseHex(o.heroShaft[1])]);
  const emFade = new Fade([parseHex(o.heroShaft[0]), parseHex(o.heroShaft[1])]);

  let st = createState(0);
  let hero: Layout = heroLayout(0, 1, 1, HERO_TILT);
  let stage: Layout = stageLayout(0, 1, 1, STAGE_TILT);
  const size = { heroW: 0, heroH: 0, stageW: 0, stageH: 0 };
  let heroTall = TALL_HERO;

  let ready = false;
  let dead = false;
  let lost = false;
  let raf = 0;
  let timer = 0;
  let last = 0;
  let clock = 0;
  let needsLayout = true;
  let cleared = false;
  let switchEnd = 0;
  let frameMs = 16;

  const pointer = { x: -1e4, y: -1e4, at: -1e4, inside: false, strength: 0, px: 0, py: 0 };
  const ripples: { x: number; y: number; born: number }[] = [];

  canvas.dataset.state = 'moving';
  canvas.dataset.emblem = emblemId;

  function wake(): void {
    if (dead || lost || !ready || raf || document.hidden) return;
    canvas.dataset.state = 'moving';
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function sizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  const lift = (layout: Layout, tall: number, tilt: number): number =>
    layout.spacing * tall * Math.sin(tilt);

  function sampleWord(): void {
    wordRelief(o.text, hero, size.heroW, size.heroH, lift(hero, heroTall, HERO_TILT), st.word);
  }

  function sampleEmblem(): void {
    emblemRelief(
      emblemId,
      stage,
      size.stageW,
      size.stageH,
      lift(stage, TALL, STAGE_TILT),
      st.emblem,
    );
  }

  function relayout(): void {
    needsLayout = false;
    sizeCanvas();
    const h = o.hero.getBoundingClientRect();
    // The one-line word needs the finer grid, however narrow the window is.
    const n = window.innerWidth >= 900 || !isPortrait(h.width, h.height) ? 9000 : 4400;
    const s = o.stage.getBoundingClientRect();
    if (
      n === st.n &&
      h.width === size.heroW &&
      h.height === size.heroH &&
      s.width === size.stageW &&
      s.height === size.stageH
    ) {
      return;
    }
    const fresh = n !== st.n;
    size.heroW = h.width;
    size.heroH = h.height;
    size.stageW = s.width;
    size.stageH = s.height;
    heroTall = isPortrait(h.width, h.height) ? TALL_PORTRAIT : TALL_HERO;
    hero = heroLayout(n, h.width, h.height, HERO_TILT);
    stage = stageLayout(n, s.width, s.height, STAGE_TILT);
    if (fresh) {
      const intro = st.n === 0 && !reduced;
      st = createState(n);
      clock = intro ? 0 : SWEEP + 1;
      gl.bindBuffer(gl.ARRAY_BUFFER, res!.instances);
      gl.bufferData(gl.ARRAY_BUFFER, st.data.byteLength, gl.DYNAMIC_DRAW);
    }
    for (let i = 0; i < n; i++) {
      const column = clamp((hero.x[i] as number) / Math.max(1, h.width) + 0.5);
      st.seed[i] = hash(i);
      st.delay[i] = column * 0.7 + hash(i + 7919) * 0.3;
      st.sweepAt[i] = column * SWEEP + hash(i + 31) * 0.06;
      st.switchAt[i] = 0;
    }
    sampleWord();
    sampleEmblem();
    st.previous.set(st.emblem);
  }

  /** Where the sticky (or centred) stage comes to rest, in viewport px. */
  function restTop(rect: DOMRect): number {
    for (let el: HTMLElement | null = o.stage; el && el !== document.body; el = el.parentElement) {
      const css = getComputedStyle(el);
      if (css.position === 'sticky') {
        const top = parseFloat(css.top);
        if (!Number.isNaN(top)) return top + rect.top - el.getBoundingClientRect().top;
      }
    }
    return Math.max(0, (window.innerHeight - rect.height) / 2);
  }

  const visible = (r: DOMRect, vh: number): boolean => r.bottom > -40 && r.top < vh + 40;

  function step(dt: number, heroRect: DOMRect, stageRect: DOMRect, t: number): boolean {
    let moving = false;
    const now = performance.now() / 1000;
    const vh = canvas.clientHeight;
    const vw = canvas.clientWidth;
    clock += dt;

    const active = !reduced && pointer.inside && now - pointer.at < 2;
    pointer.strength += ((active ? 1 : 0) - pointer.strength) * Math.min(1, dt * (active ? 12 : 4));
    if (Math.abs((active ? 1 : 0) - pointer.strength) > 0.004) moving = true;
    else pointer.strength = active ? 1 : 0;

    const tx = active || (pointer.inside && !reduced) ? clamp((pointer.x / vw) * 2 - 1, -1, 1) : 0;
    const ty = active || (pointer.inside && !reduced) ? clamp((pointer.y / vh) * 2 - 1, -1, 1) : 0;
    const ease = reduced ? 1 : Math.min(1, dt * 5);
    pointer.px += (tx - pointer.px) * ease;
    pointer.py += (ty - pointer.py) * ease;
    if (Math.abs(tx - pointer.px) + Math.abs(ty - pointer.py) > 0.004) moving = true;

    while (ripples.length && now - ripples[0]!.born > RIPPLE_LIFE) ripples.shift();
    if (ripples.length) moving = true;
    if (clock < SWEEP + 0.1 || clock < switchEnd) moving = true;

    const hcx = heroRect.left + heroRect.width / 2;
    const hcy = heroRect.top + heroRect.height / 2;
    const scx = stageRect.left + stageRect.width / 2;
    const scy = stageRect.top + stageRect.height / 2;
    const arc = reduced ? 0 : Math.min(190, vh * 0.2);
    const spacing = lerp(hero.spacing, stage.spacing, t);
    const reach = spacing * 4.5;
    const reach2 = reach * reach;
    const { pos, vel, shown, data } = st;

    for (let i = 0; i < st.n; i++) {
      const e = reduced ? t : staggered(t, st.delay[i] as number, SPREAD);
      st.flight[i] = e;
      const x = lerp(hcx + (hero.x[i] as number), scx + (stage.x[i] as number), e);
      const y = lerp(hcy + (hero.y[i] as number), scy + (stage.y[i] as number), e);
      const scale = lerp(hero.scale[i] as number, stage.scale[i] as number, e);
      const s = lerp(hero.spacing, stage.spacing, e);

      const emblem = clock >= (st.switchAt[i] as number) ? st.emblem[i]! : st.previous[i]!;
      const word = (st.word[i] as number) * (hero.scale[i] as number);
      let target = clock >= (st.sweepAt[i] as number) ? lerp(word, emblem, e) : 0;

      if (pointer.strength > 0) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach2) {
          target += Math.exp((-d2 / reach2) * 4) * 0.55 * (1 - 0.75 * target) * pointer.strength;
        }
      }

      if (reduced) {
        pos[i] = target;
        vel[i] = 0;
      } else {
        springStep(pos, vel, i, target, dt);
        if (Math.abs(target - pos[i]!) > 0.002 || Math.abs(vel[i]!) > 0.02) moving = true;
        else {
          pos[i] = target;
          vel[i] = 0;
        }
      }

      let h = pos[i]!;
      for (let k = 0; k < ripples.length; k++) {
        const r = ripples[k]!;
        const age = now - r.born;
        const off = (Math.hypot(x - r.x, y - r.y) - age * spacing * 46) / (spacing * 1.8);
        if (off > -3 && off < 3) h += Math.exp(-off * off) * 0.5 * (1 - age / RIPPLE_LIFE);
      }
      h = clamp(h, 0, 1.15);
      // Pins sink and lose their colour in flight, so text they pass behind stays readable.
      if (e > 0 && e < 1) h *= 1 - 0.96 * smoothstep(0, 0.4, Math.sin(Math.PI * e));
      shown[i] = h;

      const o8 = i * FLOATS;
      const seed = st.seed[i]!;
      data[o8] = x;
      data[o8 + 1] = y;
      data[o8 + 2] = arc ? Math.sin(Math.PI * e) * arc * (0.25 + 0.75 * seed) : 0;
      data[o8 + 3] = (FLAT + h * lerp(heroTall, TALL, e)) * s * scale;
      data[o8 + 4] = CAP * s * scale;
      data[o8 + 5] = h;
      data[o8 + 7] = e;
    }

    // Ambient occlusion and cast shadow need every height first.
    for (let i = 0; i < st.n; i++) {
      const e = st.flight[i]!;
      const layout = e < 0.5 ? hero : stage;
      const h = shown[i]!;
      let occ = 0;
      for (let k = i * 6, end = k + 6; k < end; k++) {
        const j = layout.near[k]!;
        if (j >= 0 && shown[j]! > h) occ += shown[j]! - h;
      }
      let cast = 0;
      for (let k = 0; k < 4; k++) {
        const j = layout.cast[i * 4 + k]!;
        if (j < 0) break;
        const over = shown[j]! - h - k * 0.16;
        if (over > cast) cast = over;
      }
      const dark = (occ / 6) * 0.7 + cast * 0.75;
      data[i * FLOATS + 6] = 1 - clamp(dark) * Math.abs(1 - 2 * e);
    }

    // Each colour fade must advance, so no short-circuiting.
    const a = capFade.step(dt);
    const b = heroFade.step(dt);
    const c = emFade.step(dt);
    return moving || a || b || c;
  }

  function draw(): void {
    if (!res) return;
    const vw = canvas.clientWidth;
    const vh = canvas.clientHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, res.instances);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, st.data);

    const tiltBase = lerp(HERO_TILT, STAGE_TILT, lastT);
    const tilt = tiltBase - pointer.py * PARALLAX;
    const yaw = YAW + pointer.px * PARALLAX;
    const ct = Math.cos(tilt);
    const sn = Math.sin(tilt);
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    // Column-major: screen x, screen y (down), depth toward the viewer.
    const rot = [cy, sy, 0, -sy * ct, cy * ct, sn, sy * sn, -cy * sn, ct];
    const dark = theme.dark ? 1 : 0;

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(res.shadow);
    gl.uniform2f(res.u.sView!, vw, vh);
    gl.uniform1f(res.u.sDark!, dark);
    gl.bindVertexArray(res.shadowVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, st.n);

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(res.pin);
    gl.uniform2f(res.u.uView!, vw, vh);
    gl.uniformMatrix3fv(res.u.uRot!, false, rot);
    gl.uniform1f(res.u.uTan!, Math.tan(tilt));
    gl.uniform3fv(res.u.uCap!, capFade.now, 0, 3);
    gl.uniform3fv(res.u.uGround!, capFade.now, 3, 3);
    gl.uniform3fv(res.u.uHeroBase!, heroFade.now, 0, 3);
    gl.uniform3fv(res.u.uHeroTop!, heroFade.now, 3, 3);
    gl.uniform3fv(res.u.uEmBase!, emFade.now, 0, 3);
    gl.uniform3fv(res.u.uEmTop!, emFade.now, 3, 3);
    gl.uniform1f(res.u.uDark!, dark);
    gl.bindVertexArray(res.pinVao);
    gl.drawElementsInstanced(gl.TRIANGLES, res.count, gl.UNSIGNED_SHORT, 0, st.n);
    gl.bindVertexArray(null);
  }

  let lastT = 0;

  function frame(ms: number): void {
    raf = 0;
    if (dead || lost || !res) return;
    const dt = last ? Math.min((ms - last) / 1000, 1 / 30) : 1 / 60;
    if (last && !reduced) {
      // A running average, so one long task does not count as a slow machine.
      frameMs = lerp(frameMs, Math.min(ms - last, 250), 0.12);
      if (frameMs > SLOW_MS) reduceMotion(true);
    }
    last = ms;
    if (needsLayout) relayout();
    sizeCanvas();

    const vh = canvas.clientHeight;
    const heroRect = o.hero.getBoundingClientRect();
    const stageRect = o.stage.getBoundingClientRect();
    const start = Math.min(vh, stageRect.top + window.scrollY);
    let t = scrollProgress(stageRect.top, start, restTop(stageRect));
    if (reduced) t = t < 0.5 ? 0 : 1;
    lastT = t;

    const inFlight = t > 0 && t < 1;
    const seen = inFlight || (t === 0 ? visible(heroRect, vh) : visible(stageRect, vh));
    if (!seen) {
      if (!cleared) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        cleared = true;
      }
      canvas.dataset.state = 'idle';
      return;
    }
    cleared = false;

    const started = performance.now();
    const moving = step(dt, heroRect, stageRect, t);
    if (canvas.dataset.profile !== undefined) {
      canvas.dataset.stepMs = (performance.now() - started).toFixed(3);
    }
    draw();

    if (moving) raf = requestAnimationFrame(frame);
    else {
      canvas.dataset.state = 'idle';
      clearTimeout(timer);
      // A resting pointer still has to let go after two seconds.
      const rest = pointer.at + 2 - performance.now() / 1000;
      if (pointer.strength > 0 && rest > 0) timer = window.setTimeout(wake, rest * 1000 + 30);
    }
  }

  function reduceMotion(v: boolean): void {
    reduced = v;
    frameMs = 16;
    if (v) {
      ripples.length = 0;
      pointer.inside = false;
      pointer.strength = 0;
      clock = Math.max(clock, SWEEP + 1);
      st.switchAt.fill(0);
      switchEnd = 0;
    }
  }

  const listeners = new AbortController();
  const listen = { passive: true, signal: listeners.signal } as const;

  const track = (x: number, y: number): void => {
    pointer.x = x;
    pointer.y = y;
    pointer.at = performance.now() / 1000;
    pointer.inside = true;
    if (!reduced) wake();
  };
  const leave = (): void => {
    pointer.inside = false;
    wake();
  };

  window.addEventListener('pointermove', (e) => track(e.clientX, e.clientY), listen);
  window.addEventListener(
    'touchmove',
    (e) => {
      const touch = e.touches[0];
      if (touch) track(touch.clientX, touch.clientY);
    },
    listen,
  );
  window.addEventListener('touchend', leave, listen);
  window.addEventListener('blur', leave, listen);
  document.documentElement.addEventListener('pointerleave', leave, listen);
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (reduced) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('a,button,input,textarea,select,label,summary')) return;
      const r = (lastT < 0.5 ? o.hero : o.stage).getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        return;
      if (ripples.length > 3) ripples.shift();
      ripples.push({ x: e.clientX, y: e.clientY, born: performance.now() / 1000 });
      wake();
    },
    listen,
  );
  window.addEventListener('scroll', wake, listen);
  const resize = (): void => {
    needsLayout = true;
    wake();
  };
  window.addEventListener('resize', resize, listen);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        canvas.dataset.state = 'idle';
      } else wake();
    },
    listen,
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
      canvas.dataset.state = 'idle';
      o.onLost?.();
    },
    { signal: listeners.signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      res = setup(gl);
      if (!res) return;
      lost = false;
      gl.bindBuffer(gl.ARRAY_BUFFER, res.instances);
      gl.bufferData(gl.ARRAY_BUFFER, st.data.byteLength, gl.DYNAMIC_DRAW);
      wake();
      o.onReady?.();
    },
    { signal: listeners.signal },
  );
  // Also catches content above the stage growing or shrinking.
  const observer = new ResizeObserver(resize);
  observer.observe(o.hero);
  observer.observe(o.stage);
  observer.observe(document.body);

  const fontsChanged = (): void => {
    if (!ready || !st.n) return;
    sampleWord();
    wake();
  };
  document.fonts.addEventListener('loadingdone', fontsChanged, { signal: listeners.signal });

  void loadFont().then(() => {
    if (dead) return;
    ready = true;
    if (lost) return;
    relayout();
    canvas.dataset.state = 'moving';
    raf = requestAnimationFrame((ms) => {
      frame(ms);
      o.onReady?.();
    });
  });

  return {
    setEmblem(id, shaft) {
      const colours = [parseHex(shaft[0]), parseHex(shaft[1])];
      const changed = id !== emblemId;
      emblemId = id;
      canvas.dataset.emblem = id;
      emFade.set(colours, reduced);
      if (changed && st.n) {
        for (let i = 0; i < st.n; i++) {
          if (clock >= st.switchAt[i]!) st.previous[i] = st.emblem[i]!;
          const d = Math.hypot(stage.x[i]!, stage.y[i]!) / Math.max(1, size.stageW / 2);
          st.switchAt[i] = reduced ? 0 : clock + clamp(d) * 0.28;
        }
        switchEnd = reduced ? 0 : clock + 0.3;
        sampleEmblem();
      }
      wake();
    },
    setTheme(next) {
      theme = next;
      capFade.set([parseHex(next.cap), parseHex(next.ground)], reduced);
      wake();
    },
    setReducedMotion(v) {
      reduceMotion(v);
      wake();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      listeners.abort();
      observer.disconnect();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (res) {
        gl.deleteProgram(res.pin);
        gl.deleteProgram(res.shadow);
        gl.deleteVertexArray(res.pinVao);
        gl.deleteVertexArray(res.shadowVao);
        gl.deleteBuffer(res.instances);
      }
      res = null;
      delete canvas.dataset.state;
      delete canvas.dataset.emblem;
    },
  };
}
