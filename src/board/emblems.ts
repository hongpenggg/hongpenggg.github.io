import type { EmblemId } from './Pinboard';

type Ctx = CanvasRenderingContext2D;

/** Grey level is relief height: 0 flat, 1 fully raised. */
const grey = (v: number): string => {
  const g = Math.round(v * 255);
  return `rgb(${g},${g},${g})`;
};

function fill(g: Ctx, level: number, d: string): void {
  g.fillStyle = grey(level);
  g.fill(new Path2D(d));
}

function stroke(
  g: Ctx,
  level: number,
  width: number,
  d: string,
  cap: CanvasLineCap = 'round',
): void {
  g.strokeStyle = grey(level);
  g.lineWidth = width;
  g.lineCap = cap;
  g.lineJoin = 'round';
  g.stroke(new Path2D(d));
}

const circle = (x: number, y: number, r: number): string =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

function polygon(x: number, y: number, radii: number[], count: number, turn: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = turn + (i / count) * Math.PI * 2;
    const r = radii[i % radii.length] as number;
    d += `${i ? 'L' : 'M'}${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`;
  }
  return `${d}Z`;
}

/** All drawn in a 100 x 100 box. */
export const EMBLEMS: Record<EmblemId, (g: Ctx) => void> = {
  playground(g) {
    stroke(g, 1, 15, 'M15 22L45 48L15 74');
    fill(g, 0.6, 'M50 70H91V84H50Z');
  },
  bbb(g) {
    fill(g, 0.5, 'M8 67H56V93H8Z');
    fill(g, 0.75, 'M33 38H81V63H33Z');
    fill(g, 1, 'M50 9L90 2L95 24L55 31Z');
  },
  phoenix(g) {
    const wing =
      'M46 58C32 60 12 50 3 10C12 20 19 23 27 24C22 27 21 29 22 31C29 34 34 34 39 35C36 37 36 39 37 40C42 42 46 44 46 48Z';
    fill(g, 0.65, wing);
    g.save();
    g.translate(100, 0);
    g.scale(-1, 1);
    fill(g, 0.65, wing);
    g.restore();
    fill(g, 0.45, 'M46 66C44 80 34 88 24 90C36 80 39 72 43 62Z');
    fill(g, 0.45, 'M54 66C56 80 66 88 76 90C64 80 61 72 57 62Z');
    fill(g, 0.55, 'M46 66C47 78 45 88 50 98C55 88 53 78 54 66Z');
    fill(g, 1, 'M50 30C59 38 59 58 50 72C41 58 41 38 50 30Z');
    fill(g, 1, circle(50, 25, 9));
    fill(g, 1, 'M55 19L68 22L56 30Z');
    fill(g, 1, 'M45 20C42 12 45 7 50 4C49 9 52 13 56 17Z');
  },
  echoes(g) {
    const back = 'M16 8H58Q68 8 68 18V40Q68 50 58 50H32L14 64L18 50H16Q6 50 6 40V18Q6 8 16 8Z';
    const front =
      'M46 37H84Q94 37 94 47V70Q94 80 84 80H82L87 94L68 80H46Q36 80 36 70V47Q36 37 46 37Z';
    fill(g, 0.55, back);
    stroke(g, 0, 9, front);
    fill(g, 1, front);
    for (const x of [50, 65, 80]) fill(g, 0.15, circle(x, 58.5, 5.2));
  },
  scentworld(g) {
    fill(g, 0.7, 'M34 40H66Q80 42 80 56V84Q80 95 69 95H31Q20 95 20 84V56Q20 42 34 40Z');
    fill(g, 0.4, 'M41 29H59V39H41Z');
    fill(g, 1, polygon(50, 16, [15], 8, Math.PI / 8));
    fill(g, 1, 'M33 56H67V79H33Z');
    fill(g, 0.25, polygon(50, 67.5, [9], 4, 0));
  },
  consigliere(g) {
    fill(g, 0.55, 'M2 66C10 56 24 66 50 66C76 66 90 56 98 66C94 82 74 87 50 87C26 87 6 82 2 66Z');
    fill(
      g,
      0.85,
      'M22 68L28 26Q30 16 40 17Q47 18 50 24Q53 18 60 17Q70 16 72 26L78 68Q50 76 22 68Z',
    );
    fill(g, 0.3, 'M24.5 52Q50 59 75.5 52L77.5 66Q50 74 22.5 66Z');
  },
  arcana(g) {
    // The crescent lies on its back so the star rests in it.
    g.save();
    g.translate(50, 54);
    g.rotate(-Math.PI / 2 - 0.3);
    g.translate(-50, -50);
    fill(
      g,
      0.65,
      'M55 6C27 6 6 26 6 51C6 76 27 95 54 95C70 95 83 88 91 76C83 80 74 82 66 80C46 76 33 61 33 44C33 27 42 13 55 6Z',
    );
    g.restore();
    fill(g, 1, polygon(52, 36, [31, 9.5], 8, -Math.PI / 2));
    fill(g, 1, polygon(83, 17, [12, 3.8], 8, -Math.PI / 2));
  },
  towok(g) {
    fill(g, 0.7, 'M10 55H90C88 74 74 84 66 87H34C26 84 12 74 10 55Z');
    fill(g, 0.45, 'M35 87H65L68 95H32Z');
    fill(g, 1, 'M6 49H94V57H6Z');
    stroke(g, 0.85, 5.5, 'M47 45L90 10', 'butt');
    stroke(g, 0.85, 5.5, 'M60 46L96 23', 'butt');
    stroke(g, 0.55, 6.5, 'M20 41C11 33 29 27 20 18C15 13 18 9 21 6');
    stroke(g, 0.55, 6.5, 'M39 41C30 33 48 27 39 18C34 13 37 9 40 6');
  },
  traineffective(g) {
    const ball = new Path2D(circle(50, 50, 45));
    fill(g, 0.32, circle(50, 50, 45));
    g.save();
    g.clip(ball);
    const up = -Math.PI / 2;
    fill(g, 1, polygon(50, 50, [17], 5, up));
    for (let i = 0; i < 5; i++) {
      const a = up + (i / 5) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      stroke(g, 0.7, 4.5, `M${50 + c * 15} ${50 + s * 15}L${50 + c * 36} ${50 + s * 36}`);
      fill(g, 1, polygon(50 + c * 44, 50 + s * 44, [14], 5, a + Math.PI));
    }
    g.restore();
    stroke(g, 0.7, 4.5, circle(50, 50, 44));
  },
  troopdrop(g) {
    const canopy =
      'M6 42C8 17 27 4 50 4C73 4 92 17 94 42Q83 32 72 42Q61 32 50 42Q39 32 28 42Q17 32 6 42Z';
    fill(g, 0.65, canopy);
    g.save();
    g.clip(new Path2D(canopy));
    fill(g, 1, 'M50 2C37 8 29 22 28 44H72C71 22 63 8 50 2Z');
    g.restore();
    for (const [x, to] of [
      [8, 36],
      [31, 45],
      [69, 55],
      [92, 64],
    ] as const) {
      stroke(g, 0.45, 3.6, `M${x} 42L${to} 70`);
    }
    fill(g, 0.9, 'M33 69H67V96H33Z');
    fill(g, 0.35, 'M46.5 69H53.5V96H46.5Z');
    fill(g, 0.35, 'M33 78H67V84H33Z');
  },
  landing(g) {
    const stalk = (x: number, top: number, w: number, level: number): void => {
      for (let y = 95; y > top; y -= 24) {
        const h = Math.min(20, y - top);
        fill(g, level, `M${x} ${y - h}h${w}v${h}h${-w}Z`);
        fill(g, level, `M${x - 2} ${y - h}h${w + 4}v3.5h${-w - 4}Z`);
      }
    };
    stalk(19, 7, 14, 0.9);
    stalk(46, 35, 13, 0.6);
    fill(g, 0.6, 'M34 36C40 22 52 18 63 19C56 29 46 36 34 36Z');
    fill(g, 0.6, 'M59 60C66 49 78 47 88 50C80 59 70 63 59 60Z');
    fill(g, 1, polygon(75, 22, [21, 9], 10, -Math.PI / 2));
  },
};
