#!/usr/bin/env python3
"""Render the readme's app showcase: a tile per app and the screenshot belt.

Reads scripts/apps.json, the apps in the order of the site's front page. A
tile carries the app's icon, its name, its newest version and the day that
version was published; the readme wraps each tile in a link to the app's
page. The belt is the motto's mechanism with pictures: one card per app on a
strip that slides right to left by exactly one period and starts over, the
newest release first.

A version and its day come from the first of three places that has them:

  1. the store the app is published in (`store`: Google Play, the Microsoft
     Store or the Chrome Web Store), read from its public listing;
  2. GitHub releases, read the way assets/releases.js reads them for the
     pages: `releases.repo` (this repository when left out) and
     `releases.prefix`. A private repository answers only to APPS_TOKEN;
  3. the `version` and `published` written in apps.json.

A store that changes its page, or a listing that is not public yet, costs
nothing but freshness: the next place in the list answers instead.

Writes light/dark SVG variants that play inside an <img>. Stdlib only: the
belt's pictures are cut beforehand by scripts/make_shots.py.
"""
import argparse
import base64
import datetime as dt
import json
import os
import re
import struct
import sys
import urllib.error
import urllib.request

from generate_stats import PALETTES, esc, fmt_date, text

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APPS = os.path.join(ROOT, "scripts", "apps.json")
SHOTS = os.path.join(ROOT, "assets", "readme")
HUB_REPO = os.environ.get("GITHUB_REPOSITORY") or "Mysttic/Mysttic"

# Tile (px).
TILE_W, TILE_H, ICON = 168, 108, 56

# Belt (px, px/s). As wide as the contributions card under it; the speed is
# the motto's, so the two belts move as one.
BELT_W, SHOT_H, GAP = 811, 200, 18
CAPTION = 34
EDGE = 36                  # how far in from each end the cards fade out
SPEED = 35.7


def load_apps():
    with open(APPS, encoding="utf-8") as handle:
        return json.load(handle)


def shot_path(app):
    return os.path.join(SHOTS, app["id"] + ".webp")


# --- versions: the stores -----------------------------------------------------

AGENT = "profile-apps-generator"
PLAY_REGION = "PL"         # mysttrainings is open only in Poland for now


