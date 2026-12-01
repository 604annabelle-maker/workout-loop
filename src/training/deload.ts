/**
 * Volume growth (spec §Weekly structure).
 *
 * Pure. There are no lighter weeks: she said on 1 December she does not want
 * an "easy week" at all, so nothing here or anywhere else makes a session
 * lighter. Old plans may still be marked as deloads; growth counts from the
 * last of those, as before.
 *
 * Volume grows a set at a time, only for muscles whose every exercise has
 * been progressing without a hard tap.
 */

import { exercise } from "./catalogue";
import { exposures, strength } from "./progress";
import { GROWTH_WINDOW_WEEKS, TARGETED, WEEKLY, type Targeted } from "./rules";
import type { SessionRecord } from "./types";

const byDate = (h: SessionRecord[]) => [...h].sort((a, b) => a.date.getTime() - b.date.getTime());
const work = (weight: number | null, reps: number[]) => strength({ weight, reps });

/** Sessions after the last lighter one: what came before a deload does not trigger another. */
function sinceDeload(history: SessionRecord[]): SessionRecord[] {
  const sorted = byDate(history);
  const last = sorted.map((s) => s.plan.deload).lastIndexOf(true);
  return sorted.slice(last + 1);
}

/**
 * Sets added to each muscle's weekly target. Each window of two cycles since
 * the last deload in which every exercise for the muscle progressed, with no
 * hard tap, earns one set; the growth ceiling in rules.ts still applies.
 */
export function growth(history: SessionRecord[]): Partial<Record<Targeted, number>> {
  const recent = sinceDeload(history);
  const cycles = [...new Set(recent.map((s) => s.plan.position.cycle))].sort((a, b) => a - b);
  const complete = cycles.filter((c) => recent.filter((s) => s.plan.position.cycle === c).length >= 4);
  const out: Partial<Record<Targeted, number>> = {};
  const window = GROWTH_WINDOW_WEEKS;
  for (let i = 0; i + window <= complete.length; i += window) {
    const span = new Set(complete.slice(i, i + window));
    const sessions = recent.filter((s) => span.has(s.plan.position.cycle));
    for (const m of TARGETED) {
      const logs = sessions.flatMap((s) => s.logs.filter((l) => exercise(l.exerciseId)?.primary.includes(m)));
      if (!logs.length || logs.some((l) => l.tap === "hard")) continue;
      const ids = [...new Set(logs.map((l) => l.exerciseId))];
      const progressed = ids.every((id) => {
        const list = exposures(id, history).filter((e) => sessions.some((s) => s.date.getTime() === e.date.getTime()));
        return list.length >= 2 && work(list[list.length - 1].weight, list[list.length - 1].reps) > work(list[0].weight, list[0].reps);
      });
      if (progressed) out[m] = Math.min((out[m] ?? 0) + 1, WEEKLY[m].grow - WEEKLY[m].start);
    }
  }
  return out;
}
