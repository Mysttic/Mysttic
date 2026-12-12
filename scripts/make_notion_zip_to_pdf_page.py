#!/usr/bin/env python3
"""Prepare the pictures, sample files and settings data of the Notion ZIP → PDF page.

The page is for people who keep documentation, a handbook or their notes in
Notion and need them as one document: to send, attach, print or keep.
Everything it shows is real output of the converter:

- a sample Notion export in each language, written the way Notion's HTML
  export lays one out: a file per page, a folder next to each page that has
  subpages, an inline database whose rows live in a folder of their own, page
  icons, callouts, toggles, to-dos, tables, columns, code and a picture. It is
  saved as sample/team-handbook.zip and sample/podrecznik-zespolu.zip, for
  visitors to try the converter with;
- the PDF the converter makes of it with its default settings, saved next to
  the ZIP, and each of its pages as WebP: img/pages/<lang>-NN.webp for the
  viewer and img/pages/<lang>-NN-s.webp for the thumbnails;
- samples.js, the data of the page's settings playground: for every
  combination of the settings that move pages (paper size, where a new page
  starts, cover, table of contents, links to subpages), the number of pages
  and where each section starts, read from the PDF the converter made with
  them, 48 conversions per language;
- the converter's upload page, docs/img/app.png in its repository, as
  img/app.webp;
- the fonts the page shares with the PDF, Inter and JetBrains Mono (SIL OFL
  1.1), copied from the repository's node_modules into fonts/;
- the link previews, img/og.jpg and og-pl.jpg, 1200x630, and img/promo.png
  for the readme's belt: the cover, the contents and the first chapters of
  the sample on the page's grey desk.

    python scripts/make_notion_zip_to_pdf_page.py <path to the notion-zip-to-pdf repository> [--converter URL]

The converter is a running copy of the app, http://localhost:3000 unless
--converter names another: run `npm install` and `npm run dev` in its
repository first. The public converter would refuse that many conversions in
a short time. Run by hand after the converter's look, the sample or the
headline changes, and commit what it writes. Needs Pillow with WebP,
pypdfium2 and pypdf (pip install pillow pypdfium2 pypdf). The pictures are
drawn with Inter where it is installed, and with Segoe UI or DejaVu Sans
elsewhere.
"""
import argparse
import hashlib
import html
import io
import itertools
import json
import os
import posixpath
import re
import shutil
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

try:
    import pypdfium2
    from pypdf import PdfReader
except ImportError:
    sys.exit("Needs pypdfium2 and pypdf: pip install pypdfium2 pypdf")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "notion-zip-to-pdf")
IMG = os.path.join(PAGE, "img")
PAGES = os.path.join(IMG, "pages")
SAMPLE = os.path.join(PAGE, "sample")
FONTS = os.path.join(PAGE, "fonts")

# Every entry of the sample ZIP carries this date, so the file changes only
# when its content does.
ZIP_TIME = (2026, 12, 1, 9, 0, 0)

# The page's desk and paper (page.css), and the PDF's own greys (lib/print-css.ts).
DESK = (226, 223, 217)
PAPER = (255, 255, 255)
INK = (55, 53, 47)
MUTED = (120, 118, 113)
ACCENT = (47, 111, 222)

# Notion's tag colours: background, text.
TAGS = {"gray": ((227, 226, 224), (50, 48, 44)), "blue": ((211, 229, 239), (24, 51, 71)),
        "yellow": ((253, 236, 200), (64, 44, 27)), "purple": ((232, 222, 238), (65, 36, 84)),
        "green": ((219, 237, 219), (28, 56, 41))}

# A shortened copy of the stylesheet Notion puts in every exported page: the
# converter keeps the export's own styles, so the sample needs them too.
NOTION_CSS = """
html { -webkit-print-color-adjust: exact; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; }
html, body { margin: 0; padding: 0; }
@media only screen { body { margin: 2em auto; max-width: 900px; color: rgb(55, 53, 47); } }
body { line-height: 1.5; white-space: pre-wrap; }
a, a.visited { color: inherit; text-decoration: underline; }
h1, h2, h3 { letter-spacing: -0.01em; line-height: 1.2; font-weight: 600; margin-bottom: 0; }
.page-title { font-size: 2.5rem; font-weight: 700; margin-top: 0; margin-bottom: 0.75em; }
h1 { font-size: 1.875rem; margin-top: 1.875rem; }
h2 { font-size: 1.5rem; margin-top: 1.5rem; }
h3 { font-size: 1.25rem; margin-top: 1.25rem; }
.callout { border-radius: 4px; padding: 1rem; }
figure { margin: 1.25em 0; page-break-inside: avoid; }
figcaption { opacity: 0.5; font-size: 85%; margin-top: 0.5em; }
hr { background: transparent; display: block; width: 100%; height: 1px; border: none; border-bottom: 1px solid rgba(55, 53, 47, 0.09); }
img { max-width: 100%; }
.collection-content { font-size: 0.875rem; }
.column-list { display: flex; justify-content: space-between; }
.column { padding: 0 1em; }
.column:first-child { padding-left: 0; }
.column:last-child { padding-right: 0; }
table, th, td { border: 1px solid rgba(55, 53, 47, 0.09); border-collapse: collapse; }
table { border-left: none; border-right: none; }
th, td { font-weight: normal; padding: 0.25em 0.5em; line-height: 1.5; min-height: 1.5em; text-align: left; }
th { color: rgba(55, 53, 47, 0.6); }
ol, ul { margin: 0; margin-block-start: 0.6em; margin-block-end: 0.6em; }
ul > li { list-style: disc; }
ul.to-do-list { padding-inline-start: 0; }
ul.to-do-list > li { list-style: none; }
.to-do-children-checked { text-decoration: line-through; opacity: 0.375; }
ul.toggle > li { list-style: none; }
ul { padding-inline-start: 1.7em; }
ol { padding-inline-start: 1.6em; }
p { margin-top: 0.5em; margin-bottom: 0.5em; }
.simple-table { margin-top: 1em; font-size: 0.875rem; empty-cells: show; }
.simple-table td, .simple-table th { height: 29px; min-width: 120px; }
.simple-table-header-color { background: rgb(247, 246, 243); color: black; }
.simple-table-header { font-weight: 500; }
.icon { display: inline-block; max-width: 1.2em; max-height: 1.2em; text-decoration: none; vertical-align: text-bottom; margin-right: 0.5em; }
.page-header-icon { font-size: 3rem; margin-bottom: 1rem; }
.link-to-page { margin: 1em 0; padding: 0; border: none; font-weight: 500; }
.image { border: none; margin: 1.5em 0; padding: 0; border-radius: 0; text-align: center; }
.code, code { background: rgba(135, 131, 120, 0.15); border-radius: 4px; padding: 0.2em 0.4em; font-size: 85%; tab-size: 2; }
code { color: #eb5757; }
.code { padding: 1.5em 1em; }
.code > code { background: none; padding: 0; font-size: 100%; color: inherit; }
blockquote { font-size: 1.25em; margin: 1em 0; padding-left: 1em; border-left: 3px solid rgb(55, 53, 47); }
.sans { font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
.code { font-family: "SFMono-Regular", Menlo, Consolas, monospace; }
.block-color-gray_background { background: rgba(241, 241, 239, 1); }
.block-color-green_background { background: rgba(237, 243, 236, 1); }
.block-color-yellow_background { background: rgba(251, 243, 219, 1); }
.block-color-blue_background { background: rgba(231, 243, 248, 1); }
.select-value-color-blue { background-color: rgba(211, 229, 239, 1); }
.select-value-color-green { background-color: rgba(219, 237, 219, 1); }
.selected-value { display: inline-block; padding: 0 0.5em; border-radius: 3px; margin-right: 0.5em; margin-top: 0.3em; margin-bottom: 0.3em; white-space: nowrap; }
.checkbox { display: inline-flex; vertical-align: text-bottom; width: 16px; height: 16px; background-size: 16px; margin-left: 2px; margin-right: 5px; }
.checkbox-on { background-image: url("data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%20fill%3D%22none%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%0A%3Crect%20width%3D%2216%22%20height%3D%2216%22%20fill%3D%22%2358A9D7%22%2F%3E%0A%3Cpath%20d%3D%22M6.71429%2012.2852L14%204.9995L12.7143%203.71436L6.71429%209.71378L3.28571%206.2831L2%207.57092L6.71429%2012.2852Z%22%20fill%3D%22white%22%2F%3E%0A%3C%2Fsvg%3E"); }
.checkbox-off { background-image: url("data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%20fill%3D%22none%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%0A%3Crect%20x%3D%220.75%22%20y%3D%220.75%22%20width%3D%2214.5%22%20height%3D%2214.5%22%20fill%3D%22white%22%20stroke%3D%22%2336352F%22%20stroke-width%3D%221.5%22%2F%3E%0A%3C%2Fsvg%3E"); }
"""


