# Exercise drawings: credits and licence

Two line drawings per exercise, made from the Everkinetic open data set by
`npm run vendor:drawings` (src/scripts/vendor-drawings.mts).

- **Source:** [github.com/everkinetic/data](https://github.com/everkinetic/data),
  `main` branch, files `src/exercises/<id>/<id>-relaxation.svg` and
  `<id>-tension.svg`, with names from `dist/exercises.json`. Vendored
  2026-11-03, when `main` was commit `446bb9a3d0c3beb6b84f7c9d77dfc8af707a2ab6`.
- **Authors:** Everkinetic ([everkinetic.com](http://everkinetic.com)), created
  by Greg Priday. The data repository's `package.json` lists its authors as
  Greg Priday (https://github.com/gregpriday) and Frank Paczynski
  (https://github.com/solygen).
- **Licence:** Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0), https://creativecommons.org/licenses/by-sa/4.0/. Stated in the
  repository's `LICENSE.md` and in its `package.json` (`"license": "CC-BY-SA-4.0"`).

## What was changed

Nothing but the format. Each PNG is the original SVG drawn at 400px wide, on
the white background the drawing already has, and stored as a 16 colour PNG.
Nothing was cropped, recoloured, redrawn or combined.

CC BY-SA 4.0 section 2(a)(4) allows the "technical modifications necessary" to
use the work in another format, and says they "never produce Adapted Material".
So these PNGs are copies of the original drawings under the same licence, not
adaptations of them. Anything that goes further, such as cropping or putting
the two frames into one image, would be an adaptation: say so in the credit,
and share the result under CC BY-SA 4.0 too.

The files are `<id>-0.png` (the set's "relaxation" frame) and `<id>-1.png`
(its "tension" frame). The set does not use these consistently for the start
and end of the movement, so neither number means "start".

## Attribution line

Wherever the drawings are shown, for example in the email footer:

> Exercise drawings: Everkinetic (everkinetic.com, Greg Priday), CC BY-SA 4.0
> (https://creativecommons.org/licenses/by-sa/4.0/), via
> github.com/everkinetic/data. Converted from SVG to PNG.

## Our own drawings (`own-*.png`)

The files named `own-<exercise id>-0.png` and `-1.png`, indexed in
`own.json`, are not Everkinetic's. They were drawn for this project, on 29
November 2026, for every reviewed exercise that Everkinetic has no exact
drawing of. They are generated from poses in `src/drawings` by
`npm run draw:exercises`, and each was checked by eye against the exercise's
form line. Frame 0 is the start of the movement and frame 1 the end.

They are drawn in the manner of the Everkinetic set (an athletic figure in
shorts, black ink on white, a firm outline with thinner muscle lines inside),
so the two sit together in one email. The style is copied, not the drawings:
nothing is traced from or built out of Everkinetic's files, so they are
original work, the CC BY-SA attribution above does not apply to them, and they
are the project's own.
