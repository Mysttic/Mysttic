#!/usr/bin/env python3
"""Cut the pictures of the readme belt down to size.

The belt (scripts/generate_apps.py) carries one picture per app inside the
SVG itself, and the screenshots on the project pages are far too heavy for
that. This reads the `shot` list of every app in scripts/apps.json and writes
assets/readme/<id>.webp at twice the height the belt draws it, so it stays
sharp on a dense screen. An app that lists several pictures gets them side by
side in one.

Run by hand after changing a screenshot or adding an app, and commit what it
writes. Needs Pillow, which is why it is not a step of the workflow: the
generators there are stdlib only.
"""
import os

from PIL import Image

from generate_apps import ROOT, SHOT_H, SHOTS, load_apps, shot_path

SCALE = 2
JOIN_GAP = 12              # px between an app's pictures, at the final size
QUALITY = 80


def main():
    os.makedirs(SHOTS, exist_ok=True)
    height = SHOT_H * SCALE
    for app in load_apps():
        pictures = []
        for source in app["shot"]:
            with Image.open(os.path.join(ROOT, source)) as picture:
                width = round(picture.width * height / picture.height)
                pictures.append(picture.convert("RGB").resize(
                    (width, height), Image.LANCZOS))
        total = sum(p.width for p in pictures) + JOIN_GAP * (len(pictures) - 1)
        # The gaps take the colour of the first picture's corner, so pictures
        # that share a background read as one panel.
        canvas = Image.new("RGB", (total, height), pictures[0].getpixel((0, 0)))
        x = 0
        for picture in pictures:
            canvas.paste(picture, (x, 0))
            x += picture.width + JOIN_GAP
        path = shot_path(app)
        canvas.save(path, "WEBP", quality=QUALITY, method=6)
        print("%-44s %4dx%d %5.1f KB" % (os.path.relpath(path, ROOT), total,
                                         height, os.path.getsize(path) / 1024))


if __name__ == "__main__":
    main()
