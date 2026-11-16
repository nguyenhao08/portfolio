---
name: Võ Nguyên Hào, Portfolio & CV
description: A kiln log of named clients, integrations and counts, set in cobalt on porcelain.
colors:
  cobalt: "#2b45b2"
  cobalt-deep: "#20348a"
  cobalt-wash: "#d8dcef"
  on-cobalt: "#ffffff"
  ink: "#1b2040"
  ink-2: "#33395a"
  muted: "#525870"
  ground: "#e4e3de"
  sheet: "#efeeea"
  sheet-2: "#f7f6f3"
  paper: "#ffffff"
  rule: "rgba(43, 69, 178, 0.28)"
  rule-strong: "rgba(43, 69, 178, 0.6)"
  backdrop: "rgba(27, 32, 64, 0.55)"
  danger: "#9f2a1c"
typography:
  display:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(3rem, 6.4vw, 5.75rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 66"
  headline:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(2rem, 3.6vw, 3rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 66"
  figure:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(2rem, 2.9vw, 2.75rem)"
    fontWeight: 800
    lineHeight: 0.95
    fontVariation: "'wdth' 76"
  title:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
    fontVariation: "'wdth' 76"
  body-lead:
    fontFamily: "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.65
  body:
    fontFamily: "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "'tnum'"
  body-small:
    fontFamily: "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.01em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    letterSpacing: "0"
rounded:
  none: "0px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
  "8": "80px"
  gutter: "16px"
  gutter-wide: "28px"
  rail: "248px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.on-cobalt}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "10px 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-deep}"
    textColor: "{colors.on-cobalt}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.cobalt}"
    rounded: "{rounded.none}"
    padding: "10px 18px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.cobalt-wash}"
    textColor: "{colors.cobalt}"
  button-small:
    rounded: "{rounded.none}"
    padding: "6px 12px"
    height: "36px"
  tag:
    backgroundColor: "{colors.sheet-2}"
    textColor: "{colors.cobalt}"
    typography: "{typography.mono}"
    rounded: "{rounded.none}"
    padding: "1px 7px"
  project-cell:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 12px 16px"
    height: "132px"
  project-cell-hover:
    backgroundColor: "{colors.cobalt-wash}"
  project-cell-selected:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.on-cobalt}"
  input:
    backgroundColor: "{colors.sheet-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "9px 12px"
    height: "42px"
  panel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.none}"
    padding: "24px"
---

# Design System: Võ Nguyên Hào, Portfolio & CV

## Overview

**Creative North Star: "The Kiln Shelf"**

The system reads like a fired-ware shelf log: a porcelain ground, slightly lighter sheet panels laid on it, and one cobalt glaze that carries everything with a voice: display type, figures, hairline rules and actions. Text is blue-black. Nothing is lifted, rounded or glowing; structure comes from flat tonal panels divided by thin cobalt rules, the way a ledger is ruled. It refuses the hero-plus-card-grid personal site; the evidence (named clients, integrations, counts) is set as a measured working record.

Density is moderate and document-like. A condensed heavy display face gives the headings their stamped, labelled-ware character; a Vietnamese-native text face carries all reading copy; a monospace appears only where the content is itself a code, a period or a system name. The same tokens run the portfolio, the A4 CV and the admin editor, which is the same world at working-tool register.

The world is light only. The reader is a recruiter at a desk or on a phone in daylight, so there is no dark theme and no theme toggle; pages declare `color-scheme: light` and a porcelain `theme-color`.

**Key Characteristics:**
- Porcelain ground, lighter sheets, white paper for documents.
- One cobalt glaze; everything else is ink or muted ink.
- Hairline cobalt rules instead of shadows or borders-as-decoration.
- Square corners everywhere (0px).
- Condensed Archivo display, Be Vietnam Pro text, JetBrains Mono for codes only.
- Ledger grids and log rows rather than cards.

## Colors

A near-monochrome porcelain palette with a single cobalt accent and blue-black ink.

### Primary
- **Cobalt Glaze** (cobalt): the only accent. Display headings, readout figures, record client names, section rules, links, filled buttons, the selected project cell, focus outlines, text selection and the caret.
- **Deep Cobalt** (cobalt-deep): hover and pressed state of filled cobalt surfaces only.
- **Cobalt Wash** (cobalt-wash): soft hover fill for outlined buttons, project cells and tabs; the admin draft notice background.
- **On Cobalt** (on-cobalt): text and icons on filled cobalt.

