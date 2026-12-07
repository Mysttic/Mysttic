#!/usr/bin/env python3
"""Prepare the pictures and the font of the mysttrainings page.

The page takes its look from the app's default theme, "Fire and Blood": burnt
blood underneath, fire for what you press, ember for labels. This script cuts
what the page shows from the app's own repository:

- the people in the background are the app's background photos
  (baza/tla/*.jpg, grey and blurred already), laid on the band from blood to
  clay the way the app lays them on its own band, written as WebP;
- the screenshots (img/*.png, Polish interface) and frames of the English
  films (video/*.jpg) as WebP, for the gallery and the two phones in the hero;
- Sora, the app's typeface (res/font/sora.ttf, SIL OFL 1.1), as WOFF2,
  limited to Latin with Polish letters;
- the link preview pictures, img/og.jpg and og-pl.jpg, 1200x630.

    python scripts/make_mysttrainings_page.py <path to the mysttrainings repository>

Run by hand after changing the headline, a screenshot or a background photo,
and commit what it writes. Needs Pillow with WebP, and fontTools with Brotli.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "mysttrainings")
IMG = os.path.join(PAGE, "img")

BLOOD = (18, 8, 9)
LOW = (26, 12, 11)
CLAY = (227, 167, 150)
FIRE = (255, 106, 33)
EMBER = (255, 194, 74)
TEXT = (251, 237, 232)
SOFT = (186, 173, 170)

# Who stands behind which part of the page. Both kinds of people, as in the app.
PEOPLE = {
    "hero-1": "calosc-k-1",
    "hero-2": "gora-m-2",
    "hero-3": "kardio-k-2",
    "hero-4": "calosc-m-3",
    "start": "calosc-k-1",
    "home": "nogi-k-1",
    "gym": "gora-m-2",
    "own": "calosc-m-3",
    "join": "joga-k-1",
}

# The Polish page shows the screenshots in img/ (Polish interface); the English
# one shows frames from the English films in video/ (their posters).
SHOTS = ["today", "player", "wizard", "plan", "summary", "library", "history", "today-light"]
FRAMES = ["plan-builder", "workout", "coach", "history", "exercises", "data"]

HEADLINES = {
    "og.jpg": ("Today's workout,", "already planned", "Android · English and Polish · free",
               ("video/history.jpg", "video/workout.jpg")),
    "og-pl.jpg": ("Trening na dziś,", "już ułożony", "Android · po polsku i po angielsku · za darmo",
                  ("img/today.png", "img/player.png")),
}


def band(gray, low=BLOOD, high=CLAY, gain=0.62):
    """Every pixel lands between low and high, as in the app's PhotoBand."""
    lut = []
    for c in range(3):
        lut += [round(low[c] + (high[c] - low[c]) * min(1.0, (v / 255) * gain)) for v in range(256)]
    return Image.merge("RGB", (gray, gray, gray)).point(lut)


def people(app):
    out = os.path.join(IMG, "people")
    os.makedirs(out, exist_ok=True)
    for name, photo in PEOPLE.items():
        gray = Image.open(os.path.join(app, "baza", "tla", photo + ".jpg")).convert("L")
        band(gray).save(os.path.join(out, name + ".webp"), quality=80, method=6)


def shots():
    out = os.path.join(IMG, "shots")
    os.makedirs(out, exist_ok=True)
    sources = [(name, os.path.join(IMG, name + ".png")) for name in SHOTS]
    sources += [("en-" + name, os.path.join(PAGE, "video", name + ".jpg")) for name in FRAMES]
    for name, path in sources:
        im = Image.open(path).convert("RGB")
        im.save(os.path.join(out, name + ".webp"), quality=86, method=6)
        im.resize((360, round(im.height * 360 / im.width)), Image.LANCZOS).save(
            os.path.join(out, name + "-s.webp"), quality=84, method=6)


