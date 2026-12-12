# Resume Workbench — Interactive HTML Prototype

A zero-build, offline-ready, modular HTML/CSS/JS mock prototype implementing all **28 screens** (`A01`–`A08`, `D01`–`D07`, `C01`–`C13`) from the `ui-prototype/` specifications.

## How to Open

- **Option 1 — Direct File Open (Zero Setup):** Double-click `index.html` in your file explorer to open it directly in Chrome, Edge, Firefox, or Safari.
- **Option 2 — Local Static Server:** From the repository root, run:
  ```bash
  npx serve ui-prototype/mock
  ```
  or
  ```bash
  python3 -m http.server 4179 --directory ui-prototype/mock
  ```
  then visit `http://localhost:4179`.

## What's Included

- **Three Primary Modules** in the 64 px top bar (`Administration`, `Resume Data Setup`, `Resume Creation`) with module-memory navigation and a 220 px left sidebar.
- **Complete "Hylifen" Seeded Dataset** persisted in `localStorage` (`SRC-01..03`, `Master v3 Published` + `Master v4 Draft` with Atlas date conflict, 3 templates, 7 stage AI instructions, 8 stage folders, `RUN-03`/`RUN-04`, and 3 jobs: Harbor Finance `HF-204`, Northstar Cloud `NC-101`, Meridian Advisory `MA-310` with versions `V1`–`V4`).
- **Interactive Gates & Non-Destructive Versioning:**
  - `A02`/`D01`/`C02`/`C08`: File type & 20 MB validation, duplicate-name conflict handling, unsaved-changes navigation guard (`Save` / `Discard` / `Stay`).
  - `D05`: Blocking vs. advisory review findings gate before publishing Master Experience.
  - `C03` → `C04` → `C05` → `C06`: Independent Job Analysis (no Master required, no fitment score) → weighted Fitment (`80%` illustrative) → explicit Proceed confirmation → 4-stage Generation.
  - `C07` / `C09` / `C10` / `C11` / `C13`: 3-panel desktop Refinement Workbench (responsive drawers on tablet/mobile), non-destructive version branching (`V2 → V5`), side-by-side synchronized diff with color-independent `Added`/`Removed`/`Modified` labels, Final replacement confirmation, illustrative Export Preview, and immutable Application Tracker submission records.
- **Prototype Review Bar (Bottom):** Jump directly to any of the 28 screens, launch Walkthroughs 1–5, toggle `E`/`R`/`P` provenance badges, show/hide optional screens (`A08`, `C13`), simulate a processing failure on the next `D03`/`C06` run, or reset the seeded demo.
