# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Recruiters, HR staff and hiring managers filling Pre-Sales, Solution Consultant or business-development roles at B2B technology companies (ERP and enterprise software) in Vietnam. They reach the site from a link in an application, a LinkedIn message or a Zalo chat, often on a phone, and skim it in a minute or two to decide whether Hào goes on the shortlist.

## Product Purpose

A personal portfolio and printable CV that presents Võ Nguyên Hào as a candidate. Success means the recruiter either contacts him (email, phone, LinkedIn) or takes the A4 CV to file in their hiring system or forward to a hiring manager.

## Positioning

A software-engineering graduate working on the business side: BOD Sales Assistant and former BD Executive / Assistant to the Deputy CEO at Arito Solutions, who has scoped and coordinated real enterprise integrations (ERP, bank APIs, SSO SAML 2.0, eKYC, e-Procurement) for eight named clients and led the company's ISO/IEC 27001:2022 certification project as PM. The claim is the combination: technical depth that can stand in front of client C-level and sales leadership.

## Operating Context

- The link is opened cold, mostly on mobile, sometimes on a desktop next to an applicant-tracking system.
- The CV page is printed or saved as an A4 PDF and attached to the candidate's file; it must stand on its own on paper.
- All copy is Vietnamese. Hào edits the content himself through `admin.html` (he is not a developer), so text lengths and the number of projects, roles and metrics change over time.

## Capabilities and Constraints

- Static site on GitHub Pages, no build step; content lives in `cv_data.json` and is rendered by ES modules. Pages: portfolio (`index.html`), A4 CV (`cv.html`), admin editor (`admin.html`).
- Client names in the project list may be shown publicly (confirmed 2026-11-14).
- Open decision: whether an English version is needed.

## Brand Commitments

- Name is spelled "Võ Nguyên Hào" (Nguyên, not Nguyễn).
- Current employer: Arito Solutions. No personal logo or brand assets exist.
- ISO 27001 copy keeps two facts separate: PM of Arito's company certification project, and Hào's personal KNA "Awareness and Internal Auditor" training certificate. Never merge them into one claim.

## Evidence on Hand

- `cv_data.json`: summary, three roles, eight projects with client, domain, description and tags, four metrics, four capability statements, education, English level.
- `assets/img/iso-27001.webp` and `.pdf`: scan of the KNA training certificate (code KAT259070013).
- `assets/img/avatar.jpg`: a crop of a casual full-body photo; low resolution, not a professional headshot.
- Absent, must not be fabricated: testimonials, references, client logos, project screenshots, contract values, salary or availability statements, any metric not in `cv_data.json`.

## Product Principles

1. Let a recruiter decide fast: role, seniority, strongest proof and a way to contact must be clear on the first screen.
2. Evidence over adjectives: named clients, concrete integrations and the certificate do the persuading.
3. The paper CV is a first-class output, not an afterthought.
4. Every layout must survive content Hào edits himself: longer titles, more or fewer projects, missing optional fields.
5. Honest claims only; the ISO distinction above is the standing example.

## Accessibility & Inclusion

WCAG 2.1 AA contrast, keyboard operability, 12px minimum text, and fonts with full Vietnamese diacritic coverage.
