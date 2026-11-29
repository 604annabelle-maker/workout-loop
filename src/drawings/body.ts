/**
 * The figure, drawn in the manner of the Everkinetic set she likes: an
 * athletic figure in shorts, black ink on white, a firm outline with thinner
 * lines inside for the muscles, shaped hands and bare feet.
 *
 * Pure. The pose and its joints come from figure.ts; this only decides how
 * they look. Every body part is a smooth silhouette built along its bone from
 * two width profiles, one for each side, so a thigh bulges at the quads in
 * front and a calf at the back however the leg is bent. Parts that belong
 * together (thigh, shin and foot) are outlined first and filled after, so
 * they read as one shape; parts that overlap (the near leg over the body)
 * keep their own outline.
 */

import type { Joints, Pose, V } from "./figure";

const INK = "#1a1a1a";
/** The outline, as seen. */
export const OUTLINE = 3.1;
/** Lines inside the outline: muscles, creases, folds. */
const DETAIL = 2.2;

/** Width profile: [t along the bone, half width]. t runs 0 at the first joint to 1 at the second. */
type Prof = [number, number][];

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const plus = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k];
const f = (n: number) => Math.round(n * 10) / 10;

/** How solid the figure is: Everkinetic's are athletic and broad. */
const BULK = 1.22;

function width(p: Prof, t: number): number {
  return BULK * rawWidth(p, t);
}
function rawWidth(p: Prof, t: number): number {
  if (t <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++)
    if (t <= p[i][0]) {
      const [t0, w0] = p[i - 1];
      const [t1, w1] = p[i];
      const k = (t - t0) / (t1 - t0);
      // Smoothstep, so widths swell rather than kink.
      const s = k * k * (3 - 2 * k);
      return w0 + (w1 - w0) * s;
    }
  return p[p.length - 1][1];
}

