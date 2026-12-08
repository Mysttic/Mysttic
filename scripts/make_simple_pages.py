#!/usr/bin/env python3
"""Prepare the pictures of the simple-rest and simple-hl7 pages.

The two programs are siblings: both are one file that serves a page in the
browser, and both share the app's dark look. Their pages are written for
different readers, so their link previews differ too: simple-rest's is the
dark window of a REST client, simple-hl7's a white test report with the
program's screen in it.

For each page the script writes, from the program's own repository:

- the screenshots the page shows, copied from docs/img (and, for simple-hl7,
  docs/instrukcja/img) under the page's names;
- a 16:10 tile of every screenshot for the gallery, img/tiles/<name>.webp,
  the screenshot fitted whole on the app's background;
- the link preview pictures, img/og.jpg and og-pl.jpg, 1200x630, drawn with
  the page's own fonts from <page>/fonts.

    python scripts/make_simple_pages.py <simple-rest repository> <simple-hl7 repository>

Either path may be "-" to skip that page. Run by hand after a screenshot or a
headline changes, and commit what it writes. Needs Pillow with WebP and WOFF2
(any recent Pillow wheel has both).
"""
import os
import shutil
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILE = (960, 600)
OG = (1200, 630)


def hexrgb(value):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


class Face:
    """One typeface from a page's fonts folder, split like the page's
    @font-face rules: a Latin file and a Latin Extended one (the Polish
    letters), picked per character as the browser does with unicode-range."""

    def __init__(self, folder, stem, weight, size):
        self.latin = ImageFont.truetype(os.path.join(folder, f"{stem}-latin-{weight}.woff2"), size)
        self.ext = ImageFont.truetype(os.path.join(folder, f"{stem}-latin-ext-{weight}.woff2"), size)
        self.size = size

    def pick(self, ch):
        return self.ext if 0x100 <= ord(ch) <= 0x2FF else self.latin

    def width(self, text):
        return sum(self.pick(ch).getlength(ch) for ch in text)

    def draw(self, draw, xy, text, fill):
        x, y = xy
        for ch in text:
            font = self.pick(ch)
            draw.text((x, y), ch, font=font, fill=fill)
            x += font.getlength(ch)
        return x


def copy_shots(pairs, src_dirs, dest):
    os.makedirs(dest, exist_ok=True)
    for src_name, name in pairs:
        for folder in src_dirs:
            path = os.path.join(folder, src_name)
            if os.path.exists(path):
                shutil.copyfile(path, os.path.join(dest, name + ".png"))
                print("  img/" + name + ".png <- " + os.path.relpath(path))
                break
        else:
            raise SystemExit("missing screenshot " + src_name)


