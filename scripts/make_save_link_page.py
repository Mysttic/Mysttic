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
- Newsreader, the page's reading face (SIL OFL 1.1), from Google Fonts as
  fonts/newsreader-<latin|latin-ext>[-italic].woff2, the two subsets Polish
  needs;
- the link preview pictures, img/og.jpg and og-pl.jpg, 1200x630, in the
  page's look: paper, the marked headline and the saved page.

    python scripts/make_save_link_page.py <path to the save-link-to-notion repository>

Run by hand after a screenshot or the headline changes, and commit what it
writes. Needs Pillow with WebP. The previews are drawn with Segoe UI where
Windows has it, and with Inter elsewhere; the headline with Newsreader. img/icon.png, save-tab.png,
saved-list.png and ai-approval.png stay as they are: scripts/apps.json and
the privacy policy use them.
"""
import os
import re
import shutil
import sys
import urllib.request

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "save-link-to-notion")
IMG = os.path.join(PAGE, "img")
SHOTS = os.path.join(IMG, "shots")

# The page's paper, ink and highlighter (page.css).
PAPER = (246, 242, 234)
SHEET = (255, 253, 248)
LINE = (226, 217, 201)
INK = (31, 27, 22)
TEXT = (74, 67, 58)
MUTED = (133, 121, 107)
MARKER = (255, 216, 77)
OK = (22, 163, 74)
COVER_A = (245, 158, 11)
COVER_B = (225, 29, 72)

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


FONTS = os.path.join(PAGE, "fonts")
FONT_CSS = ("https://fonts.googleapis.com/css2?family=Newsreader:"
            "ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap")


def save_fonts():
    """The latin and latin-ext files of Newsreader, upright and italic."""
    os.makedirs(FONTS, exist_ok=True)
    agent = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"}
    css = urllib.request.urlopen(urllib.request.Request(FONT_CSS, headers=agent)).read().decode()
    for subset, style, url in re.findall(r"/\* ([a-z-]+) \*/\s*@font-face \{[^}]*?font-style: (\w+);[^}]*?url\((\S+?)\)", css):
        if subset not in ("latin", "latin-ext"):
            continue
        name = "newsreader-" + subset + ("-italic" if style == "italic" else "") + ".woff2"
        with urllib.request.urlopen(url) as src, open(os.path.join(FONTS, name), "wb") as out:
            out.write(src.read())
        print("font", name)


def serif(size, weight):
    face = ImageFont.truetype(os.path.join(FONTS, "newsreader-latin.woff2"), size)
    face.set_variation_by_axes([weight, 72])
    return face


def save_og(repo, lang):
    """The page's own look: paper, a serif headline with its words marked,
    and the saved page lying on the article."""
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)

    icon = Image.open(os.path.join(repo, "brand", "icon-256.png")).convert("RGBA").resize((56, 56), Image.LANCZOS)
    im.paste(icon, (64, 60), icon)
    d.text((136, 68), "Save Link to Notion", font=serif(34, 600), fill=INK)

    if lang == "pl":
        first, marked, last = "Zachowaj", "to, co czytasz", "."
        sub = "Strona, na której jesteś, trafia\njednym kliknięciem do Twojego Notion."
        title, stamp = "Drugi mózg w Notion", "Zapisane w Do przeczytania"
    else:
        first, marked, last = "Keep", "what you read", "."
        sub = "The page you are on goes to your\nown Notion database in one click."
        title, stamp = "Building a Second Brain", "Saved to Reading list"
    big = serif(92, 500)
    x, y = 64, 190
    d.text((x, y), first, font=big, fill=INK)
    y2 = y + 104
    w = d.textlength(marked, font=big)
    d.rectangle((x - 6, y2 + 40, x + w + 6, y2 + 104), fill=MARKER)
    d.text((x, y2), marked, font=big, fill=INK)
    d.text((x + w, y2), last, font=big, fill=INK)
    d.multiline_text((64, 450), sub, font=sans(28), fill=TEXT, spacing=10)

    # The saved page, tilted, with its cover, icon, title and properties.
    card = Image.new("RGBA", (380, 420), (0, 0, 0, 0))
    c = ImageDraw.Draw(card)
    c.rounded_rectangle((0, 0, 379, 419), 12, fill=SHEET, outline=LINE, width=2)
    cover = Image.new("RGB", (376, 96))
    g = ImageDraw.Draw(cover)
    for i in range(376):
        t = i / 375
        col = tuple(round(COVER_A[k] + (COVER_B[k] - COVER_A[k]) * t) for k in range(3))
        g.line([(i, 0), (i, 96)], fill=col)
    card.paste(cover, (2, 2))
    c.rounded_rectangle((24, 70, 76, 122), 10, fill=SHEET, outline=LINE, width=2)
    c.text((36, 78), "✦", font=font(["seguisym.ttf", "DejaVuSans.ttf"], 30), fill=COVER_B)
    c.text((24, 140), title, font=sans(26, True), fill=INK)
    rows = [("Link", "maria.dev/blog/…"), ("Tags", None), ("Highlights", "“Your notes are only…”" if lang != "pl" else "„Notatki są warte…”")]
    for i, (k, v) in enumerate(rows):
        yy = 196 + i * 44
        c.text((24, yy), k, font=sans(19), fill=MUTED)
        if v:
            c.text((150, yy), v, font=sans(19), fill=INK)
        else:
            tx = 150
            for word, bg, fg in (("productivity" if lang != "pl" else "produktywność", (251, 227, 208), (154, 52, 18)),
                                 ("notion", (223, 231, 251), (30, 64, 175))):
                tw = c.textlength(word, font=sans(17))
                c.rounded_rectangle((tx, yy - 2, tx + tw + 16, yy + 26), 5, fill=bg)
                c.text((tx + 8, yy), word, font=sans(17), fill=fg)
                tx += tw + 24
    c.line((24, 340, 356, 340), fill=LINE, width=2)
    c.text((24, 358), "✓", font=font(["seguisym.ttf", "DejaVuSans.ttf"], 22), fill=OK)
    c.text((52, 358), stamp, font=sans(20), fill=MUTED)
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((770, 150, 1150, 570), 14, fill=120)
    im.paste((90, 70, 40), (0, 0), shadow.filter(ImageFilter.GaussianBlur(24)))
    card = card.rotate(-3, resample=Image.BICUBIC, expand=True)
    im.paste(card, (750, 110), card)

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
    save_fonts()
    save_og(repo, "en")
    save_og(repo, "pl")


if __name__ == "__main__":
    main()
