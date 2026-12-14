# Hooking a project up to this site

This repository plays two roles: it is the profile readme and it is where
people download my apps. Most projects keep their code in a private repository,
so they cannot hand anyone a download link; only finished release files and the
pages that show them land here.

This document describes what a project has to do for its releases to arrive
here on their own. Chatt is the worked example and has run this way since
0.6.1.

Projects and their tag prefixes:

| Project | Page | Tag prefix |
|---|---|---|
| Chatt | `chatt/` (Microsoft Store and Google Play links) | `chatt-v` |
| mysttrainings | `mysttrainings/` (a Google Play link) | `mysttrainings-v` (one last release, no file) |
| mysttrainings, exercise database | none | `mysttrainings-baza-v` (reserved, no releases) |
| mysttrainings up to 1.3.0 | `mysttic-trainings/` (a redirect, no tile) | `mysttic-trainings-v`, `mysttic-trainings-baza-v` |
| mysttic-barcode-scanner | `mysttic-barcode-scanner/` | `mysttic-barcode-scanner-v` |
| Tunnelbox | `tunnelbox/` (Docker Hub and its own releases) | `tunnelbox-v` (one last release, the bridge for 3.0.0) |
| simple-rest | `simple-rest/` (its own releases) | `simple-rest-v` (one last release, for copies up to 1.3.0) |
| simple-hl7 | `simple-hl7/` (its own releases) | `simple-hl7-v` (a copy of each release) |
| MystticRock | `mystticrock/` (a Microsoft Store link) | `mystticrock-v` (reserved, no releases) |

Chatt is in the Microsoft Store and on Google Play from 1.0.0, and its page
links to both stores. Its releases are still copied here under `chatt-v`:
copies installed from the page update from them.

mysttrainings is on Google Play from 1.6.0 and ships no files here any more:
its page links to the store, and the app asks this repository for nothing.
Copies of 1.4.0 and 1.5.0 installed from the page still look for
`mysttrainings-v`, so that prefix keeps one last release, made by hand,
`mysttrainings-v1.6.0` with no file: those copies show its notes, which say
how to move to the store, on their update card with a button to the page.
The exercise database comes with the app and gets no releases here; its
prefix, `mysttrainings-baza-v`, stays reserved, because those copies would
still offer whatever appeared under it as a new database.

mysttrainings was called mysttic-trainings up to 1.3.0 and published here as
`mysttic-trainings-v` and `mysttic-trainings-baza-v`. Those versions update
only from the old prefix and the old file name, so 1.4.0 was copied here a
second time under them (`mysttic-trainings-v1.4.0` with
`mysttic-trainings-1.4.0-android.apk`, never marked Latest), and that bridge
release stays, like the last database under the old name,
`mysttic-trainings-baza-v12`: through it those versions reach 1.4.0, which
then finds the last `mysttrainings-v` release. `mysttic-trainings/` is left
only as a redirect to `mysttrainings/`, the address the old versions' update
card opens.

MystticRock is in the Microsoft Store from 1.0.0 and ships no files here any
more: the Store installs and updates it, its page links to the store, and the
game asks this repository for nothing. The last copy, `mystticrock-v0.8.0`,
is deleted along with its tag when 1.0.0 becomes public in the store. Copies
of 0.2.0 to 0.8.0 installed from the page still read `mystticrock-v` when
the player asks; with no release under it they quietly find nothing newer,
and their Game website button leads to the page and from there to the store.
A release without the installer would show those copies nothing either, so
there is no last release with notes as for mysttrainings. The prefix stays
reserved, because those copies would still offer whatever appeared under it.

Tunnelbox's code is public, so from 3.1.0 on its releases stay in its own
repository, `Mysttic/tunnelbox` (tag `vX.Y.Z`, file `tunnelbox-X.Y.Z.zip`),
and its image is on Docker Hub, which serves as its store. Its page reads
those releases (`repo` in `initDownloads()`) and links to Docker Hub, and the
panel from 3.1.0 asks that repository. Copies of 3.0.0 still read
`tunnelbox-v` here, so Tunnelbox's release workflow copies 3.1.0 here one last
time, and `tunnelbox-v3.1.0` stays for good, like the mysttrainings bridge:
through it those copies reach 3.1.0, which reads the project's own releases
from then on. The prefix stays reserved.

simple-rest's code is public, so from 1.4.0 on its releases stay in its own
repository, `Mysttic/simple-rest` (tag `vX.Y.Z`, the same four file names),
where the updater of 1.4.0 and later reads them; its page and its tile in the
readme read them there too. Copies up to 1.3.0 read `simple-rest-v` here and
find nothing newer than `simple-rest-v1.3.0`, which stays: the Download
section of the page tells their users to replace the file once. The prefix
stays reserved.

simple-hl7's code is public as well, and its releases are in
`Mysttic/simple-hl7` (tag `vX.Y.Z`), which its page and its tile read. Its
release workflow still copies each release here as `simple-hl7-v` and removes
the one before; the program checks for no updates, so nothing depends on that
copy.

## Projects that left the site

Tibia Sounds Config, YT → MP4, Mysttic Audition and Mysttic Connect no longer
have pages here. Their last releases stay in this repository:
`tibia-sounds-config-v1.8.0`, `wtyczka-yt-v1.1.0`, `mysttic-audition-v0.4.0`,
`mysttic-connect-v1.3.0`, `mysttic-connect-launcher-v1.3.0` and
`mysttic-connect-manager-v1.4.0`. Copies already installed keep reading them:
Tibia Sounds Config up to 1.8.0, Mysttic Audition up to 0.4.0, and Mysttic
Connect's Administrator Launcher and Server Manager. Their prefixes stay
reserved, so no new project takes one of them.

From their next versions on, all four are published only in their own
repositories (Mysttic Connect since 2026-11-23). Tibia Sounds Config and
Mysttic Audition read their updates there; Mysttic Connect's Administrator
Launcher and Server Manager still ask here, so they find nothing newer than
the copies above.

## How the whole thing runs

1. The project builds and publishes a release on its own side, as before. The
   full release history stays there.