def tile(path, out, background, pad=36, focus=None):
    """The screenshot on the app's background: a window-sized shot fills the
    tile, a narrow panel stands in its middle. With focus, a tall panel is
    shown at reading size instead, cut from that height of the screenshot."""
    shot = Image.open(path).convert("RGB")
    canvas = Image.new("RGB", TILE, background)
    w, h = shot.size
    if focus is not None:
        scale = min(TILE[0] / w, 2.0)
        crop_h = min(h - focus, round(TILE[1] / scale))
        part = shot.crop((0, focus, w, focus + crop_h))
        size = (round(w * scale), round(crop_h * scale))
        canvas.paste(part.resize(size, Image.LANCZOS), ((TILE[0] - size[0]) // 2, 0))
    elif abs(w / h - TILE[0] / TILE[1]) < 0.02:
        canvas = shot.resize(TILE, Image.LANCZOS)
    else:
        scale = min((TILE[0] - 2 * pad) / w, (TILE[1] - 2 * pad) / h)
        size = (max(1, round(w * scale)), max(1, round(h * scale)))
        small = shot.resize(size, Image.LANCZOS)
        canvas.paste(small, ((TILE[0] - size[0]) // 2, (TILE[1] - size[1]) // 2))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    canvas.save(out, "WEBP", quality=84, method=6)
    print("  " + os.path.relpath(out, ROOT))


def rounded(img, radius):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), radius, fill=255)
    return mask


# ---------------------------------------------------------------- simple-rest

REST = os.path.join(ROOT, "simple-rest")
REST_SHOTS = [
    ("promo.png", "promo"),
    ("request.png", "request"),
    ("schedules.png", "schedules"),
    ("environments.png", "environments"),
    ("update.png", "update"),
]
# tcp.png is not copied: docs/img/tcp.png of 1.4.0 has the top bar drawn a
# second time over its bottom edge, so the page keeps its own 1.2.0 shot.
REST_TILES = ["promo", "request", "schedules", "environments", "tcp", "update"]
REST_OG = {
    "en": ("og.jpg", ["A REST client", "that is one file"], "No installer, no account, no cloud. Windows, Linux, Raspberry Pi."),
    "pl": ("og-pl.jpg", ["Klient REST", "w jednym pliku"], "Bez instalatora, konta i chmury. Windows, Linux, Raspberry Pi."),
}


def rest_og(lang):
    name, lines, sub = REST_OG[lang]
    bg, band, line, fg, fg2, acc = (hexrgb(c) for c in ("#151619", "#1b1c1f", "#3b3e45", "#e8e8ea", "#9a9ea8", "#4f8cff"))
    fonts = os.path.join(REST, "fonts")
    img = Image.new("RGB", OG, bg)
    d = ImageDraw.Draw(img)

    # The window, cut off by the right and bottom edges.
    shot = Image.open(os.path.join(REST, "img", "promo.png")).convert("RGB")
    win_w = 760
    shot = shot.resize((win_w, round(shot.size[1] * win_w / shot.size[0])), Image.LANCZOS)
    x0, y0 = 560, 318
    shadow = Image.new("L", OG, 0)
    ImageDraw.Draw(shadow).rounded_rectangle((x0 + 10, y0 + 24, x0 + win_w + 10, y0 + shot.size[1] + 24), 18, fill=170)
    img.paste((0, 0, 0), (0, 0), shadow.filter(ImageFilter.GaussianBlur(26)))
    img.paste(shot, (x0, y0), rounded(shot, 14))
    d.rounded_rectangle((x0, y0, x0 + win_w, y0 + shot.size[1]), 14, outline=line, width=2)

    brand = Face(fonts, "cascadia-mono", 700, 34)
    d.rounded_rectangle((64, 58, 112, 106), 10, fill=band, outline=acc, width=2)
    brand.draw(d, (75, 63), "{}", acc)
    brand.draw(d, (130, 63), "simple-rest", fg)

    head = Face(fonts, "cascadia-mono", 700, 60)
    y = 150
    for text in lines:
        head.draw(d, (64, y), text, fg)
        y += round(head.size * 1.12)
    body = Face(fonts, "cascadia-mono", 400, 22)
    words, rows, row = sub.split(), [], ""
    for word in words:
        trial = (row + " " + word).strip()
        if body.width(trial) > 430:
            rows.append(row)
            row = word
        else:
            row = trial
    rows.append(row)
    y += 22
    for text in rows:
        body.draw(d, (64, y), text, fg2)
        y += 32
    out = os.path.join(REST, "img", name)
    img.save(out, "JPEG", quality=88, optimize=True, progressive=True)
    print("  " + os.path.relpath(out, ROOT))


def make_rest(repo):
    print("simple-rest:")
    copy_shots(REST_SHOTS, [os.path.join(repo, "docs", "img")], os.path.join(REST, "img"))
    for name in REST_TILES:
        tile(os.path.join(REST, "img", name + ".png"), os.path.join(REST, "img", "tiles", name + ".webp"), hexrgb("#1b1c1f"))
    for lang in REST_OG:
        rest_og(lang)


# ---------------------------------------------------------------- simple-hl7

HL7 = os.path.join(ROOT, "simple-hl7")
HL7_SHOTS = [
    ("glowny.png", "promo"),
    ("glowny-pelny.png", "full"),
    ("zly-sufiks.png", "frame"),
    ("inspektor-hex.png", "hex"),
    ("inspektor-drzewo.png", "tree"),
    ("scenariusze.png", "scenarios"),
    ("25-wynik-serii.png", "series"),
    ("34-wynik-scenariusza.png", "scenario"),
]
# Tall panels at reading size, cut where the point of each one is (pixels
# from the top of the screenshot).
HL7_TILES = {"frame": 30, "hex": 596, "tree": 650, "series": 0, "scenario": 10, "scenarios": 150}
HL7_OG = {
    "en": ("og.jpg", ["Every HL7 message,", "to the byte and the millisecond"]),
    "pl": ("og-pl.jpg", ["Każda wiadomość HL7", "co do bajtu i milisekundy"]),
}


def hl7_icon(d, x, y, size, mono):
    """img/icon.svg redrawn: Pillow does not read SVG."""
    k = size / 64
    d.rounded_rectangle((x + 4 * k, y + 4 * k, x + 60 * k, y + 60 * k), 12 * k, fill=hexrgb("#1b1c1f"), outline=hexrgb("#4f8cff"), width=max(1, round(2 * k)))
    w = mono.width("HL7")
    mono.draw(d, (x + 32 * k - w / 2, y + 12 * k), "HL7", hexrgb("#4f8cff"))
    green, blue = hexrgb("#3fb950"), hexrgb("#4f8cff")
    d.line((x + 16 * k, y + 40 * k, x + 48 * k, y + 40 * k), fill=green, width=round(3 * k))
    d.line((x + 43 * k, y + 35 * k, x + 48 * k, y + 40 * k, x + 43 * k, y + 45 * k), fill=green, width=round(3 * k), joint="curve")
    d.line((x + 48 * k, y + 50 * k, x + 16 * k, y + 50 * k), fill=blue, width=round(2.5 * k))
    d.line((x + 21 * k, y + 45 * k, x + 16 * k, y + 50 * k, x + 21 * k, y + 55 * k), fill=blue, width=round(2.5 * k), joint="curve")


def hl7_og(lang):
    """White paper, as the page: the headline, one frame with its control
    bytes boxed and the verdict stamped, the program's screen beside it."""
    name, lines = HL7_OG[lang]
    ink, ink2, line, acc, tint, tline, seg, ok = (hexrgb(c) for c in ("#0f1720", "#4a5565", "#c5ccd6", "#1f5fd6", "#e8f0ff", "#a9c2f2", "#b3245c", "#1a7f37"))
    fonts = os.path.join(HL7, "fonts")
    img = Image.new("RGB", OG, (255, 255, 255))
    d = ImageDraw.Draw(img)

    # The screen, cut off by the right and bottom edges.
    shot = Image.open(os.path.join(HL7, "img", "promo.png")).convert("RGB")
    win_w = 600
    shot = shot.resize((win_w, round(shot.size[1] * win_w / shot.size[0])), Image.LANCZOS)
    x0, y0 = 650, 318
    shadow = Image.new("L", OG, 0)
    ImageDraw.Draw(shadow).rounded_rectangle((x0 + 6, y0 + 18, x0 + win_w + 6, y0 + shot.size[1] + 18), 10, fill=90)
    img.paste((15, 23, 32), (0, 0), shadow.filter(ImageFilter.GaussianBlur(22)))
    img.paste(shot, (x0, y0), rounded(shot, 8))
    d.rounded_rectangle((x0, y0, x0 + win_w, y0 + shot.size[1]), 8, outline=line, width=1)

    icon_mono = Face(fonts, "ibm-plex-mono", 600, 15)
    hl7_icon(d, 60, 52, 52, icon_mono)
    brand = Face(fonts, "ibm-plex-sans", 600, 32)
    brand.draw(d, (124, 58), "simple-hl7", ink)

    head = Face(fonts, "ibm-plex-sans", 600, 64 if lang == "en" else 66)
    y = 136
    for text in lines:
        head.draw(d, (60, y), text, ink)
        y += 76

    # One frame: control bytes boxed, segment names in their colour.
    mono = Face(fonts, "ibm-plex-mono", 400, 19)
    mono_b = Face(fonts, "ibm-plex-mono", 600, 19)
    box = Face(fonts, "ibm-plex-mono", 600, 15)
    card = (60, 330, 610, 536)
    d.rounded_rectangle(card, 6, fill=(255, 255, 255), outline=line, width=1)

    def cell(x, y, text, end=False):
        w = box.width(text) + 14
        d.rounded_rectangle((x, y + 2, x + w, y + 26), 3, fill=acc if end else tint, outline=acc if end else tline, width=1)
        box.draw(d, (x + 7, y + 4), text, (255, 255, 255) if end else acc)
        return x + w + 6

    def segment(x, y, seg_name, rest):
        x = mono_b.draw(d, (x, y), seg_name, seg)
        return mono.draw(d, (x, y), rest, ink)

    x, y = 80, 350
    x = cell(x, y, "0B")
    segment(x, y, "MSH", "|^~\\&|HIS|SZPITAL|…|ADT^A01")
    y += 38
    x = segment(80, y, "PID", "|1||…||Zażółć^Gęślą^Jaźń")
    cell(x + 8, y, "0D")
    y += 38
    x = segment(80, y, "PV1", "|1|I|…")
    x = cell(x + 8, y, "0D")
    x = cell(x, y, "1C", True)
    cell(x - 4, y, "0D", True)

    # The ruler and the stamp.
    y += 50
    parts = [(0.006, "#9aa4b2"), (0.012, "#6f9be8"), (0.968, "#1f5fd6"), (0.014, "#0f3c8a")]
    bx, bw = 80, 290
    for frac, colour in parts:
        w = max(4, round(bw * frac))
        d.rounded_rectangle((bx, y, bx + w, y + 26), 3, fill=hexrgb(colour))
        bx += w + 2
    small = Face(fonts, "ibm-plex-mono", 600, 15)
    small.draw(d, (92, y + 4), "46.8 ms" if lang == "en" else "46,8 ms", (255, 255, 255))
    stamp = Face(fonts, "ibm-plex-mono", 600, 20)
    text = "AA · 46.8 ms" if lang == "en" else "AA · 46,8 ms"
    sw = round(stamp.width(text)) + 24
    layer = Image.new("RGBA", (sw + 8, 44), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.rounded_rectangle((4, 4, sw + 4, 40), 4, outline=ok + (255,), width=3)
    stamp.draw(ld, (16, 10), text, ok + (255,))
    layer = layer.rotate(2, resample=Image.BICUBIC, expand=True)
    img.paste(layer, (bx + 18, y - 9), layer)

    out = os.path.join(HL7, "img", name)
    img.save(out, "JPEG", quality=88, optimize=True, progressive=True)
    print("  " + os.path.relpath(out, ROOT))


def make_hl7(repo):
    print("simple-hl7:")
    copy_shots(HL7_SHOTS, [os.path.join(repo, "docs", "img"), os.path.join(repo, "docs", "instrukcja", "img")], os.path.join(HL7, "img"))
    for name, focus in HL7_TILES.items():
        tile(os.path.join(HL7, "img", name + ".png"), os.path.join(HL7, "img", "tiles", name + ".webp"), hexrgb("#0b0e12"), focus=focus)
    for lang in HL7_OG:
        hl7_og(lang)


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    rest, hl7 = sys.argv[1:]
    if rest != "-":
        make_rest(rest)
    if hl7 != "-":
        make_hl7(hl7)


if __name__ == "__main__":
    main()
