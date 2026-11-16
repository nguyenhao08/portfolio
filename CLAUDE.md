# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal portfolio + printable CV for Võ Nguyên Hào (IT Pre-Sales / BOD Sales Assistant). Pure static site: hand-written HTML/CSS and native ES modules, no build step, no package manager, no tests. Deployed by GitHub Pages (classic Jekyll build from `main`) of `nguyenhao08/portfolio` → `https://nguyenhao08.github.io/portfolio/`. Content and UI copy are Vietnamese. Audience and product truth are in `PRODUCT.md`.

## Running locally

Pages fetch `cv_data.json` and load ES modules, so `file://` does not work. Serve the repo root:

```bash
python3 -m http.server 5180 --bind 127.0.0.1
```

Then open `http://127.0.0.1:5180/` (the preview config in `.claude/launch.json` does the same, name `portfolio`; port 5173 is taken by another app on this machine). Check 1440px and 390px widths and the CV's print preview (headless Chrome `--print-to-pdf` works for page counts; the CV should stay at 2 A4 pages). Headless Chrome cannot render below ~500px wide, so take mobile captures in a real browser viewport. Admin draft preview: `/?preview=1`, `/cv.html?preview=1`.

## Architecture

Pages (all at repo root, relative paths assume that):

- `index.html` — portfolio. `portfolio.html` is only a redirect for old links.
- `cv.html` — A4 CV; print rules in `assets/css/cv.css` scale everything from `:root` font-size, so keep CV sizes in `rem`.
- `admin.html` — editor that commits `cv_data.json` and images via the GitHub Contents API. `noindex`, not linked from public pages.

Data flow:

- `cv_data.json` is the single source of truth. HTML holds only page chrome; every piece of profile content is rendered from JSON by `assets/js/render-portfolio.js` / `render-cv.js`. Exception: `<head>` meta/OG/JSON-LD in `index.html` and `cv.html` repeat the name and title for crawlers, so update them when those change. `profile.headline` is the big portfolio headline; each sentence renders on its own line.
- `assets/js/data.js` `loadCvData()` reads only the published `cv_data.json`. With `?preview` in the URL it instead uses the admin draft from `localStorage['cv_data_draft']` (+ not-yet-uploaded images in `cv_data_draft_assets`, resolved via `assetUrl()`), and shows a banner. Public pages never touch the GitHub token.
- `assets/js/admin.js`: edits auto-save to the draft; "Đăng lên GitHub" uploads pending images first, then PUTs `cv_data.json`, after comparing the remote file with the version the edit started from (`baseSha`/`baseText`) and asking before overwriting. Token is kept only in `sessionStorage['cvAdminToken']`; `localStorage['cvAdminConfig']` holds owner/repo/branch/path. `migrateLegacyStorage()` cleans up keys from the pre-2026-11 admin (`cv_data_live`, token in localStorage).
- `validateCvData()` in `data.js` is the schema check used by the pages and the admin; extend it when adding required fields.
- Edits made through the admin land as commits authored by the repo owner; expect `cv_data.json` on `main` to change outside your session, so pull before editing it.

Portfolio specifics: the H1 is the name; `profile.headline` is the slogan line under it, and the facts line derives tenure from experience periods (`tenureSince()`). The project strip (`#projectStrip`) is an ARIA tablist driving one record panel, with a sliding cobalt marker; each cell's figure comes from the first project tag starting with a digit (`projectFigure()`), otherwise the first tag that is not the domain. Never invent figures there.

Downloadable CV: `assets/cv/vo-nguyen-hao-cv.pdf` is cv.html printed by headless Chrome. `.github/workflows/cv-pdf.yml` rebuilds and commits it on every push that touches the CV's data, markup, CSS, JS, fonts or avatar (admin publishes included), so expect bot commits "chore: rebuild CV PDF" on `main`. Regenerate locally the same way if you change the CV and want the PDF in the same commit.

Motion: authored transitions use WAAPI with `EASE_OUT` and are gated by `reducedMotion()` (both in `ui.js`); under reduced motion skip travel but keep colour/opacity feedback. The preview pane does not fire `scroll` events for script-driven scrolling, so test scroll-driven behaviour by dispatching the event.

Shared code:

- `assets/js/dom.js` — `h()` element builder (text only, never `innerHTML`), `icon()`, `safeUrl()`, `avatarImage()`. Render user data through these; don't add inline `on*` handlers.
- `assets/js/ui.js` — certificate `<dialog>` (with the thumbnail-to-scan flight), scroll-spy, preview banner, load-error notice with retry, motion helpers.
- CSS order: `fonts.css` (self-hosted, latin + latin-ext + vietnamese subsets in `assets/fonts/`) → `tokens.css` → `base.css` (reset, browser surfaces, buttons, tags, dialog) → page CSS. Color pairs were checked for WCAG AA; re-check contrast when changing tokens. Minimum text size is `--fs-xs` (12px).
- `assets/icons.svg` — Lucide icon sprite, used as `<svg class="icon"><use href="assets/icons.svg#name"/></svg>`. Add a `<symbol>` for new icons.

Images live in `assets/img/` (`avatar.jpg`, `iso-27001.webp/.pdf`, project logos in `logos/`). The current avatar is a crop of a full-body photo; a proper headshot would look better.

## Design rules

- Visual world: **Kiln Shelf** (chosen by Hào, 2026-11). Porcelain ground `#e4e3de`, one cobalt ink `#2b45b2`, blue-black text, flat panels with hairline cobalt rules, no radius, no panel shadows, light only (no theme toggle). Type: Archivo condensed (display, `--stretch-display`), Be Vietnam Pro (text), JetBrains Mono only for periods, codes and system tags. Labels are sentence case, not tracked caps. One accent only: no second colour, no rounding, no card grids.
- The design system is recorded in `DESIGN.md` (root) with its sidecar `.impeccable/design.json`, written from the built code; the direction contract lives in the surface brief `.impeccable/surfaces/index-html.md`. Update DESIGN.md (via `/impeccable document`) when the system changes. The old navy/slate design file was removed in 2026-11.
- Design work in this repo uses the Impeccable skill (`.claude/skills/impeccable`, `/impeccable <command>`). Its detector: `.claude/skills/impeccable/scripts/impeccable detect --json <url-or-path>`; the pinned porcelain ground is an accepted `cream-palette` ignore in `.impeccable/config.json`.
- `docs/antislop.md` is a third-party UI quality checklist (rules `R-01`…`R-38`) adopted via `GEMINI.md`; usable as review criteria, its install/mode workflow is for other agents.
- Content claims about ISO 27001 keep two things separate: PM of Arito's company certification project, and Hào's personal KNA internal-auditor training certificate. Don't merge them in copy or button labels.
- No em dashes in UI copy.
- `_config.yml` excludes `docs/`, `PRODUCT.md`, `DESIGN.md`, agent files, `.claude/`, `.impeccable/` and `.github/` from the deployed site; add new non-public files there.

## Git

Commits from this machine use author `Thien Vo <thienvonam.dev@gmail.com>` (set in repo-local git config). The `origin` remote uses an SSH host alias that may not be configured here; check before pushing. Pushing to `main` deploys to production.
