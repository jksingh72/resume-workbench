# Resume Creation — Screen specifications

The agreed order is select a job → analyze its description → assess fitment → confirm → generate in the chosen format → refine versions → select one for use. The workbench remains within this module.

## C01 — Job Opportunities

**Requirement status:** E

**Purpose and entry:** Resume Creation landing screen. Find and select a job-specific workspace.

**Layout:** Title and Add Job; company/title search and status filter; jobs table; selected opportunity summary with next action.

**Visible fields and controls:** Company, position, location, fitment, status, version count, updated date; Add Job; Open; status filter New, Ready for Analysis, Analysis Completed, Fitment Completed, Resume Refinement, Finalized, On Hold, Rejected.

**Interactions and navigation:** Selecting a row updates summary; Open enters the most relevant completed/current stage. Add Job opens C02. Search and filters combine. Unassessed fitment displays “Not assessed,” not 0%.

**Validation and alternate states:** Empty state offers Add Job; no-results state clears filters. No resume creation directly from selecting a row; the confirmation step remains required.

**Illustrative content:** Harbor Finance — Director, AI Architecture — Fitment Completed — 80% demo — 0 versions; Northstar Cloud — Principal Architect — Ready for Analysis; Meridian Advisory — Technology Director — Finalized — 4 versions.

**Acceptance criteria:**

1. Each job opens its own description, analyses and versions.
2. Unassessed jobs do not appear to have a failing score.
3. The next action reflects the selected job’s actual stage.

## C02 — Add and Edit Job Opportunity

**Requirement status:** E job-specific description; P form fields

**Purpose and entry:** Add Job from C01 or Edit Job from its workspace. Capture a description and identifying information.

**Layout:** Company/title/location fields at top; Upload or Paste description area centrally; optional details below; Save Draft and Save & Analyze.

**Visible fields and controls:** Required company and job title; location; job reference; posting URL; description input method Upload File/Paste Text; recruiter/contact; personal notes; description preview.

**Interactions and navigation:** Save Draft returns to C01. Save & Analyze requires a description then opens C03 and runs analysis. Editing an analyzed description flags prior analysis and fitment as out of date without removing old resumes.

**Validation and alternate states:** Draft may omit the description but requires company/title. Analyze requires nonblank pasted text or accepted file. URL is optional but must be valid if provided. Switching input method warns before discarding entered content.

**Illustrative content:** Harbor Finance; Director, AI Architecture; New York / Hybrid; HF-204; job text about enterprise AI strategy, architecture governance, leadership and regulated-sector experience.

**Acceptance criteria:**

1. Save Draft and Save & Analyze have visibly distinct effects.
2. Missing description prevents analysis with an inline explanation.
3. Changed descriptions mark dependent results as outdated.

## C03 — Job Description Analysis

**Requirement status:** E; P output organization

**Purpose and entry:** Open selected job → Job Analysis, or arrive from Save & Analyze. Understand employer requirements independently of candidate data.

**Layout:** Job identity and stage navigation; original description at left; structured analysis at right; instruction/run controls above results.

**Visible fields and controls:** Analysis instruction/version; Analyze/Rerun; role summary; required skills; preferred skills; responsibilities; leadership scope; domain; qualifications; keywords; source excerpts; Continue to Fitment.

**Interactions and navigation:** Analyze shows progress then categorized requirements. Expand a requirement to show the description excerpt. Continue opens C04. Rerun preserves visibility of previous results and marks dependent fitment as outdated.

**Validation and alternate states:** Require a description and matching instruction. No master profile is required. Missing or ambiguous requirements are marked “Not specified” or “Needs review.” Failure preserves the description.

**Illustrative content:** REQ-01 enterprise AI strategy; REQ-02 architecture governance; REQ-03 leadership; REQ-04 regulated financial-services experience; REQ-05 cloud architecture.

**Acceptance criteria:**

1. Analysis can run without master experience.
2. Results distinguish required and preferred qualifications.
3. No candidate fitment score appears as an output of job analysis.

## C04 — Job Fitment and Decision

