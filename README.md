# Color Lines

[![Web CI & GitHub Pages Deploy](https://github.com/Basil-AS/color-lines-98/actions/workflows/web-ci.yml/badge.svg)](https://github.com/Basil-AS/color-lines-98/actions/workflows/web-ci.yml)
[![Android CI](https://github.com/Basil-AS/color-lines-98/actions/workflows/android-ci.yml/badge.svg)](https://github.com/Basil-AS/color-lines-98/actions/workflows/android-ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/Basil-AS/color-lines-98?label=Release&color=2563eb)](https://github.com/Basil-AS/color-lines-98/releases/latest)
[![Platforms](https://img.shields.io/badge/Platforms-Web%20(PWA)%20%7C%20Android-10b981)](#get-color-lines)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[Русская версия](README.ru.md)

**Color Lines** (also known as Lines 98) is a modern port of the classic puzzle: a web version that runs in any browser
and a native Android app, sharing one rule set.

## Get Color Lines

<p align="center">
  <a href="https://basil-as.github.io/color-lines-98/">
    <img src="docs/badges/play-on-web.svg" alt="Play in Browser — Web App (PWA)" height="58">
  </a>
  &nbsp;
  <a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22io.github.basil_as.basillines%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2FBasil-AS%2Fcolor-lines-98%22%2C%22author%22%3A%22Basil-AS%22%2C%22name%22%3A%22Color%20Lines%22%2C%22additionalSettings%22%3A%22%7B%5C%22includePrereleases%5C%22%3Afalse%2C%5C%22fallbackToOlderReleases%5C%22%3Atrue%2C%5C%22apkFilterRegEx%5C%22%3A%5C%22%5EColorLines-%5B0-9%5D%2B%5C%5C%5C%5C.%5B0-9%5D%2B%5C%5C%5C%5C.%5B0-9%5D%2B%5C%5C%5C%5C.apk%24%5C%22%2C%5C%22appName%5C%22%3A%5C%22Color%20Lines%5C%22%2C%5C%22appAuthor%5C%22%3A%5C%22Basil-AS%5C%22%7D%22%7D">
    <img src="docs/badges/get-it-on-obtainium.svg" alt="Get it on Obtainium" height="58">
  </a>
  &nbsp;
  <a href="https://github.com/Basil-AS/color-lines-98/releases/latest">
    <img src="docs/badges/get-it-on-github.svg" alt="Get it on GitHub" height="58">
  </a>
</p>

- **Play in the browser:** <https://basil-as.github.io/color-lines-98/> (installable as an app, works offline)
- **Android via [Obtainium](https://github.com/ImranR98/Obtainium) (recommended for automatic updates):** tap **Get it on Obtainium** above on your phone, paste `https://github.com/Basil-AS/color-lines-98` in Obtainium → *Add App*, or import [`obtainium.json`](obtainium.json). The configuration pre-selects the versioned signed APK (`^ColorLines-[0-9]+\.[0-9]+\.[0-9]+\.apk$`).
- **Android direct APK (GitHub Releases):** `ColorLines-<version>.apk` on the [latest release](https://github.com/Basil-AS/color-lines-98/releases/latest)
  (application id `io.github.basil_as.basillines`); direct link to the newest APK: <https://github.com/Basil-AS/color-lines-98/releases/latest/download/ColorLines.apk>

## Features

- **Web display scale:** decrease or restore the automatically fitted board (60–100%) and enlarge interface text (100–150%) in Settings → Board; wide screens also have quick board-size buttons. Preferences stay on the device.
- **Adaptive interface:** a full-height board with one compact control panel in landscape, measured controls in portrait, and layouts that respect window size, safe areas and enlarged text. Secondary Android actions are in **Game**; all themes and the complete look studio remain available, including the original DOS and Windows98 artwork.
- **Rules:** 9×9 board, 7 colours, 3 new balls per turn, lines of 5 or more clear (horizontal, vertical, diagonal),
  clearing a line is a free turn, scoring `2L² − 20L + 60`, undo.
- **Spawn preview:** small balls show on the board where the next balls will appear (can be switched off).
- **Modes** (same on the web and Android): *Classic*, *Easy* (5 colours), *Blitz* (3 minutes) and the *Daily challenge*
  (everyone gets the same start each day, on both platforms). Starting a game while another one is in progress warns
  that it will be counted as unfinished; after a finished game *New game* replays the same mode at once (the mode list is
  folded behind *Change mode*) and the result is a button, never a window that covers the board.
- **Goals that adapt:** three daily goals derived from your own recent games (score, longest line, efficiency, beat your
  previous best), with bonus XP and a goal streak, so they stay a fair challenge as you improve.
- **Tutorial:** a short guided game on the real board and rules (pick a ball, move it, the next-balls panel, make a line, the free turn, a blocked path); from Help, New game or Settings. It never touches your saved game, records or statistics.
- **Hint:** marks a ball and where to put it (a clearing move if there is one), three per game.
- **Look studio** (web and Android; 3.1: a fuller-screen Android studio with the preview pinned on top, a checker grid with lines, redrawn ball depth): every theme is a starting point, and on top of it you choose, per theme:
  the **depth** of the balls (flat, soft, glossy), their **colour set** (Classic, Vivid, *Distinct*: colour-blind safe and
  different in greyscale, Soft, or your own), a **ring** around them, **markers** (a shape or a digit per colour), their
  **size**, the **grid** (lines, none, thin, bold, checker, checker with lines, dots) and the **cell shape**. A colour-vision preview
  (greyscale, protanopia, deuteranopia, tritanopia) shows whether balls still tell apart. The **builder** makes a theme
  of your own (surface, page, board, cell and accent colours, seven ball colours, with warnings for colours that look alike).
  A *look code* (`CL3:...`) carries a look to another device, web and Android read each other's codes, and backups keep it.
  The original games keep their artwork.
- **Day / night** (web and Android): in Settings → Themes, *Auto* (follows the device, the default), *Day* or *Night*. *Modern* and
  *Clear* have a real light and dark sheet; the other looks are recoloured from their accent, boards keep their colours.
  Hand-made and original looks (custom, Game Boy, terminal, Lines 98, Color Lines 1992) keep their own colours.
- **Themes in collections** (web and Android), each with its own sound voice, remembered between launches:
  - *Modern*, *Material*, *Neon*, *Synthwave*, *Ocean* and *Paper*: different colours, board and
    instrument (soft sine, bell, marimba, arcade square, saw, glass, wood block);
  - *Game Boy (1989)* (four greens, chip sound) and *Amber terminal* (phosphor orange, teletype beeps), both shape-coded;
  - *High contrast*: white outlines, every colour also has its own shape;
  - *Lines 98 (Windows)*: grey window chrome, the original bevelled board, red LED digits, the original sprites and sounds;
  - *98 Modern*: the glossy Lines 98 balls (and its sounds) on a clean, current interface;
  - *Color Lines 1992 (DOS)*: **the original screen from `lines.lib`**, drawn with the original sprites: the red king on
    his pillar, the magenta pretender whose pillar grows with your score until it reaches the king's and he takes the crown, LCD scores, `F1`–`F4` buttons and
    keys, the original Help window, a Top Ten table, PC-speaker sounds. See [`docs/ORIGINALS.md`](docs/ORIGINALS.md).
- **A living board:** balls travel along their path and land with a squash, new balls pop in, lines burst into sparks, points float up,
  chains of clearing moves ring higher and shake the board, a nearly full board glows and warns, a ball wiggles now and then,
  taps ripple; sounds and phone vibration follow every event. *Effects: Off / Calm / Full* and *Vibration* in Settings.
- **Mind (cognitive analysis):** every game also records how it was played (decision times, hesitation, undos, hints, blocked
  taps, how tight the board got, the local hour). The *Mind* tab turns it into findings: your best hours and chronotype, fatigue
  over a sitting, the tempo that gives your best games, steadiness, impulsiveness, danger, growth over the years.
- **Years of statistics:** nothing is ever dropped (no game limit; the permanent day ledger keeps careers, seasons, years and
  "on this day" memories). Export/import as JSON (v2, with the play data) or CSV for a spreadsheet.
- **Progress and analysis:** levels with titles, 23 achievements, day streaks, personal records, active play time, the
  full history and an analysis: trend against your previous games, games per day, score
  distribution, best weekdays, efficiency (points per move), record progression and the games left to the next level.
- **Updates (Android):** the app checks the project's newest GitHub release once a day (switch it off in Settings) and updates itself from inside the app: it downloads the APK, checks it against the release's `SHA256SUMS.txt`, checks that it is Color Lines signed with the project key and newer, and only then opens the system installer (Android asks once for the "install unknown apps" permission). Your games stay.
- **English and Russian**, picked automatically from the browser or system language (web: also switchable in Settings;
  Android: Auto / English / Русский inside the game).
- **Everywhere:** responsive layout for phones, tablets and desktops (portrait and landscape), keyboard play and screen
  reader labels on the web, edge-to-edge with system-bar insets on Android, your game resumes after a restart.

> The 1992 look uses the original artwork extracted from the game archive and the Windows look uses artwork and sounds
> from a Lines 98 clone; see the licensing note in [`docs/ORIGINALS.md`](docs/ORIGINALS.md).

## Install as an app (PWA)

| Platform | How |
|---|---|
| Android, Windows, macOS/Linux (Chrome, Edge) | press **Install** in the game (or the browser's install icon) |
| iPhone and iPad (Safari) | Share, then **Add to Home Screen** (the game explains it) |
| macOS (Safari) | File, then **Add to Dock** |

After the first visit the game runs offline.

## Gallery

| Modern dark | Modern light |
|---|---|
| ![Modern dark](public/screenshots/wide-modern.png) | ![Modern light](public/screenshots/wide-light.png) |
| **Lines 98 (Windows)** | **Color Lines 1992 (DOS)** |
| ![Lines 98](public/screenshots/wide-lines98.png) | ![Color Lines 1992](public/screenshots/wide-dos1992.png) |

## Repository layout

```
├── src/                 # Web app (React 19 + TypeScript)
│   ├── engine/          # Game rules (board, path finding, lines, engine)
│   ├── dos/             # The 1992 screen: sprites, scene, Top Ten, canvas renderer
│   ├── insights.ts      # Analysis of the recorded games
│   ├── pwa/             # Install button logic
│   ├── progress.ts      # Levels, achievements, streaks
│   ├── stats.ts         # Game history and records
│   ├── i18n.ts          # English/Russian texts (also the source of the Android strings)
│   └── components/      # Dialogs
├── tests/               # Vitest: rules, storage, i18n, progress, UI (Testing Library)
├── android/
│   ├── core-engine/     # Pure Kotlin rules, progress and save format (no Android dependencies)
│   └── app/             # Jetpack Compose UI; Robolectric UI tests in src/test
├── scripts/             # Agent tooling and gen-android-strings.mjs
└── .github/workflows/   # CI, Pages deploy, Android CI, release
```

## Development

### Web
```bash
npm install
npm test            # Vitest (rules, storage, i18n, progress, sounds, full UI flows)
npm run e2e         # Playwright in a real browser (layout of every look, offline PWA, the 1992 screen)
npm run lint        # oxlint
npm run typecheck   # TypeScript
npm run build       # production build in dist/
npm run dev         # local dev server
```

### Android
```bash
cd android
./gradlew :core-engine:test    # pure Kotlin unit tests
./gradlew testDebugUnitTest    # engine + Compose UI tests on the JVM (Robolectric, no emulator needed)
./gradlew assembleDebug        # debug APK
./gradlew assembleRelease      # release APK (signed with the debug key unless you configure your own)
```

The Android toolchain and compatibility notes are documented in [docs/android-toolchain.md](docs/android-toolchain.md). Device and accessibility coverage is recorded in [docs/v4-validation.md](docs/v4-validation.md).

Android strings are generated from `src/i18n.ts`; after changing texts run
`node --experimental-strip-types scripts/gen-android-strings.mjs` (CI runs it with `--check`).

## Releases

Releases are automatic: when a pull request is merged to `main` and `package.json` and `versionName` in
`android/app/build.gradle.kts` hold a version without a release, the pipeline tests everything and publishes the
signed `ColorLines-X.Y.Z.apk`, `ColorLines-X.Y.Z-web.zip` and `SHA256SUMS.txt`. Every push to `main` deploys the web app
to GitHub Pages.

## Credits

Color Lines (1992) by Gamos: Oleg Demin, Gennady Denisov, Igor Ivkin. A comparison of twelve implementations is in [`docs/COMPARISON.md`](docs/COMPARISON.md) ([по-русски](docs/COMPARISON.ru.md)).

## License

MIT
