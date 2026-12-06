#!/usr/bin/env python3
"""Write sitemap.xml, the list of the site's pages for search engines.

Every .html file in the repository is a page, at the address GitHub Pages gives
it under the site's domain. A page stays out of the list when it asks not to be
indexed (<meta name="robots" content="noindex">) or when its canonical link
points somewhere else, as the pages kept only for old addresses do. A page that
names its language versions (<link rel="alternate" hreflang>) gets them listed
too, which is how a search engine learns that /mystticrock/ and
/pl/mystticrock/ are one page in two languages.

    python scripts/make_sitemap.py

The date of a page is the day git last saw it change; a page with changes not
committed yet counts as changed today. Run by hand after adding a page or
changing one, and commit what it writes. Standard library only.
"""
import datetime
import os
import re
import subprocess
from urllib.parse import urljoin
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://programistticsolutions.com/"
SKIP_DIRS = {"out", "node_modules", "__pycache__"}

META_ROBOTS = re.compile(r'<meta\s+name="robots"\s+content="([^"]*)"', re.I)
CANONICAL = re.compile(r'<link\s+rel="canonical"\s+href="([^"]*)"', re.I)
ALTERNATE = re.compile(r'<link\s+rel="alternate"\s+hreflang="([^"]*)"\s+href="([^"]*)"', re.I)


def pages():
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d not in SKIP_DIRS)
        for name in sorted(files):
            if name.endswith(".html"):
                yield os.path.relpath(os.path.join(folder, name), ROOT).replace(os.sep, "/")


def address(path):
    if path == "index.html":
        return SITE
    if path.endswith("/index.html"):
        return SITE + path[:-len("index.html")]
    return SITE + path


def git(*args):
    try:
        return subprocess.run(("git",) + args, cwd=ROOT, capture_output=True, text=True,
                              check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return ""


def changed(path):
    """The day the page last changed, as YYYY-MM-DD."""
    today = datetime.date.today().isoformat()
    if git("status", "--porcelain", "--", path):
        return today
    return git("log", "-1", "--format=%cs", "--", path) or today


def main():
    entries = []
    for path in pages():
        with open(os.path.join(ROOT, path), encoding="utf-8") as page:
            head = page.read().split("</head>", 1)[0]
        robots = META_ROBOTS.search(head)
        if robots and "noindex" in robots.group(1).lower():
            continue
        url = address(path)
        canonical = CANONICAL.search(head)
        if canonical and canonical.group(1) != url:
            continue
        # A sitemap wants whole addresses, whatever the page itself wrote.
        alternates = [(language, urljoin(url, href)) for language, href in ALTERNATE.findall(head)]
        entries.append((url, changed(path), alternates))

    # The front page first, then by address.
    entries.sort(key=lambda entry: (entry[0] != SITE, entry[0]))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
             ' xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for url, day, alternates in entries:
        lines.append("  <url>")
        lines.append("    <loc>%s</loc>" % escape(url))
        lines.append("    <lastmod>%s</lastmod>" % day)
        for language, href in alternates:
            lines.append('    <xhtml:link rel="alternate" hreflang="%s" href="%s"/>'
                         % (escape(language), escape(href)))
        lines.append("  </url>")
    lines.append("</urlset>")
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n") as out:
        out.write("\n".join(lines) + "\n")
    print("sitemap.xml: %d pages" % len(entries))
    for url, day, alternates in entries:
        print("  %s  %s%s" % (day, url, "  (%d language links)" % len(alternates) if alternates else ""))


if __name__ == "__main__":
    main()
