/**
 * The content of one workout email, shared by its three versions (spec §The email).
 *
 * Pure. Everything the dynamic, HTML and text versions show comes from here,
 * so the three can never disagree about a number.
 */

import { restText } from "../lib/text";
import { dateOnly } from "../lib/when";
import { exercise } from "../training/catalogue";
import { DEFAULT_EQUIPMENT, kg, labelAt, lightBarFor, type Equipment } from "../training/equipment";
import { LABEL } from "../training/rules";
import { SESSION_NAME } from "../training/skeleton";
import type { SummaryRow } from "../training/summary";
import type { PlannedExercise, PlanV2, Prescription } from "../training/types";
import { stepsOf } from "./draft";

export interface Frame {
  file: string;
  width: number;
  height: number;
  /**
   * A fingerprint of the picture's bytes, put on its link. The pictures are
   * cached for a year, by Gmail too, so a redrawn picture needs a new link or
   * she keeps seeing the old one.
   */
  v?: string;
  /** Whose picture it is, for the credit line: each set's licence asks for one. */
  credit?: Credit;
}

/**
 * The picture sets: Everkinetic's line drawings, and for the exercises it
 * does not draw, the Open Exercises Dataset's animations, or Open Exercise
 * Illustrations' for the two that has none. See assets/exercise-drawings/CREDITS.md.
 */
export type Credit = "everkinetic" | "open-exercises-dataset" | "open-exercise-illustrations";

export interface Numbers {
  exerciseId: string;
  name: string;
  /** Null for bodyweight and bands. */
  weight: number | null;
  /** "each hand", "total with bar", "on the stack", "bodyweight": at the planned weight. */
  weightLabel: string;
  /** The label at each step, when it changes with the weight (the 15 kg bar). Else empty. */
  stepLabels: string[];
  /** The weights − / + and the tap-a-weight row move between. */
  steps: number[];
  reps: number;
  range: [number, number];
  findIt: boolean;
  form: string;
  /** The picture (a drawing's two frames, or one animation), and a line on how it differs when it shows a near version. */
  frames: Frame[];
  drawingNote: string;
}

export interface Card {
  /** Safe for an id: c1, c2, ... */
  id: string;
  slot: string;
  muscle: string;
  sets: number;
  rest: string;
  effort: string;
  main: Numbers;
  swap: Numbers | null;
  why?: string;
  finisher: boolean;
}

export interface WarmLine {
  name: string;
  text: string;
  practice: boolean;
  /** Its drawing, under the small arrow by its name. */
  frames: Frame[];
}

export interface Mail {
  subject: string;
  /** "Upper" */
  title: string;
  /** "55 min · 6 exercises · Fri 13 Nov" */
  sub: string;
  deload: boolean;
  changes: { noteId: string; text: string }[];
  warmup: WarmLine[];
  warmupMinutes: number;
  cards: Card[];
  summary: SummaryRow[];
  /** Where taps post to. Null: no dynamic version. */
  logUrl: string | null;
  /** Where pictures load from. */
  base: string | null;
  preview: boolean;
}

export type Pictures = (exerciseId: string) => { frames: Frame[]; note: string };

function numbers(p: Prescription, pictures: Pictures, eq: Equipment): Numbers {
  const e = exercise(p.exerciseId);
  const pic = pictures(p.exerciseId);
  const steps = stepsOf(p);
  const labels = steps.map((w) => labelAt(p.load, w, eq));
  return {
    exerciseId: p.exerciseId,
    name: e?.name ?? p.exerciseId,
    weight: p.weight,
    weightLabel: labelAt(p.load, p.weight, eq),
    stepLabels: new Set(labels).size > 1 ? labels : [],
    steps,
    reps: p.reps,
    range: p.range,
    findIt: p.findIt,
    form: e?.form ?? "",
    frames: pic.frames,
    drawingNote: pic.note,
  };
}

/** "3 × 8" */
export const dose = (sets: number, reps: number) => `${sets} × ${reps}`;

/** "40 kg each hand", "bodyweight", "find it, start at 20 kg total with bar" */
export function weightText(n: Numbers): string {
  if (n.weight === null) return n.weightLabel;
  const w = `${kg(n.weight)} kg ${n.weightLabel}`;
  return n.findIt ? `find it, start at ${w}` : w;
}

export function compose(input: {
  plan: PlanV2;
  date: Date;
  summary: SummaryRow[];
  logUrl: string | null;
  base: string | null;
  pictures: Pictures;
  preview?: boolean;
  /** Her gym, for which bar a weight needs. */
  equipment?: Equipment;
}): Mail {
  const { plan } = input;
  const eq = input.equipment ?? DEFAULT_EQUIPMENT;
  const title = SESSION_NAME[plan.position.type];
  const work = plan.exercises.filter((x) => !x.finisher).length;
  const cards: Card[] = plan.exercises.map((x: PlannedExercise, i) => ({
    id: `c${i + 1}`,
    slot: x.slot,
    muscle: LABEL[x.muscle],
    sets: x.sets,
    rest: restText(x.rest),
    effort: x.effort,
    main: numbers(x.main, input.pictures, eq),
    swap: x.swap ? numbers(x.swap, input.pictures, eq) : null,
    ...(x.why ? { why: x.why } : {}),
    finisher: !!x.finisher,
  }));
  const warmup: WarmLine[] = plan.warmup.map((w) => {
    const name = exercise(w.exerciseId)?.name ?? w.exerciseId;
    const frames = input.pictures(w.exerciseId).frames;
    return w.practice
      ? { name, text: `${name} × ${w.reps} at ${w.weight === null ? "a light weight" : `${kg(w.weight)} kg${lightBarFor(w.load, w.weight, eq) ? ` on the ${kg(lightBarFor(w.load, w.weight, eq)!)} kg bar` : ""}`}, light practice set`, practice: true, frames }
      : { name, text: `${name} × ${w.reps}`, practice: false, frames };
  });
  const day = dateOnly(input.date);
  return {
    subject: `${input.preview ? "Preview · " : ""}${title} · ${day}`,
    title,
    sub: `${plan.minutes} min · ${work} exercises · ${day}`,
    deload: plan.deload,
    changes: plan.changes,
    warmup,
    warmupMinutes: plan.warmup.length * 2,
    cards,
    summary: input.summary,
    logUrl: input.logUrl,
    base: input.base,
    preview: !!input.preview,
  };
}

/** How to log by replying, for the plain versions. */
export const REPLY_HELP = [
  "To log, reply with: done",
  "Or only what was different, one per line:",
  "RDL 42.5 8 8 7",
  "Anything else, in your own words.",
];
