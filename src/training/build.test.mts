import assert from "node:assert/strict";
import test from "node:test";
import { buildSession, type Picker } from "./build.ts";
import { fits, recentlyDone } from "./candidates.ts";
import { catalogue, exercise, family, isBodyweight } from "./catalogue.ts";
import { checkPlan } from "./check.ts";
import { DEFAULT_EQUIPMENT as EQ, isWeighted, loadable } from "./equipment.ts";
import { rng, simulate } from "./fixtures.mts";
import { skeleton, targets } from "./skeleton.ts";
import type { Note, PlanV2 } from "./types.ts";

const now = new Date("2026-11-15T08:00:00Z");
const fresh = async (pick?: Picker, notes: Note[] = []) => buildSession({ history: [], notes, equipment: EQ, now, pick });

test("with no history, the first session is Upper A and passes every check", async () => {
  const { plan } = await fresh();
  assert.equal(plan.position.type, "back_biceps");
  assert.ok(plan.exercises.length >= 5);
  for (const x of plan.exercises) assert.ok(exercise(x.main.exerciseId), x.main.exerciseId);
});

test("a wrong-muscle answer is refused, asked again with the reason, then filled by code", async () => {
  const asked: string[][] = [];
  // Always answers a hamstring curl for every slot: it trains none of the upper body.
  const stub: Picker = async (req) => {
    asked.push(req.failures);
    return { picks: req.slots.map((s) => ({ slot: s.key, exerciseId: "Seated_Leg_Curl" })) };
  };
  const built = await fresh(stub);
  assert.equal(asked.length, 3, "first ask and two retries");
  assert.ok(asked[1].some((f) => /does not train/.test(f)), asked[1].join("; "));
  assert.equal(built.modelUsed, false);
  for (const x of built.plan.exercises) assert.notEqual(x.main.exerciseId, "Seated_Leg_Curl");
});

test("a good answer is used as given", async () => {
  const stub: Picker = async (req) => {
    const used = new Set<string>();
    return {
      picks: req.slots.map((s) => {
        // A sensible answer: each exercise once, no two versions of one movement, no bodyweight.
        const c = s.candidates.find((x) => !used.has(family(exercise(x.id)!)) && x.equipment !== "bodyweight")!;
        used.add(family(exercise(c.id)!));
        return { slot: s.key, exerciseId: c.id, why: "variety" };
      }),
    };
  };
  const built = await fresh(stub);
  assert.equal(built.modelUsed, true);
  assert.ok(built.plan.exercises.some((x) => x.why === "variety"));
});

test("a disliked exercise never ships, even when the model answers it", async () => {
  const notes: Note[] = [{ id: "n1", reason: "dislike", exerciseId: "Barbell_Bench_Press_-_Medium_Grip", text: "hate bench", createdAt: now, undoneAt: null }];
  const stub: Picker = async (req) => ({ picks: req.slots.map((s) => ({ slot: s.key, exerciseId: "Barbell_Bench_Press_-_Medium_Grip" })) });
  const { plan } = await fresh(stub, notes);
  const ids = plan.exercises.flatMap((x) => [x.main.exerciseId, x.swap?.exerciseId]);
  assert.ok(!ids.includes("Barbell_Bench_Press_-_Medium_Grip"));
});

test("200 random histories and answers: every plan passes the checks, every weight exists, every warm-up matches", async () => {
  const ids = catalogue().map((e) => e.id);
  for (let seed = 1; seed <= 200; seed++) {
    const r = rng(seed);
    const stub: Picker = async (req) =>
      r() < 0.3 ? null : { picks: req.slots.map((s) => ({ slot: s.key, exerciseId: r() < 0.5 ? ids[Math.floor(r() * ids.length)] : s.candidates[Math.floor(r() * s.candidates.length)].id })) };
    const history = await simulate(1 + (seed % 9), { seed, pick: stub });
    for (const s of history) assertGood(s.plan);
  }
});

function assertGood(plan: PlanV2) {
  const today = new Set(plan.exercises.flatMap((x) => exercise(x.main.exerciseId)!.primary));
  for (const x of plan.exercises)
    for (const p of [x.main, x.swap]) {
      if (!p) continue;
      if (isWeighted(p.load)) assert.ok(loadable(p.load, EQ).includes(p.weight!), `${p.exerciseId} at ${p.weight}`);
      else assert.equal(p.weight, null);
    }
  for (const w of plan.warmup) {
    const e = exercise(w.exerciseId)!;
    if (w.practice) assert.ok(loadable(w.load, EQ).includes(w.weight!));
    else assert.ok(e.primary.some((m) => today.has(m)), `warm-up ${e.name} for ${e.primary} on ${plan.position.type}`);
  }
}

