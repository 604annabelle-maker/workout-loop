# Exercise pictures: credits and licences

The line drawings (`<id>-0.png`, `<id>-1.png`): two per exercise, made from the Everkinetic open data set by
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

## Animations (`anim-*.gif`)

The files named `anim-<exercise id>.gif`, indexed in `anim.json`, are not
Everkinetic's. They are for the 56 exercises Everkinetic has no exact drawing
of, written by `npm run vendor:animations` (src/scripts/vendor-animations.mts)
on 12 December 2026, which lists which source picture each one is. They
replace drawings this project had made itself, which she found unclear. Each
was checked by eye against the exercise. Both sources say their pictures were
generated with AI tools.

### Open Exercises Dataset (54 of them)

- **Source:** [github.com/laurentwu/open-exercises-dataset](https://github.com/laurentwu/open-exercises-dataset),
  `main` branch, files `media/<id>.gif`.
- **Author:** Laurent Wu.
- **Licence:** Creative Commons Attribution 4.0 International (CC BY 4.0),
  https://creativecommons.org/licenses/by/4.0/. The maintainer confirmed on
  27 November 2026, in the repository's issue #1, that every image and
  animation in `media/` was generated with AI tools and may be used under
  CC BY 4.0 with attribution.
- **What was changed:** nothing. The GIFs are the originals, byte for byte,
  under a new file name.

Attribution line, wherever they are shown:

> Animations: Open Exercises Dataset
> (https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu,
> licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).

### Open Exercise Illustrations (2 of them)

`anim-Bodyweight_Hip_Hinge.gif` (from `bodyweight-good-mornings`) and
`anim-Scapular_Pull-Up.gif` (from `scap-pulls`).

- **Source:** [github.com/hitmanrepo/open-exercise-illustrations](https://github.com/hitmanrepo/open-exercise-illustrations),
  `main` branch, files `images/<id>/start.webp` and `end.webp`.
- **Licence:** CC0 1.0 (public domain dedication). No credit is required; it
  is given anyway.
- **What was changed:** the black background was made white, both pictures
  were cropped to the figure and fitted to 512 by 384, and they were made
  into one GIF that eases from the start to the end and back.

Credit line used:

> Open Exercise Illustrations (github.com/hitmanrepo/open-exercise-illustrations),
> CC0, background removed and made into an animation.
