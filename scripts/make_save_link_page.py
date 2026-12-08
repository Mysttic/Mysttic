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
- the link preview pictures, img/og.jpg and og-pl.jpg, 1200x630.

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

# The popup's own colours (src/index.css and the store images there).
BG = (23, 23, 23)
INK = (250, 250, 250)
TEXT = (212, 212, 216)
INDIGO = (99, 102, 241)
BLUE = (59, 130, 246)
GLOW = (49, 46, 129)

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


def save_og(repo, lang):
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), BG)

    # The indigo glow of the store images, from the top right corner.
    glow = Image.new("RGB", (W, H), BG)
    g = ImageDraw.Draw(glow)
    g.ellipse((560, -420, 1560, 460), fill=GLOW)
    im = Image.blend(im, glow.filter(ImageFilter.GaussianBlur(160)), 0.9)
    d = ImageDraw.Draw(im)

    icon = Image.open(os.path.join(repo, "brand", "icon-256.png")).convert("RGBA").resize((72, 72), Image.LANCZOS)
    im.paste(icon, (64, 64), icon)
    d.text((152, 82), "Save Link to Notion", font=sans(30, True), fill=INK)

    if lang == "pl":
        lines = ["To, co czytasz,", "w Twoim Notion"]
        sub = "Tytuł, link, notatka, tagi i zaznaczony\ntekst, jednym kliknięciem."
    else:
        lines = ["The page you read,", "in your Notion"]
        sub = "The title, the link, your note, tags and\nthe text you selected, in one click."
    y = 214
    big = sans(64, True)
    for i, line in enumerate(lines):
        d.text((64, y), line, font=big, fill=(165, 180, 252) if i == len(lines) - 1 else INK)
        y += 78
    d.multiline_text((64, y + 24), sub, font=sans(27), fill=TEXT, spacing=10)

    # The popup in its "already saved" state, rising from the bottom edge.
    popup = Image.open(os.path.join(repo, STORE_SHOT)).convert("RGB").crop(STORE_CUT)
    scale = 400 / popup.width
    popup = popup.resize((400, round(popup.height * scale)), Image.LANCZOS)
    px, py = 740, 70
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((px, py + 24, px + 400, H + 40), 18, fill=150)
    im.paste((0, 0, 0), (0, 0), shadow.filter(ImageFilter.GaussianBlur(28)))
    mask = Image.new("L", popup.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, popup.width - 1, popup.height + 40), 18, fill=255)
    im.paste(popup, (px, py), mask)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((px, py, px + 399, H + 40), 18, outline=(60, 60, 70), width=2)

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