def font(app):
    from fontTools import subset

    os.makedirs(os.path.join(PAGE, "fonts"), exist_ok=True)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    ttf = subset.load_font(os.path.join(app, "app", "src", "main", "res", "font", "sora.ttf"), options)
    sub = subset.Subsetter(options)
    # Basic Latin, Latin-1, Latin Extended-A (Polish), punctuation, arrows, the multiplication sign.
    sub.populate(unicodes=list(range(0x20, 0x7F)) + list(range(0xA0, 0x180)) + list(range(0x2000, 0x2070))
                 + [0x2190, 0x2192, 0x2212, 0x00D7])
    sub.subset(ttf)
    subset.save_font(ttf, os.path.join(PAGE, "fonts", "sora.woff2"), options)


def sora(app, size, weight):
    face = ImageFont.truetype(os.path.join(app, "app", "src", "main", "res", "font", "sora.ttf"), size)
    try:
        face.set_variation_by_axes([weight])
    except OSError:
        pass
    return face


def og(app):
    """The top of the page: the headline on blood, two phones on the right."""
    W, H = 1200, 630
    for name, (one, two, meta, phones) in HEADLINES.items():
        im = Image.new("RGB", (W, H), BLOOD)
        glow = Image.new("L", (W, H), 0)
        ImageDraw.Draw(glow).ellipse((620, -260, 1500, 620), fill=120)
        glow = glow.filter(ImageFilter.GaussianBlur(140))
        im = Image.composite(Image.new("RGB", (W, H), (120, 30, 12)), im, glow)

        # Two people from the background photos, faint, behind the phones.
        for i, photo in enumerate(["calosc-k-1", "gora-m-2"]):
            gray = Image.open(os.path.join(app, "baza", "tla", photo + ".jpg")).convert("L")
            p = band(gray, gain=0.5).resize((300, 650))
            mask = Image.new("L", p.size, 150)
            im.paste(p, (620 + i * 300, 0), mask)

        d = ImageDraw.Draw(im)
        d.rounded_rectangle((72, 64, 112, 104), radius=10, fill=FIRE)
        d.ellipse((80, 72, 104, 96), fill=(42, 11, 0))
        d.rectangle((84, 83, 100, 85), fill=FIRE)
        d.text((128, 84), "mysttrainings", font=sora(app, 34, 700), fill=TEXT, anchor="lm")
        d.text((72, 250), one, font=sora(app, 66, 700), fill=TEXT, anchor="ls")
        d.text((72, 332), two, font=sora(app, 66, 300), fill=FIRE, anchor="ls")
        d.text((72, 400), meta.upper(), font=sora(app, 20, 600), fill=EMBER, anchor="ls")

        for shot, x, y in zip(phones, (700, 930), (110, 70)):
            ph = Image.open(os.path.join(PAGE, shot)).convert("RGB")
            ph = ph.resize((230, round(ph.height * 230 / ph.width)), Image.LANCZOS)
            frame = Image.new("RGB", (ph.width + 16, ph.height + 16), (40, 22, 20))
            frame.paste(ph, (8, 8))
            mask = Image.new("L", frame.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), radius=30, fill=255)
            im.paste(frame, (x, y), mask)

        fade = Image.new("L", (W, H), 0)
        ImageDraw.Draw(fade).rectangle((0, H - 120, W, H), fill=255)
        fade = fade.filter(ImageFilter.GaussianBlur(50))
        im = Image.composite(Image.new("RGB", (W, H), BLOOD), im, fade)
        d = ImageDraw.Draw(im)
        d.rectangle((72, 470, 72 + 300, 476), fill=FIRE)
        d.rectangle((372, 470, 72 + 520, 476), fill=(74, 26, 24))
        im.save(os.path.join(IMG, name), quality=88)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    app = sys.argv[1]
    people(app)
    shots()
    font(app)
    og(app)


if __name__ == "__main__":
    main()
