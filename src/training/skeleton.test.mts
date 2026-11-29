import assert from "node:assert/strict";
import test from "node:test";
import { floorFor, SESSION_MUSCLE_CAP, SESSION_SETS, TARGETED, WEEKLY, WEEKLY_CAP } from "./rules.ts";
import { balance, cycleTypes, nextPosition, plannedVolume, skeleton, TEMPLATES, targets, type Position } from "./skeleton.ts";

const weekVolume = (cycle: number) => {
  const types = cycleTypes(cycle);
  const sets = balance(types, targets());
  const v: Record<string, number> = {};
  types.forEach((t, i) => {
    const pv = plannedVolume(TEMPLATES[t].map((s, j) => ({ ...s, setCount: sets[i][j] })));
    for (const [m, n] of Object.entries(pv)) v[m] = (v[m] ?? 0) + (n as number);
  });
  return { types, sets, v };
};

test("five days in order: back and biceps, legs, chest and triceps, full body, shoulders and arms", () => {
  let pos: Position | null = null;
  const seen: string[] = [];
  for (let i = 0; i < 10; i++) {
    pos = nextPosition(pos);
    seen.push(pos.type);
  }
  const week = ["back_biceps", "legs", "chest_triceps", "full", "shoulders_arms"];
  assert.deepEqual(seen, [...week, ...week]);
  assert.equal(pos!.cycle, 1);
});

test("a missed day shifts the order and loses nothing", () => {
  // Whatever day she comes back, the next session is the one after the last she was sent.
  assert.equal(nextPosition({ type: "legs", cycle: 3, index: 1 }).type, "chest_triceps");
});

test("after the old four-day split, the week carries on by place", () => {
  assert.equal(nextPosition({ type: "glutes_hams", cycle: 2, index: 1 }).type, "chest_triceps");
  assert.deepEqual(nextPosition({ type: "quads_glutes", cycle: 2, index: 3 }), { type: "shoulders_arms", cycle: 2, index: 4 });
  assert.deepEqual(nextPosition({ type: "full", cycle: 3, index: 3 }), { type: "shoulders_arms", cycle: 3, index: 4 });
});

test("there is one leg day, and legs never come two days running", () => {
  const legs = new Set(["quads", "hamstrings", "glutes"]);
  const types = cycleTypes(0);
  const legDays = types.filter((t) => TEMPLATES[t].some((s) => legs.has(s.muscle)));
  assert.deepEqual(legDays, ["legs", "full"]);
  const i = types.indexOf("legs");
  const j = types.indexOf("full");
  assert.ok(Math.abs(i - j) > 1 && (i + types.length - j) % types.length > 1, "legs and full body are not neighbours");
  // The full body day is the lighter one: fewer leg sets than the leg day.
  const sets = balance(types, targets());
  const legSets = (t: (typeof types)[number]) =>
    TEMPLATES[t].reduce((n, s, k) => n + (legs.has(s.muscle) ? sets[types.indexOf(t)][k] : 0), 0);
  assert.ok(legSets("full") < legSets("legs") / 2, `full ${legSets("full")} vs legs ${legSets("legs")}`);
});

test("each focused day trains its groups and nothing else", () => {
  const groups: Record<string, string[]> = {
    back_biceps: ["back", "biceps"],
    legs: ["quads", "hamstrings", "glutes"],
    chest_triceps: ["chest", "triceps", "side_delts"],
    shoulders_arms: ["front_delts", "side_delts", "rear_delts", "biceps", "triceps", "abs"],
  };
  for (const [type, allowed] of Object.entries(groups))
    for (const slot of TEMPLATES[type as keyof typeof TEMPLATES]) assert.ok(allowed.includes(slot.muscle), `${type}: ${slot.muscle}`);
});

test("arms are trained on two days a week", () => {
  for (const m of ["biceps", "triceps"])
    assert.equal(cycleTypes(0).filter((t) => t !== "full" && TEMPLATES[t].some((s) => s.muscle === m)).length, 2, m);
});

for (const cycle of [0]) {
  test("every muscle lands near its weekly target, arms a little above", () => {
    const { v } = weekVolume(cycle);
    for (const m of TARGETED) {
      assert.ok(v[m] >= floorFor(m), `${m} at ${v[m]}`);
      assert.ok(v[m] >= WEEKLY[m].start - 1.5, `${m} at ${v[m]}`);
      assert.ok(v[m] <= Math.min(WEEKLY[m].start + 4, WEEKLY_CAP), `${m} at ${v[m]}`);
    }
    const others = (["hamstrings", "chest", "back"] as const).map((m) => v[m]);
    const avg = others.reduce((a, b) => a + b, 0) / others.length;
    assert.ok(v.biceps - avg >= 1.5 && v.triceps - avg >= 1.5, `arms ${v.biceps}/${v.triceps} vs ${avg}`);
  });

  test("no session breaks its set budget or a muscle's session cap", () => {
    const { types, sets } = weekVolume(cycle);
    types.forEach((t, i) => {
      const work = TEMPLATES[t].reduce((s, slot, j) => s + (slot.finisher ? 0 : sets[i][j]), 0);
      const all = sets[i].reduce((a, b) => a + b, 0);
      assert.ok(all <= SESSION_SETS[1] && work >= SESSION_SETS[0], `${t}: ${all} sets, ${work} working`);
      const pv = plannedVolume(TEMPLATES[t].map((s, j) => ({ ...s, setCount: sets[i][j] })));
      for (const [m, n] of Object.entries(pv)) assert.ok((n as number) <= SESSION_MUSCLE_CAP, `${t} ${m} ${n}`);
    });
  });
}

test("full body and shoulders and arms end with abs; the leg day keeps its hour for legs", () => {
  assert.ok(!skeleton({ type: "legs", cycle: 0, index: 1 }).slots.some((s) => s.finisher));
  for (const pos of [{ type: "full", cycle: 0, index: 3 }, { type: "shoulders_arms", cycle: 0, index: 4 }] as Position[]) {
    const slots = skeleton(pos).slots;
    assert.equal(slots.filter((s) => s.finisher).length, 2, pos.type);
    assert.ok(slots[slots.length - 1].finisher, `${pos.type} ends with abs`);
  }
});

test("a deload halves the sets and keeps every exercise", () => {
  const pos: Position = { type: "back_biceps", cycle: 2, index: 0 };
  const normal = skeleton(pos).slots;
  const light = skeleton(pos, { deload: true }).slots;
  assert.equal(light.length, normal.length);
  light.forEach((s, i) => assert.equal(s.setCount, Math.max(1, Math.round(normal[i].setCount / 2))));
});

test("lateral raises use higher reps; heavy lifts use 5 to 8, and 6 to 10 on the full body day", () => {
  const ct = skeleton({ type: "chest_triceps", cycle: 0, index: 2 }).slots;
  assert.deepEqual(ct.find((s) => s.muscle === "side_delts")!.reps, [12, 20]);
  assert.deepEqual(ct.find((s) => s.class === "heavy")!.reps, [5, 8]);
  const full = skeleton({ type: "full", cycle: 0, index: 3 }).slots;
  assert.deepEqual(full.find((s) => s.class === "heavy")!.reps, [6, 10]);
});

test("growth raises a target but never past its ceiling", () => {
  assert.equal(targets({ chest: 2 }).chest, 12);
  assert.equal(targets({ chest: 50 }).chest, WEEKLY.chest.grow);
});
