/**
 * Our own exercise drawings: a jointed figure posed by angles, with simple
 * props, drawn as clean line art in the spirit of the Everkinetic set.
 *
 * Pure: a pose in, an SVG string out. Every angle is absolute and measured
 * the same way: 0 points straight down, 90 forward (to the right, the way the
 * figure faces), 180 straight up, -90 backward. In the front view, 90 is out
 * to that side instead of forward.
 *
 * Coordinates are model units with y pointing down and the floor at y = 0.
 * A drawing's two frames are fitted to the canvas together, with the same
 * scale, so the movement between them reads true.
 */

export type V = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
export const dir = (a: number, len: number): V => [Math.sin(rad(a)) * len, Math.cos(rad(a)) * len];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Body proportions, model units. */
export const BODY = {
  torso: 82,
  neck: 10,
  head: 17,
  upperArm: 46,
  forearm: 42,
  thigh: 66,
  shin: 62,
  foot: 22,
  shoulderHalf: 23,
  hipHalf: 14,
};

const W = { torso: 40, torsoFront: 50, neck: 13, upperArm: 17, forearm: 14, thigh: 25, shin: 19, foot: 10, hand: 7.5 };
const LINE = 3.5;
const INK = "#1a1a1a";
const NEAR = "#ffffff";
const FAR = "#d6d6d6";

export interface Arm {
  upper: number;
  fore: number;
  /** Foreshortening, when the arm points toward the viewer: 1 is full length. */
  scale?: number;
}
export interface Leg {
  thigh: number;
  shin: number;
  /** Foot angle; default 90, flat and pointing forward. */
  foot?: number;
  /** Foreshortening of the thigh, when it points toward the viewer (seated, front view). */
  thighScale?: number;
}
export interface Pose {
  view?: "side" | "front";
  hip: V;
  /** Hip to shoulder; 180 is upright. */
  torso: number;
  /** Foreshortening of the torso, when it leans toward the viewer. */
  torsoScale?: number;
  /** Draw the head over the torso (a head bowed toward the viewer). */
  headOver?: boolean;
  /** Neck and head; defaults to the torso's angle. */
  head?: number;
  /** Side view: [far, near]. Front view: [screen left, screen right]. */
  arms: [Arm, Arm];
  legs: [Leg, Leg];
}

export interface Joints {
  hip: V;
  shoulder: V;
  head: V;
  /** Index 0 is far (side) or screen left (front); 1 is near or screen right. */
  shoulderAt: [V, V];
  elbow: [V, V];
  hand: [V, V];
  hipAt: [V, V];
  knee: [V, V];
  ankle: [V, V];
  toe: [V, V];
}

export function joints(p: Pose): Joints {
  const front = p.view === "front";
  const shoulder = add(p.hip, dir(p.torso, BODY.torso * (p.torsoScale ?? 1)));
  const head = add(shoulder, dir(p.head ?? p.torso, (BODY.neck + BODY.head) * (p.torsoScale ?? 1)));
  // Across the body: perpendicular to the torso, toward screen right.
  const across = (half: number): V => dir(p.torso - 90, half);
  const side = (i: number, a: number, len: number): V => {
    const [x, y] = dir(a, len);
    return front && i === 0 ? [-x, y] : [x, y];
  };
  const shoulderAt: [V, V] = front
    ? [add(shoulder, across(-BODY.shoulderHalf)), add(shoulder, across(BODY.shoulderHalf))]
    : [add(shoulder, [-2, -1]), shoulder];
  const hipAt: [V, V] = front ? [add(p.hip, across(-BODY.hipHalf)), add(p.hip, across(BODY.hipHalf))] : [add(p.hip, [-2, -1]), p.hip];
  const elbow = [0, 1].map((i) => add(shoulderAt[i], side(i, p.arms[i].upper, BODY.upperArm * (p.arms[i].scale ?? 1)))) as [V, V];
  const hand = [0, 1].map((i) => add(elbow[i], side(i, p.arms[i].fore, BODY.forearm * (p.arms[i].scale ?? 1)))) as [V, V];
  const knee = [0, 1].map((i) => add(hipAt[i], side(i, p.legs[i].thigh, BODY.thigh * (p.legs[i].thighScale ?? 1)))) as [V, V];
  const ankle = [0, 1].map((i) => add(knee[i], side(i, p.legs[i].shin, BODY.shin))) as [V, V];
  const toe = [0, 1].map((i) => add(ankle[i], side(i, p.legs[i].foot ?? (front ? 30 : 90), front ? 12 : BODY.foot))) as [V, V];
  return { hip: p.hip, shoulder, head, shoulderAt, elbow, hand, hipAt, knee, ankle, toe };
}

