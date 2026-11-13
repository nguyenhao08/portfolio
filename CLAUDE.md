# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal portfolio + printable CV for Võ Nguyên Hào (IT Pre-Sales / BOD Sales Assistant). Pure static site: hand-written HTML/CSS and native ES modules, no build step, no package manager, no tests. Deployed by GitHub Pages (classic Jekyll build from `main`) of `nguyenhao08/portfolio` → `https://nguyenhao08.github.io/portfolio/`. Content and UI copy are Vietnamese.

## Running locally

Pages fetch `cv_data.json` and load ES modules, so `file://` does not work. Serve the repo root:

```bash
python3 -m http.server 5180 --bind 127.0.0.1
```

Then open `http://127.0.0.1:5180/` (the preview config in `.claude/launch.json` does the same, name `portfolio`; port 5173 is taken by another app on this machine). Check both themes, 375px width, and the CV's print preview. Admin draft preview: `/?preview=1`, `/cv.html?preview=1`.

## Architecture

Pages (all at repo root, relative paths assume that):

- `index.html` — portfolio. `portfolio.html` is only a redirect for old links.
- `cv.html` — A4 CV, always light (`data-theme="light"` hard-coded); print rules in `assets/css/cv.css` scale everything from `:root` font-size, so keep CV sizes in `rem`.
- `admin.html` — editor that commits `cv_data.json` and images via the GitHub Contents API. `noindex`, not linked from public pages.

Data flow:

- `cv_data.json` is the single source of truth. HTML holds only page chrome; every piece of profile content is rendered from JSON by `assets/js/render-portfolio.js` / `render-cv.js`. Exception: `<head>` meta/OG/JSON-LD in `index.html` and `cv.html` repeat the name and title for crawlers, so update them when those change.
- `assets/js/data.js` `loadCvData()` reads only the published `cv_data.json`. With `?preview` in the URL it instead uses the admin draft from `localStorage['cv_data_draft']` (+ not-yet-uploaded images in `cv_data_draft_assets`, resolved via `assetUrl()`), and shows a banner. Public pages never touch the GitHub token.
- `assets/js/admin.js`: edits auto-save to the draft; "Đăng lên GitHub" uploads pending images first, then PUTs `cv_data.json`, after comparing the remote file with the version the edit started from (`baseSha`/`baseText`) and asking before overwriting. Token is kept only in `sessionStorage['cvAdminToken']`; `localStorage['cvAdminConfig']` holds owner/repo/branch/path. `migrateLegacyStorage()` cleans up keys from the pre-2026-11 admin (`cv_data_live`, token in localStorage).
- `validateCvData()` in `data.js` is the schema check used by the pages and the admin; extend it when adding required fields.
- Edits made through the admin land as commits authored by the repo owner; expect `cv_data.json` on `main` to change outside your session, so pull before editing it.

Shared code:

- `assets/js/dom.js` — `h()` element builder (text only, never `innerHTML`), `icon()`, `safeUrl()`, `avatarImage()`. Render user data through these; don't add inline `on*` handlers.
- `assets/js/ui.js` — theme toggle (key `vnh_theme_preference`, also read by the inline pre-paint script in each page `<head>`), certificate `<dialog>`, scroll-spy, preview banner.
- `assets/css/tokens.css` (colors for dark default + `[data-theme="light"]`, type scale, spacing) → `base.css` (reset, buttons, chips, dialog) → page CSS. Color pairs were checked for WCAG AA; re-check contrast when changing tokens. Minimum text size is `--fs-xs` (12px).
- `assets/icons.svg` — Lucide icon sprite, used as `<svg class="icon"><use href="assets/icons.svg#name"/></svg>`. Add a `<symbol>` here for new icons; skill-card icons must be listed in `SKILL_ICONS` (dom.js) so the admin offers them.

Images live in `assets/img/` (`avatar.jpg`, `iso-27001.webp/.pdf`, project logos in `logos/`). The current avatar is a crop of a full-body photo; a proper headshot would look better.

## Design rules

- `docs/DESIGN.md` is the agreed visual direction: corporate/restrained, Plus Jakarta Sans + JetBrains Mono only, navy/slate surfaces, steel-blue accent, emerald reserved for ISO/verified states. It bans glow blobs, grid backgrounds, em dashes in UI copy, AI buzzwords, fake/inflated stats and pill badges above the H1.
- `docs/antislop.md` is a third-party UI quality checklist (rules `R-01`…`R-38`) the project adopted via `GEMINI.md`. Use its rules as review criteria; its install-wizard and "ask which mode" workflow are written for other agents and do not need to be followed.
- Content claims about ISO 27001 keep two things separate: PM of Arito's company certification project, and Hào's personal KNA internal-auditor training certificate. Don't merge them in copy.
- `_config.yml` excludes `docs/`, agent files and `.claude/` from the deployed site; add new non-public files there.

## Git

Commits from this machine use author `Thien Vo <thienvonam.dev@gmail.com>` (set in repo-local git config). The `origin` remote uses an SSH host alias that may not be configured here; check before pushing. Pushing to `main` deploys to production.