**Requirement status:** E fitment and confirmation to proceed; P scoring and decision options

**Purpose and entry:** Open selected job → Job Fitment after analysis. Compare requirements with reusable professional experience.

**Layout:** Summary score and limitations at top; requirement/evidence matrix centrally; strengths, gaps and recommendations alongside; decision actions below.

**Visible fields and controls:** Published master version; fitment instruction/version; Run/Rerun Fitment; requirement, weight, evidence reference, Supported/Partial/Unsupported, explanation; additional information; Proceed to Resume, Hold, Reject.

**Interactions and navigation:** Run compares selected master and job analysis. Evidence links open relevant master section. Added facts are identified as user-provided and require rerun. Proceed opens a confirmation naming job and input versions, then C05. Hold/Reject return to C01 with decision visible.

**Validation and alternate states:** Require completed current analysis, selected published master under the proposed publication flow, and fitment instruction. Outdated results require rerun before Proceed. A low score does not prohibit proceeding. Additional facts do not silently change master data.

**Illustrative content:** Illustrative score 80%: REQ-01 weight 30 supported; REQ-02 25 supported; REQ-03 25 supported; REQ-04 20 unsupported. Supported=1, Partial=0.5, Unsupported=0; weighted sum=80/100. Finance experience is a gap, not an inferred qualification.

**Acceptance criteria:**

1. Every score contribution has an evidence/explanation row.
2. Proceed requires deliberate user confirmation.
3. Holding or rejecting never generates a resume.
4. Score is labeled illustrative alignment, not a hiring prediction.

## C05 — Resume Generation Configuration

**Requirement status:** E selected format and confirmed creation; P version/options

**Purpose and entry:** Enter after confirmed Proceed in C04 or Generate from an eligible job workspace.

**Layout:** Job header; generation form left; input summary and template preview right; Generate Resume action below.

**Visible fields and controls:** Active template/version; published master version; generation instruction/version; target length 2/3/4 pages/Automatic; additional instructions; Use Fitment Recommendations; Validate Against Source Experience; input version summary.

**Interactions and navigation:** Default selections are visible and overridable. Preview template opens A03 and returns with choices preserved. Generate starts C06. A change of master version relative to the fitment report requires returning to C04 to assess that version.

**Validation and alternate states:** Require active template, master version and matching instruction; confirm current fitment/proceed decision. Explain unavailable choices. Page target is a preference, not a promise. Proposed factual validation remains required for final selection even if an optional generation check is deselected.

**Illustrative content:** Executive Leadership v2; Master v3; Executive Resume Generation v2; 2 pages; “Emphasize strategy, architecture leadership and transformation.”

**Acceptance criteria:**

1. The chosen template and all input versions are visible before Generate.
2. Generate cannot bypass the explicit decision in C04.
3. Changing a selected format does not change professional facts.

## C06 — Resume Generation Progress

**Requirement status:** P

**Purpose and entry:** Open after Generate in C05. Show the state of the requested generation.

**Layout:** Job and run summary; vertical stages Preparing Inputs, Drafting Content, Applying Format, Checking Content; Cancel; result action on completion.

**Visible fields and controls:** Current stage; elapsed time; selected template/master/instruction; status; error details; Cancel; Retry; Open Resume.

**Interactions and navigation:** Success creates one draft version and Open Resume enters C07. Cancel stops the illustrative run without creating a completed version. Retry returns to C05 with choices intact.

**Validation and alternate states:** Do not fabricate a precise percentage or arrival estimate. Failure identifies the stage and retains prior versions. The user can leave and return to the run status.

**Illustrative content:** Harbor Finance / Version 1; Applying Format; “Demo processing—no live AI request.”

**Acceptance criteria:**

1. A single successful run adds exactly one draft version.
2. Failed/cancelled runs are not selectable as completed resumes.
3. The completed result links to the correct job and version.

## C07 — Resume Refinement Workbench

**Requirement status:** E refinement; R three-panel layout, manual edits and branching

**Purpose and entry:** Open generated resume, Workbench tab or a selected version from C09.

