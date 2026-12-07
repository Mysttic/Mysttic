#!/usr/bin/env python3
"""Prepare the pictures of the mysttic-barcode-scanner page.

The page is meant for people who receive goods and retype the product
number, the batch and the expiry date from a label into a program. Its
pictures come from the scanner's own repository, where every screenshot is
generated from the real thing (docs/img/README.md there):

- the screenshots as WebP: a full picture for the viewer (img/shots/<name>.webp)
  and a 16:10 tile cut from its top for the gallery (img/shots/<name>-s.webp);
- the photo of the assembled scanner (docs/img/device.jpg) as img/device.webp;
- the DataMatrix of the medicine pack in the extension's demo form, read
  module by module off extension-medicine-5-works.png into img/datamatrix.svg,
  so the page's own label carries a real code with the values it shows:
  (01) 05909991055172 (17) 271000 (10) A23G05 (21) K7L9XW24MQ1R;
- the link preview pictures, img/og.jpg and og-pl.jpg, 1200x630.

    python scripts/make_scanner_page.py <path to the mysttic-barcode-scanner repository>

Run by hand after a screenshot or the headline changes, and commit what it
writes. Needs Pillow with WebP. The previews are drawn with Segoe UI and
Consolas where Windows has them, and with Inter and DejaVu Sans Mono
elsewhere.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "mysttic-barcode-scanner")
IMG = os.path.join(PAGE, "img")
SHOTS = os.path.join(IMG, "shots")

# The brand: brand/icon.svg in the scanner's repository.
ROSE = (225, 29, 72)
ROSE_LIGHT = (244, 63, 94)
ROSE_DARK = (159, 18, 57)
INK = (15, 23, 42)
TEXT = (51, 65, 85)
MUTED = (100, 116, 139)
LINE = (226, 232, 240)
PAPER = (248, 247, 244)
OK = (22, 163, 74)

# Screenshot in docs/img -> name on the page.
SHOTS_LIST = [
    ("extension-form-before.png", "form-before"),
    ("extension-form-after.png", "form-after"),
    ("extension-medicine-5-works.png", "pack-after"),
    ("configurator-preview.png", "preview"),
    ("configurator-profiles.png", "profiles"),
    ("configurator-test.png", "test"),
    ("configurator-update.png", "update"),
    ("extension-date-format.png", "date-format"),
    ("extension-learn-3-fields.png", "learn-fields"),
    ("agent-learn-3-recording.png", "agent-recording"),
    ("agent-profiles.png", "agent-profiles"),
    ("wiring-minimal.png", "wiring"),
]

TILE = (960, 600)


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


def mono(size):
    return font(["consola.ttf", "DejaVuSansMono.ttf"], size)


def save_shots(docs):
    os.makedirs(SHOTS, exist_ok=True)
    for src, name in SHOTS_LIST:
        im = Image.open(os.path.join(docs, src)).convert("RGB")
        im.save(os.path.join(SHOTS, name + ".webp"), "WEBP", quality=88, method=6)
        # The tile: the top of the screenshot at the tile's width, 16:10. A
        # screenshot wider than that is not cut: it sits at the top, and the
        # rest of the tile takes the colour of its bottom edge.
        w, h = im.size
        ratio = TILE[0] / TILE[1]
        if w / h > ratio:
            tall = round(w / ratio)
            canvas = Image.new("RGB", (w, tall), im.getpixel((w // 2, h - 1)))
            canvas.paste(im, (0, 0))
            tile = canvas.resize(TILE, Image.LANCZOS)
        else:
            tile = im.crop((0, 0, w, round(w / ratio))).resize(TILE, Image.LANCZOS)
        tile.save(os.path.join(SHOTS, name + "-s.webp"), "WEBP", quality=82, method=6)
        print("shot", name, im.size)


def save_device(docs):
    im = Image.open(os.path.join(docs, "device.jpg")).convert("RGB")
    if im.width > 1600:
        im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(os.path.join(IMG, "device.webp"), "WEBP", quality=84, method=6)
    print("device", im.size)


def read_datamatrix(docs):
    """The 22x22 symbol off the medicine form, as a grid of dark modules."""
    im = Image.open(os.path.join(docs, "extension-medicine-5-works.png")).convert("L")
    region = im.crop((780, 90, 1030, 300))
    px = region.load()
    dark = [(x, y) for x in range(region.width) for y in range(region.height) if px[x, y] < 100]
    x0 = min(x for x, _ in dark)
    x1 = max(x for x, _ in dark)
    y0 = min(y for _, y in dark)
    y1 = max(y for _, y in dark)
    n = 22
    step_x = (x1 - x0 + 1) / n
    step_y = (y1 - y0 + 1) / n
    grid = []
    for row in range(n):
        line = []
        for col in range(n):
            cx = int(x0 + (col + 0.5) * step_x)
            cy = int(y0 + (row + 0.5) * step_y)
            line.append(px[cx, cy] < 128)
        grid.append(line)
    # The finder pattern: a solid left column and bottom row.
    assert all(grid[r][0] for r in range(n)), "left edge of the symbol not solid"
    assert all(grid[n - 1][c] for c in range(n)), "bottom edge of the symbol not solid"
    return grid


def save_datamatrix(grid):
    n = len(grid)
    # One path, a horizontal run of dark modules per segment.
    parts = []
    for y, row in enumerate(grid):
        x = 0
        while x < n:
            if row[x]:
                start = x
                while x < n and row[x]:
                    x += 1
                parts.append("M%d %dh%dv1h-%dz" % (start + 1, y + 1, x - start, x - start))
            else:
                x += 1
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" shape-rendering="crispEdges">'
        '<path fill="#0f172a" d="%s"/></svg>\n' % (n + 2, n + 2, "".join(parts))
    )
    with open(os.path.join(IMG, "datamatrix.svg"), "w", encoding="utf-8") as f:
        f.write(svg)
    print("datamatrix", n, "x", n)


def draw_icon(draw, x, y, s):
    """brand/icon.svg at size s, the gradient flattened to two stops."""
    icon = Image.new("RGB", (128, 128), ROSE_LIGHT)
    g = ImageDraw.Draw(icon)
    for i in range(256):
        t = i / 255
        c = tuple(round(ROSE_LIGHT[k] + (ROSE_DARK[k] - ROSE_LIGHT[k]) * t) for k in range(3))
        g.line([(i - 128, 0), (i, 128)], fill=c, width=2)
    mask = Image.new("L", (128, 128), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 127, 127), 28, fill=255)
    for bx, bw in ((26, 8), (40, 5), (51, 8)):
        g.rounded_rectangle((bx, 34, bx + bw, 94), bw // 2, fill="white")
    for fy, fw in ((38, 28), (59, 28), (80, 18)):
        g.rounded_rectangle((74, fy, 74 + fw, fy + 9), 4, fill=(250, 235, 238))
    return icon.resize((s, s), Image.LANCZOS), mask.resize((s, s), Image.LANCZOS)


def save_og(grid, lang):
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    # A rose band on the right, under the label and the form.
    d.rectangle((700, 0, W, H), fill=(253, 236, 240))

    icon, mask = draw_icon(d, 0, 0, 72)
    im.paste(icon, (64, 64), mask)
    d.text((152, 80), "mysttic-barcode-scanner", font=sans(30, True), fill=INK)

    if lang == "pl":
        lines = ["Partia i termin", "ważności", "jednym skanem"]
        sub = "Czytnik rozkłada kod z etykiety i wpisuje\nkażdą wartość w jej pole formularza."
        labels = ["Kod produktu", "Termin ważności", "Partia", "Numer seryjny"]
        expiry = "31.10.2027"
    else:
        lines = ["Batch and expiry", "date in one scan"]
        sub = "The scanner splits the code on the label\nand types each value into its own box."
        labels = ["Product code", "Expiry date", "Batch", "Serial number"]
        expiry = "2027-10-31"
    y = 196
    big = sans(66, True)
    for i, line in enumerate(lines):
        d.text((64, y), line, font=big, fill=ROSE if i == len(lines) - 1 else INK)
        y += 78
    d.multiline_text((64, y + 22), sub, font=sans(27), fill=TEXT, spacing=10)

    # The label: the real DataMatrix and its values.
    lx, ly = 760, 70
    d.rounded_rectangle((lx, ly, lx + 380, ly + 190), 16, fill="white", outline=LINE, width=2)
    n = len(grid)
    m = 6
    ox, oy = lx + 24, ly + 29
    for r in range(n):
        for c in range(n):
            if grid[r][c]:
                d.rectangle((ox + c * m, oy + r * m, ox + c * m + m - 1, oy + r * m + m - 1), fill=INK)
    t = mono(17)
    for i, s in enumerate(["(01) 05909991055172", "(17) 271000", "(10) A23G05", "(21) K7L9XW24MQ1R"]):
        d.text((lx + 170, ly + 40 + i * 30), s, font=t, fill=TEXT)
    # The scan line across the label.
    d.rectangle((lx - 10, ly + 96, lx + 390, ly + 99), fill=ROSE_LIGHT)

    # The form, filled.
    fx, fy = 760, 290
    d.rounded_rectangle((fx, fy, fx + 380, fy + 290), 16, fill="white", outline=LINE, width=2)
    values = ["05909991055172", expiry, "A23G05", "K7L9XW24MQ1R"]
    for i, (label, value) in enumerate(zip(labels, values)):
        yy = fy + 22 + i * 66
        d.text((fx + 26, yy - 4), label, font=sans(15), fill=MUTED)
        d.rounded_rectangle((fx + 24, yy + 22, fx + 356, yy + 56), 8, fill="white", outline=OK, width=2)
        d.text((fx + 36, yy + 28), value, font=mono(19), fill=INK)

    name = "og-pl.jpg" if lang == "pl" else "og.jpg"
    im.save(os.path.join(IMG, name), "JPEG", quality=88, optimize=True, progressive=True)
    print("preview", name)


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    docs = os.path.join(sys.argv[1], "docs", "img")
    os.makedirs(IMG, exist_ok=True)
    save_shots(docs)
    save_device(docs)
    grid = read_datamatrix(docs)
    save_datamatrix(grid)
    save_og(grid, "en")
    save_og(grid, "pl")


if __name__ == "__main__":
    main()
