(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});

  RW.FILE_POLICY = {
    source: { exts: ['pdf', 'docx', 'txt', 'md'], maxMB: 20, label: 'PDF, DOCX, TXT, or Markdown (max 20 MB)' },
    job: { exts: ['pdf', 'docx', 'txt', 'md'], maxMB: 20, label: 'PDF, DOCX, TXT, or Markdown (max 20 MB)' },
    template: { exts: ['docx', 'html'], maxMB: 20, label: 'DOCX or HTML (max 20 MB)' }
  };

  RW.STAGES = [
    { id: 'compilation', label: 'Compilation', inputs: ['{{source_documents}}', '{{candidate_profile}}'] },
    { id: 'enrichment', label: 'Enrichment', inputs: ['{{current_master}}', '{{source_documents}}', '{{additional_notes}}'] },
    { id: 'job_analysis', label: 'Job Analysis', inputs: ['{{job_description}}', '{{job_metadata}}'] },
    { id: 'fitment', label: 'Fitment', inputs: ['{{job_analysis}}', '{{published_master}}', '{{fitment_weights}}', '{{additional_inputs}}'] },
    { id: 'generation', label: 'Generation', inputs: ['{{published_master}}', '{{job_analysis}}', '{{fitment_report}}', '{{template_mappings}}', '{{target_length}}'] },
    { id: 'refinement', label: 'Refinement', inputs: ['{{current_resume}}', '{{refinement_instruction}}', '{{additional_inputs}}', '{{published_master}}'] },
    { id: 'quality_validation', label: 'Quality Validation', inputs: ['{{candidate_resume}}', '{{published_master}}', '{{source_documents}}'] }
  ];

  RW.SCREEN_META = {
    a01: { id: 'A01', module: 'admin', title: 'Resume Templates', status: 'E', badge: 'E core / R,P controls' },
    a02: { id: 'A02', module: 'admin', title: 'Template Details and Upload', status: 'E', badge: 'E upload / P mapping' },
    a03: { id: 'A03', module: 'admin', title: 'Template Preview and Test', status: 'P', badge: 'P proposed' },
    a04: { id: 'A04', module: 'admin', title: 'AI Instructions Library', status: 'E', badge: 'E core' },
    a05: { id: 'A05', module: 'admin', title: 'AI Instruction Editor', status: 'E', badge: 'E core / P controls' },
    a06: { id: 'A06', module: 'admin', title: 'Test AI Instruction', status: 'P', badge: 'P proposed' },
    a07: { id: 'A07', module: 'admin', title: 'Folder Configuration', status: 'E', badge: 'E core' },
    a08: { id: 'A08', module: 'admin', title: 'AI Settings and Generation Rules', status: 'P-opt', badge: 'P optional' },

    d01: { id: 'D01', module: 'data', title: 'Resume Data Setup', status: 'E', badge: 'E unified pipeline' },

    c01: { id: 'C01', module: 'creation', title: 'Resume Creation', status: 'E', badge: 'E unified pipeline' }
  };

  RW.createSeedState = function createSeedState() {
    return {
      schemaVersion: 3,
      candidate: {
        name: 'Hylifen',
        headline: 'Enterprise Architecture Leader',
        email: 'hylifen@example.com',
        location: 'New York, NY'
      },
      ui: {
        showOptionalScreens: true,
        showERPBages: true,
        reviewBarCollapsed: null,
        simulateNextRunFailure: false,
        lastRouteByModule: { admin: 'a01', data: 'd01', creation: 'c01' },
        filters: {
          a01: { search: '', status: 'all' },
          a04: { search: '', stage: 'all', status: 'all' },
          d01: { search: '', category: 'all', status: 'all' },
          c01: { search: '', status: 'all' }
        },
        dataSetupUi: {
          sourcesCollapsed: false,
          compileCollapsed: false,
          datasetViewMode: 'structured'
        },
        creationUi: {
          jobsCollapsed: false,
          fitmentCollapsed: false,
          fitmentTab: 'matrix',
          buildTab: 'workbench'
        },
        selectedIds: {
          a01: 'TPL-01',
          d01SelectedForCompile: ['SRC-01', 'SRC-02', 'SRC-03'],
          c01: 'HF-204'
        },
        activeJobId: 'HF-204'
      },

      templates: [
        {
          id: 'TPL-01',
          name: 'Executive Leadership',
          format: 'DOCX',
          version: 2,
          active: true,
          isDefault: true,
          updated: '2026-12-06',
          description: 'Clean executive layout emphasizing strategic leadership, governance, and transformation impact.',
          fileName: 'Executive-Leadership-v2.docx',
          fileSize: '42 KB',
          referencedByJobs: ['MA-310'],
          mappings: [
            { section: 'Name', placeholder: '{{name}}', required: true, mapped: true },
            { section: 'Contact', placeholder: '{{contact}}', required: true, mapped: true },
            { section: 'Summary', placeholder: '{{summary}}', required: true, mapped: true },
            { section: 'Skills', placeholder: '{{skills}}', required: true, mapped: true },
            { section: 'Experience', placeholder: '{{experience}}', required: true, mapped: true },
            { section: 'Education', placeholder: '{{education}}', required: false, mapped: true },
            { section: 'Certifications', placeholder: '{{certifications}}', required: false, mapped: true }
          ],
          history: [
            { version: 1, date: '2026-11-18', note: 'Initial upload', fileName: 'Executive-Leadership-v1.docx' },
            { version: 2, date: '2026-12-06', note: 'Refined header spacing and optional certifications block', fileName: 'Executive-Leadership-v2.docx' }
          ]
        },
        {
          id: 'TPL-02',
          name: 'Technical Leadership',
          format: 'HTML',
          version: 1,
          active: true,
          isDefault: false,
          updated: '2026-12-04',
          description: 'Structured HTML layout with prominent architecture competencies and project highlights.',
          fileName: 'Technical-Leadership-v1.html',
          fileSize: '18 KB',
          referencedByJobs: [],
          mappings: [
            { section: 'Name', placeholder: '{{name}}', required: true, mapped: true },
            { section: 'Contact', placeholder: '{{contact}}', required: true, mapped: true },
            { section: 'Summary', placeholder: '{{summary}}', required: true, mapped: true },
            { section: 'Skills', placeholder: '{{skills}}', required: true, mapped: true },
            { section: 'Experience', placeholder: '{{experience}}', required: true, mapped: true },
            { section: 'Education', placeholder: '{{education}}', required: false, mapped: true },
            { section: 'Certifications', placeholder: '{{certifications}}', required: false, mapped: false }
          ],
          history: [
            { version: 1, date: '2026-12-04', note: 'Initial technical leadership layout', fileName: 'Technical-Leadership-v1.html' }
          ]
        },
        {
          id: 'TPL-03',
          name: 'Classic Resume',
          format: 'DOCX',
          version: 1,
          active: false,
          isDefault: false,
          updated: '2026-11-28',
          description: 'Traditional chronological resume template (inactive; retained for historical references).',
          fileName: 'Classic-Resume-v1.docx',
          fileSize: '36 KB',
          referencedByJobs: [],
          mappings: [
            { section: 'Name', placeholder: '{{name}}', required: true, mapped: true },
            { section: 'Contact', placeholder: '{{contact}}', required: true, mapped: true },
            { section: 'Summary', placeholder: '{{summary}}', required: true, mapped: true },
            { section: 'Skills', placeholder: '{{skills}}', required: true, mapped: true },
            { section: 'Experience', placeholder: '{{experience}}', required: true, mapped: true },
            { section: 'Education', placeholder: '{{education}}', required: false, mapped: true },
            { section: 'Certifications', placeholder: '{{certifications}}', required: false, mapped: true }
          ],
          history: [
            { version: 1, date: '2026-11-28', note: 'Archived classic template', fileName: 'Classic-Resume-v1.docx' }
          ]
        }
      ],

      instructions: [
        {
          id: 'INS-01',
          name: 'Master Experience Compilation',
          stage: 'compilation',
          version: 3,
          active: true,
          isDefault: true,
          outputFormat: 'Markdown',
          updated: '2026-12-05',
          description: 'Consolidates reusable career sources and flags date or scope conflicts without inventing facts.',
          text: 'Consolidate supplied career documents from {{source_documents}}. Preserve employers, dates and achievements faithfully. Flag conflicting facts or dates as review findings. Do not invent experience, metrics, degrees, or certifications.',
          history: [
            { version: 1, date: '2026-11-20', note: 'Initial draft', text: 'Consolidate {{source_documents}} into structured career sections.' },
            { version: 2, date: '2026-11-29', note: 'Added strict no-invention rule', text: 'Consolidate {{source_documents}}. Preserve dates and employers. Do not invent facts.' },
            { version: 3, date: '2026-12-05', note: 'Added explicit conflict flagging', text: 'Consolidate supplied career documents from {{source_documents}}. Preserve employers, dates and achievements faithfully. Flag conflicting facts or dates as review findings. Do not invent experience, metrics, degrees, or certifications.' }
          ]
        },
        {
          id: 'INS-02',
          name: 'Master Experience Enrichment',
          stage: 'enrichment',
          version: 1,
          active: true,
          isDefault: true,
          outputFormat: 'Markdown',
          updated: '2026-12-05',
          description: 'Merges new documents or proposed notes into an existing published master draft.',
          text: 'Start from {{current_master}} and integrate verified additions from {{source_documents}} and {{additional_notes}}. Highlight any contradictions as blocking findings and preserve existing citations.',
          history: [
            { version: 1, date: '2026-12-05', note: 'Initial enrichment instruction', text: 'Start from {{current_master}} and integrate verified additions from {{source_documents}} and {{additional_notes}}. Highlight any contradictions as blocking findings and preserve existing citations.' }
          ]
        },
        {
          id: 'INS-03',
          name: 'Job Analysis',
          stage: 'job_analysis',
          version: 1,
          active: true,
          isDefault: true,
          outputFormat: 'JSON',
          updated: '2026-12-03',
          description: 'Extracts required skills, preferred qualifications, scope, and keywords from a job description.',
          text: 'Analyze {{job_description}} independently of any candidate data. Separate required qualifications from preferred qualifications. Quote verbatim excerpts and mark absent fields as "Not specified". Never compute a fitment score.',
          history: [
            { version: 1, date: '2026-12-03', note: 'Initial job analysis instruction', text: 'Analyze {{job_description}} independently of any candidate data. Separate required qualifications from preferred qualifications. Quote verbatim excerpts and mark absent fields as "Not specified". Never compute a fitment score.' }
          ]
        },
        {
          id: 'INS-04',
          name: 'Job Fitment',
          stage: 'fitment',
          version: 2,
          active: true,
          isDefault: true,
          outputFormat: 'JSON',
          updated: '2026-12-06',
          description: 'Maps analyzed requirements against published master experience with evidence citations.',
          text: 'Compare {{job_analysis}} against {{published_master}} using {{fitment_weights}}. Cite exact master evidence for Supported (1.0) or Partial (0.5) items. Mark unsupported gaps honestly (0.0) without inferring domain credentials. Keep preferred qualifications separate from core weighted sum.',
          history: [
            { version: 1, date: '2026-11-28', note: 'Initial fitment rubric', text: 'Compare {{job_analysis}} with {{published_master}}.' },
            { version: 2, date: '2026-12-06', note: 'Separated preferred qualifications and explicit evidence rows', text: 'Compare {{job_analysis}} against {{published_master}} using {{fitment_weights}}. Cite exact master evidence for Supported (1.0) or Partial (0.5) items. Mark unsupported gaps honestly (0.0) without inferring domain credentials. Keep preferred qualifications separate from core weighted sum.' }
          ]
        },
        {
          id: 'INS-05',
          name: 'Executive Resume Generation',
          stage: 'generation',
          version: 2,
          active: true,
          isDefault: true,
          outputFormat: 'Markdown',
          updated: '2026-12-07',
          description: 'Drafts an executive-ready tailored resume strictly grounded in published master facts.',
          text: 'Generate a tailored resume using {{published_master}}, {{job_analysis}}, and {{fitment_report}} formatted to {{template_mappings}} targeting {{target_length}}. Emphasize architecture leadership and verified delivery. Never add unsupported metrics, degrees, or industry experience.',
          history: [
            { version: 1, date: '2026-11-30', note: 'Initial generation prompt', text: 'Draft a tailored resume from {{published_master}} for {{job_analysis}}.' },
            { version: 2, date: '2026-12-07', note: 'Added executive framing and strict factual guardrails', text: 'Generate a tailored resume using {{published_master}}, {{job_analysis}}, and {{fitment_report}} formatted to {{template_mappings}} targeting {{target_length}}. Emphasize architecture leadership and verified delivery. Never add unsupported metrics, degrees, or industry experience.' }
          ]
        },
        {
          id: 'INS-06',
          name: 'Resume Refinement',
          stage: 'refinement',
          version: 1,
          active: true,
          isDefault: true,
          outputFormat: 'Markdown',
          updated: '2026-12-06',
          description: 'Applies targeted user edits or section refinements to an existing resume version.',
          text: 'Revise {{current_resume}} according to {{refinement_instruction}} and {{additional_inputs}}. Cross-check any new claims against {{published_master}} and flag unverified assertions for review.',
          history: [
            { version: 1, date: '2026-12-06', note: 'Initial refinement instruction', text: 'Revise {{current_resume}} according to {{refinement_instruction}} and {{additional_inputs}}. Cross-check any new claims against {{published_master}} and flag unverified assertions for review.' }
          ]
        },
        {
          id: 'INS-07',
          name: 'Quality Validation',
          stage: 'quality_validation',
          version: 1,
          active: true,
          isDefault: true,
          outputFormat: 'JSON',
          updated: '2026-12-04',
          description: 'Checks resume drafts against published master evidence for unsupported claims.',
          text: 'Audit {{candidate_resume}} against {{published_master}} and {{source_documents}}. Report any employer, date, metric, or credential lacking source support.',
          history: [
            { version: 1, date: '2026-12-04', note: 'Initial validation prompt', text: 'Audit {{candidate_resume}} against {{published_master}} and {{source_documents}}. Report any employer, date, metric, or credential lacking source support.' }
          ]
        }
      ],

      folders: [
        { id: 'FLD-01', stage: 'Source Documents', name: '01-source-documents', location: '/workspace/01-source-documents', description: 'Uploaded career histories, portfolios, and skills files.' },
        { id: 'FLD-02', stage: 'Master Drafts', name: '02-master-drafts', location: '/workspace/02-master-drafts', description: 'Unpublished compiled or enriched master experience drafts.' },
        { id: 'FLD-03', stage: 'Published Master Experience', name: '03-published-master', location: '/workspace/03-published-master', description: 'Reviewed, approved master versions eligible for job fitment and generation.' },
        { id: 'FLD-04', stage: 'Job Descriptions', name: '04-job-descriptions', location: '/workspace/04-job-descriptions', description: 'Captured job postings and uploaded job description files.' },
        { id: 'FLD-05', stage: 'Analyses and Fitment', name: '05-analyses-fitment', location: '/workspace/05-analyses-fitment', description: 'Job requirement analyses and weighted fitment assessments.' },
        { id: 'FLD-06', stage: 'Resume Drafts', name: '06-resume-drafts', location: '/workspace/06-resume-drafts', description: 'Working resume versions and refinement branches per job.' },
        { id: 'FLD-07', stage: 'Final Resumes', name: '07-final-resumes', location: '/workspace/07-final-resumes', description: 'User-selected final resumes ready for export preview.' },
        { id: 'FLD-08', stage: 'Archive', name: '08-archive', location: '/workspace/08-archive', description: 'Deactivated templates, superseded sources, and closed opportunities.' }
      ],

      aiSettings: {
        stageModels: {
          compilation: 'Illustrative Reasoning Model A',
          enrichment: 'Illustrative Reasoning Model A',
          job_analysis: 'Illustrative Fast Model B',
          fitment: 'Illustrative Reasoning Model A',
          generation: 'Illustrative Writing Model C',
          refinement: 'Illustrative Writing Model C',
          quality_validation: 'Illustrative Verification Model D'
        },
        defaultTargetLength: '2 pages',
        factualEvidenceReminder: true,
        runQualityCheckByDefault: true,
        fitmentWeights: { coreSkills: 40, leadership: 30, domain: 20, education: 10 }
      },

      sources: [
        {
          id: 'SRC-01',
          name: 'Career History.docx',
          category: 'Career History',
          version: 2,
          active: true,
          uploaded: '2026-12-01',
          fileSize: '84 KB',
          editable: false,
          description: 'Primary employment timeline covering roles at Northstar Systems.',
          previewText: 'Hylifen — Career History (Illustrative DOCX text preview)\n\nNorthstar Systems — Enterprise Architecture Director (2020–2025)\n- Guided enterprise AI strategy and cloud architecture decisions across cross-functional delivery teams.\n- Led the Atlas architecture governance initiative (listed through Dec 2023).\n- Translated executive business priorities into multi-year technology roadmaps.',
          history: [
            { version: 1, date: '2026-11-15', note: 'Initial upload', previewText: 'Hylifen — Career History v1\nNorthstar Systems (2020–2024).' },
            { version: 2, date: '2026-12-01', note: 'Updated tenure through 2025 and added Atlas initiative summary', previewText: 'Hylifen — Career History (Illustrative DOCX text preview)\n\nNorthstar Systems — Enterprise Architecture Director (2020–2025)\n- Guided enterprise AI strategy and cloud architecture decisions across cross-functional delivery teams.\n- Led the Atlas architecture governance initiative (listed through Dec 2023).\n- Translated executive business priorities into multi-year technology roadmaps.' }
          ]
        },
        {
          id: 'SRC-02',
          name: 'Project Portfolio.pdf',
          category: 'Projects',
          version: 1,
          active: true,
          uploaded: '2026-12-02',
          fileSize: '1.4 MB',
          editable: false,
          description: 'Detailed architecture initiatives and governance milestones.',
          previewText: 'Hylifen — Project Portfolio (Illustrative PDF preview)\n\n1. Atlas Architecture Governance Initiative (Completed Mar 2024)\n- Established enterprise architecture review board and shared delivery standards.\n- Coordinated cross-functional platform and risk stakeholders.\n\n2. Cloud Platform Modernization Roadmap\n- Defined cloud architecture patterns and migration guardrails.',
          history: [
            { version: 1, date: '2026-12-02', note: 'Initial PDF upload', previewText: 'Hylifen — Project Portfolio (Illustrative PDF preview)\n\n1. Atlas Architecture Governance Initiative (Completed Mar 2024)\n- Established enterprise architecture review board and shared delivery standards.\n- Coordinated cross-functional platform and risk stakeholders.\n\n2. Cloud Platform Modernization Roadmap\n- Defined cloud architecture patterns and migration guardrails.' }
          ]
        },
        {
          id: 'SRC-03',
          name: 'Skills Inventory.md',
          category: 'Skills',
          version: 1,
          active: true,
          uploaded: '2026-12-03',
          fileSize: '4 KB',
          editable: true,
          description: 'Structured Markdown inventory of architecture, AI, cloud, and leadership capabilities.',
          previewText: '# Skills Inventory — Hylifen\n\n## Core Architecture & Strategy\n- Enterprise architecture\n- AI strategy\n- Architecture governance\n- Technology roadmapping\n\n## Cloud & Delivery\n- Cloud architecture\n- Cross-functional team leadership\n- Architecture review boards & shared delivery standards',
          history: [
            { version: 1, date: '2026-12-03', note: 'Initial Markdown inventory', previewText: '# Skills Inventory — Hylifen\n\n## Core Architecture & Strategy\n- Enterprise architecture\n- AI strategy\n- Architecture governance\n- Technology roadmapping\n\n## Cloud & Delivery\n- Cloud architecture\n- Cross-functional team leadership\n- Architecture review boards & shared delivery standards' }
          ]
        }
      ],

      masterDataset: {
        _id: 'dataset_hylifen_01',
        id: 'M-v3',
        label: 'Hylifen Master Dataset',
        collectionName: 'master_experience',
        storageEngine: 'MongoDB (Flexible Document Schema)',
        readyForResumes: true,
        date: '2026-12-09',
        lastCompiledAt: '2026-12-09 10:15',
        mode: 'Parse & Enrich',
        promptUsed: 'Master Experience Compilation v3',
        sourcesParsed: ['SRC-01 Career History.docx v2', 'SRC-02 Project Portfolio.pdf v1', 'SRC-03 Skills Inventory.md v1'],
        collections: [
          {
            key: 'summary',
            title: 'Executive Summary',
            kind: 'text',
            sources: ['SRC-01 v2', 'SRC-03 v1'],
            value: 'Enterprise architecture leader with verified experience in AI strategy, architecture governance, cloud architecture, and cross-functional team leadership. Connects business priorities to practical technology roadmaps.'
          },
          {
            key: 'roles',
            title: 'Career Roles',
            kind: 'records',
            sources: ['SRC-01 v2'],
            items: [
              {
                company: 'Northstar Systems',
                role: 'Enterprise Architecture Director',
                period: '2020–2025',
                highlights: 'Established architecture review practices for the Atlas initiative; guided cloud architecture decisions; translated executive business priorities into practical AI and technology roadmaps.',
                extraFields: { teamScope: 'Cross-functional platform & delivery teams', domain: 'Enterprise Technology' }
              }
            ]
          },
          {
            key: 'projects',
            title: 'Projects & Initiatives',
            kind: 'records',
            sources: ['SRC-02 v1', 'SRC-01 v2'],
            items: [
              {
                name: 'Atlas Architecture Governance Initiative',
                period: 'Completed Mar 2024 (date check: Dec 2023 in SRC-01 vs Mar 2024 in SRC-02)',
                summary: 'Established enterprise architecture review board and shared delivery standards across cross-functional teams.',
                extraFields: { stakeholders: 'Platform, Risk, Engineering Leadership' }
              },
              {
                name: 'Cloud Platform Modernization Roadmap',
                period: '2021–2024',
                summary: 'Defined cloud architecture patterns, migration guardrails, and alignment around shared standards.',
                extraFields: { focus: 'Multi-team cloud governance' }
              },
              {
                name: 'Enterprise AI Strategy Framework',
                period: '2023–2025',
                summary: 'Translated business priorities into governed AI adoption roadmaps.',
                extraFields: { governance: 'Enterprise review board oversight' }
              }
            ]
          },
          {
            key: 'skills',
            title: 'Skills & Competencies',
            kind: 'tags',
            sources: ['SRC-03 v1'],
            items: ['Enterprise architecture', 'AI strategy', 'Cloud architecture', 'Architecture governance', 'Team leadership', 'Technology roadmapping', 'Architecture review boards']
          },
          {
            key: 'achievements',
            title: 'Key Achievements',
            kind: 'list',
            sources: ['SRC-01 v2', 'SRC-02 v1'],
            items: [
              'Aligned multi-team delivery organizations around a unified architecture review practice.',
              'Delivered executive architecture roadmaps connecting business goals to technical execution.'
            ]
          }
        ],
        conflicts: [
          {
            id: 'FND-01',
            severity: 'Blocking',
            status: 'Open',
            title: 'Atlas project end date differs across sources',
            summary: 'Atlas governance project end date is listed as Dec 2023 in Career History and Mar 2024 in Project Portfolio.',
            evidenceA: { source: 'SRC-01 Career History.docx v2', excerpt: 'Led the Atlas architecture governance initiative (listed through Dec 2023).' },
            evidenceB: { source: 'SRC-02 Project Portfolio.pdf v1', excerpt: 'Atlas Architecture Governance Initiative (Completed Mar 2024).' },
            resolution: ''
          },
          {
            id: 'FND-02',
            severity: 'Advisory',
            status: 'Open',
            title: 'Optional project budget not documented',
            summary: 'No budget figure appears in supplied write-ups (never invented).',
            evidenceA: { source: 'SRC-02 Project Portfolio.pdf v1', excerpt: 'No budget stated.' },
            evidenceB: { source: 'SRC-01 Career History.docx v2', excerpt: 'No budget stated.' },
            resolution: ''
          }
        ]
      },

      pendingMasterEnrichments: [],

      jobs: [
        {
          id: 'HF-204',
          company: 'Harbor Finance',
          title: 'Director, AI Architecture',
          location: 'New York / Hybrid',
          reference: 'HF-204',
          url: 'https://example.com/jobs/hf-204',
          contact: 'Jordan Lee (Executive Recruiter)',
          notes: 'Strong architectural match; regulated financial services gap must be evaluated honestly.',
          status: 'Fitment Completed',
          updated: '2026-12-09',
          descriptionMethod: 'paste',
          descriptionFileName: '',
          description: 'Harbor Finance seeks a Director of AI Architecture to guide enterprise AI strategy, establish architecture governance and lead cross-functional delivery teams. The role requires leadership experience and experience in regulated financial services. Cloud architecture is preferred. The director will translate business priorities into architecture roadmaps and collaborate with risk and technology stakeholders.',
          analysisOutdated: false,
          fitmentOutdated: false,
          proceedConfirmed: false,
          decision: null,
          analysis: {
            runAt: '2026-12-09 09:14',
            instructionUsed: 'Job Analysis v1',
            roleSummary: 'Senior architecture leader guiding enterprise AI strategy, governance standards, and cross-functional delivery in a regulated financial-services organization.',
            leadershipScope: 'Lead cross-functional delivery teams and collaborate with risk and technology stakeholders.',
            domain: 'Regulated financial services',
            qualifications: 'Leadership experience and regulated financial-services background required; cloud architecture preferred.',
            keywords: ['Enterprise AI strategy', 'Architecture governance', 'Cross-functional leadership', 'Regulated financial services', 'Cloud architecture', 'Architecture roadmaps'],
            requirements: [
              { id: 'REQ-01', label: 'Enterprise AI strategy', category: 'Required', excerpt: 'guide enterprise AI strategy ... translate business priorities into architecture roadmaps' },
              { id: 'REQ-02', label: 'Architecture governance', category: 'Required', excerpt: 'establish architecture governance ... collaborate with risk and technology stakeholders' },
              { id: 'REQ-03', label: 'Cross-functional team leadership', category: 'Required', excerpt: 'lead cross-functional delivery teams. The role requires leadership experience' },
              { id: 'REQ-04', label: 'Regulated financial-services experience', category: 'Required', excerpt: 'requires leadership experience and experience in regulated financial services' },
              { id: 'REQ-05', label: 'Cloud architecture', category: 'Preferred', excerpt: 'Cloud architecture is preferred.' }
            ]
          },
          fitment: {
            runAt: '2026-12-09 09:18',
            masterVersionId: 'M-v3',
            masterLabel: 'Master v3',
            instructionUsed: 'Job Fitment v2',
            score: 80,
            strengths: [
              'Strong verified evidence for enterprise AI strategy and technology roadmapping.',
              'Direct leadership of architecture governance and review boards at Northstar Systems.',
              'Verified cross-functional delivery team leadership plus preferred cloud architecture background.'
            ],
            gaps: [
              'No verified regulated financial-services domain experience in Master v3. Do not infer finance credentials.'
            ],
            recommendations: [
              'Emphasize risk/technology stakeholder collaboration and architecture governance rigor.',
              'Highlight enterprise AI strategy roadmaps and leadership scope prominently in the summary.'
            ],
            rows: [
              { reqId: 'REQ-01', requirement: 'Enterprise AI strategy', weight: 30, status: 'Supported', contribution: 30, masterSection: 'summary', evidence: 'Master v3 — Summary & Career History (SRC-01 v2, SRC-03 v1)', explanation: 'Directly supported by AI strategy and roadmap leadership at Northstar Systems.' },
              { reqId: 'REQ-02', requirement: 'Architecture governance', weight: 25, status: 'Supported', contribution: 25, masterSection: 'projects', evidence: 'Master v3 — Projects: Atlas Governance (SRC-02 v1)', explanation: 'Directly supported by enterprise architecture review board and shared delivery standards.' },
              { reqId: 'REQ-03', requirement: 'Cross-functional team leadership', weight: 25, status: 'Supported', contribution: 25, masterSection: 'careerHistory', evidence: 'Master v3 — Career History: Director role (SRC-01 v2)', explanation: 'Directly supported by 2020–2025 Enterprise Architecture Director leadership scope.' },
              { reqId: 'REQ-04', requirement: 'Regulated financial-services experience', weight: 20, status: 'Unsupported', contribution: 0, masterSection: null, evidence: 'No supporting evidence in Master v3', explanation: 'Finance-sector experience is absent from source documents; flagged honestly as a gap.' }
            ],
            preferred: [
              { reqId: 'REQ-05', requirement: 'Cloud architecture', status: 'Supported', masterSection: 'skills', evidence: 'Master v3 — Skills & Projects (SRC-02 v1, SRC-03 v1)', explanation: 'Shown separately as a preferred qualification; not added to core weighted denominator.' }
            ]
          },
          additionalInputs: [],
          genConfig: {
            templateId: 'TPL-01',
            masterVersionId: 'M-v3',
            instructionId: 'INS-05',
            targetLength: '2 pages',
            extraInstructions: 'Emphasize strategy, architecture leadership and transformation.',
            useFitmentRecs: true,
            validateAgainstSource: true
          },
          versions: [],
          finalVersionId: null,
          activity: [
            { id: 'ACT-1', time: '2026-12-09 09:10', stage: 'Job Setup', action: 'Job opportunity saved', status: 'Completed', inputs: 'HF-204 pasted JD', output: 'HF-204', instruction: '—', targetRoute: 'c02', notes: 'Initial capture of Harbor Finance opportunity.', usage: 'Not available' },
            { id: 'ACT-2', time: '2026-12-09 09:14', stage: 'Job Analysis', action: 'Job description analyzed', status: 'Completed', inputs: 'HF-204 description', output: '5 requirements extracted', instruction: 'Job Analysis v1', targetRoute: 'c03', notes: '4 required + 1 preferred qualification identified.', usage: 'Not available' },
            { id: 'ACT-3', time: '2026-12-09 09:18', stage: 'Job Fitment', action: 'Fitment assessment completed', status: 'Completed', inputs: 'Analysis + Master v3', output: '80% illustrative alignment', instruction: 'Job Fitment v2', targetRoute: 'c04', notes: 'Financial-services domain gap disclosed; awaiting user Proceed decision.', usage: 'Not available' }
          ],
          tracker: { statusText: 'Fitment reviewed — preparing tailored executive resume', updatedAt: '2026-12-09' }
        },
        {
          id: 'NC-101',
          company: 'Northstar Cloud',
          title: 'Principal Architect',
          location: 'Remote',
          reference: 'NC-101',
          url: 'https://example.com/jobs/nc-101',
          contact: '',
          notes: 'Ready for initial job description analysis.',
          status: 'Ready for Analysis',
          updated: '2026-12-08',
          descriptionMethod: 'paste',
          descriptionFileName: '',
          description: 'Northstar Cloud is hiring a Principal Architect to define multi-region cloud architecture standards, guide enterprise AI adoption, and mentor cross-functional engineering leads. Strong governance experience and technical roadmapping required. Experience with large-scale distributed systems preferred.',
          analysisOutdated: false,
          fitmentOutdated: false,
          proceedConfirmed: false,
          decision: null,
          analysis: null,
          fitment: null,
          additionalInputs: [],
          genConfig: {
            templateId: 'TPL-02',
            masterVersionId: 'M-v3',
            instructionId: 'INS-05',
            targetLength: '2 pages',
            extraInstructions: '',
            useFitmentRecs: true,
            validateAgainstSource: true
          },
          versions: [],
          finalVersionId: null,
          activity: [
            { id: 'ACT-NC1', time: '2026-12-08 16:40', stage: 'Job Setup', action: 'Job opportunity saved', status: 'Completed', inputs: 'NC-101 pasted JD', output: 'NC-101', instruction: '—', targetRoute: 'c02', notes: 'Ready for Job Analysis.', usage: 'Not available' }
          ],
          tracker: { statusText: 'Not started yet — need to run fitment analysis', updatedAt: '2026-12-08' }
        },
        {
          id: 'MA-310',
          company: 'Meridian Advisory',
          title: 'Technology Director',
          location: 'Boston',
          reference: 'MA-310',
          url: 'https://example.com/jobs/ma-310',
          contact: 'Priya Patel (Talent Partner)',
          notes: 'Final V4 selected and submitted on 8 Dec 2026. Branching walkthrough creates V5 from V2.',
          status: 'Finalized',
          updated: '2026-12-08',
          descriptionMethod: 'paste',
          descriptionFileName: '',
          description: 'Meridian Advisory seeks a Technology Director to align enterprise technology roadmaps with client advisory priorities, strengthen architecture governance, and lead cross-functional architecture teams. Cloud architecture and AI strategy experience required.',
          analysisOutdated: false,
          fitmentOutdated: false,
          proceedConfirmed: true,
          decision: 'Proceed',
          analysis: {
            runAt: '2026-12-08 09:02',
            instructionUsed: 'Job Analysis v1',
            roleSummary: 'Technology Director leading enterprise architecture roadmaps, governance standards, and cross-functional advisory delivery.',
            leadershipScope: 'Direct architecture teams and advise senior leadership.',
            domain: 'Technology advisory & enterprise transformation',
            qualifications: 'Architecture governance, AI strategy, cloud architecture, and team leadership.',
            keywords: ['Technology Director', 'Architecture governance', 'AI strategy', 'Cloud architecture', 'Executive roadmaps'],
            requirements: [
              { id: 'REQ-01', label: 'Enterprise technology roadmaps', category: 'Required', excerpt: 'align enterprise technology roadmaps with client advisory priorities' },
              { id: 'REQ-02', label: 'Architecture governance', category: 'Required', excerpt: 'strengthen architecture governance' },
              { id: 'REQ-03', label: 'Cross-functional team leadership', category: 'Required', excerpt: 'lead cross-functional architecture teams' },
              { id: 'REQ-04', label: 'Cloud architecture & AI strategy', category: 'Required', excerpt: 'Cloud architecture and AI strategy experience required' }
            ]
          },
          fitment: {
            runAt: '2026-12-08 09:05',
            masterVersionId: 'M-v3',
            masterLabel: 'Master v3',
            instructionUsed: 'Job Fitment v2',
            score: 92,
            strengths: ['Direct evidence across roadmapping, governance, AI strategy, cloud architecture, and team leadership.'],
            gaps: ['External client-advisory billing history is partially documented (internal executive advisory evidenced).'],
            recommendations: ['Lead summary with executive technology roadmaps and Atlas governance practices.'],
            rows: [
              { reqId: 'REQ-01', requirement: 'Enterprise technology roadmaps', weight: 25, status: 'Supported', contribution: 25, masterSection: 'summary', evidence: 'Master v3 — Summary & Career History', explanation: 'Connects business priorities to practical technology roadmaps.' },
              { reqId: 'REQ-02', requirement: 'Architecture governance', weight: 25, status: 'Supported', contribution: 25, masterSection: 'projects', evidence: 'Master v3 — Atlas Governance', explanation: 'Established architecture review practices and standards.' },
              { reqId: 'REQ-03', requirement: 'Cross-functional team leadership', weight: 25, status: 'Supported', contribution: 25, masterSection: 'careerHistory', evidence: 'Master v3 — Northstar Systems', explanation: 'Enterprise Architecture Director leading delivery alignment.' },
              { reqId: 'REQ-04', requirement: 'Cloud architecture & AI strategy', weight: 25, status: 'Partial', contribution: 17, masterSection: 'skills', evidence: 'Master v3 — Skills Inventory', explanation: 'Core capabilities supported; client-advisory context partially supported.' }
            ],
            preferred: []
          },
          additionalInputs: [],
          genConfig: {
            templateId: 'TPL-01',
            masterVersionId: 'M-v3',
            instructionId: 'INS-05',
            targetLength: '2 pages',
            extraInstructions: 'Highlight advisory alignment and architecture governance.',
            useFitmentRecs: true,
            validateAgainstSource: true
          },
          versions: [
            {
              id: 'V1',
              parentId: null,
              date: '2026-12-08 09:08',
              creationType: 'Initial Generation',
              note: 'Initial tailored resume generated from Master v3.',
              templateId: 'TPL-01',
              templateLabel: 'Executive Leadership v2',
              masterLabel: 'Master v3',
              instructionLabel: 'Executive Resume Generation v2',
              targetPages: '2 pages',
              previewPages: 2,
              factualFlags: [],
              sections: {
                summary: 'Enterprise architecture leader with experience in AI strategy, architecture governance and cross-functional delivery. Connects business priorities to practical technology roadmaps.',
                experience: 'Northstar Systems — Enterprise Architecture Director (2020–2025)\n• Established architecture review practices for the Atlas initiative.\n• Guided cloud architecture decisions and aligned delivery teams around shared standards.\n• Coordinated quarterly platform planning across legacy and modern systems.\n• Maintained technical documentation templates for internal engineering groups.',
                skills: 'Enterprise architecture; AI strategy; cloud architecture; architecture governance; team leadership.'
              }
            },
            {
              id: 'V2',
              parentId: 'V1',
              date: '2026-12-08 09:22',
              creationType: 'AI Refinement',
              note: 'Executive summary refined for Technology Director framing.',
              templateId: 'TPL-01',
              templateLabel: 'Executive Leadership v2',
              masterLabel: 'Master v3',
              instructionLabel: 'Resume Refinement v1',
              targetPages: '2 pages',
              previewPages: 2,
              factualFlags: [],
              sections: {
                summary: 'Enterprise architecture leader driving AI strategy, architecture governance, and executive technology roadmaps across cross-functional delivery organizations.',
                experience: 'Northstar Systems — Enterprise Architecture Director (2020–2025)\n• Established architecture review practices for the Atlas initiative.\n• Guided cloud architecture decisions and aligned delivery teams around shared standards.\n• Coordinated quarterly platform planning across legacy and modern systems.\n• Maintained technical documentation templates for internal engineering groups.',
                skills: 'Enterprise architecture; AI strategy; cloud architecture; architecture governance; team leadership.'
              }
            },
            {
              id: 'V3',
              parentId: 'V2',
              date: '2026-12-08 09:35',
              creationType: 'AI Refinement',
              note: 'Reduced older operational details to tighten focus on governance and strategy.',
              templateId: 'TPL-01',
              templateLabel: 'Executive Leadership v2',
              masterLabel: 'Master v3',
              instructionLabel: 'Resume Refinement v1',
              targetPages: '2 pages',
              previewPages: 2,
              factualFlags: [],
              sections: {
                summary: 'Enterprise architecture leader driving AI strategy, architecture governance, and executive technology roadmaps across cross-functional delivery organizations.',
                experience: 'Northstar Systems — Enterprise Architecture Director (2020–2025)\n• Established architecture review practices for the Atlas initiative.\n• Guided cloud architecture decisions and aligned delivery teams around shared standards.',
                skills: 'Enterprise architecture; AI strategy; cloud architecture; architecture governance; team leadership.'
              }
            },
            {
              id: 'V4',
              parentId: 'V3',
              date: '2026-12-08 09:48',
              creationType: 'Manual Edit',
              note: 'Manual wording correction in summary and experience bullets; selected final.',
              templateId: 'TPL-01',
              templateLabel: 'Executive Leadership v2',
              masterLabel: 'Master v3',
              instructionLabel: 'Manual Workbench Edit',
              targetPages: '2 pages',
              previewPages: 2,
              factualFlags: [],
              sections: {
                summary: 'Enterprise architecture leader guiding AI strategy, architecture governance, and cross-functional delivery. Connects executive priorities to practical technology roadmaps.',
                experience: 'Northstar Systems — Enterprise Architecture Director (2020–2025)\n• Established enterprise architecture review practices for the Atlas governance initiative.\n• Guided cloud architecture decisions and aligned delivery teams around shared standards.',
                skills: 'Enterprise architecture; AI strategy; cloud architecture; architecture governance; team leadership.'
              }
            }
          ],
          finalVersionId: 'V4',
          activity: [
            { id: 'ACT-M1', time: '2026-12-08 09:00', stage: 'Job Setup', action: 'Job opportunity saved', status: 'Completed', inputs: 'MA-310 description', output: 'MA-310', instruction: '—', targetRoute: 'c02', notes: 'Meridian Advisory opportunity created.', usage: 'Not available' },
            { id: 'ACT-M2', time: '2026-12-08 09:02', stage: 'Job Analysis', action: 'Analysis completed', status: 'Completed', inputs: 'MA-310 description', output: '4 requirements', instruction: 'Job Analysis v1', targetRoute: 'c03', notes: 'Extracted governance, roadmap, leadership, and cloud/AI requirements.', usage: 'Not available' },
            { id: 'ACT-M3', time: '2026-12-08 09:05', stage: 'Job Fitment', action: 'Fitment completed', status: 'Completed', inputs: 'Analysis + Master v3', output: '92% illustrative', instruction: 'Job Fitment v2', targetRoute: 'c04', notes: 'Strong overall alignment.', usage: 'Not available' },
            { id: 'ACT-M4', time: '2026-12-08 09:06', stage: 'Decision', action: 'Proceed confirmed', status: 'Completed', inputs: 'Fitment + Master v3', output: 'Proceed', instruction: '—', targetRoute: 'c04', notes: 'User confirmed Proceed to Resume Generation.', usage: 'Not available' },
            { id: 'ACT-M5', time: '2026-12-08 09:08', stage: 'Generation', action: 'V1 created', status: 'Completed', inputs: 'Master v3 + Executive Leadership v2', output: 'V1', instruction: 'Executive Resume Generation v2', targetRoute: 'c07', targetVersion: 'V1', notes: 'Initial resume generated.', usage: 'Not available' },
            { id: 'ACT-M6', time: '2026-12-08 09:22', stage: 'Refinement', action: 'V2 created from V1', status: 'Completed', inputs: 'V1 + summary refinement', output: 'V2', instruction: 'Resume Refinement v1', targetRoute: 'c07', targetVersion: 'V2', notes: 'Refined executive summary.', usage: 'Not available' },
            { id: 'ACT-M7', time: '2026-12-08 09:35', stage: 'Refinement', action: 'V3 created from V2', status: 'Completed', inputs: 'V2 + detail reduction', output: 'V3', instruction: 'Resume Refinement v1', targetRoute: 'c07', targetVersion: 'V3', notes: 'Reduced older operational details.', usage: 'Not available' },
            { id: 'ACT-M8', time: '2026-12-08 09:48', stage: 'Refinement', action: 'V4 created from V3 (Manual Edit)', status: 'Completed', inputs: 'V3', output: 'V4', instruction: 'Manual Workbench Edit', targetRoute: 'c07', targetVersion: 'V4', notes: 'Manual wording correction.', usage: 'Not available' },
            { id: 'ACT-M9', time: '2026-12-08 09:52', stage: 'Final Selection', action: 'V4 selected as Final Resume', status: 'Completed', inputs: 'V4', output: 'Final = V4', instruction: '—', targetRoute: 'c11', targetVersion: 'V4', notes: 'User confirmed V4 as final resume for Meridian Advisory.', usage: 'Not available' }
          ],
          tracker: { statusText: 'Applied 8 Dec 2026 via Priya Patel (sent V4) — awaiting hiring manager screen', updatedAt: '2026-12-08' }
        }
      ]
    };
  };
})(window);
