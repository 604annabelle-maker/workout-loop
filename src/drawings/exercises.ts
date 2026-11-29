/**
 * Our own drawing of every exercise that has no Everkinetic one, by
 * catalogue ID. Each is two frames, start and end, posed with figure.ts and
 * checked by eye against the exercise's form line before it went in.
 *
 * Side views face right. Units are the figure's (a shin is 62).
 */

import {
  add,
  ANKLE,
  BENCH,
  BODY,
  bench,
  cable,
  circle,
  dir,
  dumbbell,
  dumbbellEnd,
  grounded,
  handle,
  line,
  pad,
  pinned,
  plate,
  poly,
  rect,
  SEAT,
  solve,
  type Arm,
  type Drawing,
  type Joints,
  type Pose,
  type Prop,
  type Spec,
  topPerson,
  type V,
} from "./figure";

/* ---------- shared positions ---------- */

const STAND_Y = ANKLE - BODY.thigh - BODY.shin + 0.5;
const SIT_Y = -BENCH - SEAT;
const shoulderOf = (hip: V, torso: number, scale = 1): V => add(hip, dir(torso, BODY.torso * scale));
/** A point on the torso, `up` from the hip, `out` in front of it. */
const onTorso = (hip: V, torso: number, up: number, out: number): V => add(add(hip, dir(torso, up)), dir(torso - 90, out));
const angleTo = (a: V, b: V) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
const hang = (a = 0): Arm => ({ upper: a, fore: a });
const both = <T>(x: T): [T, T] => [x, x];
const mid2 = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Standing, side view, feet under the hips. */
function stand(over: Partial<Spec> = {}): Pose {
  return solve({ hip: [0, STAND_Y], torso: 180, ankles: [[-2, ANKLE], [0, ANKLE]], arms: both(hang(2)), ...over });
}
/** Standing, front view. */
function standFront(over: Partial<Spec> = {}): Pose {
  return solve({ view: "front", hip: [0, STAND_Y], torso: 180, ankles: [[-16, ANKLE], [16, ANKLE]], arms: both(hang(8)), ...over });
}
/** Seated on a bench, side view, feet flat in front. */
function sitSide(over: Partial<Spec> = {}): Pose {
  return solve({ hip: [0, SIT_Y], torso: 180, ankles: [[60, ANKLE], [64, ANKLE]], ...over });
}
/** Seated on a bench end, front view: thighs toward the viewer. */
function sitFront(over: Partial<Spec> = {}): Pose {
  return solve({
    view: "front",
    hip: [0, SIT_Y],
    torso: 180,
    legs: both({ thigh: 56, shin: 4, thighScale: 0.45 }),
    arms: both(hang(8)),
    ...over,
  });
}

const benchEnd = (j: Joints, width = 64): Prop[] => {
  const top = j.hip[1] + SEAT;
  return [rect([j.hip[0] - width / 2, top], width, 12), rect([j.hip[0] - 8, top + 12], 16, -top - 12)];
};
const benchUnder = (j: Joints, back = 40, front = 40): Prop[] => bench(j.hip[0] - back, j.hip[0] + front, -(j.hip[1] + SEAT));
const dbs = (j: Joints, angle = 90): Prop[] => [...dumbbell(j.hand[0], angle, "mid"), ...dumbbell(j.hand[1], angle)];
const post = (x: number, top = -250): Prop => rect([x - 6, top], 12, -top, 0, "back", "#d6d6d6");
const tower = (x: number, top = -290): Prop => rect([x - 9, top], 18, -top, 0, "back", "#d6d6d6");
const band = (a: V, b: V): Prop => line(a, b, "front", { width: 3, dash: true });
/** A seat's back pad, touching the figure's back from the hip to above the shoulders. */
const backPad = (hip: V, torso: number): Prop[] => [pad(onTorso(hip, torso, -6, -23), onTorso(hip, torso, 100, -23), 14, -1, "back")];
/** A bar overhead, seen end-on, with its frame. */
const bar = (at: V): Prop[] => [line(at, add(at, [0, -40]), "back", { width: 5 }), circle(at, 7, "front")];
const ring = (c: V, r: number): Prop => ({ layer: "back", svg: `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="none" stroke="#1a1a1a" stroke-width="2.5" stroke-dasharray="6 5"/>`, pts: [add(c, [-r, -r]), add(c, [r, r])] });

/* ---------- lower body ---------- */

const gobletHands = (hip: V, torso: number): [V, V] => {
  const c = onTorso(hip, torso, 62, 24);
  return [c, c];
};
function squat(hip: V, torso: number, extra: Partial<Spec> = {}): Pose {
  return solve({ hip, torso, ankles: [[-2, ANKLE], [0, ANKLE]], ...extra });
}

const lunge = (hip: V, torso: number, over: Partial<Spec> = {}): Pose =>
  solve({ hip, torso, ankles: [[-62, -20], [34, ANKLE]], feet: [28, 90], ...over });