**Layout:** Top: job, selected version and final badge if applicable. Left (~24%): job description, fitment and evidence tabs. Center (~48%): resume preview/editor and zoom. Right (~28%): refinement instructions, input history and actions. Bottom/toolbar: Versions, Compare, Select as Final.

**Visible fields and controls:** Version selector; template label; section outline; Preview/Edit; general or section-specific instruction; selected section; Add Input; Apply Refinement; Save Manual Edit as New Version; Compare; final selection.

**Interactions and navigation:** Apply Refinement creates a new version from the currently selected version and preserves its parent. Add Input opens C08. Manual editing requires Save as New Version. Compare opens C10; Select as Final opens C11 for review. Switching template produces a new formatted version while keeping the content unchanged.

**Validation and alternate states:** Require a nonblank refinement instruction or input. Failed refinement leaves the parent intact. Clearly show unsaved edits and their base version. Unsupported new claims are flagged for review rather than silently accepted.

**Illustrative content:** V2 selected; instruction “Rewrite the summary for executive leadership”; V5 can be derived from V2 even when V3 and V4 exist.

**Acceptance criteria:**

1. Job context, resume and refinement controls are visible together on desktop.
2. Refinement never overwrites its base version.
3. Manual edits and AI-style refinements both appear as distinct versions.
4. Editing one job does not change master data or another job.

## C08 — Additional Input and Experience

**Requirement status:** E additional inputs; P categories and master-update proposal

**Purpose and entry:** Open Add Input from C07 or additional information from C04.

**Layout:** Focused view with input type, text/file area, scope choices and review summary; Add Input and Cancel.

**Visible fields and controls:** Type: General Instruction, Section Instruction, Additional Experience, Additional File, Correction, Formatting Request; applicable section; text/file; scope Current Job Only or Also Propose Master Update; supporting source/reference when factual.

**Interactions and navigation:** Add attaches input to the current job and returns to originating screen for Apply Refinement/Rerun Fitment. Proposed master update appears as a pending enrichment item in D03; it requires separate review and publication. Input submission itself does not automatically create a resume version.

**Validation and alternate states:** Require text or file appropriate to type and a section for section-specific input. Default to Current Job Only. Clearly distinguish user-provided facts from verified source evidence. Cancel applies nothing.

**Illustrative content:** “Add the Atlas governance initiative, completed March 2024.” Scope: Current Job Only. Optional source: Project Portfolio v1.

**Acceptance criteria:**

1. The user sees where the information will be applied.
2. Master publication never occurs from this screen.
3. The added input is visible before a new refinement or fitment run.

## C09 — Resume Version History

**Requirement status:** E multiple versions; R branching and traceability

**Purpose and entry:** Enter selected job → Versions. Inspect, branch, compare and choose versions.

**Layout:** Version list/tree left; selected preview and provenance details right; comparison selection toolbar.

**Visible fields and controls:** Version label, parent, date, creation type, change note, final badge; source/master/template/instruction versions; Open in Workbench, Refine from Here, Compare Two, Review as Final.

**Interactions and navigation:** Selecting inspects only. Refine from Here opens C07 with that base. Compare requires two versions and opens C10. Review as Final opens C11. Existing final remains final until explicitly replaced.

**Validation and alternate states:** Versions from different jobs cannot be mixed. No Compare with fewer/more than two selections. No overwrite or silent renumbering after branching.

**Illustrative content:** V1 initial; V2 from V1 summary refinement; V3 from V2 detail reduction; V4 from V3 final; V5 from V2 alternative executive emphasis.

**Acceptance criteria:**

1. Parent relationships remain visible after branching.
2. Input provenance can be inspected for every version.
3. Selecting a history row alone does not change the final version.

## C10 — Compare Resume Versions

**Requirement status:** R comparison; P precise diff/coverage presentation

**Purpose and entry:** Open Compare from C07/C09 after selecting two versions of one job.

**Layout:** Left/right version selectors above synchronized side-by-side resumes; change summary and content/format/coverage tabs.

**Visible fields and controls:** Version labels and parents; Added/Removed/Modified labels; Next/Previous Change; synchronized scroll toggle; content, formatting and requirement-coverage summaries; Open Selected Version.

