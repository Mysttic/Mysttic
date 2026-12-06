#!/usr/bin/env python3
"""Cut the Polish screenshots of the MystticRock page.

The English page shows the game's screens in English; the Polish page under
/pl/mystticrock/ shows the same screens in Polish. The game's repository keeps
both sets as 4K pictures made for the Microsoft Store (sklep/zrzuty/pl-*.png
there), so this only brings the Polish ones down to the size the page uses and
writes them to mystticrock/img/pl/ under the names the English ones have.

    python scripts/make_page_shots.py C:/Workspaces/mysttic-rock/MystticRock/sklep/zrzuty

Run by hand when the game's look changes, and commit what it writes. Needs
Pillow. Setup has no store screenshot, so the Polish page shows that one screen
in English.
"""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "mystticrock", "img", "pl")
QUALITY = 84

# name on the page: (name in the game's repository, width, height)
SHOTS = {
    "game": ("linie", 1600, 900),
    "neck": ("gra", 1280, 720),
    "tablature": ("tabulatura", 1280, 720),
    "library": ("biblioteka", 1280, 720),
    "result": ("wynik", 1280, 720),
    "loop": ("petla", 1280, 720),
    "tuner": ("tuner", 1280, 720),
    "metronome": ("metronom", 1280, 720),
}


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: make_page_shots.py <folder with the game's pl-*.png>")
    source = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    for name, (theirs, width, height) in SHOTS.items():
        with Image.open(os.path.join(source, "pl-%s.png" % theirs)) as picture:
            small = picture.convert("RGB").resize((width, height), Image.LANCZOS)
        path = os.path.join(OUT, name + ".jpg")
        small.save(path, "JPEG", quality=QUALITY, optimize=True, progressive=True)
        print("%-34s %dx%d %5.1f KB" % (os.path.relpath(path, ROOT), width, height,
                                        os.path.getsize(path) / 1024))


if __name__ == "__main__":
    main()
