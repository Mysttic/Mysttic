#!/usr/bin/env python3
"""Draw the link preview pictures of the MystticRock page.

A link to the page pasted into a chat or a post shows the picture named in the
page's og:image. This draws one per language, 1200x630: the page's headline in
its own type over the string lanes cut from that language's screenshot of the
game, so the preview already looks like the page it leads to.

    python scripts/make_og.py

Writes mystticrock/img/og.jpg and og-pl.jpg. Run by hand after changing the
headline or the screenshot, and commit what it writes. Needs Pillow and the
Windows fonts Bahnschrift and Segoe UI, the same ones the page asks for first.
"""
import os

from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "mystticrock", "img")
FONTS = os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts")

W, H = 1200, 630
EDGE = 64                      # left and right margin
LANES = (20, 278, 1580, 676)   # the string lanes in the 1600x900 screenshot
LANES_H = 306                  # their height in the preview, at full width
FADE = 8                       # px over which the lanes rise out of the stage
TITLE_MAX = 96
TITLE_LEADING = 0.92

STAGE = (0, 0, 0)
CRIMSON = (196, 0, 26)
TEXT = (245, 242, 243)
QUIET = (181, 171, 175)

PAGES = {
    "og.jpg": {
        "shot": "game.jpg",
        "title": ["Learn guitar and bass", "on the real instrument"],
        "claim": "Free game for Windows",
    },
    "og-pl.jpg": {
        "shot": os.path.join("pl", "game.jpg"),
        "title": ["Ucz się gry na gitarze i basie", "na prawdziwym instrumencie"],
        "claim": "Darmowa gra na Windows",
    },
}


def display(size, weight=700):
    """Bahnschrift at its narrowest, as the page's headings use it."""
    font = ImageFont.truetype(os.path.join(FONTS, "bahnschrift.ttf"), size)
    font.set_variation_by_axes([weight, 75])
    return font


def cubic(p0, p1, p2, p3, steps=24):
    points = []
    for i in range(steps):
        t = i / steps
        u = 1 - t
        points.append((u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
                       u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))
    return points


def pick(size):
    """The game's mark, the pick with the M, from mystticrock/img/icon.svg."""
    scale = 4 * size / 128
    big = Image.new("RGBA", (4 * size, 4 * size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(big)
    outline = (cubic((64, 112), (40, 88), (22, 64), (22, 42))
               + cubic((22, 42), (22, 24), (40, 16), (64, 16))
               + cubic((64, 16), (88, 16), (106, 24), (106, 42))
               + cubic((106, 42), (106, 64), (88, 88), (64, 112)))
    draw.polygon([(x * scale, y * scale) for x, y in outline], fill=CRIMSON)
    letter = [(44, 74), (44, 40), (64, 60), (84, 40), (84, 74)]
    letter = [(x * scale, y * scale) for x, y in letter]
    width = 9 * scale
    draw.line(letter, fill=(255, 255, 255), width=round(width), joint="curve")
    for x, y in letter:
        draw.ellipse((x - width / 2, y - width / 2, x + width / 2, y + width / 2), fill=(255, 255, 255))
    return big.resize((size, size), Image.LANCZOS)


def glow(canvas, centre, size, strength):
    """One of the stage's crimson lights."""
    light = ImageChops.invert(Image.radial_gradient("L"))
    # Pillow's gradient ends in the corners, so the middle of each edge is
    # still lit; take that level off, or the light shows as a rectangle.
    floor = light.getpixel((0, light.height // 2))
    light = light.point(lambda value: round(max(0, value - floor) * 255 / (255 - floor) * strength))
    light = light.resize(size, Image.BICUBIC)
    colour = Image.new("RGB", size, CRIMSON)
    canvas.paste(colour, (centre[0] - size[0] // 2, centre[1] - size[1] // 2), light)


def draw_page(name, page):
    canvas = Image.new("RGB", (W, H), STAGE)
    glow(canvas, (170, 40), (1500, 1000), 0.55)
    glow(canvas, (1150, 330), (900, 700), 0.22)

    with Image.open(os.path.join(IMG, page["shot"])) as shot:
        lanes = shot.convert("RGB").crop(LANES).resize((W, LANES_H), Image.LANCZOS)
    rise = Image.new("L", (W, LANES_H), 255)
    for y in range(FADE):
        ImageDraw.Draw(rise).line((0, y, W, y), fill=round(255 * y / FADE))
    canvas.paste(lanes, (0, H - LANES_H), rise)

    draw = ImageDraw.Draw(canvas)
    mark = pick(52)
    canvas.paste(mark, (EDGE - 6, 42), mark)
    draw.text((EDGE + 56, 68), "MystticRock", font=display(40), fill=TEXT, anchor="lm")
    claim = ImageFont.truetype(os.path.join(FONTS, "segoeui.ttf"), 27)
    draw.text((W - EDGE, 68), page["claim"], font=claim, fill=QUIET, anchor="rm")

    lines = [line.upper() for line in page["title"]]
    size = TITLE_MAX
    while max(draw.textlength(line, font=display(size)) for line in lines) > W - 2 * EDGE:
        size -= 1
    font = display(size)
    step = round(size * TITLE_LEADING)
    baseline = H - LANES_H - 30 - step * (len(lines) - 1)
    for line in lines:
        draw.text((EDGE, baseline), line, font=font, fill=TEXT, anchor="ls")
        baseline += step

    path = os.path.join(IMG, name)
    canvas.save(path, "JPEG", quality=88, optimize=True, progressive=True)
    print("%-28s %dx%d title %dpx %5.1f KB" % (os.path.relpath(path, ROOT), W, H, size,
                                              os.path.getsize(path) / 1024))


def main():
    for name, page in PAGES.items():
        draw_page(name, page)


if __name__ == "__main__":
    main()
