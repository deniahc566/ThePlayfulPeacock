"""The phone picture of the night wall, recut from the wide one: the whole sign with a row of posters right under it.

    pip install pillow numpy
    python scripts/art/wall/tall.py            # reads src/assets/art/wall-<lang>.webp, writes wall-tall-<lang>.webp

Run it again whenever wall.py has made a new wide picture. The sign sits in the middle with spare wall on both sides,
so the page can crop the sides on short or wide phones and never touch the lettering.
"""
import os
import numpy as np
from PIL import Image

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/assets/art/')
LEFT, RIGHT = 752, 1920      # the sign is centred near 1320
COURSES = 48                 # two rows of brick, added on top to leave room for the menu
SIGN_END, POSTERS = 598, 738 # the bare wall between these rows is taken out
FADE = 28                    # rows over which the two halves blend
BOTTOM = 980                 # the foot of the first row of posters


def blur(row, r=40):
    pad = np.pad(row, ((r, r), (0, 0)), mode='edge')
    return np.stack([np.convolve(pad[:, c], np.ones(2 * r + 1) / (2 * r + 1), 'valid') for c in range(3)], 1)


for lang in ('en', 'vi'):
    wide = np.asarray(Image.open(f'{ART}wall-{lang}.webp').convert('RGB'))[:, LEFT:RIGHT].astype(np.float32)
    # The same bricks again, lit like the top edge so the join does not show.
    edge = blur(wide[4:12].mean(0))
    light = np.stack([blur(wide[y:y + 8].mean(0)) for y in (4, 28)])
    above = np.concatenate([wide[:24] * edge / (light[0] + 1), wide[24:COURSES] * edge / (light[1] + 1)])
    t = np.linspace(0, 1, FADE, dtype=np.float32)[:, None, None]
    seam = wide[SIGN_END:SIGN_END + FADE] * (1 - t) + wide[POSTERS:POSTERS + FADE] * t
    tall = np.concatenate([above, wide[:SIGN_END], seam, wide[POSTERS + FADE:BOTTOM]])
    out = Image.fromarray(tall.clip(0, 255).round().astype(np.uint8))
    out.save(f'{ART}wall-tall-{lang}.webp', quality=82, method=6)
    print(lang, out.size, os.path.getsize(f'{ART}wall-tall-{lang}.webp'))
