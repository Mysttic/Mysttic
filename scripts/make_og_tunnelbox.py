#!/usr/bin/env python3
"""Draw the link preview pictures of the Tunnelbox page.

A link to the page pasted into a chat or a post shows the picture named in the
page's og:image. This draws one per language, 1200x630, laid out like the top
of the page: the name, the headline in sentence case on white over the faint
grid, and below it the panel in its browser window, cut from that language's
screenshot, so the preview already looks like the page it leads to.

    python scripts/make_og_tunnelbox.py

Writes tunnelbox/img/og.jpg and og-pl.jpg. Run by hand after changing the
headline or the screenshot, and commit what it writes. Needs Pillow and the
Windows fonts Segoe UI and Consolas. Away from Windows, --fallback draws with
Inter and DejaVu Sans Mono instead.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "tunnelbox", "img")
FONTS = os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts")
INTER = "/usr/share/fonts/opentype/inter"
DEJAVU = "/usr/share/fonts/truetype/dejavu"

W, H = 1200, 630
EDGE = 72                      # left and right margin
TITLE_MAX = 62
TITLE_LEADING = 1.08
WINDOW_TOP = 273
CHROME = 40
SHOT_ROWS = 600                # rows of the 2000px wide panel shot in view: down to the second machine
GRID = 44                      # the hero's grid, in px

WHITE = (255, 255, 255)
INK = (11, 18, 32)
MUTED = (99, 112, 131)
LINE = (15, 23, 42)
BLUE = (59, 130, 246)
DEEP = (29, 78, 216)
PANEL = (15, 20, 32)
PANEL_BAR = (21, 28, 43)
PANEL_EDGE = (35, 46, 69)
DOT = (43, 54, 80)
ADDRESS = (154, 166, 187)
ADDRESS_DIM = (95, 108, 132)

PAGES = {
    "og.jpg": {
        "shot": "panel.png",
        "title": ["Fortinet VPN tunnels", "in a Docker container"],
        "claim": "Free · Docker · Windows, macOS, Linux",
    },
    "og-pl.jpg": {
        "shot": os.path.join("pl", "panel.png"),
        "title": ["Tunele VPN Fortinet", "w kontenerze Docker"],
        "claim": "Za darmo · Docker · Windows, macOS, Linux",
    },
}

FALLBACK = "--fallback" in sys.argv


def font(kind, size):
    """The page's own type: Segoe UI and a monospace, or their stand-ins."""
    if FALLBACK:
        name = {"bold": "InterDisplay-Bold.otf", "semibold": "Inter-SemiBold.otf",
                "regular": "Inter-Regular.otf"}.get(kind)
        path = os.path.join(INTER, name) if name else os.path.join(DEJAVU, "DejaVuSansMono.ttf")
        return ImageFont.truetype(path, size)
    name = {"bold": "segoeuib.ttf", "semibold": "seguisb.ttf", "regular": "segoeui.ttf",
            "mono": "consola.ttf"}[kind]
    return ImageFont.truetype(os.path.join(FONTS, name), size)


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


