# Resume Workbench — Screen specifications and master index

Prepared 10 December 2026. Scope: screens, menus, visible content, interactions and acceptance criteria only. This package does not specify application architecture, frameworks, code, reusable software components, databases or deployment.

## Read this first

| Document | Contents |
|---|---|
| [01 — Shared layout and navigation](01-SHARED-LAYOUT-AND-NAVIGATION.md) | Page layouts, navigation rules, common screen behavior |
| [02 — Administration](02-ADMINISTRATION-SCREENS.md) | Screens A01–A08 |
| [03 — Resume Data Setup](03-RESUME-DATA-SETUP-SCREENS.md) | Screens D01–D07 |
| [04 — Resume Creation](04-RESUME-CREATION-SCREENS.md) | Screens C01–C13, including the refinement workbench |
| [05 — Walkthroughs and acceptance](05-WALKTHROUGHS-AND-ACCEPTANCE.md) | Shared sample scenario, complete journeys and review checklist |

## Requirement status and provenance

Source: the full available text of [Design UI Screens with ChatGPT](chatgpt-conversation://6b1b03da-ff0c-83ea-b58b-64974a2b9704), including the initial design, the user's three-module revision and subsequent proposals; plus the current instruction to specify screens only.

**E — Explicitly requested:** directly stated by the user. These are agreed core requirements.

**R — Retained design:** present in the initial design and covered by the user's broad instruction that the other UI features were fine. These are retained at the feature level, not evidence of approval of every field or visual detail.

**P — Proposed detail/enhancement:** introduced in the later assistant response or supplied here to make the screens reviewable. These are not recorded as approved requirements. Proposed screens are described fully so they can be reviewed; their inclusion is not an instruction to build them.

All exact layout dimensions, field validation rules, sample content, menu groupings below the three primary modules, and acceptance details are **P**, unless explicitly identified otherwise. A screen marked E may therefore contain proposed supporting details. Acceptance criteria describe the proposed screen's expected behavior if adopted; they do not change its approval status.

The retrieved conversation includes text descriptions of interactive prototypes but not their complete rendered contents. It mentions 28 screens without exposing that inventory. The 28-screen inventory below is a **proposed reconstruction**, not a recovered or approved original list. No attachments were returned. The revised three-module model supersedes the initial Administration/Operations split.

## Agreed and retained scope

| ID | Requirement | Status | Screen coverage |
|---|---|---|---|
| E01 | Three modules: Administration, Resume Data Setup, Resume Creation | E | All menus |
| E02 | Upload different resume templates | E | A01–A02 |
| E03 | Maintain different AI prompts | E | A04–A05 |
| E04 | Name folders for different processing stages | E | A07 |
| E05 | Upload reusable professional files and compile master experience using AI instructions | E | D01–D03 |
| E06 | Select opportunities, analyze job descriptions, then assess job fitment | E | C01–C04 |
| E07 | Confirm before generating a resume in the selected format | E | C04–C05 |
| E08 | Incorporate further user inputs after generation | E | C07–C08 |
| E09 | Maintain multiple resume versions and select one for use | E | C07, C09, C11 |
| R01 | Separate reusable information from each job workspace | R | D01–D07, C03–C11 |
| R02 | Source editing, preview, version history and activation | R | D01–D02, D06 |
| R03 | Three-panel workbench and resume comparison | R | C07, C10 |
| R04 | Branch from earlier versions; preserve generation/source references | R | C07, C09 |
| R05 | User chooses final resume; final preview and export | R | C11 |
| R06 | Do not invent professional facts; preserve existing resumes after source changes | R | D04, C07, C09 |

## Menu structure

```text
Resume Workbench
├── Administration
│   ├── Resume Templates → A01
│   │   └── Template Details → A02 → Preview & Test → A03
│   ├── AI Instructions → A04
│   │   └── Instruction Editor → A05 → Test Instruction → A06
│   ├── Configuration → A07
│   └── Advanced Settings → A08 [proposed, optional]
├── Resume Data Setup
│   ├── Source Documents → D01 → Document Details → D02
│   ├── Compile / Enrich → D03
│   ├── Master Experience → D04 → Review & Publish → D05
│   ├── Version History → D06
│   └── Processing History → D07 [proposed]
└── Resume Creation
    ├── Job Opportunities → C01 → Add / Edit Job → C02
    │   └── Selected job workspace
    │       ├── Job Analysis → C03
    │       ├── Job Fitment → C04
    │       ├── Generate Resume → C05 → Generation Progress → C06
    │       ├── Resume Workbench → C07 → Additional Input → C08
    │       ├── Versions → C09 → Compare → C10
    │       ├── Final Resume → C11
    │       └── Activity → C12 [proposed]
    └── Application Tracker → C13 [retained earlier P2 idea; optional]
```

Only the three modules appear in the primary navigation. Resume Workbench is a workspace within Resume Creation, not a fourth module. Nested screens are reached through relevant actions, tabs or breadcrumbs; they do not all become permanent sidebar items. Generation Progress and Additional Input may be focused views/dialogs rather than full pages. No separate home dashboard is required; the proposed starting screen is Job Opportunities.

Future user management was mentioned by the user as a possibility, not a current requirement. Keep it outside the active menu. Its proposed future scope is documented after A08. Optional settings and tracking can be hidden without breaking the core journey.

## Complete screen inventory

| ID | Screen | Feature status |
|---|---|---|
| A01 | Resume Templates | E core; R/P controls |
| A02 | Template Details and Upload | E upload; P mapping/version details |
| A03 | Template Preview and Test | P |
| A04 | AI Instructions Library | E |
| A05 | AI Instruction Editor | E core; P detailed controls |
| A06 | Test AI Instruction | P |
| A07 | Folder Configuration | E |
| A08 | AI Settings and Generation Rules | P optional |
| D01 | Source Documents | E upload; R management |
| D02 | Source Document Details and Editor | R |
| D03 | Compile and Enrich Master Experience | E compilation; P modes |
| D04 | Master Experience Workspace | E master data; P detailed review |
| D05 | Review and Publish Master Experience | P |
| D06 | Master Experience Version History | P |
| D07 | Data Processing History | P |
| C01 | Job Opportunities | E |
| C02 | Add and Edit Job Opportunity | E description input; P metadata |
| C03 | Job Description Analysis | E |
| C04 | Job Fitment and Decision | E; P score/decision details |
| C05 | Resume Generation Configuration | E format and confirmation; P options |
| C06 | Resume Generation Progress | P |
| C07 | Resume Refinement Workbench | E refinement; R three-panel design |
| C08 | Additional Input and Experience | E input; P input types/scope controls |
| C09 | Resume Version History | E versions; R branching |
| C10 | Compare Resume Versions | R |
| C11 | Final Resume Preview and Export | E selection; R preview/export |
| C12 | Job Activity and Processing Details | P |
| C13 | Application Tracker | P optional |

## Boundaries and open decisions

Mock scores, processing results and export previews must be visibly illustrative. No real job posting, candidate credential or working download capability should be implied by a sample.

Still open: supported upload/export formats; final visual style; fitment scoring weights; mandatory versus advisory review findings; approval of publication/enrichment flows; whether advanced settings and tracking belong in the first mockup. The other documents use concrete proposed defaults so the screens can be evaluated without deciding those questions now.
