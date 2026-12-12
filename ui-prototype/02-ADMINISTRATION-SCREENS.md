# Administration — Screen specifications

Administration configures templates, AI instructions and stage folders. Professional source documents belong in Resume Data Setup. E/R/P meanings and universal criteria are defined in the master index and shared layout document.

## A01 — Resume Templates

**Requirement status:** E upload and multiple templates; R activation; P list details

**Purpose and entry:** Enter from Administration → Resume Templates. Locate a format for later resume generation.

**Layout:** Title and Upload Template at top; search/status filter above a template table; selected-template preview on the right.

**Visible fields and controls:** Name, format, current version, Active/Inactive, Default badge, last updated; search by name; Active/Inactive/All filter; Upload, Open, Preview, Set Default, Activate/Deactivate.

**Interactions and navigation:** Upload opens A02 blank. Open edits the selected template in A02; Preview opens A03. Setting a default removes the previous default designation. Referenced templates can be deactivated while remaining visible in historical resume details.

**Validation and alternate states:** Empty list offers Upload Template. Inactive templates cannot be default. Deactivating the default requires selecting another default or confirming that no default will remain.

**Illustrative content:** Executive Leadership — DOCX — v2 — Active — Default; Technical Leadership — HTML — v1 — Active; Classic Resume — DOCX — v1 — Inactive.

**Acceptance criteria:**

1. Search and status filters combine correctly.
2. An uploaded active template appears in generation choices.
3. Deactivation does not change existing resume previews.

## A02 — Template Details and Upload

**Requirement status:** E upload; P metadata, mapping and template versions

**Purpose and entry:** Open from A01; create or revise a presentation format.

**Layout:** Back link and template name/version; left metadata and file area; right section mapping; Save New Version and Cancel below.

**Visible fields and controls:** Required name and template file on creation; description; active state; detected/proposed placeholders; mapping rows for Name, Contact, Summary, Skills, Experience, Education and Certifications; default option; revision note.

**Interactions and navigation:** Choose/replace file, review mapping, save and return to A01. Editing a saved template creates a new numbered version. Preview goes to A03 with unsaved edits clearly indicated.

**Validation and alternate states:** Require name and file. Flag duplicate template name with option to open existing record. Flag unmapped required sections; optional missing sections can be excluded. Unsupported files retain entered metadata.

**Illustrative content:** Executive Leadership v2; {{summary}} → Professional Summary; {{experience}} → Experience; {{certifications}} → Certifications, optional.

**Acceptance criteria:**

1. Save identifies the exact template/version created.
2. Cancel leaves the previous version untouched.
3. Required mapping gaps are explained before a template becomes selectable.

## A03 — Template Preview and Test

**Requirement status:** P

**Purpose and entry:** Open Preview from A01 or A02 to inspect format with sample content.

**Layout:** Template/version header, document preview in center, section outline and test settings alongside.

**Visible fields and controls:** Sample profile selector; Run Sample Test; zoom; page navigation; mapped/unmapped section list; warning summary; Back to Template.

**Interactions and navigation:** Run Sample Test refreshes a labeled illustrative preview. Clicking a section scrolls to it. Back returns to the template without changing its saved content.

**Validation and alternate states:** Before running, show a placeholder. On failed test show Retry. Missing mappings show explicit warnings. Do not represent sample pagination as guaranteed production rendering.

**Illustrative content:** Executive Leadership v2 with Alex Morgan sample profile; two illustrative pages; warning: Certifications omitted because sample has none.

**Acceptance criteria:**

1. Preview names the tested version and sample profile.
2. Testing does not activate or save a template.
3. Warnings identify the affected sections.

## A04 — AI Instructions Library

**Requirement status:** E multiple prompts; P stage categorization/defaults

**Purpose and entry:** Enter Administration → AI Instructions. Find instructions used by each processing stage.

**Layout:** Title and New Instruction; stage/status filters; table with concise prompt description.

**Visible fields and controls:** Name, stage, version, Active/Inactive, Default for Stage, updated date; search; New, Open, Duplicate, Test, Activate/Deactivate, Set Stage Default.

**Interactions and navigation:** New/Open/Duplicate lead to A05; duplicate starts an unsaved copy with a new name. Test opens A06. Multiple active instructions can exist for one stage; one may be the default.

**Validation and alternate states:** No default is allowed but prompts must then be selected explicitly at execution. In-use versions remain available in history after deactivation.

**Illustrative content:** Master Experience Compilation v3; Job Analysis v1; Job Fitment v2; Executive Resume Generation v2; Resume Refinement v1.

**Acceptance criteria:**

1. Filtering by stage shows only relevant instructions.
2. Changing a default does not alter completed results.
3. Multiple generation instructions remain selectable.

## A05 — AI Instruction Editor

**Requirement status:** E prompt editing; P variables, version controls and output format

