#!/usr/bin/env python3
"""Prepare the pictures of the Save Link to Notion page.

The page is meant for people who keep what they read in Notion: articles to
read later, sources for a paper, documentation they come back to. Its
pictures come from the extension's own repository, where every screenshot is
rendered from the built extension with sample data
(scripts/screenshots/capture.mjs there):

- the popup's three tabs and the settings page as WebP, cut to the popup
  and to the settings panel (img/shots/<name>.webp), and the popup in its "already saved" state,
  cut out of the second store screenshot;
- the icon, brand/icon.svg, as img/icon.svg;
- the link preview pictures, img/og.jpg and og-pl.jpg, 1200x630, in the
  page's look: a Notion page with a cover of saved pages, the headline and
  the Reading list with the page just saved in it.

    python scripts/make_save_link_page.py <path to the save-link-to-notion repository>

Run by hand after a screenshot or the headline changes, and commit what it
writes. Needs Pillow with WebP. The previews are drawn with Segoe UI where
Windows has it, and with Inter elsewhere. img/icon.png, save-tab.png,
saved-list.png and ai-approval.png stay as they are: scripts/apps.json and
the privacy policy use them.
"""
import os
import shutil
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "save-link-to-notion")
IMG = os.path.join(PAGE, "img")
SHOTS = os.path.join(IMG, "shots")

# Notion's neutrals and tag colours, and the covers of the saved sites (page.css).
BG = (255, 255, 255)
SOFT = (247, 247, 245)
LINE = (233, 233, 231)
HEAD = (25, 25, 25)
INK = (55, 53, 47)
MUTED = (120, 119, 116)
FRESH = (253, 243, 196)
TAGS = {"gray": ((227, 226, 224), (50, 48, 44)), "yellow": ((253, 236, 200), (64, 44, 27)),
        "orange": ((250, 222, 201), (73, 41, 14)), "purple": ((232, 222, 238), (65, 36, 84)),
        "green": ((219, 237, 219), (28, 56, 41)), "blue": ((211, 229, 239), (24, 51, 71))}
COVERS = [((248, 211, 107), (242, 135, 106)), ((143, 208, 245), (79, 107, 220)), ((180, 236, 198), (46, 154, 120)),
          ((255, 216, 189), (232, 105, 93)), ((47, 53, 112), (122, 88, 201)), ((229, 200, 251), (134, 184, 244)),
          ((244, 230, 196), (207, 156, 92))]
FAVS = {"orange": (226, 112, 63), "gray": (111, 110, 105), "pink": (207, 79, 134)}

# The popup screenshots are 840x1440 with the popup's content from x=174 to
# x=810; the cut keeps 24 px of the popup's own background on either side.
POPUP_CUT = (150, 0, 834, 1440)
# The popup in the second store screenshot, inside its frame's 1 px border.
STORE_SHOT = "docs/store/screenshot-2-update.png"
STORE_CUT = (800, 49, 1183, 752)
# The settings page is a 576 px panel in the middle of a 1280x800 picture.
OPTIONS_CUT = (320, 0, 960, 800)

SHOTS_LIST = [
    ("docs/screenshots/save-tab.png", POPUP_CUT, "save"),
    (STORE_SHOT, STORE_CUT, "known"),
    ("docs/screenshots/saved-list.png", POPUP_CUT, "saved"),
    ("docs/screenshots/ai-approval.png", POPUP_CUT, "ai"),
    ("docs/screenshots/options-1280x800.png", OPTIONS_CUT, "options"),
]


def font(names, size):
    for name in names:
        for folder in ("C:/Windows/Fonts", "/usr/share/fonts/opentype/inter",
                       "/usr/share/fonts/truetype/dejavu"):
            path = os.path.join(folder, name)
            if os.path.exists(path):
                return ImageFont.truetype(path, size)
    raise SystemExit("no font found among " + ", ".join(names))


def sans(size, bold=False):
    return font(["segoeuib.ttf", "Inter-Bold.otf"] if bold else ["segoeui.ttf", "Inter-Regular.otf"], size)


def save_shots(repo):
    os.makedirs(SHOTS, exist_ok=True)
    for src, cut, name in SHOTS_LIST:
        im = Image.open(os.path.join(repo, src)).convert("RGB")
        if cut:
            im = im.crop(cut)
        im.save(os.path.join(SHOTS, name + ".webp"), "WEBP", quality=88, method=6)
        print("shot", name, im.size)


def save_icon(repo):
    shutil.copyfile(os.path.join(repo, "brand", "icon.svg"), os.path.join(IMG, "icon.svg"))
    print("icon icon.svg")


def gradient(w, h, a, b):
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    for i in range(w + h):
        t = i / (w + h - 1)
        d.line([(i, 0), (i - h, h)], fill=tuple(round(a[k] + (b[k] - a[k]) * t) for k in range(3)), width=2)
    return im


def tag(d, x, y, word, colour, size=17):
    bg, fg = TAGS[colour]
    w = d.textlength(word, font=sans(size))
    d.rounded_rectangle((x, y, x + w + 14, y + size + 10), 4, fill=bg)
    d.text((x + 7, y + 3), word, font=sans(size), fill=fg)
    return x + w + 22


