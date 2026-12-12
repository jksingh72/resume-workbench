# Resume Data Setup — Screen specifications

This module maintains reusable professional information. It does not generate job-specific resumes. Publication and enrichment are proposed workflow details; file upload and instruction-driven compilation are explicitly requested.

## D01 — Source Documents

**Requirement status:** E upload; R preview/edit/version/activation

**Purpose and entry:** Enter Resume Data Setup → Source Documents. Select the professional documents available for compilation.

**Layout:** Title and Upload Documents; search/category/status filters; selectable document table; selection summary with Compile Selected.

**Visible fields and controls:** Name, category, version, active state, uploaded date, inclusion checkbox; categories Career History, Achievements, Skills, Projects, Education/Certifications, Other; Upload, Open, Preview, Activate/Deactivate, Compile Selected.

**Interactions and navigation:** Upload opens a dialog with file list, category and optional description per file. Save adds documents. Open goes to D02. Compile Selected opens D03 with the selection retained.

**Validation and alternate states:** Require at least one valid file for upload. Report failures per file without discarding successful selections. Flag same-name uploads and offer a new version or distinct document; do not silently replace.

**Illustrative content:** Career History.docx v2; Project Portfolio.pdf v1; Skills Inventory.md v1; all Active.

**Acceptance criteria:**

1. Multiple files can be selected and individually categorized.
2. Only deliberately selected active documents enter compilation.
3. Deactivation leaves prior generated resumes unchanged.

## D02 — Source Document Details and Editor

**Requirement status:** R

**Purpose and entry:** Open from D01 to inspect, edit or revise one reusable source.

**Layout:** Document name/category/version header; preview/editor centrally; metadata and version history at right.

**Visible fields and controls:** Name, category, description, active state; Preview/Edit tabs; Replace File; text editor where content is editable; revision note; Save New Version; historical versions; Back.

**Interactions and navigation:** Choose a previous version to inspect it. Editing or replacing creates a new version. Noneditable file formats use replacement rather than implying direct editing. Existing versions remain read-only.

**Validation and alternate states:** Reject empty edited text where text content is required. Guard unsaved edits. If preview is unavailable, show file metadata and a labeled sample preview or unavailable state.

**Illustrative content:** Career History v2; role: Enterprise Architecture Director, Northstar Systems, 2020–2025.

**Acceptance criteria:**

1. The current and historical versions are clearly distinguished.
2. Saving an edit creates a new version.
3. Preview limitations are disclosed within the screen.

## D03 — Compile and Enrich Master Experience

**Requirement status:** E compile using instructions; P initial/incremental/full modes

**Purpose and entry:** Enter Compile / Enrich or Compile Selected from D01. Define a compilation run.

**Layout:** Three-step visual sequence on one page: Choose Inputs → Choose Instructions → Review; run/progress area below.

**Visible fields and controls:** Mode: Initial Compilation, Incremental Enrichment, Full Recompilation; selected source/version list; current master version when relevant; instruction/version selector; additional information; Run Compilation; cancel running demo; resulting draft link.

**Interactions and navigation:** Initial mode creates a first draft. Enrichment starts from a selected master and new inputs. Full recompilation uses the explicitly selected complete source set. Review inputs before Run; success opens D04 with a draft.

**Validation and alternate states:** Require selected active sources and a compilation instruction; enrichment may instead accept nonblank new text with an existing master. Disable modes requiring a missing master. Failure retains selections and offers Retry. Cancellation creates no completed draft.

**Illustrative content:** Initial Compilation from SRC-01 v2, SRC-02 v1 and SRC-03 v1 using Master Experience Compilation v3.

**Acceptance criteria:**

1. The selected mode and exact input versions are visible before running.
2. The result is a draft, not automatically published.
3. Duplicate Run clicks cannot create duplicate results.

## D04 — Master Experience Workspace

**Requirement status:** E master compilation; P structured editor and findings

**Purpose and entry:** Enter Master Experience or open the result of D03/D06. Review comprehensive professional content.

**Layout:** Master version/status header; left section outline; central content; right source references and review findings.

