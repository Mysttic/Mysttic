#!/usr/bin/env python3
"""Prepare the pictures and the font of the Chatt page.

The page takes its look from the app's default style, Calm: deep teal for
what you press, a soft grey-green underneath, rounded cards, and Figtree, the
style's typeface. This script cuts what the page shows from the app's own
repository:

- the product screenshots (docs/screenshots/produkt/ in Polish,
  docs/screenshots/produkt/en/ in English) and the Windows ones
  (docs/screenshots/windows/pl/ and en/) as WebP: a full picture for the
  viewer and a small one for the gallery and the hero;
- Figtree (app/fonts/Figtree-VariableFont.ttf, SIL OFL 1.1) as WOFF2, still
  variable, limited to Latin with Polish letters;
- the link preview pictures, img/og.jpg and og-pl.jpg, 1200x630.

    python scripts/make_chatt_page.py <path to the Chatt repository>

Run by hand after changing a headline or a screenshot, and commit what it
writes. Needs Pillow with WebP, and fontTools with Brotli.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "chatt")
IMG = os.path.join(PAGE, "img")
SHOTS = os.path.join(IMG, "shots")

# Calm, light and dark, from app/lib/ui/styles.dart.
TEAL = (15, 106, 115)
TEAL_DARK = (124, 205, 213)
INK = (22, 33, 32)
BG_DARK = (26, 30, 30)
TEXT_DARK = (229, 236, 235)
SOFT_DARK = (161, 174, 172)
# The Dusk background of the dark theme, under the link preview.
DUSK = ((39, 33, 46), (44, 35, 35))

# Phone screens: page name -> file in docs/screenshots/produkt/.
PHONE = {
    "conversation": "android_rozmowa_z_plikiem",
    "file-request": "android_prosba_o_plik",
    "group": "android_grupa_rozmowa",
    "invite": "android_grupa_zaproszenie",
    "search": "android_szukanie_w_rozmowie",
    "list-dark": "android_lista_rozmow_ciemny",
    "nearby": "android_urzadzenia_w_poblizu",
    "settings": "android_ustawienia",
}
# Windows screens: page name -> file in docs/screenshots/windows/<lang>/.
PC = {
    "pc-conversation": "02_rozmowa",
    "pc-file-request": "03_prosba_o_plik",
    "pc-group": "19_grupa_rozmowa",
    "pc-keyboard": "06_klawiatura_pisanie",
    "pc-appearance": "05_ustawienia",
}

HEADLINES = {
    "og.jpg": ("Your PC and your phone,", "one conversation",
               "Windows · Android · no server, no account, encrypted", "en"),
    "og-pl.jpg": ("Komputer i telefon,", "jedna rozmowa",
                  "Windows · Android · bez serwera, bez konta, szyfrowane", "pl"),
}


def webp(img, path, width):
    h = round(img.height * width / img.width)
    img.resize((width, h), Image.LANCZOS).save(path, "WEBP", quality=82, method=6)


def shots(repo):
    os.makedirs(SHOTS, exist_ok=True)
    shots_dir = os.path.join(repo, "docs", "screenshots")
    for lang, sub in (("en", "produkt/en"), ("pl", "produkt")):
        for name, src in PHONE.items():
            img = Image.open(os.path.join(shots_dir, sub, src + ".png")).convert("RGB")
            webp(img, os.path.join(SHOTS, f"{lang}-{name}.webp"), 720)
            webp(img, os.path.join(SHOTS, f"{lang}-{name}-s.webp"), 360)
    for lang in ("en", "pl"):
        for name, src in PC.items():
            img = Image.open(os.path.join(shots_dir, "windows", lang, src + ".png")).convert("RGB")
            webp(img, os.path.join(SHOTS, f"{lang}-{name}.webp"), 1600)
            webp(img, os.path.join(SHOTS, f"{lang}-{name}-s.webp"), 800)


def font(repo):
    from fontTools import subset
    os.makedirs(os.path.join(PAGE, "fonts"), exist_ok=True)
    src = os.path.join(repo, "app", "fonts", "Figtree-VariableFont.ttf")
    out = os.path.join(PAGE, "fonts", "figtree.woff2")
    subset.main([
        src,
        "--unicodes=U+0000-00FF,U+0104-0107,U+0118-0119,U+0141-0144,U+00D3,U+00F3,"
        "U+015A-015B,U+0179-017C,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2190-2193,U+2713",
        "--layout-features=*",
        "--flavor=woff2",
        f"--output-file={out}",
    ])


def gradient(size, top, bottom):
    w, h = size
    img = Image.new("RGB", size)
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / (h - 1)
        draw.line([(0, y), (w, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return img


def rounded(img, radius):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius, fill=255)
    out = img.copy()
    out.putalpha(mask)
    return out


def og(repo):
    ttf = os.path.join(repo, "app", "fonts", "Figtree-VariableFont.ttf")

    def face(size, weight):
        f = ImageFont.truetype(ttf, size)
        try:
            f.set_variation_by_axes([weight])
        except Exception:
            pass
        return f

    for name, (light, bold, line, lang) in HEADLINES.items():
        card = gradient((1200, 630), *DUSK)
        draw = ImageDraw.Draw(card)
        draw.text((72, 170), light, font=face(62, 400), fill=TEXT_DARK)
        draw.text((72, 246), bold, font=face(62, 700), fill=TEAL_DARK)
        draw.text((72, 350), line, font=face(26, 500), fill=SOFT_DARK)
        icon = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(icon)
        d.rounded_rectangle([0, 0, 63, 63], 14, fill=(81, 43, 212))
        d.rounded_rectangle([11, 13, 43, 34], 6, fill=(255, 255, 255, 140))
        d.rounded_rectangle([20, 28, 52, 48], 6, fill=(255, 255, 255))
        d.polygon([(25, 47), (25, 56), (35, 48)], fill=(255, 255, 255))
        card.paste(icon, (72, 78), icon)
        draw.text((152, 88), "Chatt", font=face(36, 700), fill=TEXT_DARK)

        sub = "produkt/en" if lang == "en" else "produkt"
        phone = Image.open(os.path.join(repo, "docs", "screenshots", sub,
                                        "android_rozmowa_z_plikiem.png")).convert("RGB")
        phone = phone.resize((300, round(phone.height * 300 / phone.width)), Image.LANCZOS)
        phone = phone.crop((0, 0, 300, 560))
        frame = Image.new("RGBA", (316, 576), (12, 14, 14, 255))
        frame = rounded(frame, 34)
        frame.paste(rounded(phone, 26), (8, 8), rounded(phone, 26))
        card.paste(frame, (820, 54), frame)
        card.save(os.path.join(IMG, name), "JPEG", quality=86, optimize=True, progressive=True)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    repo = sys.argv[1]
    shots(repo)
    font(repo)
    og(repo)


if __name__ == "__main__":
    main()
