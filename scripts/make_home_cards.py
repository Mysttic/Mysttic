#!/usr/bin/env python3
"""Make the pictures of the project cards on the front page.

Each card on index.html shows the project's own link preview picture,
<project>/img/og.jpg, and each card on pl/index.html its Polish one,
og-pl.jpg. The 1200x630 JPEGs are four times what a card needs, so this
writes them as <project>/img/card.webp and card-pl.webp at 760x399.

    python scripts/make_home_cards.py

The projects are the cards already on index.html. Run by hand after a
project gets a card or a new link preview, and commit what it writes.
Needs Pillow with WebP.
"""
import os
import re

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE = (760, 399)


def projects():
    page = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    page = re.sub(r"<!--.*?-->", "", page, flags=re.S)  # the card to copy is a comment
    return re.findall(r'<a class="card" href="([a-z0-9-]+)/"', page)


def main():
    for name in projects():
        img = os.path.join(ROOT, name, "img")
        for src, dst in (("og.jpg", "card.webp"), ("og-pl.jpg", "card-pl.webp")):
            path = os.path.join(img, src)
            if not os.path.exists(path):
                print(f"{name}: no {src}, skipped")
                continue
            picture = Image.open(path).convert("RGB").resize(SIZE, Image.LANCZOS)
            picture.save(os.path.join(img, dst), "WEBP", quality=82, method=6)
            print(f"{name}/img/{dst}")


if __name__ == "__main__":
    main()