def fetch_text(url):
    """The body of a public page, or None when it cannot be had."""
    request = urllib.request.Request(
        # English, because the dates on the listings are parsed.
        url, headers={"User-Agent": AGENT, "Accept-Language": "en-US,en;q=0.9"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.read().decode("utf-8", "replace")
    except OSError:        # no such listing, no network, a timeout
        return None


def day(written, shape):
    try:
        return dt.datetime.strptime(written.strip(), shape).date()
    except ValueError:
        return None


def update_day(worded, moments):
    """The day of a listing's last update, in UTC like every other source.

    A store words that moment as a day in the time zone it guesses for the
    request, so a run in the United States can read the day before the one a
    run in Europe reads. The page's data also holds the moment itself, in
    seconds: it is taken when it lies within a day of the worded one, which
    tells it from any other number of the same shape.
    """
    for seconds in moments:
        exact = dt.datetime.fromtimestamp(int(seconds), dt.timezone.utc).date()
        if worded and abs((exact - worded).days) <= 1:
            return exact
    return worded


def google_play(package):
    """(version, day) from a listing on Google Play, or None.

    Only a public listing answers: an app in a closed test is a 404 to
    anyone who is not signed in as a tester.
    """
    page = fetch_text("https://play.google.com/store/apps/details?id=%s"
                      "&hl=en&gl=%s" % (package, PLAY_REGION)) or ""
    # The version sits in the page's data in front of the Android versions
    # the app targets and needs: [[["1.7.0"]],[[[35]],[[[24,"7.0"]]]]. A
    # listing whose version varies with the device has no such string.
    version = re.search(r'\[\[\["([^"\]]+)"\]\],\[\[\[\d+\]\],'
                        r'\[\[\[\d+,"[^"]*"\]\]\]\]', page)
    if not version:
        return None
    updated = re.search(r">Updated on</div>\s*<div[^>]*>([^<]+)<", page)
    if not updated:
        return version.group(1), None
    # In the data the worded day comes with its moment:
    # [["Dec 4, 2026",[1796413676,140000000]]].
    shown = re.escape(updated.group(1))
    moments = re.findall(r'"%s",\[(\d{10}),\d+\]' % shown, page)
    return (version.group(1),
            update_day(day(updated.group(1), "%b %d, %Y"), moments))


def microsoft_store(product):
    """(version, day) of an app in the Microsoft Store, or None.

    The version is the package's, so it is the app's own only where the two
    are numbered alike: Chatt's packages count builds (1.0.330.0 is 1.0.2),
    which is why Chatt does not name this store.
    """
    body = fetch_text("https://displaycatalog.mp.microsoft.com/v7.0/products"
                      "?bigIds=%s&market=US&languages=en-US" % product)
    try:
        entry = json.loads(body)["Products"][0]
        properties = entry["DisplaySkuAvailabilities"][0]["Sku"]["Properties"]
        # Publisher.App_1.0.1.0_x64__hash, one package per architecture.
        newest = max(tuple(int(number) for number in
                           package["PackageFullName"].split("_")[1].split("."))
                     for package in properties["Packages"])
    except (TypeError, ValueError, KeyError, IndexError):
        return None
    stamp = properties.get("LastUpdateDate") or entry.get("LastModifiedDate")
    # The fourth number belongs to the Store, not to the app.
    return (".".join(str(number) for number in newest[:3]),
            day((stamp or "")[:10], "%Y-%m-%d"))


def chrome_web_store(extension):
    """(version, day) of an extension in the Chrome Web Store, or None."""
    # The version comes from the update check Chrome itself makes, the day
    # from the listing, the only place that has it.
    check = fetch_text("https://clients2.google.com/service/update2/crx"
                       "?response=updatecheck&acceptformat=crx3"
                       "&prodversion=999.0&x=id%%3D%s%%26uc" % extension) or ""
    version = re.search(r'<updatecheck\b[^>]*\bversion="([^"]+)"', check)
    if not version:
        return None
    page = fetch_text("https://chromewebstore.google.com/detail/%s?hl=en"
                      % extension) or ""
    updated = re.search(r">Updated</div>\s*<div[^>]*>([^<]+)<", page)
    # In the data the moment stands right in front of the manifest:
    # [1795578159,963935000],"{\n\"update_url\":
    return (version.group(1),
            update_day(day(updated.group(1), "%B %d, %Y") if updated else None,
                       re.findall(r'\[(\d{10}),\d+\],"\{', page)))


STORES = (("play", "Google Play", google_play),
          ("microsoft", "Microsoft Store", microsoft_store),
          ("chrome", "Chrome Web Store", chrome_web_store))


# --- versions: GitHub releases ------------------------------------------------

def fetch_releases(repo, token):
    """The repository's releases, or None when this token cannot read them."""
    request = urllib.request.Request(
        "https://api.github.com/repos/%s/releases?per_page=100" % repo,
        headers={"Accept": "application/vnd.github+json",
                 "User-Agent": AGENT})
    if token:
        request.add_header("Authorization", "bearer " + token)
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        # 404 is how the API answers for a private repository it will not
        # show; 401 and 403 are a bad token and a spent rate limit.
        if error.code in (401, 403, 404):
            return None
        raise


def release_reader():
    """One request per repository and token, however many apps name it."""
    tokens = []
    for name in ("GITHUB_TOKEN", "APPS_TOKEN"):
        token = os.environ.get(name)
        if token and token not in tokens:
            tokens.append(token)
    tokens = tokens or [None]
    cache = {}

    def releases_of(repo):
        if repo not in cache:
            cache[repo] = None
            for token in tokens:
                cache[repo] = fetch_releases(repo, token)
                if cache[repo] is not None:
                    break
        return cache[repo]

    return releases_of


def version_of(tag, prefix):
    version = tag[len(prefix):]
    return version[1:] if version.startswith("v") else version


def semver(version):
    match = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)", version)
    return tuple(int(number) for number in match.groups()) if match else None


def published(release):
    return release.get("published_at") or release.get("created_at") or ""


def latest_release(releases, prefix):
    """The release the pages would show for this prefix.

    Same rules as latestRelease() in assets/releases.js: a tag counts when a
    digit follows the prefix, drafts and pre-releases do not count, the
    highest X.Y.Z wins, and between tags of any other shape the one published
    last. None when no release carries the prefix.
    """
    best = None
    for release in releases:
        tag = release.get("tag_name")
        if (release.get("draft") or release.get("prerelease")
                or not isinstance(tag, str) or not tag.startswith(prefix)
                or not tag[len(prefix):len(prefix) + 1].isdigit()):
            continue
        if best is None:
            best = release
            continue
        ours = semver(version_of(tag, prefix))
        theirs = semver(version_of(best["tag_name"], prefix))
        if ours and theirs and ours != theirs:
            newer = ours > theirs
        else:
            newer = published(release) > published(best)
        if newer:
            best = release
    return best


def resolve(app, releases_of):
    """(version, the day it was published, where that came from).

    Nones when nothing is known. A version that came without its day borrows
    the day apps.json gives for that same version.
    """
    found = None
    for key, name, read in STORES:
        listing = (app.get("store") or {}).get(key)
        if listing and not found:
            answer = read(listing)
            if answer:
                found = answer + (name,)
    source = app.get("releases")
    if source and not found:
        repo = source.get("repo") or HUB_REPO
        release = latest_release(releases_of(repo) or [], source["prefix"])
        if release:
            found = (version_of(release["tag_name"], source["prefix"]),
                     day(published(release)[:10], "%Y-%m-%d"), repo)
    if not found and app.get("version"):
        found = (app["version"], None, "apps.json")
    if not found:
        return None, None, None
    version, date, origin = found
    if date is None and version == app.get("version") and app.get("published"):
        date = dt.date.fromisoformat(app["published"])
    return version, date, origin


# --- pictures ---------------------------------------------------------------

def read(path):
    with open(os.path.join(ROOT, path), "rb") as handle:
        return handle.read()


def icon_markup(path, x, y, size):
    """The app's icon at (x, y), size px square.

    An SVG icon goes in as a nested <svg>, a bitmap as a data URI: an image
    inside an <img> may not load anything from outside itself.
    """
    data = read(path)
    if path.lower().endswith(".svg"):
        match = re.search(r"<svg\b([^>]*)>(.*)</svg>", data.decode("utf-8"),
                          re.S)
        attrs, inner = match.group(1), match.group(2)
        box = re.search(r'viewBox="([^"]+)"', attrs)
        if box:
            view = box.group(1)
        else:
            view = "0 0 %s %s" % (
                re.search(r'\bwidth="([\d.]+)', attrs).group(1),
                re.search(r'\bheight="([\d.]+)', attrs).group(1))
        return ('<svg x="%d" y="%d" width="%d" height="%d" viewBox="%s">%s'
                '</svg>' % (x, y, size, size, view, inner.strip()))
    kind = "png" if path.lower().endswith(".png") else "jpeg"
    return ('<image x="%d" y="%d" width="%d" height="%d" '
            'href="data:image/%s;base64,%s"/>'
            % (x, y, size, size, kind, base64.b64encode(data).decode()))


def webp_size(data):
    """Width and height of a WebP file, read from its header."""
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise ValueError("not a WebP file")
    kind = data[12:16]
    if kind == b"VP8 ":
        width, height = struct.unpack("<HH", data[26:30])
        return width & 0x3FFF, height & 0x3FFF
    if kind == b"VP8L":
        bits = struct.unpack("<I", data[21:25])[0]
        return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    if kind == b"VP8X":
        return (int.from_bytes(data[24:27], "little") + 1,
                int.from_bytes(data[27:30], "little") + 1)
    raise ValueError("unknown WebP layout")


# --- rendering --------------------------------------------------------------

def describe(app):
    """What a screen reader and the tooltip say for an app."""
    label = app["name"]
    if app["version"]:
        label += " " + app["version"]
    return label


def version_line(app, palette, today):
    """`v1.2.3 · Nov 5` as tspans, the number in the accent colour."""
    if not app["version"]:
        return ""
    line = ('<tspan fill="%s" font-weight="600">v%s</tspan>'
            % (palette["accent"], esc(app["version"])))
    if app["date"]:
        line += "<tspan> · %s</tspan>" % esc(fmt_date(app["date"], today))
    return line


def render_tile(app, palette, today):
    label = esc(describe(app))
    middle = TILE_W / 2
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" '
             'viewBox="0 0 %d %d" role="img" aria-label="%s"><title>%s</title>'
             % (TILE_W, TILE_H, TILE_W, TILE_H, label, label),
             icon_markup(app["icon"], (TILE_W - ICON) // 2, 4, ICON),
             text(middle, 80, esc(app["name"]), 13, palette["text"], "600",
                  "middle")]
    line = version_line(app, palette, today)
    if line:
        parts.append(text(middle, 98, line, 12, palette["sub"], "400",
                          "middle"))
    parts.append("</svg>")
    return "".join(parts)


def render_belt(apps, palette, today):
    """The strip of screenshots, newest release first.

    The strip is drawn once and used twice more, one period to either side.
    It starts clear of the fade on the left, so the newest release is whole
    in the first frame, which is also the frame someone who asked for less
    motion keeps. The period is far wider than the window, so the three
    copies cover it at both ends of the travel and the seam never shows. The
    pictures sit in the file once however many copies there are.
    """
    cards = sorted((app for app in apps if os.path.exists(shot_path(app))),
                   key=lambda app: app["date"] or dt.date.min, reverse=True)
    height = SHOT_H + CAPTION
    label = esc("Screenshots of my apps: "
                + ", ".join(describe(app) for app in cards))

    strip = []
    x = 0
    for index, app in enumerate(cards):
        data = read(shot_path(app))
        shot_w, shot_h = webp_size(data)
        width = round(shot_w * SHOT_H / shot_h)
        strip.append(
            '<g transform="translate(%d,0)">'
            '<clipPath id="shot%d"><rect width="%d" height="%d" rx="8"/>'
            '</clipPath>'
            '<image width="%d" height="%d" preserveAspectRatio="xMidYMid slice" '
            'clip-path="url(#shot%d)" href="data:image/webp;base64,%s"/>'
            '<rect x="0.5" y="0.5" width="%d" height="%d" rx="7.5" fill="none" '
            'stroke="%s"/>'
            % (x, index, width, SHOT_H, width, SHOT_H, index,
               base64.b64encode(data).decode(), width - 1, SHOT_H - 1,
               palette["border"]))
        name = '<tspan font-weight="600">%s</tspan>' % esc(app["name"])
        if app["version"]:
            name += ('<tspan dx="7" font-size="12" font-weight="600" '
                     'fill="%s">v%s</tspan>'
                     % (palette["accent"], esc(app["version"])))
        strip.append(text(2, SHOT_H + 21, name, 13, palette["text"]))
        if app["date"]:
            strip.append(text(width - 2, SHOT_H + 21,
                              esc(fmt_date(app["date"], today)), 12,
                              palette["sub"], "400", "end"))
        strip.append("</g>")
        x += width + GAP
    period = x

    fade = EDGE / BELT_W
    return "".join([
        '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" '
        'viewBox="0 0 %d %d" role="img" aria-label="%s"><title>%s</title>'
        % (BELT_W, height, BELT_W, height, label, label),
        '<style>'
        '.belt{animation:slide %.1fs linear infinite}'
        '@keyframes slide{from{transform:translateX(0px)}'
        'to{transform:translateX(-%dpx)}}'
        # Someone who asked their system for less motion gets the newest
        # releases standing still.
        '@media (prefers-reduced-motion:reduce){'
        '.belt{animation:none;transform:translateX(0px)}}'
        '</style>' % (period / SPEED, period),
        '<defs>'
        '<linearGradient id="ends" x1="0" y1="0" x2="1" y2="0">'
        '<stop offset="0" stop-color="#000"/>'
        '<stop offset="%.4f" stop-color="#fff"/>'
        '<stop offset="%.4f" stop-color="#fff"/>'
        '<stop offset="1" stop-color="#000"/></linearGradient>'
        '<mask id="window" maskUnits="userSpaceOnUse" x="0" y="0" '
        'width="%d" height="%d"><rect width="%d" height="%d" '
        'fill="url(#ends)"/></mask>'
        '</defs>' % (fade, 1 - fade, BELT_W, height, BELT_W, height),
        '<g mask="url(#window)"><g class="belt">',
        '<g transform="translate(%d,0)">' % EDGE,
        '<g id="strip">', "".join(strip), '</g>',
        '<use href="#strip" x="%d"/><use href="#strip" x="%d"/>'
        % (-period, period),
        '</g></g></g></svg>',
    ])


def write(path, content):
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(content)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="out")
    args = parser.parse_args()

    today = dt.date.today()
    releases_of = release_reader()
    apps = load_apps()
    for app in apps:
        app["version"], app["date"], source = resolve(app, releases_of)
        print("%-26s %-8s %-11s %s" % (app["id"], app["version"] or "-",
                                       app["date"] or "-", source or "-"),
              file=sys.stderr)

    os.makedirs(args.out, exist_ok=True)
    for suffix, palette in PALETTES.items():
        for app in apps:
            write(os.path.join(args.out, "app-%s%s.svg" % (app["id"], suffix)),
                  render_tile(app, palette, today))
        write(os.path.join(args.out, "apps-belt%s.svg" % suffix),
              render_belt(apps, palette, today))


if __name__ == "__main__":
    main()