/** A bench or seat top, above the floor, in proportion to the figure. */
export const BENCH = 64;

/* ---------- drawing primitives ---------- */

const f = (n: number) => Math.round(n * 10) / 10;
const pts = (ps: V[]) => ps.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");

/** A limb chain: an outline pass, then a fill pass, so it reads as one shape. */
function chain(segments: { a: V; b: V; w: number }[], fill: string, cap: { at: V; r: number }[] = []): string {
  const line = (s: { a: V; b: V; w: number }, w: number, colour: string) =>
    `<line x1="${f(s.a[0])}" y1="${f(s.a[1])}" x2="${f(s.b[0])}" y2="${f(s.b[1])}" stroke="${colour}" stroke-width="${f(w)}" stroke-linecap="round"/>`;
  const dot = (c: { at: V; r: number }, r: number, colour: string) => `<circle cx="${f(c.at[0])}" cy="${f(c.at[1])}" r="${f(r)}" fill="${colour}"/>`;
  return [
    ...segments.map((s) => line(s, s.w + LINE * 2, INK)),
    ...cap.map((c) => dot(c, c.r + LINE, INK)),
    ...segments.map((s) => line(s, s.w, fill)),
    ...cap.map((c) => dot(c, c.r, fill)),
  ].join("");
}

export type Layer = "back" | "mid" | "front";
export interface Prop {
  layer: Layer;
  svg: string;
  /** Points that must stay on the canvas. */
  pts: V[];
}

const stroke = `stroke="${INK}" stroke-width="${LINE}" stroke-linejoin="round" stroke-linecap="round"`;

/** A filled polygon: pads, seats, frames. */
export function poly(ps: V[], layer: Layer = "back", fill = NEAR): Prop {
  return { layer, svg: `<polygon points="${pts(ps)}" fill="${fill}" ${stroke}/>`, pts: ps };
}
/** A plain line: cables, bands, frames. */
export function line(a: V, b: V, layer: Layer = "back", opts: { width?: number; dash?: boolean } = {}): Prop {
  const w = opts.width ?? LINE;
  return {
    layer,
    svg: `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"${opts.dash ? ' stroke-dasharray="7 6"' : ""}/>`,
    pts: [a, b],
  };
}
export function circle(c: V, r: number, layer: Layer = "front", fill = NEAR): Prop {
  return { layer, svg: `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="${fill}" ${stroke}/>`, pts: [add(c, [-r, -r]), add(c, [r, r])] };
}
/** A rectangle from a corner, rotated about that corner by `angle` degrees clockwise. */
export function rect(at: V, w: number, h: number, angle = 0, layer: Layer = "back", fill = NEAR): Prop {
  const r = rad(angle);
  const rot = ([x, y]: V): V => add(at, [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]);
  return poly([rot([0, 0]), rot([w, 0]), rot([w, h]), rot([0, h])], layer, fill);
}
/** A pad of thickness t lying along a to b, on the side away from the body (`up` is -1 for above the line). */
export function pad(a: V, b: V, t = 12, side: 1 | -1 = 1, layer: Layer = "back"): Prop {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const n: V = [(-dy / len) * t * side, (dx / len) * t * side];
  return poly([a, b, add(b, n), add(a, n)], layer);
}
/** A flat bench: pad top at height h (positive, above the floor), from x1 to x2. */
export function bench(x1: number, x2: number, h = BENCH, layer: Layer = "back"): Prop[] {
  return [
    rect([x1 + 8, -h + 10], 8, h - 10, 0, layer),
    rect([x2 - 16, -h + 10], 8, h - 10, 0, layer),
    rect([x1, -h], x2 - x1, 12, 0, layer),
  ];
}
/** A barbell seen end-on: the plate face and the sleeve. */
export function plate(c: V, r = 24, layer: Layer = "front"): Prop[] {
  return [circle(c, r, layer), circle(c, 5, layer, INK)];
}
/** A dumbbell seen end-on (the head) in the hand. */
export function dumbbellEnd(c: V, layer: Layer = "front"): Prop[] {
  return [circle(c, 11, layer), circle(c, 3, layer, INK)];
}
/** A dumbbell side-on: handle with a head at each end, along `angle`. */
export function dumbbell(c: V, angle = 90, layer: Layer = "front"): Prop[] {
  const e1 = add(c, dir(angle, 17));
  const e2 = add(c, dir(angle, -17));
  const head = (at: V) => {
    const a = dir(angle, 6);
    const n = dir(angle + 90, 13);
    return poly([add(add(at, a), n), add(add(at, a), [-n[0], -n[1]]), add(add(at, [-a[0], -a[1]]), [-n[0], -n[1]]), add(add(at, [-a[0], -a[1]]), n)], layer);
  };
  return [line(e1, e2, layer, { width: 5 }), head(e1), head(e2)];
}
/** A barbell side-on (seen from the front): bar with plates at each end. */
export function barFront(c: V, half = 70, layer: Layer = "front"): Prop[] {
  const l: V = add(c, [-half, 0]);
  const r: V = add(c, [half, 0]);
  return [
    line(add(l, [-14, 0]), add(r, [14, 0]), layer, { width: 5 }),
    rect(add(l, [-6, -22]), 9, 44, 0, layer),
    rect(add(r, [-3, -22]), 9, 44, 0, layer),
  ];
}
/** A cable from a pulley to the hand, with the pulley on its tower. */
export function cable(pulley: V, to: V, opts: { tower?: [number, number]; layer?: Layer } = {}): Prop[] {
  const out: Prop[] = [];
  if (opts.tower) out.push(rect([pulley[0] - 7, opts.tower[0]], 14, opts.tower[1] - opts.tower[0], 0, "back", FAR));
  out.push(line(pulley, to, opts.layer ?? "back", { width: 2.5 }));
  out.push(circle(pulley, 7, "back"));
  return out;
}
/** A handle at the hand. */
export function handle(c: V, layer: Layer = "front"): Prop {
  return circle(c, 6, layer);
}
export function floorProp(): Prop {
  return { layer: "back", svg: "", pts: [[0, 0]] };
}