### Neutral
- **Blue-Black Ink** (ink): headings that are not cobalt, values in definition lists, navigation links, the preview banner and toast backgrounds.
- **Body Ink** (ink-2): running copy.
- **Muted Ink** (muted): labels, periods, counts, secondary meta and placeholders.
- **Porcelain Ground** (ground): page background, rail, admin header and action bar.
- **Sheet** (sheet): panels laid on the ground: readout, strip, ledger, credentials, admin panels, dialog.
- **Sheet Two** (sheet-2): the raised layer: the project record, inputs, tags, repeatable admin items.
- **Paper** (paper): document surfaces: the CV sheet and certificate images.
- **Hairline Rule** (rule) and **Strong Rule** (rule-strong): cobalt at 28% and 60%. The light rule divides cells and rows; the strong rule opens a list (top of the log and contact list), outlines inputs and notices, and colors the scrollbar thumb.
- **Backdrop** (backdrop): ink at 55% behind the certificate dialog.

### Tertiary
- **Kiln Red** (danger): error notices, error toasts, error status and the hover state of destructive admin buttons. Never decorative.

### Named Rules
**The One Glaze Rule.** Cobalt is the only hue with a voice. No second accent, no status green, no gradient fill. Red exists only for errors.

**The Tonal Layer Rule.** Depth is ground, then sheet, then sheet-2, then paper, each a step lighter. A new surface picks the next step up instead of a shadow.

## Typography

**Display Font:** Archivo (with Arial Narrow), variable width, self-hosted
**Body Font:** Be Vietnam Pro (with the system UI stack), self-hosted
**Label/Mono Font:** JetBrains Mono (with ui-monospace, Menlo)

**Character:** A condensed, heavy grotesque in cobalt reads like a stamp on fired ware; a warm, Vietnamese-native text face keeps every diacritic intact in reading copy. All three faces ship latin, latin-ext and vietnamese subsets.

### Hierarchy
- **Display** (800, clamp 3 to 5.75rem, 0.95, width 66%): the hero H1 only, which is the person's name, in cobalt.
- **Headline** (800, clamp 2 to 3rem, 0.95, width 66%): section titles, including the projects heading, in cobalt. The name mark in the rail, the CV name and the admin title use the same 66% cut at 800 in uppercase; that is the only uppercase in the system.
- **Figure** (800, clamp 2 to 2.75rem, 0.95, width 76%): readout numbers and the record client name, in cobalt. The CV readout uses 1.5rem.
- **Title** (700, 1.5rem, 1.1, width 76%): the hero slogan under the name (ink, one sentence per line, 1.125rem below 960px), ledger, log, credential and admin group titles; project cell names and admin item titles take the 1.125rem step. Ink or cobalt.
- **Body lead** (400, 1.125rem, 1.65): the intro summary, section leads and record descriptions; drops to 1rem below 960px.
- **Body** (400, 1rem, 1.6): running copy, capped at a 68ch measure. Tabular numerals are on page-wide.
- **Body small** (400 to 600, 0.875rem, 1.5): the working size: navigation links, buttons, notices, definition-row values and meta, admin fields and tabs, readout labels, and the CV's base text (the CV steps down to 0.8125rem for duties, descriptions and contact lines, and 0.75rem for its labels and periods).
- **Label** (600, 0.75rem, 0.01em): field labels, counts, domains, periods in text face. Sentence case, never uppercase, never tracked wide.
- **Mono** (500, 0.75 to 0.8125rem): employment periods, certificate numbers, project system tags, token and path inputs in the admin.

### Named Rules
**The Twelve Floor Rule.** No text below 0.75rem (12px), on screen or in the CV.

**The Ramp Rule.** Text sizes come from the ramp: 0.75, 0.875, 1, 1.125, 1.5rem, the figure, section and hero clamps. Outside it sit only the CV's 0.8125rem detail step, its 1.5rem readout and 3rem name, and the photo-initials fallbacks.

**The Codes-Only Mono Rule.** JetBrains Mono marks content that is literally a code, a date range or a system name. Headings, labels and readout figures never use it; a project cell's mono line is a system tag, not a figure style.

**The Two Widths Rule.** Display width is 66% for the headline voice and 76% for titles and figures. No other stretch values.

## Layout

The portfolio is a two-column shell: a fixed 248px left rail (name mark, section links ruled top and bottom, a current-role record with photo, the CV button) beside a main column capped at 1280px. Main padding is 48px at 960px and up, 32px top and the gutter (16px, 28px from 640px) below. Below 960px the rail becomes a top bar: the name, a small primary "Liên hệ" button, and a sideways-scrolling row of section links whose active item takes a 2px cobalt underline.