# --- fonts for the pictures ---------------------------------------------------

FACES = {
    "regular": ("Inter-Regular.otf", "Inter-Regular.ttf", "segoeui.ttf", "DejaVuSans.ttf"),
    "semibold": ("Inter-SemiBold.otf", "Inter-SemiBold.ttf", "seguisb.ttf", "DejaVuSans-Bold.ttf"),
    "bold": ("Inter-Bold.otf", "Inter-Bold.ttf", "segoeuib.ttf", "DejaVuSans-Bold.ttf"),
}


def face(weight, size):
    for name in FACES[weight]:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    sys.exit("No font found for the pictures: install Inter, or run on Windows.")


# --- the sample export ----------------------------------------------------------

def hex32(text):
    return hashlib.md5(text.encode("utf-8")).hexdigest()


class Page:
    """A page of the export: '<Title> <32 hex>.html', its subpages in a folder of the same name."""

    def __init__(self, title, icon="", parent=None, folder=None):
        self.title = title
        self.icon = icon
        self.name = "%s %s" % (title, hex32(title))
        if folder is not None:
            self.dir = folder
        elif parent is not None:
            self.dir = posixpath.join(parent.dir, parent.name)
        else:
            self.dir = ""
        self.path = posixpath.join(self.dir, self.name + ".html")
        self.assets = posixpath.join(self.dir, self.name)


def href(source, target):
    relative = posixpath.relpath(target, source.dir or ".")
    return "/".join(urllib.parse.quote(part, safe="") for part in relative.split("/"))


