# Exercise pictures: credits and licences

Two pictures per exercise, its start and its end: the files named
`<exercise id>-start.png` and `<exercise id>-end.png`, indexed in
`pictures.json`, written by `npm run vendor:pictures`
(src/scripts/vendor-pictures.mts), which lists which source each one comes
from. Made on 12 and 13 December 2026, in place of Everkinetic's line drawings
(CC BY-SA 4.0) and of drawings this project had made itself, both of which she
found unclear; those are no longer used or kept here. For a day they were
looping animations, which she did not like. Each pair was checked by eye
against the exercise. Both sources say their pictures were generated with AI
tools.

## Open Exercises Dataset (133 of them)

- **Source:** [github.com/laurentwu/open-exercises-dataset](https://github.com/laurentwu/open-exercises-dataset),
  `main` branch, files `media/<id>.gif`.
- **Author:** Laurent Wu.
- **Licence:** Creative Commons Attribution 4.0 International (CC BY 4.0),
  https://creativecommons.org/licenses/by/4.0/. The maintainer confirmed on
  27 November 2026, in the repository's issue #1, that every image and
  animation in `media/` was generated with AI tools and may be used under
  CC BY 4.0 with attribution.
- **What was changed:** two frames are taken from each animation (the first,
  the start, and the one that differs from it most, the end), both cropped
  to the same box around the figure, the off-white background made white,
  and saved as PNG.

Attribution line, wherever they are shown:

> Pictures: Open Exercises Dataset
> (https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu,
> licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/);
> the start and end frames of its animations, cropped.

## Open Exercise Illustrations (6 of them)

For the exercises the dataset has no clip of: `Bodyweight_Hip_Hinge` (from
`bodyweight-good-mornings`), `Scapular_Pull-Up` (`scap-pulls`),
`Close-Grip_Front_Lat_Pulldown` (`close-grip-lat-pulldown`),
`Standing_Leg_Curl` (`standing-leg-curl-machine`), `EZ-Bar_Skullcrusher`
(`skull-crushers`) and `One-Arm_Dumbbell_Row` (`dumbbell-row`).

- **Source:** [github.com/hitmanrepo/open-exercise-illustrations](https://github.com/hitmanrepo/open-exercise-illustrations),
  `main` branch, files `images/<id>/start.webp` and `end.webp`.
- **Licence:** CC0 1.0 (public domain dedication). No credit is required; it
  is given anyway.
- **What was changed:** the black background was taken out (cut out with
  the BiRefNet segmentation model, src/scripts/cutout.py) and made white,
  both pictures were cropped to the same box around the figure and made at
  most 480 pixels across, and saved as PNG. In the scapular pull-up the rack's
  uprights were left out too.

Credit line used:

> Open Exercise Illustrations (github.com/hitmanrepo/open-exercise-illustrations),
> CC0, background removed, cropped.