**Visible fields and controls:** Summary, Career History, Projects, Achievements, Skills, Education and Certifications; Edit Section; source links; finding filters; Save Draft; Review & Publish; Enrich.

**Interactions and navigation:** Select a section to view/edit. Select a source reference to open D02. Save keeps a draft. Review & Publish opens D05. Enrich opens D03 with current version selected. Editing a published version starts a new draft.

**Validation and alternate states:** No resume page-length restriction. Missing information appears as a review issue, not invented content. Unsaved changes are protected. A historical published version is read-only.

**Illustrative content:** Master v4 Draft: 3 source documents, 6 projects, 2 findings; Atlas project end date is Dec 2023 in career history and Mar 2024 in portfolio.

**Acceptance criteria:**

1. Each professional assertion can show its source or user-provided origin.
2. Draft changes do not alter the published version used by other jobs.
3. Long master content remains navigable without a resume-length limit.

## D05 — Review and Publish Master Experience

**Requirement status:** P

**Purpose and entry:** Open Review & Publish from D04. Resolve or acknowledge findings before making a version available for resumes.

**Layout:** Review summary above a findings list; selected finding and conflicting evidence side by side; publishing action at bottom.

**Visible fields and controls:** Finding type: duplicate, conflicting date, missing detail, unsupported claim, incomplete project; severity; related records; resolution text; Resolve, Defer with Reason, Return to Draft, Approve & Publish.

**Interactions and navigation:** Resolve records a correction or removes an unsupported claim. Proposed blocking issues require resolution; advisory issues may be deferred with a reason. Publish confirmation names the draft and explains future availability; success links to D06 and Resume Creation.

**Validation and alternate states:** Proposed rule: conflicting facts and unsupported claims block publication; missing optional detail is advisory. Acknowledge/defer does not convert an unsupported claim into a fact. Nothing publishes on merely opening the screen.

**Illustrative content:** Resolve Atlas date to Mar 2024 with supporting source; defer missing optional project budget as “not documented.”

**Acceptance criteria:**

1. Unresolved blocking findings prevent publication and explain why.
2. Publishing creates a visible published version while keeping prior published versions.
3. Only explicit approval publishes the draft.

## D06 — Master Experience Version History

**Requirement status:** P; supports retained source isolation

**Purpose and entry:** Enter Version History under Resume Data Setup. Inspect drafts and published master versions.

**Layout:** Chronological list on left; selected-version summary, source list and change notes on right.

**Visible fields and controls:** Version, Draft/Published, date, mode, source count, instruction/version, change summary; Open, Use as Basis for New Draft; Latest Published badge.

**Interactions and navigation:** Open leads to D04. Use as Basis begins a separate draft and preserves the chosen published version. Selecting history does not change the latest published default.

**Validation and alternate states:** Empty state links to D03. Do not offer destructive deletion of versions referenced by resumes. Differentiate “selected for inspection” from “published/current.”

**Illustrative content:** Master v3 Published; v4 Draft with Atlas correction pending.

**Acceptance criteria:**

1. Prior published versions remain inspectable.
2. Starting a draft from v3 does not overwrite v3 or v4.
3. Generation can identify the exact published version chosen.

## D07 — Data Processing History

**Requirement status:** P

**Purpose and entry:** Enter Processing History to review compilation/enrichment outcomes.

**Layout:** Status/date/stage filters above run list; selected run opens a detail panel.

**Visible fields and controls:** Run label, stage, start time, duration, Running/Completed/Failed/Cancelled, inputs, instruction version, output link, error text; Open Result, Retry Failed Run; optional illustrative usage/cost detail.

**Interactions and navigation:** Open Result navigates to D04. Retry opens D03 populated with the previous choices for review; it does not immediately run. Running item exposes progress and cancel.

**Validation and alternate states:** No output link for failed/cancelled runs. Missing optional usage/cost is “Not available,” never zero by assumption. No raw credentials or technical stack traces in the screen.

**Illustrative content:** RUN-04: Full Recompilation, Failed, “One document could not be read”; RUN-03: Completed → Master v3.

**Acceptance criteria:**

1. Failure explains the affected input and recovery action.
2. History distinguishes retries from original attempts.
3. Inspection of history changes no master content.