class Export:
    """A Notion HTML export being written, block by block, with stable ids."""

    def __init__(self, lang):
        self.lang = lang
        self.files = {}
        self.count = 0

    def bid(self):
        self.count += 1
        h = hex32("%s-block-%d" % (self.lang, self.count))
        return "%s-%s-%s-%s-%s" % (h[:8], h[8:12], h[12:16], h[16:20], h[20:])

    def p(self, text):
        return '<p id="%s" class="">%s</p>' % (self.bid(), text)

    def h(self, level, text):
        return '<h%d id="%s" class="">%s</h%d>' % (level, self.bid(), text, level)

    def bullets(self, items):
        return "".join('<ul id="%s" class="bulleted-list"><li style="list-style-type:disc">%s</li></ul>'
                       % (self.bid(), item) for item in items)

    def numbers(self, items):
        return "".join('<ol type="1" id="%s" class="numbered-list" start="%d"><li>%s</li></ol>'
                       % (self.bid(), index + 1, item) for index, item in enumerate(items))

    def todos(self, items):
        out = []
        for done, item in items:
            out.append('<ul id="%s" class="to-do-list"><li><div class="checkbox checkbox-%s"></div> '
                       '<span class="to-do-children-%s">%s</span><div class="indented"></div></li></ul>'
                       % (self.bid(), "on" if done else "off", "checked" if done else "unchecked", item))
        return "".join(out)

    def callout(self, icon, text, color="gray_background"):
        block = self.bid()
        return ('<figure class="block-color-%s callout" style="white-space:pre-wrap;display:flex" id="%s">'
                '<div style="font-size:1.5em"><span class="icon">%s</span></div>'
                '<div style="width:100%%">%s</div></figure>' % (color, block, icon, self.p(text)))

    def quote(self, text):
        return '<blockquote id="%s" class="">%s</blockquote>' % (self.bid(), text)

    def toggle(self, summary, text):
        block = self.bid()
        return ('<ul id="%s" class="toggle"><li><details><summary>%s</summary>%s</details></li></ul>'
                % (block, summary, self.p(text)))

    def table(self, header, rows):
        block, head_row = self.bid(), self.bid()
        if header:
            head = ('<thead class="simple-table-header"><tr id="%s">%s</tr></thead>'
                    % (head_row, "".join('<th class="simple-table-header-color simple-table-header">%s</th>'
                                         % cell for cell in header)))
        else:
            head = ""
        body = []
        for row in rows:
            cells = []
            for index, cell in enumerate(row):
                if not header and index == 0:
                    cells.append('<th class="simple-table-header-color simple-table-header">%s</th>' % cell)
                else:
                    cells.append("<td>%s</td>" % cell)
            body.append('<tr id="%s">%s</tr>' % (self.bid(), "".join(cells)))
        return '<table id="%s" class="simple-table">%s<tbody>%s</tbody></table>' % (block, head, "".join(body))

    def columns(self, *columns):
        block = self.bid()
        width = "%g%%" % round(100 / len(columns), 2)
        inner = "".join('<div id="%s" style="width:%s" class="column">%s</div>' % (self.bid(), width, column)
                        for column in columns)
        return '<div id="%s" class="column-list">%s</div>' % (block, inner)

    def code(self, text, language="Shell"):
        return ('<pre id="%s" class="code"><code class="language-%s">%s</code></pre>'
                % (self.bid(), language, html.escape(text, quote=False)))

    def link_to(self, source, target):
        return ('<figure id="%s" class="link-to-page"><a href="%s"><span class="icon">%s</span>%s</a></figure>'
                % (self.bid(), href(source, target.path), target.icon, html.escape(target.title)))

    def link(self, source, target, text):
        return '<a href="%s">%s</a>' % (href(source, target.path), text)

    def image(self, page, name, data, width, caption):
        target = posixpath.join(page.assets, name)
        self.files[target] = data
        link = href(page, target)
        return ('<figure id="%s" class="image"><a href="%s"><img style="width:%dpx" src="%s"/></a>'
                '<figcaption>%s</figcaption></figure>' % (self.bid(), link, width, link, caption))

    def database(self, holder, title, columns, rows):
        """An inline database. Its rows are pages in a folder named after it."""
        block = self.bid()
        heads = "".join("<th>%s</th>" % column for column in columns)
        body = []
        for row, cells in rows:
            tds = '<td class="cell-title"><a href="%s">%s</a></td>' % (href(holder, row.path), html.escape(row.title))
            tds += "".join("<td>%s</td>" % cell for cell in cells)
            body.append('<tr id="%s">%s</tr>' % (self.bid(), tds))
        # Notion adds a CSV copy of every database; the converter skips it.
        csv = "%s\n" % ",".join(columns) + "".join(
            "%s,%s\n" % (row.title, ",".join(re.sub(r"<[^>]+>", "", cell) for cell in cells)) for row, cells in rows)
        self.files[posixpath.join(holder.assets, "%s %s.csv" % (title, hex32(title)))] = csv.encode("utf-8")
        return ('<div id="%s" class="collection-content"><h4 class="collection-title">%s</h4>'
                '<table class="collection-content"><thead><tr>%s</tr></thead><tbody>%s</tbody></table>'
                '<br/><br/></div>' % (block, title, heads, "".join(body)))

    def write(self, page, body, properties=""):
        icon = ('<div class="page-header-icon undefined"><span class="icon">%s</span></div>' % page.icon
                if page.icon else "")
        self.files[page.path] = (
            '<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>'
            "<title>%s</title><style>%s</style></head><body>"
            '<article id="%s" class="page sans"><header>%s<h1 class="page-title">%s</h1>'
            '<p class="page-description"></p>%s</header><div class="page-body">%s</div></article>'
            '<span class="sans" style="font-size:14px;padding-top:2em"></span></body></html>'
            % (html.escape(page.title), NOTION_CSS, self.bid(), icon, html.escape(page.title), properties, body)
        ).encode("utf-8")

    def zip(self):
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as archive:
            for name in sorted(self.files):
                info = zipfile.ZipInfo(name, ZIP_TIME)
                info.compress_type = zipfile.ZIP_DEFLATED
                archive.writestr(info, self.files[name])
        return out.getvalue()


def select(name, value, color):
    return ('<table class="properties"><tbody><tr class="property-row property-row-select"><th>%s</th>'
            '<td><span class="selected-value select-value-color-%s">%s</span></td></tr></tbody></table>'
            % (name, color, value))