const DRAWINGS: Record<string, Drawing> = {
  Goblet_Squat: {
    frames: [
      { pose: squat([0, STAND_Y], 180, { hands: gobletHands([0, STAND_Y], 180), elbows: [-1, -1] }), props: (j) => dumbbell(j.hand[1], 180) },
      { pose: squat([-34, -62], 158, { hands: gobletHands([-34, -62], 158), elbows: [-1, -1] }), props: (j) => dumbbell(j.hand[1], 158) },
    ],
  },
  Bodyweight_Squat: {
    frames: [
      { pose: squat([0, STAND_Y], 180, { arms: both(hang(4)) }) },
      { pose: squat([-36, -64], 148, { arms: both({ upper: 90, fore: 90 }) }) },
    ],
  },
  Split_Squat_with_Dumbbells: {
    frames: [
      { pose: lunge([-12, -128], 180, { arms: both(hang(2)) }), props: dbs },
      { pose: lunge([-14, -76], 180, { arms: both(hang(2)) }), props: dbs },
    ],
  },
  Bodyweight_Walking_Lunge: {
    frames: [
      { pose: solve({ hip: [-30, STAND_Y], torso: 180, ankles: [[-62, ANKLE], [0, ANKLE]], arms: both(hang(4)) }) },
      { pose: lunge([-14, -76], 180, { arms: both(hang(4)) }) },
    ],
  },
  Bulgarian_Split_Squat: {
    frames: [
      {
        pose: solve({ hip: [-16, -130], torso: 172, ankles: [[-72, -BENCH - 6], [34, ANKLE]], feet: [-100, 90], arms: both(hang(4)) }),
        props: (j) => [...bench(-150, -66), ...dbs(j)],
      },
      {
        pose: solve({ hip: [-22, -82], torso: 162, ankles: [[-72, -BENCH - 6], [34, ANKLE]], feet: [-100, 90], arms: both(hang(6)) }),
        props: (j) => [...bench(-150, -66), ...dbs(j)],
      },
    ],
  },
  Single_Leg_Romanian_Deadlift: {
    frames: [
      { pose: solve({ hip: [0, STAND_Y], torso: 180, ankles: [[-30, -24], [0, ANKLE]], feet: [20, 90], arms: both(hang(2)) }), props: (j: Joints) => dumbbell(j.hand[0], 90, "mid") },
      { pose: solve({ hip: [-6, -122], torso: 98, legs: [{ thigh: -84, shin: -86, foot: -10 }, { thigh: 8, shin: 0 }], arms: both(hang(0)) }), props: (j: Joints) => dumbbell(j.hand[0], 90, "mid") },
    ].map((f) => ({ ...f, pose: grounded(f.pose, { on: 1 }) })) as Drawing["frames"],
  },
  "Stiff-Legged_Dumbbell_Deadlift": {
    frames: [
      { pose: stand({ arms: both(hang(4)) }), props: dbs },
      { pose: solve({ hip: [-40, -130], torso: 100, ankles: [[-2, ANKLE], [0, ANKLE]], arms: both(hang(-2)) }), props: dbs },
    ],
  },
  Bodyweight_Hip_Hinge: {
    frames: [
      { pose: stand({ hands: [add([0, STAND_Y], [-4, -8]), add([0, STAND_Y], [4, -8])], elbows: [-1, -1] }) },
      { pose: solve({ hip: [-34, -126], torso: 108, ankles: [[-2, ANKLE], [0, ANKLE]], hands: [[-30, -132], [-28, -132]], elbows: [-1, -1] }) },
    ],
  },
  Band_Good_Morning: {
    frames: [
      {
        pose: stand({ hands: both(add(shoulderOf([0, STAND_Y], 180), [8, 6])), elbows: [-1, -1] }),
        props: (j) => [band([4, -4], add(j.shoulder, [-4, -4]))],
      },
      {
        pose: solve({ hip: [-40, -130], torso: 100, ankles: [[-2, ANKLE], [0, ANKLE]], hands: both(add(shoulderOf([-40, -130], 100), [-2, 10])), elbows: [-1, -1] }),
        props: (j) => [band([4, -4], add(j.shoulder, [-4, -4]))],
      },
    ],
  },
  Leg_Swings: {
    frames: [
      { pose: grounded(solve({ hip: [0, STAND_Y], torso: 178, legs: [{ thigh: 0, shin: 0 }, { thigh: 62, shin: 70 }], hands: [[44, -150], [44, -150]], elbows: [1, 1] }), { on: 0 }), props: () => [post(52)] },
      { pose: grounded(solve({ hip: [0, STAND_Y], torso: 184, legs: [{ thigh: 0, shin: 0 }, { thigh: -38, shin: -30 }], hands: [[44, -150], [44, -150]], elbows: [1, 1] }), { on: 0 }), props: () => [post(52)] },
    ],
  },
  Weighted_Sissy_Squat: {
    frames: [
      { pose: solve({ hip: [0, STAND_Y], torso: 180, ankles: [[-2, ANKLE], [0, ANKLE]], hands: [[92, -150], [92, -150]], elbows: [1, 1] }), props: () => [post(98)] },
      { pose: solve({ hip: [-8, -84], torso: 205, ankles: [[-2, -20], [0, -20]], feet: [40, 40], hands: [[92, -150], [92, -150]], elbows: [1, 1] }), props: () => [post(98)] },
    ],
  },
  Reverse_Nordic: {
    frames: [
      { pose: solve({ hip: [0, -78], torso: 180, legs: both({ thigh: 0, shin: -90, foot: -90 }), arms: both(hang(0)) }) },
      { pose: solve({ hip: add([0, -12], dir(218, BODY.thigh)), torso: 218, legs: both({ thigh: 38, shin: -90, foot: -90 }), arms: both(hang(38)) }) },
    ].map((f) => ({ pose: { ...f.pose, hip: [f.pose.hip[0], f.pose.hip[1]] as V } })) as Drawing["frames"],
  },
  Natural_Glute_Ham_Raise: {
    frames: [
      {
        pose: solve({ hip: [0, -78], torso: 180, legs: both({ thigh: 0, shin: -90, foot: -90 }), arms: both(hang(4)) }),
        props: (j) => [circle(add(j.ankle[1], [0, -16]), 9, "front"), rect([j.ankle[1][0] - 30, -6], 44, 6, 0, "back")],
      },
      {
        pose: solve({ hip: add([0, -12], dir(122, BODY.thigh)), torso: 122, legs: both({ thigh: -58, shin: -90, foot: -90 }), arms: both({ upper: 28, fore: 28 }) }),
        props: (j) => [circle(add(j.ankle[1], [0, -16]), 9, "front"), rect([j.ankle[1][0] - 30, -6], 44, 6, 0, "back")],
      },
    ],
  },
  Barbell_Hip_Thrust: (() => {
    const sh: V = [-82, -BENCH - 6];
    const ankles: [V, V] = [[44, ANKLE], [46, ANKLE]];
    const frame = (hip: V) => {
      const torso = angleTo(hip, sh);
      return { pose: solve({ hip, torso, head: torso + 25, ankles, hands: both(add(hip, [0, -26])), elbows: [1, 1] }), props: (j: Joints) => [...bench(-170, -74), ...plate(add(j.hip, [0, -26]))] };
    };
    return { frames: [frame([-10, -30]), frame([-2, -76])] };
  })(),
  Barbell_Glute_Bridge: (() => {
    const sh: V = [-84, -16];
    const ankles: [V, V] = [[42, ANKLE], [44, ANKLE]];
    const frame = (hip: V) => {
      const torso = angleTo(hip, sh);
      return { pose: solve({ hip, torso, head: -92, ankles, hands: both(add(hip, [0, -26])), elbows: [1, 1] }), props: (j: Joints) => plate(add(j.hip, [0, -26])) };
    };
    return { frames: [frame([-2, -18]), frame([-2, -64])] };
  })(),
  Single_Leg_Glute_Bridge: (() => {
    const sh: V = [-84, -16];
    const frame = (hip: V, lift: number): Frame => {
      const torso = angleTo(hip, sh);
      const p = solve({ hip, torso, head: -92, ankles: [[42, ANKLE], [42, ANKLE]], arms: both({ upper: 94, fore: 92 }) });
      return { pose: { ...p, legs: [p.legs[0], { thigh: lift, shin: lift, foot: lift + 70 }] } };
    };
    return { frames: [frame([-2, -18], 112), frame([-2, -64], 118)] };
  })(),
  "Single-Leg_Leg_Extension": (() => {
    const machine = (j: Joints): Prop[] => [
      ...benchUnder(j, 34, 64),
      rect([j.hip[0] - 40, j.hip[1] - 70], 12, 76, -8, "back"),
      circle(add(j.ankle[1], [10, -4]), 10, "front"),
      handle(add(j.hip, [14, 14]), "front"),
    ];
    return {
      frames: [
        { pose: sitSide({ ankles: undefined, legs: [{ thigh: 88, shin: 0 }, { thigh: 88, shin: -6 }], hands: both(add([0, SIT_Y], [14, 14])), elbows: [1, 1] }), props: machine },
        { pose: sitSide({ ankles: undefined, legs: [{ thigh: 88, shin: 0 }, { thigh: 86, shin: 84 }], hands: both(add([0, SIT_Y], [14, 14])), elbows: [1, 1] }), props: machine },
      ],
    };
  })(),
  Cable_Hip_Abduction: {
    frames: [
      {
        pose: standFront({ ankles: [[-14, ANKLE - 2], [16, ANKLE]], hands: [[-30, -130], [100, -160]], elbows: [1, 1] }),
        props: (j) => [tower(110), ...cable([110, -18], j.ankle[0])],
      },
      {
        pose: standFront({ ankles: [[-62, -26], [16, ANKLE]], hands: [[-30, -130], [100, -160]], elbows: [1, 1] }),
        props: (j) => [tower(110), ...cable([110, -18], j.ankle[0])],
      },
    ],
  },
  Monster_Walk: {
    frames: [
      {
        pose: standFront({ hip: [0, -122], ankles: [[-24, ANKLE], [24, ANKLE]], knees: [1, 1], hands: [[-26, -150], [26, -150]], elbows: [1, 1] }),
        props: (j) => [band(add(j.knee[0], [8, 0]), add(j.knee[1], [-8, 0]))],
      },
      {
        pose: standFront({ hip: [-14, -122], ankles: [[-64, ANKLE], [24, ANKLE]], knees: [1, 1], hands: [[-40, -150], [12, -150]], elbows: [1, 1] }),
        props: (j) => [band(add(j.knee[0], [8, 0]), add(j.knee[1], [-8, 0]))],
      },
    ],
  },
  Glute_Kickback: (() => {
    const hip: V = [0, -80];
    const torso = 103;
    const hands = both(add([shoulderOf(hip, torso)[0], 0], [0, -11]) as V);
    return {
      frames: [
        { pose: solve({ hip, torso, legs: both({ thigh: 2, shin: -90, foot: -90 }), hands, elbows: [-1, -1] }) },
        { pose: solve({ hip, torso, legs: [{ thigh: 2, shin: -90, foot: -90 }, { thigh: -100, shin: 176, foot: -90 }], hands, elbows: [-1, -1] }) },
      ],
    };
  })(),
  Machine_Glute_Kickback: (() => {
    const frameProps = (j: Joints): Prop[] => [
      rect([70, -230], 14, 230, 0, "back", "#d6d6d6"),
      handle([72, -150], "front"),
      rect(add(j.toe[1], [-4, -22]), 10, 30, 0, "front"),
    ];
    const base = { hip: [0, -140] as V, torso: 128, hands: both([72, -150] as V), elbows: [1, 1] as [1, 1] };
    return {
      frames: [
        { pose: grounded(solve({ ...base, legs: [{ thigh: 4, shin: 0 }, { thigh: 40, shin: -40, foot: 0 }] }), { on: 0 }), props: frameProps },
        { pose: grounded(solve({ ...base, legs: [{ thigh: 4, shin: 0 }, { thigh: -36, shin: -44, foot: -20 }] }), { on: 0 }), props: frameProps },
      ],
    };
  })(),
  Pull_Through: {
    frames: [
      {
        pose: solve({ hip: [-30, -124], torso: 106, ankles: [[-20, ANKLE], [20, ANKLE]], hands: both([-6, -96]), elbows: [-1, -1] }),
        props: (j) => [tower(-150), ...cable([-150, -22], j.hand[1]), handle(j.hand[1], "front")],
      },
      {
        pose: solve({ hip: [0, STAND_Y], torso: 182, ankles: [[-20, ANKLE], [20, ANKLE]], hands: both([10, -122]), elbows: [-1, -1] }),
        props: (j) => [tower(-150), ...cable([-150, -22], j.hand[1]), handle(j.hand[1], "front")],
      },
    ],
  },
  Standing_Dumbbell_Calf_Raise: (() => {
    const step = (): Prop[] => [rect([-10, -34], 90, 34, 0, "back")];
    const frame = (foot: number): Frame => {
      const p = stand({ arms: both(hang(2)), feet: [foot, foot] });
      return { pose: pinned(p, (j) => j.toe[1], [6, -40]), props: (j) => [...step(), ...dumbbell(j.hand[1], 90)] };
    };
    return { frames: [frame(118), frame(38)], floor: true };
  })(),
  Bodyweight_Calf_Raise: (() => {
    const frame = (foot: number): Frame => {
      const p = stand({ hands: both([62, -160]), elbows: [1, 1], feet: [foot, foot] });
      return { pose: pinned(p, (j) => j.toe[1], [6, -40]), props: () => [rect([-10, -34], 90, 34, 0, "back"), post(78)] };
    };
    return { frames: [frame(118), frame(38)] };
  })(),

  /* ---------- chest ---------- */

  "Incline_Push-Up": pushUp(),
  "Incline_Push-Up_Close-Grip": pushUp(),
  Leverage_Incline_Chest_Press: (() => {
    const torso = 200;
    const hip: V = [0, SIT_Y];
    const props = (j: Joints): Prop[] => [
      ...benchUnder(j, 30, 40),
      ...backPad(hip, torso),
      handle(j.hand[1], "front"),
    ];
    const chest = onTorso(hip, torso, 70, 26);
    return {
      frames: [
        { pose: sitSide({ torso, hands: both(chest), elbows: [-1, -1] }), props },
        { pose: sitSide({ torso, hands: both(add(chest, dir(140, 80))), elbows: [-1, -1] }), props },
      ],
    };
  })(),
  Butterfly: (() => {
    const hip: V = [0, SIT_Y];
    const props = (j: Joints): Prop[] => [
      ...benchUnder(j, 30, 40),
      ...backPad(hip, 180),
      rect(add(j.elbow[1], [-6, -40]), 12, 46, 0, "front"),
    ];
    return {
      frames: [
        { pose: sitSide({ arms: both({ upper: -92, fore: 178 }) }), props },
        { pose: sitSide({ arms: both({ upper: 86, fore: 178 }) }), props },
      ],
    };
  })(),
  Low_Cable_Crossover: {
    frames: [
      {
        pose: standFront({ ankles: [[-22, ANKLE], [22, ANKLE]], arms: both({ upper: 30, fore: 34 }) }),
        props: (j) => [tower(-150), tower(150), ...cable([-150, -20], j.hand[0]), ...cable([150, -20], j.hand[1]), handle(j.hand[0]), handle(j.hand[1])],
      },
      {
        pose: (() => {
          const p = standFront({ ankles: [[-22, ANKLE], [22, ANKLE]], arms: both({ upper: -4, fore: 148 }) });
          return { ...p, arms: both({ upper: -4, fore: 148, scale: 0.78 }) as [Arm, Arm] };
        })(),
        props: (j) => [tower(-150), tower(150), ...cable([-150, -20], j.hand[0]), ...cable([150, -20], j.hand[1]), handle(j.hand[0]), handle(j.hand[1])],
      },
    ],
  },

  /* ---------- back ---------- */

  Bent_Over_Barbell_Row: {
    frames: [
      { pose: solve({ hip: [-36, -132], torso: 124, ankles: [[-2, ANKLE], [0, ANKLE]], arms: both(hang(0)) }), props: (j) => plate(j.hand[1], 20) },
      {
        pose: solve({ hip: [-36, -132], torso: 124, ankles: [[-2, ANKLE], [0, ANKLE]], hands: both(onTorso([-36, -132], 124, 30, 22)), elbows: [-1, -1] }),
        props: (j) => plate(j.hand[1], 20),
      },
    ],
  },
  "Bent_Over_Two-Dumbbell_Row": {
    frames: [
      { pose: solve({ hip: [-40, -132], torso: 112, ankles: [[-2, ANKLE], [0, ANKLE]], arms: both(hang(0)) }), props: dbs },
      {
        pose: solve({ hip: [-40, -132], torso: 112, ankles: [[-2, ANKLE], [0, ANKLE]], hands: both(onTorso([-40, -132], 112, 34, 22)), elbows: [-1, -1] }),
        props: dbs,
      },
    ],
  },
  "Seated_One-arm_Cable_Pulley_Rows": (() => {
    const hip: V = [0, -40 - SEAT];
    const ankles: [V, V] = [[96, -26], [100, -26]];
    const pulley: V = [230, -96];
    const props = (j: Joints): Prop[] => [
      rect([-50, -40], 110, 12, 0, "back"),
      rect([-10, -28], 16, 28, 0, "back"),
      rect([116, -60], 12, 60, 0, "back"),
      tower(pulley[0], -200),
      ...cable(pulley, j.hand[1]),
      handle(j.hand[1], "front"),
    ];
    return {
      frames: [
        { pose: solve({ hip, torso: 160, ankles, feet: [20, 20], hands: [onTorso(hip, 160, 0, 60), [190, -100]], elbows: [-1, -1] }), props },
        { pose: solve({ hip, torso: 182, ankles, feet: [20, 20], hands: [onTorso(hip, 182, 0, 60), onTorso(hip, 182, 36, 16)], elbows: [-1, -1] }), props },
      ],
    };
  })(),
  "Wide-Grip_Lat_Pulldown": (() => {
    const hip: V = [0, SIT_Y];
    const top: V = [24, -330];
    const props = (j: Joints): Prop[] => [
      ...benchUnder(j, 34, 34),
      rect(add(j.knee[1], [-22, -30]), 34, 14, 0, "front"),
      line(top, j.hand[1], "back", { width: 2.5 }),
      circle(top, 7, "back"),
      circle(j.hand[1], 8, "front"),
    ];
    return {
      frames: [
        { pose: sitSide({ torso: 186, hands: both(add(shoulderOf(hip, 186), dir(172, 86))), elbows: [-1, -1] }), props },
        { pose: sitSide({ torso: 198, hands: both(onTorso(hip, 198, 64, 28)), elbows: [-1, -1] }), props },
      ],
    };
  })(),
  One_Arm_Lat_Pulldown: (() => {
    const hip: V = [0, SIT_Y];
    const top: V = [24, -330];
    const props = (j: Joints): Prop[] => [
      ...benchUnder(j, 34, 34),
      rect(add(j.knee[1], [-22, -30]), 34, 14, 0, "front"),
      line(top, j.hand[1], "back", { width: 2.5 }),
      circle(top, 7, "back"),
      handle(j.hand[1], "front"),
    ];
    const thigh = (p: Pose) => add(p.hip, [40, -14]);
    return {
      frames: [
        { pose: sitSide({ torso: 184, hands: [thigh({ hip } as Pose), add(shoulderOf(hip, 184), dir(172, 86))], elbows: [-1, -1] }), props },
        { pose: sitSide({ torso: 190, hands: [thigh({ hip } as Pose), onTorso(hip, 190, 70, 18)], elbows: [-1, -1] }), props },
      ],
    };
  })(),
  "Chin-Up": hanging({ chin: true }),
  "Band_Assisted_Pull-Up": hanging({ chin: true, band: true }),
  "Scapular_Pull-Up": hanging({ scapular: true }),

  /* ---------- shoulders ---------- */

  Seated_Side_Lateral_Raise: {
    frames: [
      { pose: grounded(sitFront({ arms: both(hang(6)) })), props: (j) => [...benchEnd(j), ...dumbbellEnd(j.hand[0]), ...dumbbellEnd(j.hand[1])] },
      { pose: grounded(sitFront({ arms: both({ upper: 84, fore: 86 }) })), props: (j) => [...benchEnd(j), ...dumbbellEnd(j.hand[0]), ...dumbbellEnd(j.hand[1])] },
    ],
  },
  Cable_Seated_Lateral_Raise: (() => {
    const pulley: V = [-150, -22];
    const props = (j: Joints): Prop[] => [...benchEnd(j), tower(pulley[0], -240), ...cable(pulley, j.hand[1], { layer: "front" }), handle(j.hand[1], "front")];
    const base = grounded(sitFront());
    const lap = add(base.hip, [-30, 6]);
    return {
      frames: [
        { pose: solve({ ...base, legs: base.legs, hands: [lap, add(base.hip, [-18, -4])], elbows: [1, -1] }), props },
        { pose: solve({ ...base, legs: base.legs, hands: [lap, add(shoulderOf(base.hip, 180), [104, 4])], elbows: [1, 1] }), props },
      ],
    };
  })(),
  "Standing_Low-Pulley_Deltoid_Raise": (() => {
    const pulley: V = [-112, -22];
    const props = (j: Joints): Prop[] => [tower(pulley[0], -260), ...cable(pulley, j.hand[1], { layer: "front" }), handle(j.hand[1], "front")];
    return {
      frames: [
        { pose: standFront({ hands: [[-100, -168], [-14, -126]], elbows: [1, -1] }), props },
        { pose: standFront({ hands: [[-100, -168], [108, -214]], elbows: [1, 1] }), props },
      ],
    };
  })(),
  "Lateral_Raise_-_With_Bands": {
    frames: [
      { pose: standFront({ arms: both(hang(8)) }), props: (j) => [band(add(j.ankle[0], [0, 6]), j.hand[0]), band(add(j.ankle[1], [0, 6]), j.hand[1]), handle(j.hand[0]), handle(j.hand[1])] },
      { pose: standFront({ arms: both({ upper: 84, fore: 86 }) }), props: (j) => [band(add(j.ankle[0], [0, 6]), j.hand[0]), band(add(j.ankle[1], [0, 6]), j.hand[1]), handle(j.hand[0]), handle(j.hand[1])] },
    ],
  },
  Arm_Circles: {
    frames: [
      { pose: standFront({ arms: both({ upper: 84, fore: 84 }) }), props: (j) => [ring(j.hand[0], 16), ring(j.hand[1], 16)] },
      { pose: standFront({ arms: both({ upper: 96, fore: 96 }) }), props: (j) => [ring(j.hand[0], 26), ring(j.hand[1], 26)] },
    ],
  },
  Standing_Military_Press: {
    frames: [
      { pose: stand({ hands: both(add(shoulderOf([0, STAND_Y], 180), [20, -6])), elbows: [-1, -1] }), props: (j) => plate(j.hand[1], 22) },
      { pose: stand({ hands: both(add(shoulderOf([0, STAND_Y], 180), [6, -86])), elbows: [-1, -1] }), props: (j) => plate(j.hand[1], 22) },
    ],
  },
  Dumbbell_Shoulder_Press: {
    frames: [
      { pose: grounded(sitFront({ arms: both({ upper: 92, fore: 178 }) })), props: (j) => [...benchEnd(j), ...dumbbell(j.hand[0], 90), ...dumbbell(j.hand[1], 90)] },
      { pose: grounded(sitFront({ arms: both({ upper: 166, fore: 176 }) })), props: (j) => [...benchEnd(j), ...dumbbell(j.hand[0], 90), ...dumbbell(j.hand[1], 90)] },
    ],
  },
  Machine_Shoulder_Military_Press: (() => {
    const hip: V = [0, SIT_Y];
    const sh = shoulderOf(hip, 180);
    const props = (j: Joints): Prop[] => [...benchUnder(j, 34, 34), ...backPad(hip, 180), handle(j.hand[1], "front")];
    return {
      frames: [
        { pose: sitSide({ hands: both(add(sh, [20, -8])), elbows: [-1, -1] }), props },
        { pose: sitSide({ hands: both(add(sh, [10, -86])), elbows: [-1, -1] }), props },
      ],
    };
  })(),
  Face_Pull: (() => {
    const pulley: V = [190, -232];
    const props = (j: Joints): Prop[] => [tower(pulley[0], -300), ...cable(pulley, j.hand[1]), handle(j.hand[1], "front")];
    const sh = shoulderOf([0, STAND_Y], 180);
    return {
      frames: [
        { pose: stand({ ankles: [[-22, ANKLE], [20, ANKLE]], hands: both(add(sh, [84, -14])), elbows: [-1, -1] }), props },
        { pose: stand({ ankles: [[-22, ANKLE], [20, ANKLE]], hands: both(add(sh, [14, -30])), elbows: [1, 1] }), props },
      ],
    };
  })(),
  "Seated_Bent-Over_Rear_Delt_Raise": {
    frames: [
      {
        pose: grounded(sitFront({ torsoScale: 0.5, head: 8, headOver: true, arms: both(hang(4)) })),
        props: (j) => [...benchEnd(j), ...dumbbellEnd(j.hand[0]), ...dumbbellEnd(j.hand[1])],
      },
      {
        pose: grounded(sitFront({ torsoScale: 0.5, head: 8, headOver: true, arms: both({ upper: 76, fore: 80 }) })),
        props: (j) => [...benchEnd(j), ...dumbbellEnd(j.hand[0]), ...dumbbellEnd(j.hand[1])],
      },
    ],
  },

  /* ---------- arms ---------- */

  Preacher_Curl: (() => {
    const hip: V = [0, SIT_Y];
    const upper = 36;
    const props = (j: Joints): Prop[] => {
      const below = (v: V, d: number) => add(v, dir(upper - 90, d));
      const a = below(add(j.shoulderAt[1], dir(upper, 12)), 10);
      const b = below(j.elbow[1], 10);
      return [
        ...benchUnder(j, 34, 30),
        poly([below(a, -2), add(b, dir(upper, 14)), below(add(b, dir(upper, 14)), 20), below(a, 18)], "mid"),
        line(below(b, 20), [b[0] - 10, 0], "back", { width: 6 }),
        circle(j.hand[1], 9, "front"),
      ];
    };
    return {
      frames: [
        { pose: sitSide({ torso: 168, arms: both({ upper, fore: 62 }) }), props },
        { pose: sitSide({ torso: 168, arms: both({ upper, fore: 196 }) }), props },
      ],
    };
  })(),
  Bayesian_Cable_Curl: (() => {
    const pulley: V = [-160, -26];
    const props = (j: Joints): Prop[] => [tower(pulley[0], -240), ...cable(pulley, j.hand[1]), handle(j.hand[1], "front")];
    const ankles: [V, V] = [[-34, ANKLE], [26, ANKLE]];
    return {
      frames: [
        { pose: stand({ torso: 174, ankles, arms: [hang(4), { upper: -26, fore: -26 }] }), props },
        { pose: stand({ torso: 174, ankles, arms: [hang(4), { upper: -26, fore: 150 }] }), props },
      ],
    };
  })(),
  Cable_Rope_Overhead_Triceps_Extension: (() => {
    const pulley: V = [-170, -190];
    const props = (j: Joints): Prop[] => [tower(pulley[0], -280), ...cable(pulley, j.hand[1]), handle(j.hand[1], "front")];
    const ankles: [V, V] = [[-40, ANKLE], [34, ANKLE]];
    return {
      frames: [
        { pose: stand({ torso: 156, ankles, arms: both({ upper: 168, fore: -24 }) }), props },
        { pose: stand({ torso: 156, ankles, arms: both({ upper: 150, fore: 146 }) }), props },
      ],
    };
  })(),
  Band_Pushdown: (() => {
    const anchor: V = [56, -330];
    const props = (j: Joints): Prop[] => [bar(anchor)[0], circle(anchor, 7, "back"), band(anchor, j.hand[1]), handle(j.hand[1])];
    return {
      frames: [
        { pose: stand({ torso: 174, arms: both({ upper: 6, fore: 150 }) }), props },
        { pose: stand({ torso: 174, arms: both({ upper: 6, fore: 4 }) }), props },
      ],
    };
  })(),

  /* ---------- core ---------- */

  Cable_Crunch: (() => {
    const pulley: V = [170, -300];
    const frame = (hip: V, thigh: number, torso: number, head: number): Frame => {
      const headAt = add(shoulderOf(hip, torso), dir(head, BODY.neck + BODY.head));
      const hands = both(add(headAt, dir(head - 90, 20)));
      return {
        pose: solve({ hip, torso, head, legs: both({ thigh, shin: -90, foot: -90 }), hands, elbows: [-1, -1] }),
        props: (j) => [tower(pulley[0], -340), ...cable(pulley, j.hand[1]), handle(j.hand[1], "front")],
      };
    };
    const knee: V = [0, -12];
    const hipBack = add(knee, dir(160, BODY.thigh));
    return { frames: [frame(add(knee, [0, -BODY.thigh]), 0, 172, 172), frame(hipBack, -20, 78, 40)] };
  })(),
  Hanging_Leg_Raise: hanging({ legs: true }),
  Ab_Crunch_Machine: (() => {
    const hip: V = [0, SIT_Y];
    const frame = (torso: number): Frame => {
      const sh = shoulderOf(hip, torso);
      return {
        pose: sitSide({ torso, hands: both(add(sh, dir(torso, 6))), elbows: [1, 1] }),
        props: (j) => [...benchUnder(j, 34, 34), ...backPad(hip, 182), handle(j.hand[1], "front")],
      };
    };
    return { frames: [frame(182), frame(140)] };
  })(),
  Dead_Bug: {
    frames: [
      { pose: solve({ hip: [0, -16], torso: -90, head: -90, arms: both({ upper: 180, fore: 180 }), legs: both({ thigh: 180, shin: 90, foot: 180 }) }) },
      {
        pose: solve({
          hip: [0, -16],
          torso: -90,
          head: -90,
          arms: [{ upper: -96, fore: -96 }, { upper: 180, fore: 180 }],
          legs: [{ thigh: 180, shin: 90, foot: 180 }, { thigh: 96, shin: 94, foot: 150 }],
        }),
      },
    ],
  },
  Pallof_Press: (() => {
    // Seen from above: she stands side-on to the cable and presses the handle straight out in front.
    const pulley: V = [-170, 26];
    const frame = (hand: V, bow: number): Frame => ({
      props: () => [rect([pulley[0] - 16, pulley[1] - 16], 32, 32, 0, "back", "#d6d6d6"), ...cable(pulley, hand), topPerson(hand, bow), handle(hand, "front")],
    });
    return { frames: [frame([0, 30], 16), frame([0, 92], 3)], floor: false };
  })(),
};