/* ---------- the figure ---------- */

function figure(p: Pose): { far: string; body: string; near: string } {
  const j = joints(p);
  const front = p.view === "front";
  const leg = (i: 0 | 1, fill: string) =>
    chain(
      [
        { a: j.hipAt[i], b: j.knee[i], w: W.thigh },
        { a: j.knee[i], b: j.ankle[i], w: W.shin },
        { a: j.ankle[i], b: j.toe[i], w: W.foot },
      ],
      fill,
    );
  const arm = (i: 0 | 1, fill: string) =>
    chain(
      [
        { a: j.shoulderAt[i], b: j.elbow[i], w: W.upperArm },
        { a: j.elbow[i], b: j.hand[i], w: W.forearm },
      ],
      fill,
      [{ at: j.hand[i], r: W.hand }],
    );
  const neckEnd = add(j.shoulder, dir(p.head ?? p.torso, BODY.neck * (p.torsoScale ?? 1)));
  // A small nose shows which way the figure faces; none when it faces the viewer.
  const nose = front ? [] : [{ at: add(j.head, dir((p.head ?? p.torso) - 90, BODY.head - 1)), r: 4 }];
  const body = chain(
    [
      { a: j.hip, b: j.shoulder, w: front ? W.torsoFront : W.torso },
      { a: j.shoulder, b: neckEnd, w: W.neck },
    ],
    NEAR,
    p.headOver ? [] : [...nose, { at: j.head, r: BODY.head }],
  ) + (p.headOver ? chain([], NEAR, [{ at: j.head, r: BODY.head }]) : "");
  if (front) return { far: "", body: leg(0, NEAR) + leg(1, NEAR) + body + arm(0, NEAR) + arm(1, NEAR), near: "" };
  return { far: arm(0, FAR) + leg(0, FAR), body, near: leg(1, NEAR) + arm(1, NEAR) };
}

/** Every point the figure covers, padded by its thickness, for fitting. */
function figurePoints(p: Pose): V[] {
  const j = joints(p);
  const ps: V[] = [j.hip, j.shoulder, ...j.elbow, ...j.hand, ...j.knee, ...j.ankle, ...j.toe, ...j.shoulderAt, ...j.hipAt];
  const pad = 16;
  return [...ps.flatMap((q) => [add(q, [-pad, -pad]), add(q, [pad, pad])]), add(j.head, [-BODY.head - 6, -BODY.head - 6]), add(j.head, [BODY.head + 6, BODY.head + 6])];
}

