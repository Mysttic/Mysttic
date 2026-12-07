#!/usr/bin/env python3
"""Draw the link preview pictures of the Tunnelbox page.

A link to the page pasted into a chat or a post shows the picture named in the
page's og:image. This draws one per language, 1200x630: the page's headline in
its own type on the panel's navy, with the first connection card cut from that
language's screenshot of the panel, so the preview already looks like the page
it leads to.

    python scripts/make_og_tunnelbox.py

Writes tunnelbox/img/og.jpg and og-pl.jpg. Run by hand after changing the
headline or the screenshot, and commit what it writes. Needs Pillow and the
Windows fonts Bahnschrift and Segoe UI, the same ones the page asks for first.
Away from Windows, --fallback draws with Inter instead, narrowed to stand in
for Bahnschrift's condensed width.
"""
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "tunnelbox", "img")
FONTS = os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts")
INTER = "/usr/share/fonts/opentype/inter"

W, H = 1200, 630
EDGE = 64                      # left and right margin
CARD = (189, 279, 1812, 714)   # the first connection card in the 2000x1568 panel shot
CARD_W = W - 2 * EDGE
TITLE_MAX = 92
TITLE_LEADING = 0.92
NARROW = 0.8                   # how much --fallback squeezes Inter

STAGE = (7, 10, 18)
BLUE = (59, 130, 246)
DEEP = (29, 78, 216)
TEAL = (14, 116, 144)
TEXT = (232, 237, 247)
ACCENT = (96, 165, 250)
QUIET = (139, 151, 173)

PAGES = {
    "og.jpg": {
        "shot": "panel.png",
        "title": ["A client's VPN,", "without their VPN client"],
        "claim": "Free · Docker · Windows, macOS, Linux",
    },
    "og-pl.jpg": {
        "shot": os.path.join("pl", "panel.png"),
        "title": ["VPN klienta,", "bez jego klienta VPN"],
        "claim": "Za darmo · Docker · Windows, macOS, Linux",
    },
}

FALLBACK = "--fallback" in sys.argv


def display(size):
    """Bahnschrift at its narrowest, as the page's headings use it."""
    if FALLBACK:
        return ImageFont.truetype(os.path.join(INTER, "InterDisplay-Bold.otf"), size)
    font = ImageFont.truetype(os.path.join(FONTS, "bahnschrift.ttf"), size)
    font.set_variation_by_axes([700, 75])
    return font


def body(size):
    if FALLBACK:
        return ImageFont.truetype(os.path.join(INTER, "Inter-Regular.otf"), size)
    return ImageFont.truetype(os.path.join(FONTS, "segoeui.ttf"), size)


def text_width(text, font):
    width = ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font)
    return width * NARROW if FALLBACK else width


def put_text(canvas, xy, text, font, fill, anchor="ls"):
    """Draw text; with --fallback, draw it wide and squeeze it to look condensed."""
    if not FALLBACK:
        ImageDraw.Draw(canvas).text(xy, text, font=font, fill=fill, anchor=anchor)
        return
    left, top, right, bottom = font.getbbox(text, anchor="ls")
    pad = 4
    layer = Image.new("L", (right - left + 2 * pad, bottom - top + 2 * pad), 0)
    ImageDraw.Draw(layer).text((pad - left, pad - top), text, font=font, fill=255, anchor="ls")
    layer = layer.resize((round(layer.width * NARROW), layer.height), Image.LANCZOS)
    x, y = xy
    canvas.paste(Image.new("RGB", layer.size, fill), (round(x - pad * NARROW), y + top - pad), layer)


def icon(size):
    """The app's mark, the padlock on blue, from tunnelbox/img/icon.svg."""
    scale = 4 * size / 128
    big = Image.new("RGBA", (4 * size, 4 * size), (0, 0, 0, 0))
    gradient = Image.linear_gradient("L").resize(big.size)
    fill = Image.composite(Image.new("RGBA", big.size, DEEP + (255,)), Image.new("RGBA", big.size, BLUE + (255,)), gradient)
    mask = Image.new("L", big.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius=28 * scale, fill=255)
    big.paste(fill, (0, 0), mask)
    draw = ImageDraw.Draw(big)
    s = lambda *v: [n * scale for n in v]
    draw.arc(s(44, 24, 84, 64), 180, 360, fill="white", width=round(10 * scale))
    draw.line(s(44, 44, 44, 58), fill="white", width=round(10 * scale))
    draw.line(s(84, 44, 84, 58), fill="white", width=round(10 * scale))
    draw.rounded_rectangle(s(34, 58, 94, 104), radius=10 * scale, fill="white")
    draw.ellipse(s(58, 69, 70, 81), fill=DEEP)
    draw.rounded_rectangle(s(61, 79, 67, 92), radius=3 * scale, fill=DEEP)
    return big.resize((size, size), Image.LANCZOS)


def glow(canvas, centre, size, colour, strength):
    """One of the stage's lights."""
    light = ImageChops.invert(Image.radial_gradient("L"))
    # Pillow's gradient ends in the corners, so the middle of each edge is
    # still lit; take that level off, or the light shows as a rectangle.
    floor = light.getpixel((0, light.height // 2))
    light = light.point(lambda value: round(max(0, value - floor) * 255 / (255 - floor) * strength))
    light = light.resize(size, Image.BICUBIC)
    canvas.paste(Image.new("RGB", size, colour), (centre[0] - size[0] // 2, centre[1] - size[1] // 2), light)


def draw_page(name, page):
    canvas = Image.new("RGB", (W, H), STAGE)
    glow(canvas, (150, 30), (1500, 1000), DEEP, 0.7)
    glow(canvas, (1180, 640), (1000, 700), TEAL, 0.45)

    with Image.open(os.path.join(IMG, page["shot"])) as shot:
        card = shot.convert("RGB").crop(CARD)
    card = card.resize((CARD_W, round(card.height * CARD_W / card.width)), Image.LANCZOS)
    top = H - card.height - 28
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((EDGE - 6, top - 6, EDGE + CARD_W + 6, top + card.height + 6), radius=22, fill=255)
    canvas.paste(Image.new("RGB", (W, H), BLUE), (0, 0), shadow.point(lambda v: v * 0.25))
    corners = Image.new("L", card.size, 0)
    ImageDraw.Draw(corners).rounded_rectangle((0, 0, card.width - 1, card.height - 1), radius=16, fill=255)
    canvas.paste(card, (EDGE, top), corners)

    mark = icon(48)
    canvas.paste(mark, (EDGE, 44), mark)
    put_text(canvas, (EDGE + 62, 82), "Tunnelbox", display(40), TEXT)
    ImageDraw.Draw(canvas).text((W - EDGE, 68), page["claim"], font=body(25), fill=QUIET, anchor="rm")

    lines = [line.upper() for line in page["title"]]
    size = TITLE_MAX
    while max(text_width(line, display(size)) for line in lines) > W - 2 * EDGE:
        size -= 1
    font = display(size)
    step = round(size * TITLE_LEADING)
    baseline = top - 34 - step * (len(lines) - 1)
    for line, colour in zip(lines, (TEXT, ACCENT)):
        put_text(canvas, (EDGE, baseline), line, font, colour)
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