/** Push-up with hands on a bench: body straight from the ankles. */
function pushUp(): Drawing {
  const ankle: V = [0, -16];
  const body = BODY.thigh + BODY.shin + BODY.torso;
  const top = 125;
  const sh0 = add(ankle, dir(top, body));
  const hand: V = add(sh0, [4, BODY.upperArm + BODY.forearm - 2]);
  const sh1y = hand[1] - 26;
  const sh1: V = [ankle[0] + Math.sqrt(body * body - (sh1y - ankle[1]) ** 2), sh1y];
  const frame = (sh: V): Frame => {
    const t = angleTo(ankle, sh);
    const hip = add(ankle, dir(t, BODY.thigh + BODY.shin));
    return {
      pose: solve({ hip, torso: t, legs: both({ thigh: t - 180, shin: t - 180, foot: 20 }), hands: both(hand), elbows: [-1, -1] }),
      props: () => bench(hand[0] - 40, hand[0] + 50, -hand[1] - 6),
    };
  };
  return { frames: [frame(sh0), frame(sh1)] };
}

/** Hanging from a bar: chin-ups, assisted pull-ups, scapular pull-ups, leg raises. No floor. */
function hanging(o: { chin?: boolean; band?: boolean; scapular?: boolean; legs?: boolean }): Drawing {
  const barAt: V = [0, 0];
  const legsDown = both({ thigh: 6, shin: -30, foot: 40 });
  const frame = (up: boolean): Frame => {
    let p: Pose;
    if (o.chin && up) {
      const hip: V = [-8, 108];
      p = solve({ hip, torso: 182, hands: both(barAt), elbows: [-1, -1], legs: legsDown });
    } else {
      const hip: V = [0, BODY.upperArm + BODY.forearm + BODY.torso];
      p = solve({ hip, torso: 180, arms: both({ upper: 180, fore: 180 }), legs: o.legs && up ? both({ thigh: 112, shin: 16, foot: 100 }) : legsDown });
      if (o.scapular && up) p = { ...p, arms: both({ upper: 180, fore: 180, scale: 0.84 }) as [Arm, Arm] };
    }
    p = pinned(p, (j) => j.hand[1], barAt);
    return {
      pose: p,
      props: (j) => [...bar(barAt), ...(o.band ? [band(add(barAt, [-6, 4]), add(j.knee[1], [0, 4])), band(add(barAt, [6, 4]), add(j.knee[1], [8, 6]))] : [])],
    };
  };
  return { frames: [frame(false), frame(true)], floor: false };
}

type Frame = Drawing["frames"][number];

export { DRAWINGS };
