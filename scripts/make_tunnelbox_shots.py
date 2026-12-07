#!/usr/bin/env python3
"""Copy the panel's screenshots onto the Tunnelbox page and cut its gallery tiles.

Tunnelbox's repository keeps the manual's screenshots in both languages
(docs/img/en/ and docs/img/pl/ there, numbered in the order of the manual).
The page shows the same pictures: the panel with several connections at the
top, and a gallery of nine screens. This copies each one, unchanged, under the
name the page uses, English to tunnelbox/img/ and Polish to tunnelbox/img/pl/,
and cuts each gallery picture down to a 16:10 tile (tiles/<name>.webp next to
it): the part of the screen the tile is about, or the whole screen on the
panel's navy when it is a wide strip. A click on a tile opens the full picture.

    python scripts/make_tunnelbox_shots.py C:/Workspaces/tunnelbox/docs/img

Run by hand when the panel's screenshots change, and commit what it writes.
Needs Pillow with WebP.
"""
import os
import shutil
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = {"en": os.path.join(ROOT, "tunnelbox", "img"),
       "pl": os.path.join(ROOT, "tunnelbox", "img", "pl")}
TILE = (960, 600)
QUALITY = 84
NAVY = (15, 20, 32)            # --panel in tunnelbox/page.css

# name on the page: (screenshot in the repository, what the tile shows)
#   None: no tile, the picture is only used whole.
#   "whole": the whole screen, on navy if it is wider than 16:10.
#   (left, top, right, bottom): that part, as fractions of the screenshot,
#   widened or cut to 16:10 around its middle.
SHOTS = {
    "panel": ("12-kilka-polaczen", None),
    "master-password": ("01-haslo-glowne", (0.18, 0.19, 0.82, 0.89)),
    "connection": ("05-formularz-wypelniony", (0.0, 0.098, 1.0, 0.411)),
    "ipsec": ("06-formularz-ipsec", (0.0, 0.159, 1.0, 0.43)),
    "add-machine": ("11-dodaj-maszyne", "whole"),
    "token": ("07-token", "whole"),
    "certificate": ("08-certyfikat", "whole"),
    "actions": ("10-menu-akcji", (0.42, 0.229, 0.9, 1.0)),
    "settings": ("14-ustawienia", (0.0, 0.035, 1.0, 0.727)),
    "update": ("15-aktualizacja", (0.0, 0.0, 0.76, 0.9)),
}


def tile(picture, part):
    width, height = picture.size
    ratio = TILE[0] / TILE[1]
    if part == "whole":
        box = (0, 0, width, height)
    else:
        box = (part[0] * width, part[1] * height, part[2] * width, part[3] * height)
    left, top, right, bottom = box
    cx, cy = (left + right) / 2, (top + bottom) / 2
    w, h = right - left, bottom - top
    if part != "whole":
        # Grow the short side to 16:10, then keep the box inside the picture.
        if w / h > ratio:
            h = w / ratio
        else:
            w = h * ratio
        w, h = min(w, width), min(h, height)
        left = min(max(cx - w / 2, 0), width - w)
        top = min(max(cy - h / 2, 0), height - h)
        box = (round(left), round(top), round(left + w), round(top + h))
    cut = picture.crop(box)
    # Whatever is still off 16:10 sits on the panel's navy, centred.
    scale = min(TILE[0] / cut.width, TILE[1] / cut.height)
    size = (round(cut.width * scale), round(cut.height * scale))
    cut = cut.resize(size, Image.LANCZOS)
    canvas = Image.new("RGB", TILE, NAVY)
    canvas.paste(cut, ((TILE[0] - size[0]) // 2, (TILE[1] - size[1]) // 2))
    return canvas


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: make_tunnelbox_shots.py <tunnelbox>/docs/img")
    source = sys.argv[1]
    for lang, out in OUT.items():
        os.makedirs(os.path.join(out, "tiles"), exist_ok=True)
        for name, (theirs, part) in SHOTS.items():
            original = os.path.join(source, lang, theirs + ".png")
            full = os.path.join(out, name + ".png")
            shutil.copyfile(original, full)
            if part is None:
                continue
            with Image.open(full) as picture:
                small = tile(picture.convert("RGB"), part)
            path = os.path.join(out, "tiles", name + ".webp")
            small.save(path, "WEBP", quality=QUALITY, method=6)
            print("%-42s %5.1f KB" % (os.path.relpath(path, ROOT), os.path.getsize(path) / 1024))


if __name__ == "__main__":
    main()
