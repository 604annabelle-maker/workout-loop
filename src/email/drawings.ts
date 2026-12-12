/**
 * The pictures for How to: Everkinetic's line drawings (CC BY-SA 4.0), the
 * set she chose, vendored in assets/exercise-drawings (index.json), and for
 * every exercise Everkinetic does not draw an animation (anim.json, written
 * by src/scripts/vendor-animations.mts; asked for on 12 December, in place of
 * the drawings we had made, which she found unclear). Both are served by
 * /pictures/d/<file>.
 * Each reviewed exercise names its drawing in assets/exercises/overrides.json,
 * checked by hand.
 *
 * Each frame carries a fingerprint of its file, which goes on its link: the
 * pictures are cached for a year (by Gmail's image servers too), so without
 * it a redrawn picture kept showing the old drawing.
 *
 * Not pure: reads the index once, and each picture once. Never throws: a
 * missing index means How to shows the line on form alone, never no email.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { exercise } from "../training/catalogue";
import type { Credit, Frame, Pictures } from "./cards";

interface Index {
  exercises: { name: string; files: string[]; sizes?: [number, number][]; source?: string }[];
}

/** Whose picture: an animation's index says which set it came from, and the rest are Everkinetic's. */
const creditOf = (source?: string): Credit =>
  source?.startsWith("open-exercise-illustrations/")
    ? "open-exercise-illustrations"
    : source?.startsWith("open-exercises-dataset/")
      ? "open-exercises-dataset"
      : "everkinetic";

let cached: Map<string, Frame[]> | null = null;

const DIR = () => path.join(process.cwd(), "assets", "exercise-drawings");

const prints = new Map<string, string | undefined>();

/** The first 10 hex characters of the file's SHA-256, or nothing if it cannot be read. Read once per file. */
export function fingerprint(file: string): string | undefined {
  if (!prints.has(file))
    try {
      prints.set(file, createHash("sha256").update(readFileSync(path.join(DIR(), path.basename(file)))).digest("hex").slice(0, 10));
    } catch {
      prints.set(file, undefined);
    }
  return prints.get(file);
}

function load(): Map<string, Frame[]> {
  if (cached) return cached;
  const map = new Map<string, Frame[]>();
  for (const name of ["index.json", "anim.json"]) {
    try {
      const file = path.join(DIR(), name);
      const index = JSON.parse(readFileSync(file, "utf8")) as Index;
      for (const e of index.exercises ?? [])
        if (!map.has(e.name))
          map.set(
            e.name,
            e.files.map((f, i) => ({
              file: f,
              width: e.sizes?.[i]?.[0] ?? 400,
              height: e.sizes?.[i]?.[1] ?? 315,
              credit: creditOf(e.source),
            })),
          );
    } catch (err) {
      console.error(`exercise drawings (${name}) unavailable, sending without them: ${err}`);
    }
  }
  cached = map;
  return map;
}

export const drawings: Pictures = (id) => {
  const e = exercise(id);
  const frames = (e?.drawing ? (load().get(e.drawing) ?? []) : []).map((f) => {
    const v = fingerprint(f.file);
    return v ? { ...f, v } : f;
  });
  return { frames, note: frames.length ? (e?.drawingNote ?? "") : "" };
};