**Purpose and entry:** Open from A04 to define what a processing stage should do.

**Layout:** Name/stage header, large instruction text area, available-input reference panel, footer with Test and Save as New Version.

**Visible fields and controls:** Required name, stage and instruction text; stages: compilation, enrichment, job analysis, fitment, generation, refinement, quality validation; expected output Markdown/JSON/plain text; revision note; Active and Default settings.

**Interactions and navigation:** Insert a listed input reference into the instructions. Test opens A06. Saving a revision retains previous versions. Display version history within the screen; selecting history is read-only until Copy to New Version.

**Validation and alternate states:** Require nonblank instructions. Warn about input references unavailable for the chosen stage. Changing stage requires reviewing references and any default designation.

**Illustrative content:** “Consolidate supplied career documents. Preserve employers, dates and achievements. Flag conflicting facts. Do not invent experience.” Inputs: selected source documents, current master experience when enriching.

**Acceptance criteria:**

1. A saved instruction is available only in its matching stage selector.
2. Earlier instruction text remains inspectable.
3. Unknown input references are surfaced before saving.

## A06 — Test AI Instruction

**Requirement status:** P

**Purpose and entry:** Open from A04/A05 to inspect an illustrative result without affecting business records.

**Layout:** Instruction identity and Demo label at top; inputs on left; result and observations on right.

**Visible fields and controls:** Sample input selection appropriate to stage; instruction preview; Run Test; processing status; output preview; warnings; Back to Editor.

**Interactions and navigation:** Run produces an illustrative result; retry after an error retains selected inputs. Returning to A05 preserves any unsaved instruction text.

**Validation and alternate states:** Require appropriate sample inputs. A test cannot publish master data, create a resume version or finalize a job. Show explicit failure and retry states.

**Illustrative content:** Compilation test with Career History and Project Portfolio: sample result flags conflicting project end dates.

**Acceptance criteria:**

1. Test output is clearly labeled as a demo.
2. The tested instruction version or unsaved state is visible.
3. No business record changes as a consequence of testing.

## A07 — Folder Configuration

**Requirement status:** E stage folder names; P exact stages and path validation

**Purpose and entry:** Enter Administration → Configuration. Name the logical folders used for stages.

**Layout:** Explanatory text above a table of stage/folder mappings; sample hierarchy preview below; Save and Reset Edits.

**Visible fields and controls:** Stage, editable folder name, optional proposed storage-location display, description; rows for Source Documents, Master Drafts, Published Master Experience, Job Descriptions, Analyses and Fitment, Resume Drafts, Final Resumes, Archive.

**Interactions and navigation:** Editing a folder name updates the hierarchy preview. Save records the configuration and shows confirmation. Reset Edits restores the last saved values.

**Validation and alternate states:** Require nonblank distinct names; reject path separators in logical names. Show “Folder naming preview—no files moved” in the mockup. Physical folder selection is an optional future detail, not an implied working feature.

**Illustrative content:** Source Documents → 01-source-documents; Resume Drafts → 06-resume-drafts; Final Resumes → 07-final-resumes.

**Acceptance criteria:**

1. Each stage has an editable name and clear purpose.
2. Duplicate or invalid names produce row-level errors.
3. Saving never claims to move actual files in a screen-only mockup.

## A08 — AI Settings and Generation Rules

**Requirement status:** P optional; originally suggested as later priority

**Purpose and entry:** Optional Administration → Advanced Settings. Review stage defaults and general generation rules.

**Layout:** Two labeled tabs: Stage Settings and Generation Rules; Save/Cancel at bottom.

**Visible fields and controls:** Stage Settings: stage, default instruction, illustrative model choice. Generation Rules: default target length, factual-evidence reminder, quality-check preference and fitment scoring explanation/weights.

**Interactions and navigation:** Changing settings affects future runs only. Link default instruction to A05. Show a preview of how fitment weights contribute to the score.

**Validation and alternate states:** Do not request credentials. Label model choices as illustrative. Proposed weights must total 100%. Rule descriptions must not imply facts can be invented.

**Illustrative content:** Fitment weights: core skills 40%, leadership 30%, domain 20%, education 10%; target length 2 pages.

**Acceptance criteria:**

1. Stage defaults are distinguishable from per-job overrides.
2. Historical results retain their original settings.
3. Optional settings can be omitted without blocking the core screens.

## Future-only view — Users and Access (not part of the 28-screen baseline)

**Status:** the user suggested users “at later stages”; no current approval to design an access-control system. Proposed future menu: Administration → Users and Access. A possible screen has a user list (name, email, role, active state), Add User action and a details panel for editing role/status. Empty, invalid-email and duplicate-email states would be needed. Invitations, role definitions and permissions remain undecided. Acceptance for the current scope: this does not appear as an active, apparently working capability in the baseline mockup.