def grid(canvas):
    """The hero's grid: full strength near the top middle, gone by the edges."""
    lines = Image.new("L", (W, H), 0)
    draw = ImageDraw.Draw(lines)
    for x in range(W // 2 % GRID, W, GRID):
        draw.line((x, 0, x, H), fill=255)
    for y in range(0, H, GRID):
        draw.line((0, y, W, y), fill=255)
    # radial-gradient(ellipse 80% 70% at 50% 0%, #000 35%, transparent 80%),
    # worked out small and scaled up, as it only changes slowly.
    small = Image.new("L", (W // 10, H // 10), 0)
    for y in range(small.height):
        for x in range(small.width):
            dx = (x * 10 + 5 - W / 2) / (0.8 * W)
            dy = (y * 10 + 5) / (0.7 * H)
            reach = (dx * dx + dy * dy) ** 0.5
            small.putpixel((x, y), round(255 * min(1, max(0, (0.8 - reach) / 0.45))))
    fade = small.resize((W, H), Image.BICUBIC)
    alpha = Image.composite(lines, Image.new("L", (W, H), 0), fade).point(lambda v: round(v * 0.075))
    canvas.paste(Image.new("RGB", (W, H), LINE), (0, 0), alpha)


def window(canvas, shot_path):
    """The panel in a browser window that runs on past the bottom edge."""
    left, right = EDGE, W - EDGE
    inner = right - left - 2
    with Image.open(os.path.join(IMG, shot_path)) as shot:
        view = shot.convert("RGB").crop((0, 0, shot.width, SHOT_ROWS))
    view = view.resize((inner, round(SHOT_ROWS * inner / view.width)), Image.LANCZOS)

    shade = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shade).rounded_rectangle((left + 10, WINDOW_TOP + 18, right - 10, H + 60), radius=16, fill=255)
    shade = shade.filter(ImageFilter.GaussianBlur(26)).point(lambda v: round(v * 0.34))
    canvas.paste(Image.new("RGB", (W, H), LINE), (0, 0), shade)

    frame = Image.new("L", (W, H), 0)
    ImageDraw.Draw(frame).rounded_rectangle((left, WINDOW_TOP, right, H + 20), radius=12, fill=255)
    canvas.paste(Image.new("RGB", (W, H), PANEL_EDGE), (0, 0), frame)
    body = Image.new("L", (W, H), 0)
    ImageDraw.Draw(body).rounded_rectangle((left + 1, WINDOW_TOP + 1, right - 1, H + 20), radius=11, fill=255)
    canvas.paste(Image.new("RGB", (W, H), PANEL_BAR), (0, 0), body)

    draw = ImageDraw.Draw(canvas)
    draw.line((left + 1, WINDOW_TOP + CHROME, right - 1, WINDOW_TOP + CHROME), fill=PANEL_EDGE)
    middle = WINDOW_TOP + CHROME // 2
    for n in range(3):
        x = left + 22 + n * 17
        draw.ellipse((x - 5, middle - 5, x + 5, middle + 5), fill=DOT)

    mono = font("mono", 15)
    scheme, host = "http://", "tunnelbox.localhost:25263"
    width = draw.textlength(scheme + host, font=mono)
    x = (left + right) / 2 - width / 2
    draw.rounded_rectangle((x - 14, middle - 12, x + width + 14, middle + 12), radius=6, fill=PANEL)
    draw.text((x, middle), scheme, font=mono, fill=ADDRESS_DIM, anchor="lm")
    draw.text((x + draw.textlength(scheme, font=mono), middle), host, font=mono, fill=ADDRESS, anchor="lm")

    canvas.paste(view, (left + 1, WINDOW_TOP + CHROME + 1))


def draw_page(name, page):
    canvas = Image.new("RGB", (W, H), WHITE)
    grid(canvas)
    draw = ImageDraw.Draw(canvas)

    mark = icon(40)
    canvas.paste(mark, (EDGE, 44), mark)
    draw.text((EDGE + 54, 64), "Tunnelbox", font=font("semibold", 27), fill=INK, anchor="lm")
    draw.text((W - EDGE, 64), page["claim"], font=font("regular", 21), fill=MUTED, anchor="rm")

    size = TITLE_MAX
    while max(draw.textlength(line, font=font("bold", size)) for line in page["title"]) > W - 2 * EDGE:
        size -= 1
    title = font("bold", size)
    step = round(size * TITLE_LEADING)
    baseline = 160
    for line in page["title"]:
        draw.text((EDGE - 2, baseline), line, font=title, fill=INK, anchor="ls")
        baseline += step

    window(canvas, page["shot"])

    path = os.path.join(IMG, name)
    canvas.save(path, "JPEG", quality=90, optimize=True, progressive=True)
    print("%-28s %dx%d title %dpx %5.1f KB" % (os.path.relpath(path, ROOT), W, H, size,
                                              os.path.getsize(path) / 1024))


def main():
    for name, page in PAGES.items():
        draw_page(name, page)


if __name__ == "__main__":
    main()