test("the checker refuses wrong muscles, wrong swaps, off-target warm-ups and banned exercises", async () => {
  const { plan, skeleton: sk } = await fresh();
  const ok = (p: PlanV2) => checkPlan({ plan: p, skeleton: sk, notes: [], equipment: EQ, history: [], targets: targets() });
  assert.deepEqual(ok(plan), []);

  const swapMain = structuredClone(plan);
  swapMain.exercises[0].main.exerciseId = "Leg_Extensions";
  assert.ok(ok(swapMain).some((f) => /does not train back/.test(f)));

  const badSwap = structuredClone(plan);
  badSwap.exercises[0].swap!.exerciseId = "Seated_Leg_Curl";
  assert.ok(ok(badSwap).some((f) => /swap .* does not train/.test(f)));

  const badWarm = structuredClone(plan);
  badWarm.warmup[0] = { exerciseId: "Squats_-_With_Bands", reps: 10, weight: null, load: "band" };
  assert.ok(ok(badWarm).some((f) => /warm-up Band squat .* today does not train/.test(f)));

  const bannedPlan = structuredClone(plan);
  bannedPlan.exercises[1].main.exerciseId = "Dumbbell_Incline_Row";
  assert.ok(ok(bannedPlan).some((f) => /not in the catalogue/.test(f)));

  const tooMuch = structuredClone(plan);
  tooMuch.exercises[0].sets = 12;
  assert.ok(ok(tooMuch).length > 0);

  const badWeight = structuredClone(plan);
  badWeight.exercises[0].main.weight = 21.3;
  assert.ok(ok(badWeight).some((f) => /does not exist/.test(f)));
});

test("leg days warm up the legs, upper days the upper body", async () => {
  const h = await simulate(4, { seed: 3 });
  const legs = new Set(["quads", "hamstrings", "glutes"]);
  for (const s of h) {
    if (s.plan.position.type === "full") continue;
    const lower = s.plan.position.type === "legs";
    for (const w of s.plan.warmup.filter((w) => !w.practice)) {
      const isLeg = exercise(w.exerciseId)!.primary.some((m) => legs.has(m));
      assert.equal(isLeg, lower, `${s.plan.position.type}: ${exercise(w.exerciseId)!.name}`);
    }
    assert.ok(s.plan.warmup.some((w) => w.practice), "one practice set");
    assert.ok(s.plan.warmup.length >= 3 && s.plan.warmup.length <= 5);
  }
});

test("big lifts keep their exercise for six weeks, small ones for three; at most three rotate in a session", async () => {
  const h = await simulate(40, { seed: 5 });
  const WEEK = 7 * 864e5;
  for (const s of h) assert.ok(s.plan.exercises.filter((x) => x.change?.kind === "rotation").length <= 3);
  // Every rotation comes after the slot's exercise had its full time.
  const since = new Map<string, { id: string; at: number }>();
  let heavyRotated = false;
  let smallRotated = false;
  for (const s of h)
    for (const x of s.plan.exercises) {
      const prev = since.get(x.slot);
      if (prev && prev.id !== x.main.exerciseId && x.change?.kind === "rotation") {
        const weeks = x.class === "heavy" ? 6 : 3;
        assert.ok(s.date.getTime() - prev.at >= weeks * WEEK, `${x.slot} rotated after ${(s.date.getTime() - prev.at) / WEEK} weeks`);
        if (x.class === "heavy") heavyRotated = true;
        else smallRotated = true;
      }
      if (!prev || prev.id !== x.main.exerciseId) since.set(x.slot, { id: x.main.exerciseId, at: s.date.getTime() });
    }
  assert.ok(smallRotated, "small exercises rotate");
  assert.ok(heavyRotated, "big lifts rotate too, after a longer block");
});

test("a rotation brings back something done lately only when nothing fresh fits", async () => {
  const h = await simulate(40, { seed: 7 });
  let rotations = 0;
  h.forEach((s, i) => {
    const recent = recentlyDone(h.slice(0, i), s.date);
    const today = s.plan.exercises.map((x) => x.main.exerciseId);
    for (const x of s.plan.exercises) {
      if (x.change?.kind !== "rotation") continue;
      rotations++;
      assert.notEqual(x.main.exerciseId, x.previous, `${x.slot} rotated to itself`);
      if (!recent.has(x.main.exerciseId)) continue;
      const slot = skeleton(s.plan.position).slots.find((y) => y.key === x.slot)!;
      const fresh = catalogue().filter(
        (e) => fits(e, slot) && !isBodyweight(e) && !recent.has(e.id) && !today.includes(e.id) && e.id !== x.previous,
      );
      assert.deepEqual(fresh.map((e) => e.name), [], `${x.slot}: ${exercise(x.main.exerciseId)!.name} again though fresh options fit`);
    }
  });
  assert.ok(rotations > 10, `${rotations} rotations`);
});

test("at most one bodyweight exercise in a session's working sets", async () => {
  const h = await simulate(12, { seed: 9 });
  for (const s of h) {
    const n = s.plan.exercises.filter((x) => !x.finisher && exercise(x.main.exerciseId)!.load === "bodyweight").length;
    assert.ok(n <= 1, `${n} in ${s.plan.position.type}`);
  }
});

test("there is never a lighter week, however the sessions went", async () => {
  const good = await simulate(40, { seed: 11, how: (_r, x) => ({ reps: x.main.range[1], tap: "done" }) });
  const hard = await simulate(12, { seed: 2, how: (_r, x) => ({ reps: x.main.range[0], tap: "hard" }) });
  for (const s of [...good, ...hard]) {
    assert.equal(s.plan.deload, false);
    assert.ok(s.plan.exercises.every((x) => !/easy week/.test(x.effort)));
  }
  // Mostly hard taps two sessions running used to halve the next session: now the sets are the full ones.
  const after = await buildSession({ history: hard.slice(0, 3), notes: [], equipment: EQ, now: new Date(now.getTime() + 10 * 864e5) });
  assert.equal(after.plan.deload, false);
  const full = skeleton(after.plan.position, { targets: targets() }).slots;
  assert.ok(after.plan.exercises.every((x) => x.sets === full.find((f) => f.key === x.slot)?.setCount));
});
