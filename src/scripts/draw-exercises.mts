/**
 * Our own exercise drawings (src/drawings), rendered to PNG.
 *
 * `npm run draw:exercises` writes two frames per exercise into
 * assets/exercise-drawings as own-<id>-0.png and own-<id>-1.png, and an index
 * of them in assets/exercise-drawings/own.json, the same shape as the
 * Everkinetic index. Run it again after changing a pose.
 *
 * `npm run draw:exercises -- --sheet <dir> [ids...]` also writes contact
 * sheets (both frames side by side, labelled) for checking the drawings by eye.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { CANVAS, render } from "../drawings/figure.ts";
import { DRAWINGS } from "../drawings/exercises.ts";

const OUT = path.join(process.cwd(), "assets", "exercise-drawings");
const args = process.argv.slice(2);
const sheetAt = args.indexOf("--sheet");
const sheetDir = sheetAt >= 0 ? args[sheetAt + 1] : null;
const only = args.filter((a, i) => !a.startsWith("--") && i !== sheetAt + 1);

export const drawingName = (id: string) => `own/${id}`;

const index: { name: string; files: string[]; sizes: [number, number][] }[] = [];
const rows: { id: string; frames: Buffer[] }[] = [];
for (const [id, d] of Object.entries(DRAWINGS)) {
  const svgs = render(d);
  const files = svgs.map((_, i) => `own-${id}-${i}.png`);
  const pngs = await Promise.all(svgs.map((s) => sharp(Buffer.from(s)).png({ compressionLevel: 9, palette: true }).toBuffer()));
  if (!sheetDir || !only.length) await Promise.all(pngs.map((p, i) => writeFile(path.join(OUT, files[i]), p)));
  index.push({ name: drawingName(id), files, sizes: files.map(() => [CANVAS.width, CANVAS.height]) });
  if (!only.length || only.includes(id)) rows.push({ id, frames: pngs });
}
if (!sheetDir || !only.length)
  await writeFile(path.join(OUT, "own.json"), JSON.stringify({ note: "Drawn for this project by src/drawings; see CREDITS.md.", exercises: index }, null, 1) + "\n");

if (sheetDir) {
  await mkdir(sheetDir, { recursive: true });
  const perSheet = 4;
  const label = 22;
  for (let s = 0; s * perSheet < rows.length; s++) {
    const part = rows.slice(s * perSheet, (s + 1) * perSheet);
    const h = part.length * (CANVAS.height + label);
    const layers = part.flatMap((r, k) => {
      const y = k * (CANVAS.height + label);
      const text = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS.width * 2}" height="${label}"><rect width="100%" height="100%" fill="#eee"/><text x="6" y="16" font-family="sans-serif" font-size="15" fill="#c00">${r.id}</text></svg>`,
      );
      return [
        { input: text, left: 0, top: y },
        { input: r.frames[0], left: 0, top: y + label },
        { input: r.frames[1], left: CANVAS.width, top: y + label },
      ];
    });
    await sharp({ create: { width: CANVAS.width * 2, height: h, channels: 3, background: "#fff" } })
      .composite(layers)
      .png()
      .toFile(path.join(sheetDir, `sheet-${String(s + 1).padStart(2, "0")}.png`));
  }
  console.log(`${rows.length} drawings in ${Math.ceil(rows.length / perSheet)} sheets in ${sheetDir}`);
}
console.log(`${index.length} drawings`);