2. Right after that a separate job copies the same files here, under a tag
   carrying the project prefix.
3. Once the copy succeeds it deletes the older releases with the same prefix
   along with their tags. One version per prefix stands on the site: the
   newest.
4. The project page queries the API on every visit and fills itself in, so
   publishing a release needs no commit here.

## The contract

Three things are read by more than one program, so changing any of them breaks
something beyond the page itself. A fourth, the signature of the checksums, is
optional; only Mysttic Connect, which has no page here any more, uses it.

### 1. A tag with the project prefix

```
chatt-v0.6.2
tunnelbox-v3.0.0
```

The prefix is mandatory. `GET /releases/latest` returns the newest release in
the whole repository regardless of which app it belongs to, so without a prefix
Chatt would see Tunnelbox's release as its own. Everything that reads
releases keeps the tags made of the prefix and a version right after it, and
takes the highest version, not the first of the list (see
[Updating from inside the app](#updating-from-inside-the-app)).

"Right after it" means a tag counts only when a digit follows the prefix. A
plain "starts with" would let a future `chatt-viewer-v1.0.0` pass for Chatt.

### 2. File names carrying the version and the platform

```
<project>-<version>-<platform>.<extension>
```

Chatt:

```
chatt-0.6.2-windows-instalator.exe
chatt-0.6.2-windows.zip
chatt-0.6.2-android.apk
```

The others, whose names the copy keeps exactly as the project builds them:

```
mysttic-barcode-scanner-v2.4.0.zip
mysttic-barcode-scanner-v2.4.0.uf2
demo-app-v2.4.0-win-x64.zip

tunnelbox-3.0.0.zip

simple-rest-1.1.0-windows-amd64.exe
simple-rest-1.1.0-linux-amd64
simple-rest-1.1.0-linux-arm64
simple-rest-1.1.0-checksums.txt

simple-hl7-0.1.0-windows-amd64.exe
simple-hl7-0.1.0-linux-amd64
simple-hl7-0.1.0-checksums.txt

MystticRock-0.1.2-windows-x64-instalator.exe
```

simple-rest ships four files, one binary per system plus the checksums; all
four begin with the project name, so the copying job's plain `--pattern
"<project>-*"` covers them.
simple-hl7 follows the same scheme with three files: no ARM build, the rest
is identical.

Up to 0.8.0 MystticRock shipped one file, the installer. The game's own
release also had a portable archive, which stayed there, so its site job
downloaded the installer by its full ending,
`--pattern "MystticRock-*-windows-x64-instalator.exe"`. The name keeps the
project name capitalised as the game's release builds it; the tag prefix and
the page directory stay lower case. From 0.2.0 the game's updater reads the
name too: it builds the full name from the version and takes no other file
([Updating from inside the app](#updating-from-inside-the-app)). From 1.0.0
the game is in the Microsoft Store and nothing is copied here.

Each of the scanner's three is copied with its `.sha256` beside it, six files
in all. Up to 3.1.0 Tunnelbox is the plain case: one file,
`tunnelbox-<version>.zip`, which its site job downloads by that full name and
copies unchanged, with `PROJECT: tunnelbox`; after that it copies nothing. The
prefix, the page directory, the file name and the repository share one word.
Tunnelbox was called FortiVPN 2 up to 2.9.0 and
published here as `fortivpn2-v`; it does not update from that prefix, and
`fortivpn2/` is left only as a redirect to `tunnelbox/`.

The scanner is the awkward one. Its package carries `-v` before the version, it
has no platform because a `.uf2` and a web page have none, and its demo
application is not named after the project. Its page matches three shapes
separately, and the copying job downloads with six patterns rather than one
`<project>-*`.

One of those names is read by a program rather than people: the configurator's
update card fetches the `.uf2`. Renaming it breaks updates for everyone who
already has that version, and they find out only when it stops working.

Up to 2.4.3 the scanner's browser extension and desktop agent were copied here
as well, as `browser-extension-v<version>.zip` and
`desktop-agent-v<version>-win-x64.exe`, and their own update checks read those
names. From the versions released after 2.4.3 the two programs are proprietary
and are not copied here, and their files were removed from the 2.4.3 release.
Copies still installed keep asking this repository and find no file for
themselves.

The `$` ending every pattern on the page is load-bearing here for a second
reason: without it the package pattern would match `...zip.sha256` and the
firmware pattern `...uf2.sha256`, and a download button would hand someone a
64-character text file.

Whatever the page shows has to be in the copy, so the pattern the copying job
downloads with covers every one of those files. A project publishing something
alongside them, a `SHA256SUMS.txt` for instance, either copies that too or the
page stops mentioning it.

The page matches files by the end of the name, and so does the updater inside
the app. File names are a fixed part of the contract, not a detail of one
release. The Polish word in the installer name is part of it too: renaming it
to `installer` breaks the updater for everyone who already has the app
installed, so it only changes together with a release that reads the new name.

### 3. Release notes: the number and the page address

```
Chatt 0.6.2

https://programistticsolutions.com/chatt/
```

That is all. Notes generated from pull request history point into a private
repository, so the reader gets a 404. The same text shows on the update card
inside the app, if the project has that feature. A page with several parts
adds the anchor of the part. The last mysttrainings release, which has no file,
adds the Google Play address and how to move there, in Polish and English like
the app. Up to 0.8.0 MystticRock's notes carried the game's list of changes
between the number and the address: its version's part of the game's
CHANGELOG.md, in Polish, without the issue references, since a `#7` here would
point at this repository's own issue 7. Those versions show that list in their
About tab.

### 4. The signature of the checksums

Optional; only Mysttic Connect, which has no page here any more, signs. A
project that signs does it in its own release workflow, and the copy brings the
signature here unchanged, next to the file it signs:

```
<project>-<version>-checksums.txt
<project>-<version>-checksums.txt.sig
```

The checksums file is what `sha256sum` writes and nothing else: one line per
file of the release, `<64 lowercase hex>  <file name>` with two spaces, each
ending in a line feed. It does not list itself or the signature. The `.sig` is
two lines of ASCII, ending in line feeds:

```
keyid=<8 hex>
sig=<base64>
```

- `sig` is an ECDSA signature on the P-256 curve with SHA-256
  (`SHA256withECDSA`) over the exact bytes of the checksums file: the DER that
  `openssl dgst -sha256 -sign key.pem` writes, in base64 on one line;
- `keyid` is the first 8 hex digits, lower case, of the SHA-256 of the public
  key in DER
  (`openssl pkey -pubin -in public.pem -outform DER | sha256sum | cut -c1-8`),
  which tells the app which of its keys to try.

The app carries the public keys in two slots, `current` and `next`, so a new
key ships one release ahead of the first release it signs. The private key
lives only in the project's release secrets, never here. The site never needs
it: the copy signs nothing, and a copy that changed the checksums file would
break the signature, which is the point.

An app that checks the signature treats a missing `.sig`, a key it does not
carry and a signature that does not match the same way: it may still tell the
user about the update, and download the file and check it against the
checksums, but it never runs an installer by itself; the user does that.

## What to do on the project side

### A secret with a credential

The default `GITHUB_TOKEN` only reaches the repository the workflow runs in, so
copying here needs a token of its own.

1. https://github.com/settings/personal-access-tokens, fine-grained token.
2. Owner `Mysttic`, access limited to the `Mysttic/Mysttic` repository.
3. Permission **Contents: Read and write**.
4. In the project repository: *Settings, Secrets and variables, Actions, New
   repository secret*, named `HUB_TOKEN`.

The token has an expiry date. When it runs out the job stops with a readable
error, and the release in the project repository stays where it is.

### The job in the release workflow

Goes after the job that publishes the release on the project's own side. Five
values change per project: `PROJECT`, `PREFIX` (which `HUB_TAG` repeats),
`NAME`, `SITE` and the file count in the checking step. Chatt already runs an
equivalent job under Polish names; there is nothing to rename there.

```yaml
  site:
    name: Copy to the site
    needs: [version, release]
    if: needs.version.outputs.publishing == 'true'
    runs-on: ubuntu-latest
    env:
      HUB: Mysttic/Mysttic
      PROJECT: chatt
      PREFIX: chatt-v
      NAME: Chatt
      SITE: https://programistticsolutions.com/chatt/
      VERSION: ${{ needs.version.outputs.version }}
      TAG: ${{ needs.version.outputs.tag }}
      HUB_TAG: chatt-v${{ needs.version.outputs.version }}
    steps:
      - name: Credential for the site repository
        env:
          HUB_TOKEN: ${{ secrets.HUB_TOKEN }}
        run: |
          set -uo pipefail
          if [ -z "${HUB_TOKEN:-}" ]; then
            echo "::error::No HUB_TOKEN secret. Release $TAG was made, the copy to the site was not."
            echo "::error::Needs a personal token with Contents: read and write on $HUB."
            exit 1
          fi

      - name: Files from the release
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          set -euo pipefail
          mkdir -p copy
          gh release download "$TAG" --repo "$GITHUB_REPOSITORY" \
            --dir copy --pattern "$PROJECT-*"
          ls -la copy
          if [ "$(ls -1 copy | wc -l)" -ne 3 ]; then
            echo "::error::Expected three files in release $TAG."
            exit 1
          fi

      - name: Release notes
        run: |
          set -euo pipefail
          {
            echo "$NAME $VERSION"
            echo
            echo "$SITE"
          } > notes.md
          cat notes.md

      - name: Release on the site
        env:
          GH_TOKEN: ${{ secrets.HUB_TOKEN }}
        run: |
          set -euo pipefail
          if gh release view "$HUB_TAG" --repo "$HUB" >/dev/null 2>&1; then
            gh release delete "$HUB_TAG" --repo "$HUB" --cleanup-tag --yes
          fi
          gh release create "$HUB_TAG" copy/* \
            --repo "$HUB" \
            --title "$NAME $VERSION" \
            --notes-file notes.md \
            --target master

      - name: The site keeps one version
        env:
          GH_TOKEN: ${{ secrets.HUB_TOKEN }}
        run: |
          set -euo pipefail
          gh release list --repo "$HUB" --limit 100 --json tagName -q '.[].tagName' \
            | { grep -E "^${PREFIX}[0-9]" || true; } \
            | { grep -vxF "$HUB_TAG" || true; } \
            | while read -r old; do
                echo "Deleting $old"
                gh release delete "$old" --repo "$HUB" --cleanup-tag --yes
              done
          echo "$HUB_TAG stays on the site" >> "$GITHUB_STEP_SUMMARY"
```

The order matters: the new release is created before the old ones are deleted,
so the page is never empty, not even for a moment. The `^${PREFIX}[0-9]`
filter keeps the deletion from touching the other projects' releases, and the
digit after the prefix keeps it off a project whose prefix merely begins with
this one: `chatt-v` alone would also match a later `chatt-viewer-v1.0.0`. A
project with several parts runs the job once per part, each with its own
`PREFIX` and `HUB_TAG`, and each part keeps one version of its own.

## What to do here

A `<project>/` directory with its own `index.html` and images, laid out like
`chatt/`. Everything shared lives in `assets/`, so a project page is markup plus
one configuration block:

```html
<link rel="manifest" href="../manifest.webmanifest">
<link rel="apple-touch-icon" href="../assets/apple-touch-icon.png">
<link rel="stylesheet" href="../assets/style.css">
<script src="../assets/theme.js"></script>
```

The first two lines let a phone install the site from that page too ([the
site on a phone's home screen](#the-site-on-a-phones-home-screen)).
`theme.js` goes in `<head>` without `defer`: it writes the stored theme onto
`<html>` before the first paint, which is what keeps an overridden page from
flashing the other theme. It comes after the stylesheet, because it reads the
page background from it for the colour of the browser's bars. The header
carries the button it drives:

```html
<button class="theme" type="button" data-theme-toggle hidden></button>
```

At the end of `<body>`, the download section is filled by the shared script:

```html
<script src="../assets/releases.js"></script>
<script>
initDownloads({
  tagPrefix: 'chatt-v',
  files: [
    { id: 'exe', match: /-windows-instalator\.exe$/ },
    { id: 'zip', match: /-windows\.zip$/ },
    { id: 'apk', match: /-android\.apk$/ }
  ]
});
</script>
```

That call is the only per-project JavaScript. It expects the ids
`release-version` and `release-date` on the version line, and a
`download-<id>` button next to a `size-<id>` line for every entry in `files`.
It reads the releases of this repository; `tagPrefix` is what picks out
the project's own, and of those it shows the highest version. A project whose
code repository is public names it with `repo` and its own prefix instead, as
Tunnelbox does (`repo: 'Mysttic/tunnelbox', tagPrefix: 'v'`).

A page with several parts, each under its own prefix, calls it once per part,
and the calls share one request to the API. Each call after the first names its
own version line with `ids`. Until a part has a release of its own here, it can
say what to show instead: a `fallback`, the prefix and file patterns of an
older release that still carries its files (used only while that release has
every one of them), or `notYet`, a short text for the size lines; its buttons
then stay off rather than point at a releases page without its files.

```html
<script>
initDownloads({ tagPrefix: 'example-v', files: [ /* the main part */ ] });
initDownloads({
  tagPrefix: 'example-tool-v',
  ids: { version: 'tool-version', date: 'tool-date' },
  files: [ { id: 'tool-win', match: /^example-tool-.*-windows-x64\.exe$/ } ],
  fallback: {
    tagPrefix: 'example-v',
    files: [ { id: 'tool-win', match: /-tool-windows-x64\.exe$/ } ]
  }
});
initDownloads({
  tagPrefix: 'example-updater-v',
  ids: { version: 'updater-version', date: 'updater-date' },
  notYet: 'Available from Example 2.0.0',
  files: [ { id: 'updater-win', match: /^example-updater-.*-windows-x64-update\.exe$/ } ]
});
</script>
```

When the API cannot be read, every button turns into a link to the releases
page. A page that would rather show one way to download than a row of
identical links passes `single`: the id of one link, hidden until then, and
the ids of the elements it replaces. `sizes: 'short'` writes the size alone
next to each button, without the file name. The simple-rest and simple-hl7
pages use both:

```html
<script>
initDownloads({
  repo: 'Mysttic/simple-hl7',
  tagPrefix: 'v',
  files: [ /* win, linux, sums */ ],
  sizes: 'short',
  single: { link: 'download-github', hide: ['dl-files', 'dl-version'] }
});
</script>
```

A new project also joins as a card on the front page, in English in
`index.html` at the root and in Polish in `pl/index.html`; the shape to copy
sits in each as a comment. A card shows the project's link preview picture,
made small by `python scripts/make_home_cards.py` (`img/card.webp` from
`og.jpg`, `img/card-pl.webp` from `og-pl.jpg`). And it joins [the apps in the
profile readme](#the-apps-in-the-profile-readme).

## The site on a phone's home screen

The site installs as an app: a Mysttic icon on the home screen that opens the
project list without the browser's address bar. `manifest.webmanifest` at the
root gives its name, colours and icons, and every page links it, so wherever
someone installs from, they get the same one app. Chrome on Android offers it
in its menu, as *Install app* or *Add to Home screen*; Safari on an iPhone
under *Share*, *Add to Home Screen*. Every page links back to the project list,
which matters there: an installed app on an iPhone has no back button.

The manifest's `id` is what tells an installed app apart, so it stays `/`
even if `start_url` changes one day. It was `/Mysttic/` while the site lived
at `mysttic.github.io/Mysttic/`; the site now has its own domain,
`programistticsolutions.com`, and owns the root.

Phones read PNG, so the icons are `assets/icon.svg` exported at fixed sizes:

| File | Size | Corners | For |
|---|---|---|---|
| `icon-192.png`, `icon-512.png` | 192, 512 | rounded, as drawn | browsers that keep the icon's own shape |
| `icon-maskable-512.png` | 512 | square | Android, which cuts its own shape out of it |
| `apple-touch-icon.png` | 180 | square | iOS, which rounds the corners itself |

The square two are the same drawing with `rx` and `ry` at 0. The M stays inside
the central circle, 80% of the width across, that Android leaves whole
whatever shape it cuts. A new icon means exporting all four again.

There is no service worker. Chrome stopped asking for one before it installs
from the menu (from version 108 on Android), and one that kept pages for
offline use would show stale ones, while the download buttons need the
network anyway. Without one Chrome may not suggest the install on its own;
the menu offers it all the same.

`theme.js` keeps the status bar of the installed app the colour of the page,
in either theme and with the override, since a phone cannot read that from
the manifest's single `theme_color`.

## The address, the languages and search engines

The site lives at `programistticsolutions.com`, a custom domain on GitHub
Pages. The `CNAME` file at the root names it; GitHub writes that file when the
domain is set in the repository's Pages settings, and deleting it takes the
site off the domain. The DNS records are at Cloudflare, all "DNS only", so
GitHub serves the pages and keeps the certificate. One subdomain points
elsewhere: `notion-zip-to-pdf.programistticsolutions.com` is a CNAME to Vercel,
where the Notion ZIP → PDF converter runs, "DNS only" as well, so Vercel keeps
that certificate. The old address still
works: `mysttic.github.io/Mysttic/<path>` answers with a redirect to the same
path on the domain, which is what keeps the links inside released apps and old
posts alive. Mail to `contact@` and `kontakt@` is forwarded by Cloudflare
Email Routing.

A page can come in more than one language. English stays at the project's
address and is what anyone gets by default; Polish sits under `/pl/<project>/`.
MystticRock is the first: `mystticrock/index.html` and
`pl/mystticrock/index.html`. The Polish page keeps no files of its own. It
loads the stylesheet, the script and the pictures from the project's directory
(`../../mystticrock/page.css`), and its Polish screenshots are in
`mystticrock/img/pl/`, cut by `scripts/make_page_shots.py` from the game's
store screenshots.

Tunnelbox is the second, the same way: `tunnelbox/index.html` and
`pl/tunnelbox/index.html`, with the Polish page loading
`../../tunnelbox/page.css` and its pictures from `tunnelbox/img/pl/`. Those
are the panel's screenshots from the project's repository (`docs/img/en/` and
`docs/img/pl/` there), which `scripts/make_tunnelbox_shots.py` copies
unchanged under the page's names (`12-kilka-polaczen.png` is `panel.png`,
`05-formularz-wypelniony.png` is `connection.png`, and so on) and cuts the
16:10 tiles of the screenshot gallery from, into `tiles/` next to them.

mysttrainings is the third: `mysttrainings/index.html` and
`pl/mysttrainings/index.html`, with the Polish page loading
`../../mysttrainings/page.css` and everything else from `mysttrainings/`. The
Polish page shows the app's Polish screenshots (`mysttrainings/img/*.png`) and
the Polish film; the English page shows frames of the English films
(`mysttrainings/video/*.jpg`) and the English film.

Every version names all of them in its head, with whole addresses and itself
included, and then loads the script that picks one:

```html
<link rel="canonical" href="https://programistticsolutions.com/mystticrock/">
<link rel="alternate" hreflang="en" href="https://programistticsolutions.com/mystticrock/">
<link rel="alternate" hreflang="pl" href="https://programistticsolutions.com/pl/mystticrock/">
<link rel="alternate" hreflang="x-default" href="https://programistticsolutions.com/mystticrock/">
<script src="../assets/lang.js"></script>
```

`lang.js` reads those links to learn which versions exist, so it goes after
them, without `defer`: it has to act before the page is drawn. Its rules:

- a language picked with the switch in the header wins from then on, on every
  page that has it (the switch's links carry `data-lang`, and the choice is
  kept in the browser);
- with no choice made, an English page sends a reader whose browser asks for
  another language first to that version, if the page has one;
- nobody is ever sent away from a version they opened on purpose, so a link to
  `/pl/mystticrock/` always shows Polish.

A crawler is not moved by any of this: it asks for English on the English page
and opens the Polish one by its own address. What tells a search engine about
the versions is the `hreflang` links, and it shows each reader theirs.

What a search engine or a link preview needs sits in the head of a product
page: the canonical address, a description, the Open Graph tags with a
1200x630 picture, and a JSON-LD block that says what the product is. An app
is a `SoftwareApplication` (or a subtype) with a free `Offer`. A page with no
price, like the scanner's, never says `Product`: Google reports a `Product`
without `offers`, `review` or `aggregateRating` as a critical error, so the
scanner's page is a `WebPage` about a `Thing`. Two files at the root go with
it: `robots.txt`, which keeps `scripts/` and the two
Markdown files out of search results, and `sitemap.xml`, the list of pages
with their language versions. Both pictures and the list are written by hand
run scripts, and what they write is committed:

| Script | Writes | When to run it |
|---|---|---|
| `scripts/make_sitemap.py` | `sitemap.xml` | after adding a page or changing one |
| `scripts/make_og.py` | `mystticrock/img/og.jpg`, `og-pl.jpg` | after changing the headline or the screenshot (needs Pillow and Windows fonts) |
| `scripts/make_og_tunnelbox.py` | `tunnelbox/img/og.jpg`, `og-pl.jpg` | after changing the headline or the panel screenshot (needs Pillow and Windows fonts; `--fallback` draws with Inter and DejaVu Sans Mono elsewhere) |
| `scripts/make_mysttrainings_page.py` | `mysttrainings/img/og.jpg`, `og-pl.jpg`, `img/people/*.webp`, `img/shots/*.webp`, `fonts/sora.woff2` | after changing the headline, a screenshot or a background photo (needs Pillow with WebP, fontTools with Brotli, and the mysttrainings repository) |
| `scripts/make_scanner_page.py` | `mysttic-barcode-scanner/img/og.jpg`, `og-pl.jpg`, `img/shots/*.webp`, `img/device.webp`, `img/datamatrix.svg` | after changing the headline or a screenshot (needs Pillow with WebP and the scanner repository; Segoe UI and Consolas on Windows, Inter and DejaVu Sans Mono elsewhere) |
| `scripts/make_save_link_page.py` | `save-link-to-notion/img/og.jpg`, `og-pl.jpg`, `img/shots/*.webp`, `img/icon.svg` | after changing the headline or a screenshot (needs Pillow with WebP and the save-link-to-notion repository; Segoe UI on Windows, Inter elsewhere) |
| `scripts/make_page_shots.py` | `mystticrock/img/pl/*.jpg` | when the game's look changes (needs Pillow and the game's repository) |
| `scripts/make_tunnelbox_shots.py` | `tunnelbox/img/*.png`, `tunnelbox/img/tiles/*.webp`, and the same under `tunnelbox/img/pl/` | when the panel's screenshots change (needs Pillow with WebP and the tunnelbox repository's `docs/img/`) |
| `scripts/make_notion_zip_to_pdf_page.py` | `notion-zip-to-pdf/sample/*`, `img/pages/*.webp`, `samples.js`, `img/app.webp`, `fonts/*`, `img/og.jpg`, `og-pl.jpg`, `img/promo.png` | after the converter's look, the sample or the headline changes (needs Pillow with WebP, pypdfium2 and pypdf, the notion-zip-to-pdf repository after `npm install`, and the converter running there, `npm run dev`) |
| `scripts/make_simple_pages.py` | `simple-rest/img/*.png`, `simple-hl7/img/*.png`, `img/tiles/*.webp` and `img/og.jpg`, `og-pl.jpg` of both | after a screenshot or a headline changes (needs Pillow with WebP and WOFF2, and the simple-rest and simple-hl7 repositories) |

The sitemap leaves out a page that carries `noindex` and a page whose
canonical link points elsewhere, so the directories kept for old addresses
stay out by themselves.

Visits are counted by Cloudflare Web Analytics, which sets no cookies.
`assets/visits.js` loads it, and only on the real domain, so a local preview
counts nothing. Product pages and the home page load that script and say so
in their footer. Privacy policies, terms and licence pages do not: they
describe what the apps do, and none of the apps counts anything.

The MystticRock page does not use `assets/style.css` and `assets/theme.js`.
It has its own look in `mystticrock/page.css` and `mystticrock/page.js`, built
on the game's string lanes, and it is dark only, like the game.

The Tunnelbox page does not use `assets/style.css` either. Its look is in
`tunnelbox/page.css` and `tunnelbox/page.js`, and it is meant for the people
who look after other companies' networks, so it reads like a tool's
documentation rather than a game's poster: Segoe UI in sentence case, white
or near black with one blue, plain section headings. How it works shows one
connection's machines with their addresses in the client's network and on the
user's computer, then the four steps of setting a connection up. The
screenshots are a gallery of tiles, each opening the whole screenshot in a
viewer that steps through all of them. It does load `assets/theme.js` and
follows the system's light or dark, or the choice made elsewhere on the site,
but has no switch of its own. The download tiles still come from
`assets/releases.js`, as on every other page, and the footer ends with a link
to the home page, "More from ProgramistticSolutions", as MystticRock's does.
The page says nothing of FortiVPN 2: that name is dropped, and only
`fortivpn2/` stays, as the redirect old panels link to.

The mysttrainings page does not use `assets/style.css` either. Its look is
in `mysttrainings/page.css` and `mysttrainings/page.js` and is the app's own
default theme, "Fire and Blood": burnt blood underneath, fire for what you
press, ember for labels, and Sora, the app's typeface, served from
`mysttrainings/fonts/sora.woff2` (SIL OFL 1.1). The people in the background
are the app's background photos laid on a blood-to-clay band, and the top
bar is the player's progress line, filling as the page is read. It is meant
for people who train at home or at the gym, not for developers: plain words,
no technical terms, and the page reads first on a phone. It names no counts
(exercises, programs, kinds of equipment), because those grow with every
version. Its Download section says how to get the app while it is in the
closed test on Google Play; that section is the one to replace when the app
goes to production. It is dark only, like the app's default theme.

The Chatt page does not use `assets/style.css` either. Its look is in
`chatt/page.css` and `chatt/page.js`, in the colours of the app's default
style, Calm, at night: a deep teal-black, one teal glow, and Figtree, the
style's typeface, served from `chatt/fonts/figtree.woff2` (SIL OFL 1.1).
Like MystticRock it is dark only, and the two lines of its headline are
sized by `page.js` to run the full width of the page. The demo film plays
under the headline. The page's own picture is the Range section: a radar
with the reader in the middle stays in view while the three roads scroll
past it, and the lit range grows with the scroll, from Bluetooth through
Wi-Fi to the internet. Without the script, or when the system asks for less
motion, the radar shows every road at once. It shows only the three roads
that work today; a new road gets a ring when it ships. The page is meant for
people with a Windows PC and an Android phone, not for developers: few
words, one heading and one short sentence per thing, the protocol left to
the Chatt README. The Polish version lives under `pl/chatt/`.
`scripts/make_chatt_page.py` cuts the screenshots, the font and the link
previews from the Chatt repository. The Android part of Download says how to
join the closed test on Google Play; that is the part to replace when the
app goes to production. The demo video and its poster stay at
`chatt/img/chatt-demo.*` and `chatt/img/demo-poster.jpg`, where the Chatt
README links to them.

The mysttic-barcode-scanner page does not use `assets/style.css` either.
Its look is in `mysttic-barcode-scanner/page.css` and
`mysttic-barcode-scanner/page.js`: the brand's rose on label paper by day
and the configurator's own dark at night, following the system or the
choice made elsewhere on the site, with no switch of its own, like
Tunnelbox. It is meant for the people who receive goods and retype the
product number, the batch and the expiry date from labels, not for
developers: the headline is the effect. The hero scans a real DataMatrix,
the medicine pack of the extension's demo form, and types its four values
into four boxes; everything below it is still, with no scroll-driven
section like Chatt's, and the screenshots alternate sides down the page.
The page offers no downloads, names no licence, price or store, and links
nowhere into the scanner's repository, which is private; what it says the
scanner does is only what the firmware does today (GS1 fields 01, 17, 10
and 21). The Polish version lives under `pl/mysttic-barcode-scanner/` and
loads everything from `mysttic-barcode-scanner/`.
`scripts/make_scanner_page.py` writes the screenshots, the DataMatrix and
the link previews from the scanner repository's `docs/img/`. The demo video
and its poster stay at `mysttic-barcode-scanner/img/mysttic-barcode-scanner-demo.mp4`
and `img/demo-poster.jpg`, and `img/device.jpg` stays for the readme's belt.

The Save Link to Notion page does not use `assets/style.css` either. Its
look is in `save-link-to-notion/page.css` and `save-link-to-notion/page.js`,
and it is meant not to look like any other page of the hub: it looks like a
Notion page, because it is for people who keep what they read in Notion
(articles to read later, sources for a paper, documentation), not for
developers. A cover made of saved pages, the icon, the headline and the
extension's facts as Notion properties; Notion's neutrals and tag colours,
the system's sans, the icon's indigo only on the install button and the
extension's own popup; dark at night, following the system or the choice
made elsewhere on the site. Content uses the screen's width: up to 104rem
for sections, 120rem for the playground. The playground comes first: a
browser with four sample pages next to a Reading list database with Table,
Gallery and Board views. Selecting a sentence shows a "Save selection to
Notion" bubble, the toolbar icon opens a small popup (title, highlight,
note, tags, Clip full article), Quick save saves in the background, a page
saved twice updates its row, and a row opens in a side peek with its
properties and any clipped text. It plays itself once when left alone, not
when the system asks for less motion; without `page.js` it is a still
picture with the table filled in. Every word the playground says comes from
a JSON block in each page, so both languages share `page.js`. Below: the
properties it fills, next to the settings screenshot; three kinds of list;
every feature as a Notion table; the popup's screens in a grid that opens in
a viewer; privacy as callouts and the setup as to-dos; questions as toggles.
The page links to the Chrome Web Store and to `privacy.html`, the policy the
store links to, which keeps its own plain look and stays in step with
`PRIVACY.md` in the extension's repository. It names no licence and links
nowhere into that repository, which is private. The Polish version lives
under `pl/save-link-to-notion/` and loads everything from
`save-link-to-notion/`; its sample pages are Polish, the extension's screens
are in English on both. `scripts/make_save_link_page.py` writes the
screenshots, the icon and the link previews from the extension repository's
`docs/`. `img/icon.png`, `save-tab.png`, `saved-list.png` and
`ai-approval.png` stay for `scripts/apps.json` and the privacy policy.

The simple-rest and simple-hl7 pages do not use `assets/style.css` either.
The two programs are siblings, one file each that serves a page in the
browser, but they are written for different readers and look nothing alike;
like every other page, each one links back to the hub in its footer and to
nothing else here. simple-rest's, in
`simple-rest/page.css` and `page.js`, is for developers: the app's own dark,
Cascadia Mono (SIL OFL 1.1, `simple-rest/fonts/`) for headings and code, and
under the headline a working copy of the app's window, with collections, two
environments, Send, the route a request takes through the program, cURL and
history, all on sample answers, nothing sent. Between the headline and the
window the three things people ask first: no account, the interface in the
browser, one file to run. Below it why CORS never gets in the way, a
schedule's token line running thirty times faster than the clock, the TCP
console with its five framings, the screens with their titles alone and the
downloads at the end. It is dark only, like the app. simple-hl7's, in `simple-hl7/page.css` and `page.js`, is
for the people who connect hospital systems and accept integration gateways:
a test record on white paper in IBM Plex Sans and Mono (SIL OFL 1.1,
`simple-hl7/fonts/`), dark at night in the app's monitor colours, following
the system or the choice made elsewhere on the site. Under the headline the
same three facts and the program's screen drawn in markup, with its own view
switch: Simple, Standard and Full hide what `public/js/view.js` in the
program hides, and the parts of the screen turn on and off one by one, as in
Custom (the screenshot of the Full view stands in without JavaScript). Then
one ADT^A01 and its ACK, byte by byte with the control bytes boxed, the
46.8 ms split on a ruler and the verdict stamped; the program on both sides
of a gateway, a fault picker whose messages are the program's own warnings
word for word, scenario 08's response times as a chart with a table under
it, the nine scenarios as a test protocol, the CSV export, the screens and
the downloads. Every sample uses patient data that belongs to nobody. The Polish
versions live under `pl/simple-rest/` and `pl/simple-hl7/` and load
everything from the English directories; the words the scripts write come
from a JSON block in each page. simple-hl7's Polish page uses the scenario
names and warnings the Polish interface shows, and its text keeps a
one-letter word on the line of the word after it. `scripts/make_simple_pages.py`
copies the screenshots from both repositories, cuts the gallery tiles and
draws the link previews with the pages' own fonts; `simple-rest/img/tcp.png`
is kept from 1.2.0, because the 1.4.0 screenshot has its top bar drawn twice.

The Notion ZIP → PDF page does not use `assets/style.css` either. Its look is
in `notion-zip-to-pdf/page.css` and `page.js`, and the page is the PDF the
converter makes: a cover, a table of contents with dotted leaders and page
numbers, then numbered chapters, each on a sheet of paper with its page number
in the footer. The sheets lie on a grey desk, as in a PDF viewer: a dark bar
on top counts the sheet in view and, on wide screens, the bookmarks on the
left mark it. Numbered headings stand for subpages and plain ones for headings
inside a page, as in the converter's output, and the questions are toggles
printed open. It is meant for people who keep a handbook, documentation or
notes in Notion and have to hand them over as one document, not for
developers; they get the last chapter, Run your own copy. Inter and JetBrains
Mono, the typefaces the converter prints with, come from
`notion-zip-to-pdf/fonts/` (SIL OFL 1.1). Dark at night with dark paper,
following the system or the choice made elsewhere on the site, with no switch
of its own; the pages printed by the converter stay white. Everything the page
shows is the converter's real output. Chapter 2 applies the converter's
settings to a sample handbook: its page numbers and the places where the small
pages put each section come from `samples.js`, written from 48 conversions per
language, one for every combination of the settings that move pages (paper
size, where a new page starts, cover, table of contents, links to subpages);
the other settings only change words. Chapter 4 shows the nine pages of that
handbook in a viewer and offers the ZIP and the PDF themselves,
`notion-zip-to-pdf/sample/`. The converter is not on this site and has no
releases here: it is a Next.js app on Vercel, at
`notion-zip-to-pdf.programistticsolutions.com`, built from the public
repository `Mysttic/notion-zip-to-pdf`, and the page links to it and to that
repository. The Polish version lives under `pl/notion-zip-to-pdf/`, loads
everything from `notion-zip-to-pdf/` and shows the Polish sample, with "Spis
treści" as its contents heading; the converter itself speaks only English,
which the Polish text says where it names a setting.
`scripts/make_notion_zip_to_pdf_page.py` writes the samples, the pages,
`samples.js`, the fonts and the link previews. It needs a running copy of the
converter, `npm run dev` in its repository: the public one would refuse that
many conversions in a short time.

## Updating from inside the app

If the app checks for new releases itself, it reads the same list its page
reads:

```
GET https://api.github.com/repos/Mysttic/Mysttic/releases?per_page=100
Accept: application/vnd.github+json
X-GitHub-Api-Version: 2022-11-28
User-Agent: <App>/<version>
```

No token, no identifier of the user or the computer, no query parameters
beyond `per_page`. One page of 100, the most the API returns at once, holds
every project's release with room to spare. Apps already out there that ask
for 30 keep working while the site holds fewer than 30 releases.

Then:

1. drop `draft` and `prerelease`;
2. keep the tags that are exactly the prefix followed by a bare `X.Y.Z`;
3. take the **highest version**, compared number by number, not the first
   one in the list. The list is not in the order of publication: it follows
   the date of the commit each tag points at, the same for every release
   copied here on top of one commit of this repository. And a job that failed
   halfway leaves an older release behind;
4. offer it only when it is higher than the running one (an app may refuse a
   new major version and send the user to the page instead);
5. pick the files it needs from `assets[]` by name, the checksums file too if
   the project publishes one, and only when every one of them has the `state`
   `uploaded`; a release whose files are still arriving counts as no update
   yet, quietly;
6. if the project publishes checksums, check the size against `assets[].size`
   and the SHA-256 against the checksums file before using a file, and if it
   signs them, check the [signature](#4-the-signature-of-the-checksums) first.

An app that downloads takes files only from
`https://github.com/Mysttic/Mysttic/releases/download/<tag>/` and follows
redirects only over HTTPS and only to `github.com`,
`objects.githubusercontent.com` and `release-assets.githubusercontent.com`.

**An app must not ask its own repository while that repository is private.** A
private repository answers 404 to everyone but its owner, so the check silently
never finds an update, and the owner is the one person who will never notice.
mysttic-barcode-scanner has one reader of this repository that still finds its
file, the configurator's update card; installed copies of its browser extension
and desktop agent up to 2.4.3 ask here too, although those two programs are no
longer copied. Tunnelbox's panel up to 3.0.0 is another: it asks once a day
and offers to install what it finds; from 3.1.0 it asks its own public
repository instead. From 1.1.0 to 1.5.0 mysttrainings reads one
response for both its app, `mysttrainings-v`, and its exercise database,
`mysttrainings-baza-v` (`mysttic-trainings-v` and `mysttic-trainings-baza-v` up
to 1.3.0), whose database tags carry a bare integer in place of `X.Y.Z`; from
1.6.0, on Google Play, it asks nothing. The projects that left the site still
have installed copies asking here
([Projects that left the site](#projects-that-left-the-site)).
From 0.2.0 to 0.8.0 MystticRock reads `mystticrock-v` too, on "Check now" or
at most once a day, with a switch that starts off. It publishes no checksums
file, so it checks the installer against the size and, when there is one, the
SHA-256 the API gives for the file (`assets[].size`, `assets[].digest`), and
runs it only when the player clicks "Download and install". From 1.0.0, in the
Microsoft Store, it asks nothing.

Three things are worth keeping in mind:

- **The `/releases/latest` address does not fit this repository.** It returns
  the newest release across the whole of it, so with two projects copied here it
  starts lying. In a repository holding one project it is fine.
- **The limit without authentication is 60 requests per hour per IP address.**
  Asking once a day fits inside that with room to spare.
- **Failure has to be quiet.** A timeout, no network and a changed response
  shape end in a log line, and the app carries on.

Changing the tag scheme or the file names breaks updates for people who already
have the app installed, and they find out only when it stops working. If
something here has to change, the version that reads the new scheme ships
first, and the scheme changes after that. The same goes for this site: the
Treningi page learned the database prefix before the first database release.

## The apps in the profile readme

The readme shows every app twice: on a tile with its icon, its newest version
and the day that version was published, linked to the app's page, and on a
card of the belt of screenshots above the tiles, newest release first. Both
are SVG files that `scripts/generate_apps.py` draws from `scripts/apps.json`;
the workflow pushes them to the `stats` branch next to the contributions
card, so nothing generated lands on `master`.

An entry in `apps.json`:

| Key | What it is |
|---|---|
| `id` | the project's directory here; it names the generated files |
| `name` | as written on the tile |
| `icon` | the icon on the tile, SVG or PNG |
| `shot` | the pictures for the belt card, side by side when there are several |
| `store` | where the app is published: `play` with the package name, `microsoft` with the product id or `chrome` with the extension id |
| `releases` | `prefix` and, for releases kept in another repository, `repo`: the pair the page gives `initDownloads()` |
| `version`, `published` | what to show when neither of the two above answers |

The version and its day come from the first of those three that has them.
The store goes first because it says what people can install today and on
which day that became true. Three things about the stores:

- Google Play and the Chrome Web Store word the day of an update in the time
  zone they guess for the request, so a run on GitHub can read the day before
  the one a run in Poland reads. The generator takes the moment itself from
  the listing's data: every day on the tiles is a UTC day.
- Google Play answers only for a public listing. An app in a closed test is a
  404 to the generator, so until the test ends its tile shows what the file
  says.
- The Microsoft Store gives the package's version. That is the app's own
  version only when the two are numbered alike: Chatt's packages count builds
  (`1.0.330.0` is 1.0.2), so Chatt does not name that store.

The workflow's own token reads the releases of public repositories only. A
fine-grained token that can read the contents of the private project
repositories, saved here as the secret `APPS_TOKEN`, lets the generator read
theirs as well. Without it, `version` and `published` of an app that is
neither in a readable store nor in a public repository are changed by hand
with each release.

After adding an app or changing a picture, `python scripts/make_shots.py`
cuts the belt pictures into `assets/readme/` (it needs Pillow; the workflow
does not run it), and the readme gets one more tile: a line copied from the
ones under `## Apps`.

The cards are redrawn on the first of each month, when a release is published
in this repository, and when `apps.json`, an icon or a belt picture changes
on `master`. A release anywhere else, a store included, is picked up by the
next of those runs, or at once by running the "Generate profile stats"
workflow by hand.

## Checklist

- [ ] `HUB_TOKEN` in the project repository's secrets;
- [ ] the `site` job in the release workflow, with `PROJECT`, `PREFIX`, `NAME`
      and `SITE` set;
- [ ] tags with the `<project>-v` prefix;
- [ ] file names carrying the version and the platform;
- [ ] a `<project>/` directory with the page, wired to
      `manifest.webmanifest`, `assets/apple-touch-icon.png`,
      `assets/style.css`, `assets/theme.js` and `assets/releases.js`, and one
      `initDownloads()` call per prefix;
- [ ] a project card in `index.html` and `pl/index.html`, and
      `python scripts/make_home_cards.py` for its pictures;
- [ ] `python scripts/make_sitemap.py`, so the new page is in `sitemap.xml`;
- [ ] for a page in two languages: the `hreflang` links and `assets/lang.js`
      in the head of both, and the switch in the header;
- [ ] an entry in `scripts/apps.json`, its belt picture in `assets/readme/`
      and a tile in the readme;
- [ ] after the first release: the page shows the number and downloads the
      files, and the project's older releases are gone from the release list.
