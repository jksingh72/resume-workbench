# Shared screen layout and navigation

Status: proposed presentation detail supporting the agreed three-module structure. This is a screen-design specification, not a software component specification.

## Common page frame

```text
┌ Resume Workbench ─ Administration | Resume Data Setup | Resume Creation ┐
│ Module menu │ Breadcrumbs                                               │
│             │ Screen title · context/status               Primary action│
│             │ Optional search, filters or job-stage tabs                 │
│             │ Main screen content                                       │
│             │ Contextual status / action feedback                        │
└─────────────┴────────────────────────────────────────────────────────────┘
```

Proposed desktop layout: header 64 px; module sidebar 220 px; content padding 24 px; 16 px spacing between related regions. Body text 14–16 px; screen title 26–30 px. Use neutral backgrounds, white content surfaces, dark readable text and a blue primary action. Status must always include text, not color alone. These are reviewable defaults, not a recovered visual design.

List screens use a title/action row, search and filters, table/list and empty-state area. Detail screens use a title/status row, main form or document and a supporting context panel. Editing screens place Save and Cancel consistently at the bottom or in a fixed action area. Avoid multiple equally prominent primary actions.

## Navigation behavior

- Keep the active primary module and secondary menu visibly selected.
- Primary module changes return to that module's most recent screen; first visits use Templates, Source Documents and Job Opportunities respectively.
- Breadcrumbs expose parent lists and selected job context. Every detail view has a clear route back.
- Within a selected job, retain company, title and status above Analysis / Fitment / Generate / Workbench / Versions / Final / Activity navigation.
- Unavailable stages remain visible with a short reason: “Complete job analysis first,” for example. Reviewing prior results remains possible after advancing.
- Changing jobs switches every visible analysis, resume and version to the selected job. Never retain the previous job's document under a new title.
- Preserve list filters and selection when returning from a detail view. Browser Back should behave like the visible back navigation.
- Warn before leaving unsaved edits; offer Save, Discard and Stay. Cancel closes a dialog without applying edits.

## Responsive screen behavior

At wide desktop sizes, show the workbench's three panels simultaneously. At narrower widths, retain the resume as the central view and offer Context and Refinement as labeled drawers or tabs. On phones, use a compact module menu, stacked forms and card-style list rows. All screen functions remain reachable; do not squeeze a full document and three panels into a narrow viewport.

## Universal screen states and validation

| State | Required visible behavior |
|---|---|
| Empty | Explain what is absent and offer the relevant first action |
| Loading / processing | Name the current stage; prevent duplicate submission |
| Success | Confirm what changed and provide the next useful action |
| Error | Plain-language reason, preserved inputs and retry/correct action |
| No search results | Keep search and filters visible; offer Clear filters |
| Unsaved changes | Visible draft/unsaved indicator and navigation guard |
| Unavailable prerequisite | Explain why an action is disabled and link to the missing input |
| Historical version | Show version and date; edits produce a new version |

Required fields have visible labels and inline error text. File selection shows name, format and size before submission. Proposed file policy: PDF, DOCX, TXT and Markdown for source/job files; DOCX and HTML for templates; maximum 20 MB per file. Display those limits at upload controls and reject unsupported/oversized files without losing other inputs. These formats and limits are proposals, not confirmed capabilities. File previews may use clearly labeled sample text when the mockup cannot interpret a file.

Destructive actions name the affected item. Archiving/deactivation is preferred to removing referenced content. Final-version replacement and publishing require a clear confirmation. Routine saves do not need an extra confirmation.

## Accessibility and readable content

All controls have visible labels, keyboard access and visible focus. Dialog focus stays inside the dialog and returns to the trigger when closed. Errors are associated with the affected field; success and processing updates are perceivable without relying on color. Comparison uses labels such as Added and Removed as well as highlighting. Resume zoom does not alter stored content. Long names wrap or expose their full value.

## Shared acceptance criteria

1. Each inventory screen has the correct module, title, context and a working return path.
2. Search/filter empty states and recoverable errors do not discard work.
3. A user can complete the core journey using keyboard controls and can read active status without interpreting color.
4. At narrow widths the same actions remain reachable, and document viewing does not obscure Save or Cancel.
5. Every simulated AI result, score, file preview or export is labeled as a demonstration wherever confusion is possible.
6. Proposed optional screens are distinguishable in design review; their absence does not block the core journey.
