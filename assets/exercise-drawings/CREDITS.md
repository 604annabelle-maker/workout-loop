# Exercise pictures: credits and licences

One looping animation per exercise: the files named `anim-<exercise id>.gif`,
indexed in `anim.json`, written by `npm run vendor:animations`
(src/scripts/vendor-animations.mts), which lists which source picture each one
is. Made on 12 December 2026, in place of Everkinetic's line drawings (CC BY-SA
4.0) and of drawings this project had made itself, both of which she found
unclear; those are no longer used or kept here. Each animation was checked by
eye against the exercise. Both sources say their pictures were generated with
AI tools.

## Open Exercises Dataset (133 of them)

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

## Open Exercise Illustrations (6 of them)

For the exercises the dataset has no clip of: `anim-Bodyweight_Hip_Hinge.gif`
(from `bodyweight-good-mornings`), `anim-Scapular_Pull-Up.gif` (`scap-pulls`),
`anim-Close-Grip_Front_Lat_Pulldown.gif` (`close-grip-lat-pulldown`),
`anim-Standing_Leg_Curl.gif` (`standing-leg-curl-machine`),
`anim-EZ-Bar_Skullcrusher.gif` (`skull-crushers`) and
`anim-One-Arm_Dumbbell_Row.gif` (`dumbbell-row`).

- **Source:** [github.com/hitmanrepo/open-exercise-illustrations](https://github.com/hitmanrepo/open-exercise-illustrations),
  `main` branch, files `images/<id>/start.webp` and `end.webp`.
- **Licence:** CC0 1.0 (public domain dedication). No credit is required; it
  is given anyway.
- **What was changed:** the black background was taken out (cut out with
  the BiRefNet segmentation model, src/scripts/cutout.py) and made white,
  both pictures were cropped to the figure and fitted to 512 by 384, and they
  were made into one GIF that eases from the start to the end and back. In
  the scapular pull-up the rack's uprights were left out too.

Credit line used:

> Open Exercise Illustrations (github.com/hitmanrepo/open-exercise-illustrations),
> CC0, background removed and made into an animation.