export interface Frame {
  /** No pose: the frame is props only (a view from above, drawn with topPerson). */
  pose?: Pose;
  props?: (j: Joints) => Prop[];
}
export interface Drawing {
  frames: [Frame, Frame];
  /** Draw the floor line. Default true. */
  floor?: boolean;
}

export const CANVAS = { width: 400, height: 315 };

/** The two frames as SVG strings, fitted to the canvas with one shared scale. */
export function render(d: Drawing): [string, string] {
  const built = d.frames.map((fr) => {
    const props = fr.props ? fr.props(joints(fr.pose ?? STILL)) : [];
    const fig = fr.pose ? figure(fr.pose) : { far: "", body: "", near: "" };
    return { fig, props, pts: [...(fr.pose ? figurePoints(fr.pose) : []), ...props.flatMap((p) => p.pts)] };
  });
  const all = built.flatMap((b) => b.pts);
  const floor = d.floor ?? true;
  const minX = Math.min(...all.map((p) => p[0]));
  const maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const maxY = floor ? 0 : Math.max(...all.map((p) => p[1]));
  const m = 14;
  const bottom = floor ? 18 : m;
  const scale = Math.min((CANVAS.width - 2 * m) / (maxX - minX), (CANVAS.height - m - bottom) / (maxY - minY), 1.25);
  const tx = (CANVAS.width - (maxX - minX) * scale) / 2 - minX * scale;
  const ty = CANVAS.height - bottom - maxY * scale;
  return built.map((b) => {
    const layer = (l: Layer) => b.props.filter((p) => p.layer === l).map((p) => p.svg).join("");
    const floorLine = floor
      ? `<line x1="${m}" y1="${f(ty)}" x2="${CANVAS.width - m}" y2="${f(ty)}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
      : "";
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS.width}" height="${CANVAS.height}" viewBox="0 0 ${CANVAS.width} ${CANVAS.height}">` +
      `<rect width="100%" height="100%" fill="#fff"/>${floorLine}` +
      `<g transform="translate(${f(tx)} ${f(ty)}) scale(${f(scale * 1000) / 1000})">` +
      layer("back") +
      b.fig.far +
      b.fig.body +
      layer("mid") +
      b.fig.near +
      layer("front") +
      `</g></svg>`
    );
  }) as [string, string];
}

/* ---------- pose helpers ---------- */

/**
 * Put the figure's lowest ankle on the floor (or a given height), keeping
 * everything else. Poses are written with any hip point, then grounded.
 */
export function grounded(p: Omit<Pose, "hip"> & { hip?: V }, opts: { x?: number; y?: number; on?: 0 | 1 } = {}): Pose {
  const base: Pose = { ...p, hip: p.hip ?? [0, 0] } as Pose;
  const j = joints(base);
  const footY = (i: number) => Math.max(j.ankle[i][1], j.toe[i][1]) + W.foot / 2 + LINE;
  const lowest = opts.on ?? (footY(0) > footY(1) ? 0 : 1);
  const dy = (opts.y ?? 0) - footY(lowest);
  return { ...base, hip: [base.hip[0] + (opts.x ?? 0), base.hip[1] + dy] };
}

/** Move a pose so a joint lands on a point. */
export function pinned(p: Pose, joint: (j: Joints) => V, at: V): Pose {
  const now = joint(joints(p));
  return { ...p, hip: [p.hip[0] + at[0] - now[0], p.hip[1] + at[1] - now[1]] };
}

/** The bottom of a seated figure's hips, for putting it on a seat. */
export const SEAT = W.torso / 2 + LINE;

/* ---------- solving limbs from where the hands and feet go ---------- */

const angleOf = (v: V) => (Math.atan2(v[0], v[1]) * 180) / Math.PI;

/**
 * Two-link reach: the angles of the upper and lower segment from `from` to
 * `to`. `bend` 1 puts the middle joint on the forward side (knees), -1 on the
 * back side (elbows hanging at the sides bend forward with -1 in a side view).
 */
