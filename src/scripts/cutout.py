"""
Cuts the figure and its equipment out of a picture, for vendor-animations.mts:
Open Exercise Illustrations draws on a black background, which she asked to
have taken out. A flood fill could not tell dark shorts or a black machine
from the backdrop; BiRefNet, a segmentation model, can. The lite version of
it lost part of a black bench, so this is the full one.

    pip install "rembg[cpu]"
    python3 src/scripts/cutout.py in.webp out.png [model]

Writes a PNG whose background is transparent. The model (about 1GB) is
downloaded on first use, and needs about 9GB of memory, so one picture per
run: vendor-animations.mts runs this once for each.
"""

import sys

import rembg
from PIL import Image

session = rembg.new_session(sys.argv[3] if len(sys.argv) > 3 else "birefnet-general")
rembg.remove(Image.open(sys.argv[1]).convert("RGB"), session=session).save(sys.argv[2])