def save_og(repo, lang):
    """A Notion page: a cover of saved pages, the icon, the headline, and the
    Reading list with the page just saved on top."""
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)

    # The cover: a row of saved pages, cut off at the top.
    d.rectangle((0, 0, W, 150), fill=SOFT)
    for i in range(8):
        x, y = 24 + i * 150, -40 + (18 if i % 2 else 0) + (14 if i % 3 == 0 else 0)
        d.rounded_rectangle((x, y, x + 134, y + 170), 8, fill=BG, outline=LINE, width=2)
        a, b = COVERS[i % len(COVERS)]
        im.paste(gradient(132, 118, a, b), (x + 1, y + 1))
        d.rectangle((x + 12, y + 132, x + 96, y + 138), fill=LINE)
        d.rectangle((x + 12, y + 148, x + 62, y + 154), fill=LINE)
    fade = Image.new("L", (1, 150))
    for yy in range(150):
        fade.putpixel((0, yy), max(0, min(255, int((yy - 60) / 90 * 255))))
    im.paste(SOFT, (0, 0, W, 150), fade.resize((W, 150)))
    d.rectangle((0, 150, W, 200), fill=BG)

    icon = Image.open(os.path.join(repo, "brand", "icon-256.png")).convert("RGBA").resize((92, 92), Image.LANCZOS)
    d.rounded_rectangle((58, 104, 158, 204), 18, fill=BG)
    im.paste(icon, (62, 108), icon)

    if lang == "pl":
        lines = ["Zapisuj internet", "w Twoim Notion."]
        sub = "Strona, którą czytasz, staje się\nwierszem Twojej bazy w Notion."
        db, cols = "Do przeczytania", ("Nazwa", "Tagi")
        rows = [("M", "orange", "Drugi mózg w Notion", [("produktywność", "yellow")]),
                ("L", "gray", "Praca głęboka w praktyce", [("skupienie", "purple")]),
                ("S", "pink", "Co warto mieć w spiżarni", [("gotowanie", "green")])]
        toast = "Zapisano w bazie Do przeczytania"
    else:
        lines = ["Save the web", "into your Notion."]
        sub = "The page you are reading becomes\na row of your Notion database."
        db, cols = "Reading list", ("Name", "Tags")
        rows = [("M", "orange", "Building a Second Brain", [("productivity", "yellow")]),
                ("L", "gray", "A Field Guide to Deep Work", [("focus", "purple")]),
                ("S", "pink", "Pantry staples worth buying", [("cooking", "green")])]
        toast = "Saved to Reading list"
    big = sans(70, True)
    for i, line in enumerate(lines):
        d.text((60, 232 + i * 82), line, font=big, fill=HEAD)
    d.multiline_text((62, 420), sub, font=sans(27), fill=MUTED, spacing=10)

    # The Reading list, with the new row marked.
    x0, y0, x1 = 680, 200, 1150
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((x0, y0 + 10, x1, 604), 16, fill=90)
    im.paste((15, 15, 15), (0, 0), shadow.filter(ImageFilter.GaussianBlur(22)))
    d.rounded_rectangle((x0, y0, x1, 596), 14, fill=BG, outline=LINE, width=2)
    d.text((x0 + 26, y0 + 22), db, font=sans(30, True), fill=HEAD)
    d.line((x0 + 26, y0 + 76, x1 - 26, y0 + 76), fill=LINE, width=2)
    d.text((x0 + 30, y0 + 88), "Aa  " + cols[0], font=sans(17), fill=MUTED)
    d.text((x0 + 292, y0 + 88), cols[1], font=sans(17), fill=MUTED)
    for i, (letter, fav, name, tags) in enumerate(rows):
        y = y0 + 122 + i * 62
        d.line((x0 + 26, y, x1 - 26, y), fill=LINE, width=2)
        if i == 0:
            d.rectangle((x0 + 27, y + 2, x1 - 27, y + 60), fill=FRESH)
        d.rounded_rectangle((x0 + 32, y + 19, x0 + 54, y + 41), 5, fill=FAVS[fav])
        d.text((x0 + 38, y + 19), letter, font=sans(15, True), fill=(255, 255, 255))
        title = name
        while d.textlength(title, font=sans(19, True)) > 212:
            title = title[:-2] + "…"
        d.text((x0 + 64, y + 17), title, font=sans(19, True), fill=HEAD)
        tx = x0 + 292
        for word, colour in tags:
            tx = tag(d, tx, y + 16, word, colour)
    y = y0 + 122 + 3 * 62
    d.line((x0 + 26, y, x1 - 26, y), fill=LINE, width=2)
    tw = d.textlength(toast, font=sans(19))
    tx = (x0 + x1 - tw) / 2 - 16
    d.rounded_rectangle((tx, 530, tx + tw + 32, 576), 8, fill=(47, 47, 47))
    d.text((tx + 16, 540), toast, font=sans(19), fill=(255, 255, 255))

    name = "og-pl.jpg" if lang == "pl" else "og.jpg"
    im.save(os.path.join(IMG, name), "JPEG", quality=88, optimize=True, progressive=True)
    print("preview", name)


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    repo = sys.argv[1]
    os.makedirs(IMG, exist_ok=True)
    save_shots(repo)
    save_icon(repo)
    save_og(repo, "en")
    save_og(repo, "pl")


if __name__ == "__main__":
    main()