/** Points along the Catmull-Rom curve through `ps`. */
function sampled(ps: V[], per = 8): V[] {
  if (ps.length < 2) return ps;
  const at = (i: number) => ps[Math.max(0, Math.min(ps.length - 1, i))];
  const out: V[] = [];
  for (let i = 0; i < ps.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, c_: number, d: number) =>
        0.5 * (2 * b + (-a + c_) * t + (2 * a - 5 * b + 4 * c_ - d) * t2 + (-a + 3 * b - 3 * c_ + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ps[ps.length - 1]);
  return out;
}

/** An inside line as a brush stroke: thickest in the middle, tapering to points, like ink. */
function brush(ps: V[], w = DETAIL): string {
  const pts = sampled(ps);
  const n = pts.length;
  const left: V[] = [];
  const right: V[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const half = (w / 2) * (0.25 + 0.75 * Math.sin((Math.PI * i) / (n - 1)));
    left.push([pts[i][0] - (dy / l) * half, pts[i][1] + (dx / l) * half]);
    right.push([pts[i][0] + (dy / l) * half, pts[i][1] - (dx / l) * half]);
  }
  const all = [...left, ...right.reverse()];
  return `M${all.map(([x, y]) => `${f(x)},${f(y)}`).join("L")}Z`;
}

/** Catmull-Rom through the points, as cubic Béziers. */
function smooth(ps: V[], closed: boolean): string {
  const n = ps.length;
  const at = (i: number) => (closed ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(ps[0][0])},${f(ps[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1 = plus(p1, mul(sub(p2, p0), 1 / 6));
    const c2 = sub(p2, mul(sub(p3, p1), 1 / 6));
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}

interface Part {
  a: V;
  b: V;
  front: Prof;
  back: Prof;
  /** Mirror: the "front" profile goes on the other side (the screen-left limbs in a front view). */
  flip?: boolean;
  t0?: number;
  t1?: number;
  capStart?: boolean;
  capEnd?: boolean;
  /** Added to both widths: clothing over the part. */
  grow?: number;
}

function axes(p: Part) {
  const v = sub(p.b, p.a);
  const L = Math.hypot(v[0], v[1]) || 1;
  const d: V = [v[0] / L, v[1] / L];
  // The front side: forward when the bone points down, in the angle convention of figure.ts.
  let n: V = [d[1], -d[0]];
  if (p.flip) n = [-n[0], -n[1]];
  return { d, n, L };
}

/** A point on a part: t along it, s across it from -1 (back edge) to 1 (front edge). */
function on(p: Part, t: number, s: number): V {
  const { d, n, L } = axes(p);
  const g = p.grow ?? 0;
  const w = s >= 0 ? (width(p.front, t) + g) * s : (width(p.back, t) + g) * s;
  return plus(plus(p.a, mul(d, t * L)), mul(n, w));
}

function outline(p: Part): V[] {
  const { d, n, L } = axes(p);
  const t0 = p.t0 ?? 0;
  const t1 = p.t1 ?? 1;
  const g = p.grow ?? 0;
  const N = Math.max(6, Math.round(((t1 - t0) * L) / 7));
  const at = (t: number, off: number) => plus(plus(p.a, mul(d, t * L)), mul(n, off));
  const ts = Array.from({ length: N + 1 }, (_, k) => t0 + ((t1 - t0) * k) / N);
  const front = ts.map((t) => at(t, width(p.front, t) + g));
  const back = ts.map((t) => at(t, -(width(p.back, t) + g))).reverse();
  const cap = (t: number, sign: 1 | -1): V[] => {
    const wf = width(p.front, t) + g;
    const wb = width(p.back, t) + g;
    const r = ((wf + wb) / 2) * 0.85;
    const c = at(t, 0);
    const out: V[] = [];
    for (let k = 1; k < 6; k++) {
      const phi = (Math.PI * k) / 6;
      const cos = Math.cos(phi);
      const across = sign === 1 ? cos * (cos > 0 ? wf : wb) : -cos * (cos < 0 ? wf : wb);
      out.push(plus(plus(c, mul(n, across)), mul(d, sign * r * Math.sin(phi))));
    }
    return out;
  };
  return [...front, ...(p.capEnd === false ? [] : cap(t1, 1)), ...back, ...(p.capStart === false ? [] : cap(t0, -1))];
}

/** Local shape points (u along a direction, v across it) placed at a point. */
function placed(at: V, along: V, across: V, pts: V[]): V[] {
  return pts.map(([u, v]) => plus(plus(at, mul(along, u)), mul(across, v)));
}

interface Group {
  shapes: V[][];
  details: V[][];
}
/** Outlines first, then fills, then the inside lines: one silhouette with its muscles drawn in. */
function draw(g: Group): string {
  const ds = g.shapes.map((s) => smooth(s, true));
  return (
    ds.map((d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${OUTLINE * 2}" stroke-linejoin="round"/>`).join("") +
    ds.map((d) => `<path d="${d}" fill="#fff"/>`).join("") +
    g.details.map((pts) => `<path d="${brush(pts)}" fill="${INK}"/>`).join("")
  );
}
const lines = (p: Part, ls: [number, number][][]) => ls.map((l) => l.map(([t, s]) => on(p, t, s)));
const mirror = (ls: [number, number][][]) => ls.map((l) => l.map(([t, s]) => [t, -s] as [number, number]));

/* ---------- profiles, side view ---------- */

const THIGH_F: Prof = [[-0.1, 13], [0.15, 14.8], [0.45, 15], [0.75, 12.2], [0.95, 9], [1.06, 8.4]];
const THIGH_B: Prof = [[-0.1, 14], [0.2, 14], [0.5, 12.8], [0.8, 9.8], [1, 8.4], [1.06, 8]];
const SHIN_F: Prof = [[-0.06, 8], [0.2, 6.5], [0.6, 5.5], [0.95, 4.5], [1.05, 4.5]];
const SHIN_B: Prof = [[-0.06, 7.5], [0.18, 11.2], [0.36, 11], [0.62, 7], [0.88, 4.6], [1.05, 4.3]];
const UPPER_F: Prof = [[-0.14, 9.5], [0.04, 11.5], [0.25, 9.6], [0.55, 9], [0.85, 6.6], [1.06, 5.8]];
const UPPER_B: Prof = [[-0.14, 10.5], [0.04, 12], [0.3, 10], [0.55, 9], [0.85, 6.6], [1.06, 5.8]];
const FORE_F: Prof = [[-0.06, 5.8], [0.25, 6.8], [0.6, 5], [1, 3.8], [1.06, 3.8]];
const FORE_B: Prof = [[-0.06, 5.8], [0.2, 7.2], [0.55, 5.4], [1, 3.8], [1.06, 3.8]];
const TORSO_F: Prof = [[-0.2, 8], [-0.06, 15], [0.15, 16], [0.4, 15], [0.62, 17], [0.8, 19.5], [0.93, 17], [1.05, 9]];
const TORSO_B: Prof = [[-0.2, 7], [-0.1, 16.5], [0.05, 16.5], [0.28, 14], [0.5, 15.5], [0.75, 18.5], [0.92, 17], [1.05, 9]];
const NECK_F: Prof = [[-0.3, 8], [0.4, 7], [1, 7]];
const NECK_B: Prof = [[-0.3, 12], [0.4, 7.5], [1, 7.5]];

/* ---------- profiles, front view (front = outer side) ---------- */

const F_TORSO: Prof = [[-0.2, 17], [-0.02, 19], [0.2, 17.5], [0.42, 17], [0.66, 20], [0.86, 23], [0.97, 20], [1.05, 9]];
const F_THIGH_OUT: Prof = [[-0.1, 15], [0.2, 14.5], [0.6, 12.4], [0.95, 8.6], [1.06, 8]];
const F_THIGH_IN: Prof = [[-0.1, 12], [0.3, 12.6], [0.7, 11.4], [0.95, 8.6], [1.06, 8]];
const F_SHIN_OUT: Prof = [[-0.06, 8], [0.25, 9.6], [0.62, 6.8], [1, 4.6], [1.05, 4.6]];
const F_SHIN_IN: Prof = [[-0.06, 8], [0.2, 10.4], [0.5, 7.6], [1, 4.6], [1.05, 4.6]];
const F_UPPER_OUT: Prof = [[-0.14, 10], [0.06, 12.5], [0.3, 10], [0.6, 8.6], [1.06, 6]];
const F_UPPER_IN: Prof = [[-0.14, 6], [0.2, 7.5], [0.6, 8], [1.06, 6]];
const F_NECK: Prof = [[-0.3, 9], [0.4, 7.5], [1, 7.5]];

/* ---------- hands, feet, heads ---------- */

/** A loose fist, side on: along the forearm, front (palm side) to +v. */
const HAND: V[] = [[-2, 4.8], [5, 6.4], [11, 6], [15, 3], [15.5, -1.5], [12, -5], [5, -5.6], [-2, -4.4]];
/** A bare foot, side on: u from the ankle toward the toes, v up. */
const FOOT: V[] = [[-7.5, 2], [-9, -3], [-6, -7.4], [4, -7.6], [14, -7.2], [22, -6.6], [25.5, -4.4], [24, -1.6], [16, 0.4], [8, 3.2], [3, 7.5], [-4, 8.5]];
/** A foot seen from the front, toes toward the viewer: u along the leg's foot direction. */
const FOOT_FRONT: V[] = [[-3, -6], [6, -7], [13, -5], [15.5, 0], [13, 5], [6, 7], [-3, 6], [-6, 0]];
/** A head in profile: u toward the face, v up. Bald, no features but the nose, lips and an ear. */
const HEAD: V[] = [
  [-15, 3], [-13.5, 11], [-6, 16.5], [4, 16.6], [11.5, 12], [14.5, 5], [15, 0.5], [18.4, -3.4], [15.4, -5.4], [16, -8.2], [14.2, -12.4], [8.5, -15.6], [2, -14], [-5, -12.5], [-12, -6],
];
const EAR: V[] = [[-1, 2.5], [-4.5, 3.2], [-5.6, -1], [-3.2, -4.4]];
const JAW: V[] = [[12.5, -13.4], [6, -15], [-1, -13.6]];

/* ---------- the figure ---------- */

export interface Drawn {
  far: string;
  body: string;
  near: string;
}

export function drawFigure(p: Pose, j: Joints): Drawn {
  return p.view === "front" ? front(p, j) : side(p, j);
}

function hand(elbow: V, wrist: V, flip = false): V[] {
  const v = sub(wrist, elbow);
  const L = Math.hypot(v[0], v[1]) || 1;
  const d: V = [v[0] / L, v[1] / L];
  let n: V = [d[1], -d[0]];
  if (flip) n = [-n[0], -n[1]];
  return placed(plus(wrist, mul(d, -1)), d, n, HAND);
}

function side(p: Pose, j: Joints): Drawn {
  const headAngle = p.head ?? p.torso;
  const up = (a: number): V => [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];

  const torso: Part = { a: j.hip, b: j.shoulder, front: TORSO_F, back: TORSO_B, t0: -0.2, t1: 1.05 };
  const neckEnd = j.head;
  const neck: Part = { a: j.shoulder, b: neckEnd, front: NECK_F, back: NECK_B, t0: -0.3, t1: 0.6, capStart: false };
  const faceDir = up(headAngle - 90);
  const headUp = up(headAngle);
  const head = placed(j.head, faceDir, headUp, HEAD);
  const ear = placed(j.head, faceDir, headUp, EAR);
  const jaw = placed(j.head, faceDir, headUp, JAW);

  const leg = (i: 0 | 1) => {
    const thigh: Part = { a: j.hipAt[i], b: j.knee[i], front: THIGH_F, back: THIGH_B, t0: -0.1, t1: 1.06 };
    const shin: Part = { a: j.knee[i], b: j.ankle[i], front: SHIN_F, back: SHIN_B, t0: -0.06, t1: 1.05 };
    const fd = sub(j.toe[i], j.ankle[i]);
    const fl = Math.hypot(fd[0], fd[1]) || 1;
    const along: V = [fd[0] / fl, fd[1] / fl];
    const foot = placed(j.ankle[i], along, [along[1], -along[0]], FOOT);
    return {
      shapes: [thigh, shin].map(outline).concat([foot]),
      details: [
        ...lines(thigh, [
          [[0.22, 0.42], [0.55, 0.36], [0.86, 0.58]],
          [[0.88, 0.8], [0.97, 0.52], [1.03, 0.7]],
          [[0.5, -0.55], [0.75, -0.5]],
        ]),
        ...lines(shin, [[[0.08, -0.62], [0.3, -0.3], [0.58, -0.52]]]),
      ],
      thigh,
    };
  };
  const arm = (i: 0 | 1) => {
    const upper: Part = { a: j.shoulderAt[i], b: j.elbow[i], front: UPPER_F, back: UPPER_B, t0: -0.14, t1: 1.06 };
    const fore: Part = { a: j.elbow[i], b: j.hand[i], front: FORE_F, back: FORE_B, t0: -0.06, t1: 1.02 };
    return {
      shapes: [upper, fore].map(outline).concat([hand(j.elbow[i], j.hand[i])]),
      details: [
        ...lines(upper, [
          [[0.36, 0.8], [0.26, 0.2], [0.32, -0.7]],
          [[0.5, -0.1], [0.84, 0.05]],
        ]),
        ...lines(fore, [[[0.1, 0.4], [0.45, 0.05]]]),
      ],
    };
  };

  const torsoDetails = lines(torso, [
    [[0.64, 0.98], [0.69, 0.5], [0.82, 0.22]],
    [[0.52, 0.98], [0.53, 0.76]],
    [[0.4, 0.98], [0.41, 0.78]],
    [[0.3, 0.6], [0.46, 0.5], [0.58, 0.56]],
    [[0.84, -0.25], [0.66, -0.5], [0.5, -0.56]],
  ]);

  // Shorts: over the hips and the top of each thigh, with a waistband and a fold.
  const pelvis: Part = { ...torso, t0: -0.21, t1: 0.25, capEnd: false, grow: 1.4 };
  const shortsLeg = (thigh: Part): Part => ({ ...thigh, t0: -0.12, t1: 0.38, capStart: false, capEnd: false, grow: 2.2 });
  const shortsDetails = (thigh: Part) => [
    ...lines(pelvis, [[[0.2, -1], [0.21, 0], [0.2, 1]]]),
    ...lines(shortsLeg(thigh), [[[0.08, 0.55], [0.3, 0.3]]]),
  ];

  const farLeg = leg(0);
  const nearLeg = leg(1);
  const farArm = arm(0);
  const nearArm = arm(1);
  const headGroup: Group = { shapes: [head], details: [ear] };
  const body = draw({ shapes: [outline(torso), outline(neck), ...(p.headOver ? [] : [head])], details: [...torsoDetails, ...(p.headOver ? [] : [ear])] });

  return {
    far: draw(farArm) + draw(farLeg) + draw({ shapes: [outline(shortsLeg(farLeg.thigh))], details: [] }),
    body: body + (p.headOver ? draw(headGroup) : ""),
    near: draw(nearLeg) + draw({ shapes: [outline(pelvis), outline(shortsLeg(nearLeg.thigh))], details: shortsDetails(nearLeg.thigh) }) + draw(nearArm),
  };
}

function front(p: Pose, j: Joints): Drawn {
  const torso: Part = { a: j.hip, b: j.shoulder, front: F_TORSO, back: F_TORSO, t0: -0.2, t1: 1.05 };
  const neck: Part = { a: j.shoulder, b: j.head, front: F_NECK, back: F_NECK, t0: -0.3, t1: 0.5, capStart: false };
  const headUp: V = [Math.sin(((p.head ?? p.torso) * Math.PI) / 180), Math.cos(((p.head ?? p.torso) * Math.PI) / 180)];
  const across: V = [-headUp[1], headUp[0]];
  const s = p.torsoScale ?? 1;
  const ellipse = (c: V, rx: number, ry: number): V[] =>
    Array.from({ length: 12 }, (_, k) => {
      const a = (2 * Math.PI * k) / 12;
      return plus(plus(c, mul(across, rx * Math.cos(a))), mul(headUp, ry * Math.sin(a)));
    });
  const head = ellipse(j.head, 13.5, 17 * Math.max(s, 0.8));
  const ears = [ellipse(plus(j.head, mul(across, -13.5)), 3, 5), ellipse(plus(j.head, mul(across, 13.5)), 3, 5)];

  const leg = (i: 0 | 1) => {
    const flip = i === 0;
    const thigh: Part = { a: j.hipAt[i], b: j.knee[i], front: F_THIGH_OUT, back: F_THIGH_IN, flip, t0: -0.1, t1: 1.06 };
    const shin: Part = { a: j.knee[i], b: j.ankle[i], front: F_SHIN_OUT, back: F_SHIN_IN, flip, t0: -0.06, t1: 1.05 };
    const fd = sub(j.toe[i], j.ankle[i]);
    const fl = Math.hypot(fd[0], fd[1]) || 1;
    const along: V = [fd[0] / fl, fd[1] / fl];
    const foot = placed(j.ankle[i], along, [along[1], -along[0]], FOOT_FRONT);
    return {
      shapes: [thigh, shin].map(outline).concat([foot]),
      details: [
        ...lines(thigh, [
          [[0.6, -0.55], [0.82, -0.55], [0.95, -0.2]],
          [[0.3, 0.4], [0.62, 0.28], [0.86, 0.2]],
          [[0.95, -0.28], [1.0, 0], [0.95, 0.28]],
        ]),
        ...lines(shin, [[[0.12, -0.5], [0.4, -0.38]]]),
      ],
      thigh,
    };
  };
  const arm = (i: 0 | 1) => {
    const flip = i === 0;
    const upper: Part = { a: j.shoulderAt[i], b: j.elbow[i], front: F_UPPER_OUT, back: F_UPPER_IN, flip, t0: -0.14, t1: 1.06 };
    const fore: Part = { a: j.elbow[i], b: j.hand[i], front: FORE_F, back: FORE_B, flip, t0: -0.06, t1: 1.02 };
    return {
      shapes: [upper, fore].map(outline).concat([hand(j.elbow[i], j.hand[i], flip)]),
      details: [...lines(upper, [[[0.34, 0.9], [0.22, 0.2], [0.3, -0.7]]]), ...lines(fore, [[[0.12, 0.3], [0.55, -0.1]]])],
    };
  };

  const pecs: [number, number][][] = [[[0.95, 0.06], [0.73, 0.08], [0.69, 0.5], [0.75, 0.86]]];
  const obliques: [number, number][][] = [[[0.24, 0.46], [0.45, 0.52], [0.62, 0.56]]];
  const torsoDetails =
    s < 0.8
      ? lines(torso, [[[0.3, -0.5], [0.6, -0.4]], [[0.3, 0.5], [0.6, 0.4]]])
      : lines(torso, [
          [[0.73, 0], [0.94, 0]],
          ...pecs,
          ...mirror(pecs),
          [[0.24, 0], [0.66, 0]],
          [[0.56, -0.34], [0.57, 0], [0.56, 0.34]],
          [[0.45, -0.33], [0.46, 0], [0.45, 0.33]],
          [[0.34, -0.3], [0.35, 0], [0.34, 0.3]],
          ...obliques,
          ...mirror(obliques),
        ]);

  const legs = [leg(0), leg(1)];
  const pelvis: Part = { ...torso, t0: -0.12, t1: 0.2, capStart: false, capEnd: false, grow: 1.6 };
  // A thigh pointing at the viewer (seated) is short on the page, so its shorts cover most of it and end rounded.
  const seated = p.legs.some((l) => (l.thighScale ?? 1) < 0.7);
  const shortsLeg = (thigh: Part, i: 0 | 1): Part => {
    const k = p.legs[i].thighScale ?? 1;
    return k < 0.7
      ? { ...thigh, t0: -0.18, t1: Math.min(0.85, 0.32 / k), capStart: false, capEnd: true, grow: 2.6 }
      : { ...thigh, t0: -0.18, t1: 0.32, capStart: false, capEnd: false, grow: 2.6 };
  };
  const shorts: Group = {
    shapes: [outline(pelvis), ...legs.map((l, i) => outline(shortsLeg(l.thigh, i as 0 | 1)))],
    details: lines(pelvis, seated ? [[[0.19, -1], [0.2, 0], [0.19, 1]]] : [[[0.19, -1], [0.2, 0], [0.19, 1]], [[0.06, 0], [-0.16, 0.02]]]),
  };
  const headGroup = draw({ shapes: ears, details: [] }) + draw({ shapes: [head], details: [] });
  const body = draw({ shapes: [outline(torso), outline(neck)], details: torsoDetails });
  return {
    far: "",
    body: legs.map(draw).join("") + body + draw(shorts) + headGroup,
    near: draw(arm(0)) + draw(arm(1)),
  };
}