def flow_picture(steps):
    """How a task moves: five steps in Notion's tag colours, the sample's one picture.

    Drawn at twice its size and scaled down, 1200x220 in the end."""
    width, height = 2400, 440
    picture = Image.new("RGB", (width, height), PAPER)
    draw = ImageDraw.Draw(picture)
    font = face("semibold", 68)
    colors = ("gray", "blue", "yellow", "purple", "green")
    margin, gap, box_h = 40, 140, 224
    box_w = (width - 2 * margin - gap * (len(steps) - 1)) // len(steps)
    top = (height - box_h) // 2
    for index, (step, color) in enumerate(zip(steps, colors)):
        left = margin + index * (box_w + gap)
        back, text = TAGS[color]
        draw.rounded_rectangle((left, top, left + box_w, top + box_h), radius=36, fill=back)
        _, _, text_w, text_h = draw.textbbox((0, 0), step, font=font)
        draw.text((left + (box_w - text_w) / 2, top + (box_h - text_h) / 2 - 8), step, font=font, fill=text)
        if index < len(steps) - 1:
            x, y = left + box_w + gap / 2, top + box_h / 2
            draw.line((x - 36, y, x + 28, y), fill=MUTED, width=8)
            draw.polygon(((x + 44, y), (x + 16, y - 22), (x + 16, y + 22)), fill=MUTED)
    picture = picture.resize((width // 2, height // 2), Image.LANCZOS)
    out = io.BytesIO()
    picture.save(out, "PNG", optimize=True)
    return out.getvalue()


# The words of the two samples. Both are the same handbook of a made-up
# studio, so the two pages show the same document.
WORDS = {
    "en": {
        "file": "team-handbook",
        "toc": "Contents",
        "root": ("Team handbook", "📘"),
        "welcome": ("Welcome", "👋"),
        "work": ("How we work", "🧭"),
        "meetings": ("Meetings", "🗓️"),
        "writing": ("Writing things down", "✍️"),
        "db": "Guides",
        "decision": ("Decision notes", ""),
        "minutes": ("Meeting notes", ""),
        "week": ("Your first week", "🚀"),
        "tools": ("Accounts and tools", "🔑"),
        "security": ("Security basics", "🔒"),
        "off": ("Time off", "🌴"),
    },
    "pl": {
        "file": "podrecznik-zespolu",
        "toc": "Spis treści",
        "root": ("Podręcznik zespołu", "📘"),
        "welcome": ("Witamy", "👋"),
        "work": ("Jak pracujemy", "🧭"),
        "meetings": ("Spotkania", "🗓️"),
        "writing": ("Zapisujemy ustalenia", "✍️"),
        "db": "Wzory",
        "decision": ("Notatka z decyzji", ""),
        "minutes": ("Notatka ze spotkania", ""),
        "week": ("Pierwszy tydzień", "🚀"),
        "tools": ("Konta i narzędzia", "🔑"),
        "security": ("Podstawy bezpieczeństwa", "🔒"),
        "off": ("Urlopy", "🌴"),
    },
}


def build_sample(lang):
    """The handbook as Notion would export it, in one language."""
    w = WORDS[lang]
    pl = lang == "pl"
    x = Export(lang)
    root = Page(*w["root"])
    welcome = Page(*w["welcome"], parent=root)
    work = Page(*w["work"], parent=root)
    meetings = Page(*w["meetings"], parent=work)
    writing = Page(*w["writing"], parent=work)
    db_folder = posixpath.join(writing.dir, writing.name, "%s %s" % (w["db"], hex32(w["db"])))
    decision = Page(*w["decision"], folder=db_folder)
    minutes = Page(*w["minutes"], folder=db_folder)
    week = Page(*w["week"], parent=root)
    tools = Page(*w["tools"], parent=week)
    security = Page(*w["security"], parent=tools)
    off = Page(*w["off"], parent=root)

    if pl:
        x.write(root,
                x.p("Wszystko, czego potrzebujesz w pierwszych tygodniach: jak planujemy i dzielimy pracę, "
                    "z jakich narzędzi korzystamy i kogo pytać. Podręcznik żyje w Notion, a ten PDF powstał "
                    "z jego eksportu HTML.")
                + x.callout("💡", "Każdy rozdział to podstrona w Notion. Odnośniki między stronami działają "
                                  "też w PDF.")
                + x.h(1, "W skrócie")
                + x.table(None, [("Zespół", "14 osób: projektowanie, programowanie i wsparcie"),
                                 ("Gdzie", "Biuro w Gdańsku albo tam, gdzie pracuje Ci się najlepiej"),
                                 ("Godziny wspólne", "Od 10:00 do 15:00, od poniedziałku do piątku"),
                                 ("Kogo pytać", "Swojego opiekuna, potem kanał #pomoc na Slacku")])
                + x.link_to(root, welcome) + x.link_to(root, work) + x.link_to(root, week) + x.link_to(root, off))
        x.write(welcome,
                x.p("Jesteśmy małym studiem, które projektuje i tworzy oprogramowanie dla przychodni "
                    "i laboratoriów. Większość z nas pracuje w Gdańsku dwa, trzy dni w tygodniu, a resztę z domu.")
                + x.h(1, "Na czym nam zależy")
                + x.bullets(["<strong>Zapisuj.</strong> Decyzja, która żyje tylko w rozmowie, do piątku "
                             "zostaje zapomniana.",
                             "<strong>Małe kroki, często wydawane.</strong> Zmiana wydana dziś jest lepsza niż "
                             "idealna za miesiąc.",
                             "<strong>Pytaj wcześnie.</strong> Nikt nie oczekuje, że już wiesz, jak tu wszystko "
                             "działa."])
                + x.quote("Najlepszy moment na pytanie jest, zanim odpowiedź będzie potrzebna.")
                + x.p("Twój opiekun na pierwszy miesiąc jest wymieniony w powitalnym mailu. Odpowiada na drobne "
                      "pytania, żeby nie trzeba było się zastanawiać, kogo zapytać."))
        x.write(work,
                x.p("Pracę planujemy w dwutygodniowych cyklach. Każde zadanie ma właściciela i miejsce w Notion, "
                    "i przechodzi przez te same pięć kroków.")
                + x.image(work, "cykl.png", flow_picture(("Pomysł", "Plan", "Realizacja", "Przegląd", "Gotowe")),
                          600, "Jak zadanie przechodzi przez cykl")
                + x.p("Planowanie jest w poniedziałek, pokaz w piątek drugiego tygodnia. Wszystko pomiędzy "
                      "układasz po swojemu.")
                + x.link_to(work, meetings) + x.link_to(work, writing))
        x.write(meetings,
                x.p("Spotkań jest mało i są krótkie. Każde ma agendę w Notion dzień wcześniej, a notatki na tej "
                    "samej stronie po nim.")
                + x.table(("Spotkanie", "Kiedy", "Kto", "Czas"),
                          [("Planowanie", "Poniedziałek 10:00, co drugi tydzień", "Wszyscy", "45 min"),
                           ("Stand-up", "Codziennie 10:15", "Zespół projektu", "10 min"),
                           ("Pokaz", "Piątek 14:00, co drugi tydzień", "Wszyscy", "30 min"),
                           ("Rozmowa 1:1", "Co dwa tygodnie", "Ty i Twój lider", "30 min")])
                + x.toggle("Dlaczego w środy nie ma spotkań?",
                           "Środa jest zarezerwowana na skupioną pracę. Jeśli coś nie może czekać, zapisz to na "
                           "stronie projektu i oznacz osobę.")
                + x.toggle("Czy mogę opuścić spotkanie?",
                           "Tak, jeśli potem przeczytasz notatki. Daj znać organizatorowi, żeby na Ciebie nie "
                           "czekał."))
        x.write(writing,
                x.p("Jeśli coś będzie ważne za miesiąc, trafia do Notion. Czat jest na szybkie pytania, "
                    "a odpowiedzi mieszkają w Notion.")
                + x.callout("✅", "Każda decyzja dostaje krótką notatkę w bazie Wzory poniżej, z datą "
                                  "i właścicielem.", "green_background")
                + x.h(1, "Dobra notatka z decyzji")
                + x.numbers(["Co postanowiliśmy, w jednym zdaniu.", "Dlaczego i co jeszcze braliśmy pod uwagę.",
                             "Kto zdecydował i kiedy.", "Co się zmienia i dla kogo."])
                + x.database(writing, w["db"], ("Nazwa", "Typ"),
                             [(decision, ['<span class="selected-value select-value-color-blue">Wzór</span>']),
                              (minutes, ['<span class="selected-value select-value-color-blue">Wzór</span>'])]))
        x.write(decision,
                x.p("Skopiuj tę stronę dla nowej decyzji. Niech mieści się na jednej stronie; do dłuższych "
                    "dokumentów podaj odnośnik.")
                + x.todos([(False, "Tytuł mówi, co postanowiono"), (False, "Data i właściciel są wpisane"),
                           (False, "Strona projektu ma do niej odnośnik")]),
                select("Typ", "Wzór", "blue"))
        x.write(minutes,
                x.h(1, "Przed") + x.p("Organizator pisze agendę dzień wcześniej.")
                + x.h(1, "Po") + x.p("Decyzje i zadania na górze, wszystko inne niżej."),
                select("Typ", "Wzór", "blue"))
        x.write(week,
                x.p("Nikt nie oczekuje, że w pierwszym tygodniu coś wydasz. To czas na konfigurację, poznanie "
                    "ludzi i czytanie. Planujesz już urlop? Zasady są w rozdziale %s." % x.link(week, off, "Urlopy"))
                + x.todos([(True, "Odbierz laptopa i klucze"), (True, "Poznaj swojego opiekuna"),
                           (False, "Załóż konta z rozdziału %s" % x.link(week, tools, "Konta i narzędzia")),
                           (False, "Przeczytaj ten podręcznik do końca"),
                           (False, "Popracuj z kimś w parze nad prawdziwym zadaniem")])
                + x.columns(x.h(3, "Poniedziałek") + x.p("Laptop, konta i spacer po biurze. Obiad z zespołem."),
                            x.h(3, "Wtorek–piątek") + x.p("Towarzysz opiekunowi, czytaj strony projektów, "
                                                           "a w czwartek wybierz pierwsze małe zadanie."))
                + x.link_to(week, tools))
        x.write(tools,
                x.p("Wszystkie konta dostajesz pierwszego dnia rano. Do każdego używaj służbowego maila.")
                + x.table(("Narzędzie", "Do czego", "Kto zakłada"),
                          [("Notion", "Dokumenty, plany i ten podręcznik", "Biuro"),
                           ("Slack", "Czat i szybkie pytania", "Biuro"),
                           ("GitHub", "Kod i przeglądy", "Twój lider"),
                           ("1Password", "Hasła i klucze", "Biuro")])
                + x.h(1, "Pierwszy commit")
                + x.p("Zanim cokolwiek sklonujesz, ustaw w Git swoje imię i e-mail:")
                + x.code('git config --global user.name "Imię Nazwisko"\n'
                         "git config --global user.email ty@example.com\n"
                         "git clone git@github.com:example/handbook.git")
                + x.link_to(tools, security))
        x.write(security,
                x.callout("⚠️", "Zgubiony laptop albo telefon? Od razu daj znać biuru, nawet w nocy. Możemy go "
                                "zdalnie zablokować.", "yellow_background")
                + x.bullets(["Włącz logowanie dwuetapowe na każdym koncie.",
                             "Blokuj ekran, gdy odchodzisz od biurka.",
                             "Nigdy nie wklejaj haseł ani kluczy na czacie; udostępniaj je w 1Password.",
                             "Instaluj aktualizacje w dniu, w którym się pojawią."]))
        x.write(off,
                x.p("Odpoczynek to część pracy. Dłuższy urlop planuj miesiąc wcześniej, a każdy wolny dzień "
                    "wpisz do kalendarza zespołu.")
                + x.table(("Rodzaj", "Dni", "Jak zgłosić"),
                          [("Urlop wypoczynkowy", "26 dni w roku", "Kalendarz zespołu, potem lider"),
                           ("Zwolnienie lekarskie", "Ile potrzeba", "Wiadomość do lidera do 10:00"),
                           ("Święto", "Według polskiego kalendarza", "Nic nie trzeba robić")])
                + x.p("Pytania o pozostałe dni kieruj do biura.")
                + x.p("Wróć do %s." % x.link(off, root, "początku podręcznika")))
    else:
        x.write(root,
                x.p("Everything you need in your first weeks with us: how we plan and share work, the tools we "
                    "use and who to ask. The handbook lives in Notion, and this PDF was made from its HTML export.")
                + x.callout("💡", "Each chapter is a subpage in Notion, and links between pages keep working "
                                  "in the PDF.")
                + x.h(1, "At a glance")
                + x.table(None, [("Team", "14 people in design, engineering and support"),
                                 ("Where", "Our office in Gdańsk, or wherever you work best"),
                                 ("Core hours", "10:00 to 15:00, Monday to Friday"),
                                 ("Ask first", "Your buddy, then #help in Slack")])
                + x.link_to(root, welcome) + x.link_to(root, work) + x.link_to(root, week) + x.link_to(root, off))
        x.write(welcome,
                x.p("We are a small studio that designs and builds software for clinics and labs. Most of us work "
                    "in Gdańsk two or three days a week and from home the rest.")
                + x.h(1, "What we care about")
                + x.bullets(["<strong>Write it down.</strong> A decision that lives only in a call is forgotten "
                             "by Friday.",
                             "<strong>Small steps, shipped often.</strong> A change that ships today beats a "
                             "perfect one next month.",
                             "<strong>Ask early.</strong> Nobody expects you to know how things work here yet."])
                + x.quote("The best time to ask a question is before you need the answer.")
                + x.p("Your buddy for the first month is named in your welcome email. They answer the small "
                      "questions, so you never have to wonder who to ask."))
        x.write(work,
                x.p("Work is planned in two-week cycles. Every task has an owner and a place in Notion, and moves "
                    "through the same five steps.")
                + x.image(work, "cycle.png", flow_picture(("Idea", "Plan", "Build", "Review", "Done")),
                          600, "How a task moves through a cycle")
                + x.p("Planning happens on Monday, the demo on Friday of the second week. Everything in between "
                      "is yours to arrange.")
                + x.link_to(work, meetings) + x.link_to(work, writing))
        x.write(meetings,
                x.p("We keep meetings few and short. Each has an agenda in Notion the day before, and its notes "
                    "on the same page after.")
                + x.table(("Meeting", "When", "Who", "Length"),
                          [("Planning", "Monday 10:00, every second week", "Everyone", "45 min"),
                           ("Stand-up", "Daily 10:15", "Your project team", "10 min"),
                           ("Demo", "Friday 14:00, every second week", "Everyone", "30 min"),
                           ("One-on-one", "Every two weeks", "You and your lead", "30 min")])
                + x.toggle("Why no meetings on Wednesdays?",
                           "Wednesday is kept free for focused work. If something cannot wait, write it on the "
                           "project page and mention the person.")
                + x.toggle("Can I skip a meeting?",
                           "Yes, if you read the notes afterwards. Tell the organiser, so nobody waits for you."))
        x.write(writing,
                x.p("If it matters next month, it goes in Notion. Chat is for quick questions; Notion is where "
                    "the answers live.")
                + x.callout("✅", "Every decision gets a short note in the Guides database below, with a date "
                                  "and an owner.", "green_background")
                + x.h(1, "A good decision note")
                + x.numbers(["What we decided, in one sentence.", "Why, and what else we considered.",
                             "Who decided, and when.", "What changes, and for whom."])
                + x.database(writing, w["db"], ("Name", "Type"),
                             [(decision, ['<span class="selected-value select-value-color-blue">Template</span>']),
                              (minutes, ['<span class="selected-value select-value-color-blue">Template</span>'])]))
        x.write(decision,
                x.p("Copy this page for a new decision. Keep it to one page, and link to longer documents instead.")
                + x.todos([(False, "The title says what was decided"), (False, "Date and owner are filled in"),
                           (False, "The project page links to it")]),
                select("Type", "Template", "blue"))
        x.write(minutes,
                x.h(1, "Before") + x.p("The organiser writes the agenda the day before.")
                + x.h(1, "After") + x.p("Decisions and tasks at the top, everything else below."),
                select("Type", "Template", "blue"))
        x.write(week,
                x.p("Nobody expects you to ship anything in your first week. Use it to set up, meet people and "
                    "read. Planning a holiday already? The rules are in %s." % x.link(week, off, "Time off"))
                + x.todos([(True, "Pick up your laptop and keys"), (True, "Meet your buddy"),
                           (False, "Set up the accounts from %s" % x.link(week, tools, "Accounts and tools")),
                           (False, "Read this handbook to the end"),
                           (False, "Pair with someone on a real task")])
                + x.columns(x.h(3, "Monday") + x.p("Laptop, accounts and a walk around the office. Lunch with "
                                                   "the team."),
                            x.h(3, "Tuesday to Friday") + x.p("Shadow your buddy, read the project pages and pick "
                                                              "a first small task on Thursday."))
                + x.link_to(week, tools))
        x.write(tools,
                x.p("You get every account on your first morning. Use your work email for all of them.")
                + x.table(("Tool", "What for", "Who sets it up"),
                          [("Notion", "Docs, plans and this handbook", "The office"),
                           ("Slack", "Chat and quick questions", "The office"),
                           ("GitHub", "Code and reviews", "Your lead"),
                           ("1Password", "Passwords and keys", "The office")])
                + x.h(1, "Your first commit")
                + x.p("Set your name and email in Git before you clone anything:")
                + x.code('git config --global user.name "Your Name"\n'
                         "git config --global user.email you@example.com\n"
                         "git clone git@github.com:example/handbook.git")
                + x.link_to(tools, security))
        x.write(security,
                x.callout("⚠️", "Lost your laptop or phone? Tell the office at once, even at night. We can lock "
                                "it remotely.", "yellow_background")
                + x.bullets(["Turn on two-step sign-in for every account.",
                             "Lock your screen when you step away.",
                             "Never paste passwords or keys in chat; share them in 1Password.",
                             "Install updates the day they arrive."]))
        x.write(off,
                x.p("Rest is part of the job. Plan longer holidays a month ahead, and put every day off in the "
                    "team calendar.")
                + x.table(("Kind", "Days", "How to ask"),
                          [("Holiday", "26 days a year", "Team calendar, then tell your lead"),
                           ("Sick day", "As many as you need", "A message to your lead by 10:00"),
                           ("Public holiday", "Polish calendar", "Nothing to do")])
                + x.p("Questions about the days you have left go to the office.")
                + x.p("Back to the %s." % x.link(off, root, "start of the handbook")))
    return x.zip()


# --- the converter --------------------------------------------------------------

def convert(converter, archive, name, options):
    """POST the archive to the converter's /api/convert, as its page does. Returns the PDF."""
    boundary = "----notion-zip-to-pdf-" + hex32(name + json.dumps(options, sort_keys=True))
    body = io.BytesIO()
    body.write(("--%s\r\nContent-Disposition: form-data; name=\"file\"; filename=\"%s\"\r\n"
                "Content-Type: application/zip\r\n\r\n" % (boundary, name)).encode("utf-8"))
    body.write(archive)
    body.write(("\r\n--%s\r\nContent-Disposition: form-data; name=\"options\"\r\n\r\n%s\r\n--%s--\r\n"
                % (boundary, json.dumps(options), boundary)).encode("utf-8"))
    request = urllib.request.Request(
        converter.rstrip("/") + "/api/convert", data=body.getvalue(), method="POST",
        headers={"Content-Type": "multipart/form-data; boundary=" + boundary,
                 "User-Agent": "make_notion_zip_to_pdf_page.py"})
    try:
        with urllib.request.urlopen(request, timeout=300) as response:
            return response.read()
    except urllib.error.HTTPError as error:
        sys.exit("The converter answered %d: %s" % (error.code, error.read()[:300].decode("utf-8", "replace")))
    except urllib.error.URLError as error:
        sys.exit("No converter at %s (%s). Start it with npm run dev in its repository, or pass --converter."
                 % (converter, error.reason))


def options_for(lang, fmt="A4", breaks="chapter", cover=True, toc=True, drop=True):
    return {"title": "", "format": fmt, "cover": cover, "toc": toc, "tocDepth": 3,
            "tocTitle": WORDS[lang]["toc"], "numbering": True, "pageBreaks": breaks, "dropChildLinks": drop}


def destinations(reader):
    """Every named destination of the PDF: name -> (page index, distance from the top as a fraction)."""
    found = {}
    for name, dest in reader.named_destinations.items():
        page = reader.get_destination_page_number(dest)
        height = float(reader.pages[page].mediabox.height)
        top = dest.get("/Top")
        y = 0.0 if top is None else min(1.0, max(0.0, (height - float(top)) / height))
        found[name.lstrip("/")] = (page, y, None if top is None else round(float(top), 1))
    return found


def sections(pdf):
    """The sections of the PDF in order, with number, title and depth, read from its bookmarks."""
    reader = PdfReader(io.BytesIO(pdf))
    spots = {(page, top): name for name, (page, _, top) in destinations(reader).items() if name.startswith("sec-")}
    found = []

    def walk(items):
        for item in items:
            if isinstance(item, list):
                walk(item)
                continue
            top = item.get("/Top")
            spot = (reader.get_destination_page_number(item), None if top is None else round(float(top), 1))
            name = spots.get(spot)
            if not name:
                continue  # a heading inside a page, or the table of contents
            number, _, title = item.title.partition(" ")
            if not number[:1].isdigit():
                number, title = "", item.title
            found.append({"id": name, "num": number, "title": title,
                          "depth": number.count(".") + 1 if number else 0})

    walk(reader.outline)
    return found


def layout(pdf):
    """How many pages, and where each section and the table of contents start."""
    reader = PdfReader(io.BytesIO(pdf))
    at = {}
    for name, (page, y, _) in destinations(reader).items():
        if name.startswith("sec-") or name == "nx-toc":
            at[name] = [page + 1, round(y, 3)]
    return {"pages": len(reader.pages), "at": at}


def render(pdf, lang):
    """Each page of the PDF as WebP, large for the viewer and small for the thumbnails."""
    os.makedirs(PAGES, exist_ok=True)
    for old in os.listdir(PAGES):
        if old.startswith(lang + "-"):
            os.remove(os.path.join(PAGES, old))
    document = pypdfium2.PdfDocument(pdf)
    pictures = []
    for index in range(len(document)):
        page = document[index]
        width = page.get_width()
        large = page.render(scale=1240 / width).to_pil().convert("RGB")
        small = page.render(scale=480 / width).to_pil().convert("RGB")
        stem = os.path.join(PAGES, "%s-%02d" % (lang, index + 1))
        large.save(stem + ".webp", "WEBP", quality=82, method=6)
        small.save(stem + "-s.webp", "WEBP", quality=80, method=6)
        pictures.append(large)
    return pictures


# --- link previews --------------------------------------------------------------

def sheet(picture, width, angle=0.0):
    """A page of the PDF as paper on the desk: scaled, with a soft shadow, turned a little."""
    height = round(picture.height * width / picture.width)
    paper = picture.resize((width, height), Image.LANCZOS).convert("RGBA")
    pad = 40
    shadow = Image.new("RGBA", (width + 2 * pad, height + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rectangle((pad + 2, pad + 10, pad + width - 2, pad + height + 6), fill=(40, 34, 25, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    shadow.alpha_composite(paper, (pad, pad))
    ImageDraw.Draw(shadow).rectangle((pad, pad, pad + width - 1, pad + height - 1), outline=(0, 0, 0, 28))
    return shadow.rotate(angle, resample=Image.BICUBIC, expand=True) if angle else shadow


def wrap(draw, text, font, width):
    """Lines of at most width. A one-letter word stays with the word after it,
    as Polish typesetting wants, and the last line never holds one word alone
    while a narrower measure can avoid it."""
    words = []
    for word in text.split():
        if words and len(words[-1]) == 1 and words[-1].isalpha():
            words[-1] += "\u00a0" + word
        else:
            words.append(word)

    def lines_at(measure):
        lines, line = [], ""
        for word in words:
            trial = (line + " " + word).strip()
            if draw.textlength(trial, font=font) <= measure or not line:
                line = trial
            else:
                lines.append(line)
                line = word
        return lines + [line]

    best = lines_at(width)
    measure = width
    while len(best) > 1 and " " not in best[-1].replace("\u00a0", " ") and measure > width * 0.7:
        measure -= 10
        trial = lines_at(measure)
        if len(trial) > len(best) + 1:
            break
        best = trial
    return [line.replace("\u00a0", " ") for line in best]


def og_picture(pictures, icon, headline, sub, path):
    canvas = Image.new("RGBA", (1200, 630), DESK + (255,))
    # Three pages fanned out on the right, each placed by its centre: the
    # cover and a chapter behind, the contents with its page numbers in front.
    for picture, width, angle, centre in ((pictures[0], 270, 7, (1040, 300)), (pictures[4], 270, -8, (760, 345)),
                                          (pictures[1], 300, -1.5, (900, 330))):
        piece = sheet(picture, width, angle)
        canvas.alpha_composite(piece, (centre[0] - piece.width // 2, centre[1] - piece.height // 2))
    draw = ImageDraw.Draw(canvas)
    canvas.alpha_composite(icon.resize((56, 56), Image.LANCZOS), (64, 64))
    draw.text((136, 76), "Notion ZIP → PDF", font=face("semibold", 30), fill=INK)
    title = face("bold", 54)
    y = 196
    for line in wrap(draw, headline, title, 500):
        draw.text((64, y), line, font=title, fill=(25, 24, 22))
        y += 66
    small = face("regular", 25)
    y += 20
    for line in wrap(draw, sub, small, 500):
        draw.text((64, y), line, font=small, fill=MUTED)
        y += 35
    canvas.convert("RGB").save(path, "JPEG", quality=86, optimize=True, progressive=True)


def promo_picture(pictures, path):
    """The readme's belt card: the cover and the first pages side by side on the desk."""
    canvas = Image.new("RGBA", (1520, 800), DESK + (255,))
    x = 34
    for picture in pictures[:4]:
        piece = sheet(picture, 330)
        canvas.alpha_composite(piece, (x, 800 // 2 - piece.height // 2 + 6))
        x += 362
    canvas.convert("RGB").save(path, "PNG", optimize=True)


def icon_png():
    """The icon as a PNG, for the previews: Pillow cannot draw the SVG."""
    size = 256
    picture = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(picture)
    unit = size / 64
    top, bottom = (59, 124, 240), (31, 86, 200)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=14 * unit, fill=255)
    gradient = Image.new("RGBA", (size, size))
    for row in range(size):
        t = row / (size - 1)
        color = tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,)
        ImageDraw.Draw(gradient).line((0, row, size, row), fill=color)
    picture.paste(gradient, (0, 0), mask)

    def box(x0, y0, x1, y1, fill, radius=0):
        draw.rounded_rectangle((x0 * unit, y0 * unit, x1 * unit, y1 * unit), radius=radius * unit, fill=fill)

    # The same shapes as img/icon.svg. The sheet behind is see-through, so it
    # is laid over the blue rather than drawn into it.
    behind = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(behind).rounded_rectangle((22 * unit, 11 * unit, 49 * unit, 47 * unit), radius=3 * unit,
                                             fill=(255, 255, 255, 90))
    picture.alpha_composite(behind)
    box(15, 15, 42, 53, (255, 255, 255, 255), 3)
    for y, x0, length in ((25, 20, 9), (32, 23, 7), (39, 23, 8)):
        box(x0, y, x0 + length, y + 3, (31, 47, 79, 255), 1.5)
        box(34, y, 37, y + 3, (47, 111, 222, 255), 0.8)
    return picture


# --- fonts -----------------------------------------------------------------------

FONT_FILES = [
    ("@fontsource/inter/files/inter-latin-%s-normal.woff2", "inter-latin-%s.woff2", ("400", "600", "700")),
    ("@fontsource/inter/files/inter-latin-ext-%s-normal.woff2", "inter-latin-ext-%s.woff2", ("400", "600", "700")),
    ("@fontsource/jetbrains-mono/files/jetbrains-mono-latin-%s-normal.woff2", "jetbrains-mono-latin-%s.woff2", ("400",)),
    ("@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-%s-normal.woff2",
     "jetbrains-mono-latin-ext-%s.woff2", ("400",)),
]


def copy_fonts(repository):
    modules = os.path.join(repository, "node_modules")
    if not os.path.isdir(modules):
        sys.exit("No node_modules in %s: run npm install there first." % repository)
    os.makedirs(FONTS, exist_ok=True)
    for source, target, weights in FONT_FILES:
        for weight in weights:
            shutil.copyfile(os.path.join(modules, source % weight), os.path.join(FONTS, target % weight))
    licence = []
    for package, name in (("inter", "Inter"), ("jetbrains-mono", "JetBrains Mono")):
        with open(os.path.join(modules, "@fontsource", package, "LICENSE"), encoding="utf-8") as text:
            licence.append("%s\n%s\n" % (name, text.read().strip()))
    with open(os.path.join(FONTS, "OFL.txt"), "w", encoding="utf-8", newline="\n") as out:
        out.write("\n\n".join(licence) + "\n")


# --- all of it ---------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("repository", help="path to the notion-zip-to-pdf repository")
    parser.add_argument("--converter", default="http://localhost:3000",
                        help="address of a running converter (default: %(default)s)")
    args = parser.parse_args()

    os.makedirs(IMG, exist_ok=True)
    os.makedirs(SAMPLE, exist_ok=True)
    copy_fonts(args.repository)
    with Image.open(os.path.join(args.repository, "docs", "img", "app.png")) as app:
        app.convert("RGB").save(os.path.join(IMG, "app.webp"), "WEBP", quality=84, method=6)
    icon = icon_png()

    data = {}
    first_pages = {}
    for lang in ("en", "pl"):
        words = WORDS[lang]
        archive = build_sample(lang)
        name = words["file"] + ".zip"
        with open(os.path.join(SAMPLE, name), "wb") as out:
            out.write(archive)
        pdf = convert(args.converter, archive, name, options_for(lang))
        with open(os.path.join(SAMPLE, words["file"] + ".pdf"), "wb") as out:
            out.write(pdf)
        first_pages[lang] = render(pdf, lang)
        entry = {
            "title": words["root"][0],
            "icon": words["root"][1],
            "toc": words["toc"],
            "zip": {"name": name, "size": len(archive)},
            "pdf": {"name": words["file"] + ".pdf", "size": len(pdf), "pages": len(first_pages[lang])},
            "sections": sections(pdf),
            "layouts": {},
        }
        for fmt, breaks, cover, toc, drop in itertools.product(("A4", "Letter"), ("chapter", "all", "none"),
                                                                 (True, False), (True, False), (True, False)):
            key = "%s|%s|%d|%d|%d" % (fmt, breaks, cover, toc, drop)
            entry["layouts"][key] = layout(convert(args.converter, archive, name,
                                                   options_for(lang, fmt, breaks, cover, toc, drop)))
            print("  %s %-24s %2d pages" % (lang, key, entry["layouts"][key]["pages"]))
        data[lang] = entry
        print("%s: %d sections, %d pages, ZIP %.1f kB, PDF %.1f kB" % (
            lang, len(entry["sections"]), entry["pdf"]["pages"], len(archive) / 1024, len(pdf) / 1024))

    with open(os.path.join(PAGE, "samples.js"), "w", encoding="utf-8", newline="\n") as out:
        out.write("// Written by scripts/make_notion_zip_to_pdf_page.py, do not edit by hand: the sample\n"
                  "// handbook in both languages and, for every combination of the settings that move\n"
                  "// pages, where the converter started each section of its PDF.\n")
        out.write("window.NZP_SAMPLES = %s;\n" % json.dumps(data, ensure_ascii=False, separators=(",", ":")))

    og_picture(first_pages["en"], icon, "A Notion page with all its subpages, in one PDF.",
               "Numbered sections, a table of contents with page numbers, bookmarks.", os.path.join(IMG, "og.jpg"))
    og_picture(first_pages["pl"], icon, "Strona Notion ze wszystkimi podstronami w jednym PDF.",
               "Numerowane rozdziały, spis treści z numerami stron, zakładki.", os.path.join(IMG, "og-pl.jpg"))
    promo_picture(first_pages["en"], os.path.join(IMG, "promo.png"))
    for folder in (IMG, PAGES, SAMPLE, FONTS):
        for name in sorted(os.listdir(folder)):
            path = os.path.join(folder, name)
            if os.path.isfile(path):
                print("%-52s %7.1f kB" % (os.path.relpath(path, ROOT), os.path.getsize(path) / 1024))


if __name__ == "__main__":
    main()