export function reach(from: V, to: V, l1: number, l2: number, bend: 1 | -1): [number, number] {
  const d = Math.min(Math.hypot(to[0] - from[0], to[1] - from[1]), l1 + l2 - 0.01);
  const base = angleOf([to[0] - from[0], to[1] - from[1]]);
  const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const alpha = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  const a1 = base + bend * alpha;
  const mid = add(from, dir(a1, l1));
  return [a1, angleOf([to[0] - mid[0], to[1] - mid[1]])];
}

export interface Spec {
  view?: "side" | "front";
  hip: V;
  torso: number;
  torsoScale?: number;
  headOver?: boolean;
  head?: number;
  /** Absolute hand positions, or angles. Side view: [far, near]. */
  hands?: [V, V];
  arms?: [Arm, Arm];
  /** Which way each elbow bends: 1 forward/out, -1 back/in. Default -1 (side), 1 (front). */
  elbows?: [1 | -1, 1 | -1];
  /** Absolute ankle positions, or angles. */
  ankles?: [V, V];
  legs?: [Leg, Leg];
  knees?: [1 | -1, 1 | -1];
  feet?: [number, number];
}

/** A pose from where its hands and feet are. */
export function solve(s: Spec): Pose {
  const front = s.view === "front";
  const shell: Pose = {
    view: s.view,
    hip: s.hip,
    torso: s.torso,
    torsoScale: s.torsoScale,
    headOver: s.headOver,
    head: s.head,
    arms: s.arms ?? [{ upper: 0, fore: 0 }, { upper: 0, fore: 0 }],
    legs: s.legs ?? [{ thigh: 0, shin: 0 }, { thigh: 0, shin: 0 }],
  };
  const j = joints(shell);
  // In the front view the screen-left side is mirrored, so solve it mirrored.
  const m = (i: number, v: V): V => (front && i === 0 ? [-v[0], v[1]] : v);
  const solveSide = (i: number, from: V, to: V, l1: number, l2: number, bend: 1 | -1) => {
    const rel: V = m(i, [to[0] - from[0], to[1] - from[1]]);
    return reach([0, 0], rel, l1, l2, bend);
  };
  const arms = s.hands
    ? ([0, 1].map((i) => {
        const [upper, fore] = solveSide(i, j.shoulderAt[i], s.hands![i], BODY.upperArm, BODY.forearm, s.elbows?.[i] ?? (front ? 1 : -1));
        return { upper, fore };
      }) as [Arm, Arm])
    : shell.arms;
  const legs = s.ankles
    ? ([0, 1].map((i) => {
        const [thigh, shin] = solveSide(i, j.hipAt[i], s.ankles![i], BODY.thigh, BODY.shin, s.knees?.[i] ?? 1);
        return { thigh, shin, foot: s.feet?.[i] };
      }) as [Leg, Leg])
    : shell.legs.map((l, i) => ({ ...l, foot: s.feet?.[i] ?? l.foot })) as [Leg, Leg];
  return { ...shell, arms, legs };
}

/** The ankle height for a foot flat on the floor (or on a surface at y). */
export const ANKLE = -(W.foot / 2 + LINE);

const STILL: Pose = { hip: [0, -130], torso: 180, arms: [{ upper: 0, fore: 0 }, { upper: 0, fore: 0 }], legs: [{ thigh: 0, shin: 0 }, { thigh: 0, shin: 0 }] };

/**
 * A person seen from above, facing down the page: shoulders, head (nose
 * toward the bottom), both arms reaching to `hand`, elbows bowed out by `bow`.
 */
export function topPerson(hand: V, bow: number): Prop {
  const half = 30;
  const arms = [-1, 1].map((s) => {
    const sh: V = [s * half, 0];
    const m = mid(sh, hand);
    const elbow: V = [m[0] + s * bow, m[1]];
    return chain(
      [
        { a: sh, b: elbow, w: W.upperArm },
        { a: elbow, b: hand, w: W.forearm },
      ],
      NEAR,
      [{ at: hand, r: W.hand }],
    );
  });
  const body = chain([{ a: [-half, 0], b: [half, 0], w: 34 }], NEAR) + chain([], NEAR, [{ at: [0, 16], r: 4 }, { at: [0, 0], r: BODY.head }]);
  return { layer: "front", svg: arms.join("") + body, pts: [[-half - 24, -24], [half + 24, 24], add(hand, [-16, -16]), add(hand, [16, 16])] };
}