The intro reads top down: the name as H1, the slogan, the role line (1.125rem, 700, ink), a muted facts line (company, tenure derived from the experience periods, location), the summary, the actions, and a one-line certificate proof button. From 1280px it sits beside a two-by-two readout ledger (300 to 420px) aligned to the bottom; below 1280px it stacks, and the readout becomes one row of four between 640 and 1279px and two-by-two below that. Sections are separated by 80px. Grids collapse to one column at 720px (ledger, log rows, admin forms) and contact rows at 540px.

The spacing scale is 4, 8, 12, 16, 24, 32, 48, 80px. Gaps inside cells are 8 to 16px; cell padding is 16 to 24px.

The CV is a 980px A4 sheet on paper with a 2px cobalt rule under its head, a readout beside the name, and a main column plus a 15.5rem side column. All CV sizes are in rem; print sets `:root` to 12px on A4 with 12mm margins, so the whole sheet scales from one value. The admin is a 1080px single column with a fixed bottom action bar.

**The Rem Sheet Rule.** Every CV size is in rem so print scales from `:root`. A pixel value in the CV breaks the A4 fit.

## Elevation & Depth

The system is flat. Panels, cells, rails, records and buttons carry no shadow; depth is tonal (ground, sheet, sheet-2, paper) and edges are drawn with hairline cobalt rules. The only shadows belong to things that genuinely float above the page: the certificate dialog and the admin toasts, both a single soft, downward ink shadow. Motion is short and settles rather than bounces, all on one expo-out curve (`cubic-bezier(0.16, 1, 0.3, 1)`): color and background changes in 0.16 to 0.22s; the project marker slides between cells in 320ms; the record eases to its new height in 300ms while its content rises 8px and fades in (260ms, 60ms delay); the certificate dialog fades in over 180ms while a copy of the pressed thumbnail flies to the scan box (460ms), and fades out in 140ms; a copy button's glyph pops in (320ms); the phone top bar slides away on scroll-down and back on scroll-up (240ms).

**The Settle Rule.** Motion only confirms a change the reader caused or explains where something went: one expo-out curve, 140 to 460ms, no bounce, no looping, nothing on load. Under reduced motion all travel (slides, flights, rises, pops, the bar) is skipped or instant, while color and opacity feedback stays.

### Shadow Vocabulary
- **Dialog lift** (`box-shadow: 0 24px 48px -24px rgba(27, 32, 64, 0.45)`): the certificate dialog only.
- **Toast lift** (`box-shadow: 0 12px 24px -12px rgba(27, 32, 64, 0.5)`): admin toasts only.

### Named Rules
**The Flat Shelf Rule.** Nothing on the page casts a shadow. Only an overlay that sits above the page (modal dialog, toast) may.

## Shapes

Every corner is square (0px): buttons, inputs, tags, status markers, panels, dialogs, photos and thumbnails. Edges are 1px hairline cobalt rules; outlined buttons use a 1.5px cobalt border; the CV head and the mobile active nav use a 2px cobalt line. Grids are drawn as shared hairlines (each cell draws its right and bottom rule, the container closes the edges), so adjacent cells read as one ruled sheet rather than separate boxes. List bullets in duty lists are a 10px cobalt hairline dash, not a glyph.

**The Square Ware Rule.** No border-radius anywhere, including pills, avatars and focus rings.

## Components

### Buttons
Square, cobalt and plain.
- **Shape:** square (0px), 1.5px cobalt border, 44px minimum height (36px for the small size), icon optional before the text.
- **Primary:** filled cobalt with white text; hover goes to deep cobalt. One per action group, for the main call (contact, publish).
- **Outline:** transparent with cobalt text and border; hover fills with cobalt wash. Placed on a sheet it takes the sheet as its fill.
- **Icon-only:** 44px square; 36px in admin item tools.
- **Focus:** 2px cobalt outline, 2px offset. **Disabled:** 55% opacity.

### Tags
- **Style:** JetBrains Mono 12px in cobalt on sheet-2, 1px hairline rule, square, 1px by 7px padding. They name systems and scope in the project record and the CV.

### Readout Ledger
A two-by-two grid of measured figures on a sheet, joined by hairline rules. Each cell shows the figure (Figure style, cobalt) above its label (muted, 14px). Figures come only from the data; nothing is invented or rounded up. The CV repeats it at a smaller size beside the name.