**Interactions and navigation:** Changing either selector updates comparison. Show added and removed text explicitly. Open Selected Version returns to C07. Comparison never merges or rewrites versions.

**Validation and alternate states:** Require different versions from the same job. Identical content has a clear “No content differences” state; formatting differences may still exist. Coverage marked unavailable if no evidence exists.

**Illustrative content:** V2 versus V5: summary modified; Atlas governance bullet added; two older details removed; template unchanged.

**Acceptance criteria:**

1. Both version identities remain visible while scrolling.
2. Changes can be understood without color.
3. Content changes are distinct from formatting and coverage changes.

## C11 — Final Resume Preview and Export

**Requirement status:** E user selection; R preview/export; P export choices/checklist

**Purpose and entry:** Enter Final Resume or Review as Final from C07/C09. Review and explicitly choose the version to use.

**Layout:** Large document preview; right-hand readiness checklist and provenance; final action/export area.

**Visible fields and controls:** Candidate version; current final if different; job/company; template; target length and actual illustrative preview pages; warnings; Select as Final / Replace Final; export choices PDF, DOCX and plain text, proposed.

**Interactions and navigation:** Select as Final confirms job and version and sets the final badge. Replacing a final names both versions and preserves the old version. Export names the exact selected final version. If exports are only illustrative, label the control Preview Export and explain that no real formatted document is produced.

**Validation and alternate states:** Require a saved version. Proposed blocking factual findings must be resolved before final selection. First visit without a candidate/final offers Open Versions. Unfinalized candidate cannot be mistaken for the current final.

**Illustrative content:** Meridian Advisory / Technology Director / V4 Final; suggested filename Meridian-Advisory_Technology-Director_Resume-V4.pdf.

**Acceptance criteria:**

1. Only explicit selection changes the final version.
2. At most one version is current final for each job.
3. Exports or export previews always identify job, version and format.
4. Prior final content remains available in history.

## C12 — Job Activity and Processing Details

**Requirement status:** P

**Purpose and entry:** Open Activity within the selected job. Inspect decisions, runs and refinements.

**Layout:** Chronological timeline with stage/status filters; selected event detail panel.

**Visible fields and controls:** Event time, action, status, input versions, output version, prompt/instruction version, user notes and error; Open Result; Retry Failed Step; optional illustrative usage/cost.

**Interactions and navigation:** Open Result navigates to the relevant analysis, fitment or resume. Retry returns to that step for review. Final selection and replacement are recorded as separate events.

**Validation and alternate states:** Do not expose other jobs’ events. Missing usage information displays Not Available. Reading activity never reruns a process.

**Illustrative content:** 09:00 Job saved; 09:02 Analysis completed; 09:05 Fitment completed; 09:06 Proceed confirmed; 09:08 V1 created.

**Acceptance criteria:**

1. The sequence explains how the current resume was produced.
2. Failures identify the affected stage and a recovery route.
3. An event links to its original result rather than always opening the latest version.

## C13 — Application Tracker

**Requirement status:** P optional; earlier P2 suggestion, not explicitly approved

**Purpose and entry:** Optional Resume Creation → Application Tracker. Track use of a selected resume after creation.

**Layout:** Status filter above table or board; selected application detail panel.

**Visible fields and controls:** Company, title, application status Not Applied/Applied/Interview/Offer/Closed, application date, submitted resume version, contact, notes; Update Status and Open Job.

**Interactions and navigation:** Mark Applied asks for application date and the actual submitted version; it does not send anything. Open Job returns to C01’s selected workspace. Later final replacement does not change the submitted-version record.

**Validation and alternate states:** Require date and submitted version when marking Applied. Distinguish application status from resume workflow status. No email sending, portal submission or automated tracking implied.

**Illustrative content:** Meridian Advisory — Applied — 8 Dec 2026 — submitted V4.

**Acceptance criteria:**

1. Application status is independent of resume-generation stage.
2. The submitted version remains fixed when a different final is later selected.
3. The screen never claims to submit an application.