### Project Strip and Record Band (signature)
An ARIA tablist of project cells across the full main width (auto-fit columns, 128px minimum), sitting directly on top of the record so the two read as one instrument. A mono cobalt counter ("n / total") beside the section title tracks the selection. Each cell has the client name (Title at 1.125rem), one mono figure or lead system in cobalt, and the domain label at its foot. Hover fills with cobalt wash. Selection is a single solid cobalt marker behind the cells that slides to the chosen cell; the selected cell turns white-on-cobalt over it (before the script runs, the cell fills cobalt itself). Focus is an inset ink outline (white on the selected cell). Arrow keys and pointer both select. The record below is one full-width sheet-2 panel in two columns: client name in cobalt Figure style, domain label and description at body-lead on the left; a hairline-topped systems column with mono tags on the right. On phones the strip scrolls sideways with snap, cells fixed at 152px, with a right-edge fade mask until scrolled to the end; strip and record bleed to the screen edge and the record stacks to one column.

### Certificate Proof
A one-line button under the hero actions: a 40px certificate thumbnail on paper, a label, the certificate title (0.875rem, 600) and muted meta, and a cobalt eye icon. Sheet fill with a hairline rule, cobalt-wash hover; it opens the certificate dialog.

### Ledger Cells
The capabilities grid: two columns of hairline-ruled cells on a sheet, each with a cobalt Title and a body description; all cells are equal, none is singled out. One column below 720px.

### Log Rows
Experience as ruled rows: a strong rule opens the list, each row is a period column (mono, muted; cobalt for the current role) beside the role (Title, ink), the company (14px, 600, cobalt) and a dash-bulleted duty list. The CV uses the same row in rem.

### Definition Rows
Contacts, credential details and the rail record are label-and-value rows divided by hairlines: muted label at left (or above on narrow screens), ink value at right.

In the contact list, email and phone carry a small outline "Chép" (copy) button beside the value. On success it fills cobalt, its glyph swaps to a check and pops in, and a polite live region announces the result; it returns to its label after a moment.
### Navigation
- **Desktop rail:** stacked links in ink at 14px, separated by hairlines; hover turns cobalt; the current section is cobalt at 700 (scroll-spy sets `aria-current`).
- **Phone top bar:** the name, a small primary "Liên hệ" button, and the same links in a horizontal scrolling row with no rules, active item with a 2px cobalt underline. The bar slides away on scroll-down and returns on scroll-up or when it takes focus.
- **Admin tabs:** a ruled index strip of the same character as the project strip: hairline-divided tabs, cobalt-wash hover, solid cobalt when selected.

### Inputs / Fields
- **Style:** sheet-2 fill, 1px strong rule, square, 42px minimum height, 14px ink text, muted placeholder. Labels sit above in 14px 600 ink; hints below in 12px muted.
- **Focus:** 2px cobalt outline flush to the field and a cobalt border.
- **Mono variant:** tokens, repository paths and JSON use JetBrains Mono at 12px.

### Dialog
The certificate viewer is a native `<dialog>` on a sheet with a strong rule, square, over the ink backdrop, carrying the dialog lift. It opens with a short fade and the pressed thumbnail flying to the scan box, and closes with a quicker fade. Head with a cobalt 76% title over a hairline, then the certificate image on paper beside a definition list and actions; stacks below 700px.

### Notices and Status
Notices are sheet panels with a strong rule and an icon; errors switch the rule and icon to kiln red. Admin status markers are square 12px labels on sheet-2 that fill cobalt when ok and turn red on error. The draft preview banner is a sticky ink bar with white text.

## Do's and Don'ts

### Do:
- **Do** keep cobalt as the single voiced color: display type, figures, rules, links, actions, selection.
- **Do** build depth from ground, sheet, sheet-2 and paper, and draw edges with the cobalt hairline rule (28%) or strong rule (60%).
- **Do** set headings in Archivo at width 66% (headline voice) or 76% (titles, figures).
- **Do** keep labels sentence case in the text face at 12px 600.
- **Do** reserve JetBrains Mono for periods, certificate numbers, system tags and technical inputs.
- **Do** animate only on the expo-out curve, only in response to the reader, and keep color and opacity feedback when reduced motion removes travel.
- **Do** keep every CV size in rem so the A4 print scales from `:root`.
- **Do** show only figures that exist in the data; when a project has no number, show its lead system instead.
- **Do** keep the two ISO 27001 facts apart in copy: the company certification project Hào managed, and his personal internal-auditor training certificate.

### Don't:
- **Don't** round any corner (0px everywhere).
- **Don't** put a shadow on a panel, card, cell or button; only the dialog and toasts float.
- **Don't** add a dark theme, a theme toggle, a second accent hue, gradient fills or glows. The only gradient is the phone strip's functional edge-fade mask.
- **Don't** use mono for headings, labels or readout figures, or uppercase anything except the name mark.
- **Don't** set text below 12px.
- **Don't** use em dashes in UI copy.
- **Don't** invent, round up or inflate figures.
- **Don't** replace ruled ledgers and log rows with floating cards.
