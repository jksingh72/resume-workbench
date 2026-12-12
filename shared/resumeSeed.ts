import type { ResumeWorkbenchData } from './resumeTypes'

export function createInitialResumeWorkbenchData(): ResumeWorkbenchData {
  const now = '2026-12-10 10:15'

  return {
    templates: [
      {
        id: 'tpl-exec-clean',
        name: 'Executive Architecture Resume',
        version: 2,
        isDefault: true,
        format: 'docx',
        fileName: 'Executive_Architecture_v2.docx',
        description: 'Clean ATS-safe single-column executive layout with bold metrics and competency grid.',
        sectionsOrder: ['Professional Summary', 'Core Competencies', 'Experience', 'Key Initiatives', 'Education & Certifications'],
        styleNotes: 'Calibri 10.5pt body, 14pt navy headings, 0.6in margins, quantified impact bullets.',
        updatedAt: now,
      },
      {
        id: 'tpl-tech-lead',
        name: 'Principal Engineering & Cloud',
        version: 1,
        isDefault: false,
        format: 'docx',
        fileName: 'Principal_Cloud_v1.docx',
        description: 'Compact technical profile highlighting distributed systems, platform scale, and architecture leadership.',
        sectionsOrder: ['Summary', 'Technical Stack', 'Selected Experience', 'Architecture Highlights', 'Education'],
        styleNotes: 'Inter/Arial 10pt, compact spacing, skills grouped by domain.',
        updatedAt: now,
      },
      {
        id: 'tpl-advisory',
        name: 'Board & Advisory One-Pager',
        version: 1,
        isDefault: false,
        format: 'md',
        fileName: 'Advisory_OnePager_v1.md',
        description: 'High-impact one-page brief tailored for advisory and fractional leadership roles.',
        sectionsOrder: ['Executive Profile', 'Transformation Outcomes', 'Leadership Roles', 'Credentials'],
        styleNotes: 'Concise 1-page format focused on revenue, governance, and modernization outcomes.',
        updatedAt: now,
      },
    ],
    instructions: [
      {
        id: 'inst-compile',
        name: 'Master Experience Compilation v3',
        category: 'Master Compilation',
        version: 3,
        active: true,
        description: 'Parses multiple source resumes and write-ups into a unified flexible NoSQL Master Experience JSON document.',
        promptText:
          'You are an expert career data architect. Parse all provided source documents into a structured JSON object with keys: "candidate" ({name, email, phone, location, headline, summary}), "collections" (array of {id, key, title, items: [{id, title, subtitle, period, summary, bullets, tags}]}), and "conflicts" (array of {id, severity, title, description, sourceA, sourceB, resolved: false}). Preserve concrete metrics, dates, and technologies without inventing facts.',
        updatedAt: now,
      },
      {
        id: 'inst-enrich',
        name: 'Master Experience Enrichment v1',
        category: 'Master Enrichment',
        version: 1,
        active: true,
        description: 'Merges newly uploaded project write-ups or updated resumes into the existing Master Experience Dataset.',
        promptText:
          'Merge the newly provided source documents into the existing Master Experience JSON. Keep existing sections intact, enrich bullets with newly discovered metrics, add new custom sections when appropriate, and flag any date/title discrepancies in "conflicts". Return valid JSON matching the Master Experience schema.',
        updatedAt: now,
      },
      {
        id: 'inst-fitment',
        name: 'JD Fitment & Gap Analyzer v2',
        category: 'Fitment Analysis',
        version: 2,
        active: true,
        description: 'Evaluates candidate fit against a target Job Description and produces structured strengths, gaps, and keywords.',
        promptText:
          'Compare the Master Experience Dataset against the target Job Description. Return a JSON object with: "score" (0-100 integer), "recommendation" ("Strong Fit" | "Moderate Fit" | "Stretch"), "summary" (2-3 concise sentences), "strengths" (string[]), "gaps" (string[]), "keywordsMatched" (string[]), and "keywordsMissing" (string[]). Ground every claim in the dataset.',
        updatedAt: now,
      },
      {
        id: 'inst-gen-resume',
        name: 'Tailored Resume Generator v2',
        category: 'Resume Generation',
        version: 2,
        active: true,
        description: 'Drafts a tailored, ATS-aligned multi-section resume grounded strictly in the Master Experience Dataset.',
        promptText:
          'Create a tailored resume for the target Job Description using ONLY verified facts from the Master Experience Dataset. Follow the selected template section order. Return JSON: { "notes": "brief tailoring rationale", "sections": [{ "id": "sec-1", "title": "Section Title", "body": "markdown bullets or prose" }] }.',
        updatedAt: now,
      },
      {
        id: 'inst-refine',
        name: 'Section Impact & Conciseness Refiner v1',
        category: 'Section Refinement',
        version: 1,
        active: true,
        description: 'Tightens bullet points in a single resume section to maximize executive clarity and JD keyword resonance.',
        promptText:
          'Refine the selected resume section for maximum clarity, active verbs, and alignment with the Job Description without fabricating metrics. Return JSON: { "body": "refined markdown content" }.',
        updatedAt: now,
      },
    ],
    sources: [
      {
        id: 'SRC-01',
        fileName: 'Career History.docx',
        docType: 'Resume',
        version: 2,
        active: true,
        selectedForParse: true,
        wordCount: 412,
        uploadedAt: '2026-12-08 14:20',
        extractedText:
          'Hylifen — Principal Enterprise Architect & AI Platform Leader\nEmail: hylifen@example.com | Location: New York, NY\n\nExperience:\n- VP of Platform Architecture, Northstar Financial Systems (2022–Present): Led cloud & AI platform modernization across 14 engineering squads; cut deployment lead time by 62% and reduced annual cloud spend by $1.8M.\n- Principal Solutions Architect, Meridian Cloud Group (2019–2022): Led the Atlas architecture governance initiative (listed through Dec 2023 in legacy notes), establishing multi-region zero-trust blueprints for 40+ regulated banking workloads.',
      },
      {
        id: 'SRC-02',
        fileName: 'Project Portfolio.pdf',
        docType: 'Project Portfolio',
        version: 1,
        active: true,
        selectedForParse: true,
        wordCount: 295,
        uploadedAt: '2026-12-09 09:10',
        extractedText:
          'Selected Architecture Initiatives — Hylifen\n\n1. Atlas Architecture Governance Initiative (Completed Mar 2024): Unified enterprise review boards, automated FinOps & security guardrails across AWS and Azure, achieving 99.98% SLA across tier-1 payment pipelines.\n2. Enterprise GenAI Knowledge Workbench (2024–2026): Designed retrieval-augmented workflows and evaluation harnesses for 1,200+ analysts, accelerating RFP & research turnaround by 3.4x.',
      },
      {
        id: 'SRC-03',
        fileName: 'Skills Inventory.md',
        docType: 'Skills Inventory',
        version: 1,
        active: true,
        selectedForParse: true,
        wordCount: 165,
        uploadedAt: '2026-12-09 10:05',
        extractedText:
          '# Core Technical & Leadership Competencies\n- Cloud & Infrastructure: AWS, Azure, Kubernetes, Terraform, FinOps, Zero-Trust Security\n- AI & Data Platforms: LLM Orchestration, RAG, MongoDB, PostgreSQL, Event-Driven Architecture\n- Leadership: Architecture Governance, Executive Stakeholder Alignment, M&A Technical Due Diligence, Global Team Scaling',
      },
    ],
    masterDataset: {
      _id: 'dataset_hylifen_01',
      label: 'Hylifen Master Experience',
      candidate: {
        name: 'Hylifen',
        email: 'hylifen@example.com',
        phone: '+1 (555) 234-8901',
        location: 'New York, NY',
        headline: 'Principal Enterprise Architect & AI Platform Leader',
        summary:
          'Enterprise technology executive with 15+ years scaling cloud-native platforms, AI knowledge systems, and architecture governance across regulated financial and SaaS enterprises.',
      },
      readyForResumes: true,
      lastParsedAt: now,
      lastPromptUsed: 'Master Experience Compilation v3',
      collections: [
        {
          id: 'col-exp',
          key: 'experience',
          title: 'Professional Experience',
          description: 'Chronological leadership and engineering roles',
          items: [
            {
              id: 'exp-1',
              title: 'VP of Platform Architecture',
              subtitle: 'Northstar Financial Systems',
              period: '2022 – Present',
              summary: 'Enterprise cloud, AI workbench, and engineering enablement across 14 squads.',
              bullets: [
                'Architected enterprise GenAI Knowledge Workbench serving 1,200+ analysts, accelerating research turnaround by 3.4x.',
                'Led multi-region cloud modernization that cut release lead time by 62% and reduced annual cloud spend by $1.8M.',
              ],
              tags: ['AI Platforms', 'Cloud Modernization', 'FinOps', 'Leadership'],
            },
            {
              id: 'exp-2',
              title: 'Principal Solutions Architect',
              subtitle: 'Meridian Cloud Group',
              period: '2019 – 2022',
              summary: 'Enterprise architecture standards and regulated banking cloud migrations.',
              bullets: [
                'Spearheaded the Atlas Architecture Governance Initiative across 40+ tier-1 regulated workloads achieving 99.98% availability.',
                'Established zero-trust landing zones and automated policy-as-code compliance pipelines on AWS and Azure.',
              ],
              tags: ['Governance', 'AWS', 'Azure', 'Zero-Trust'],
            },
          ],
        },
        {
          id: 'col-projects',
          key: 'key_initiatives',
          title: 'Key Initiatives & Programs',
          description: 'Flagship delivery programs with measurable business outcomes',
          items: [
            {
              id: 'proj-1',
              title: 'Atlas Architecture Governance Initiative',
              subtitle: 'Enterprise Guardrails & FinOps',
              period: '2021 – Mar 2024',
              bullets: [
                'Standardized architectural decision records (ADRs) and automated cost/security checks across 40+ services.',
              ],
              tags: ['FinOps', 'Governance', 'SLA 99.98%'],
            },
          ],
        },
        {
          id: 'col-skills',
          key: 'competencies',
          title: 'Core Competencies & Tech Stack',
          description: 'Grouped capabilities for keyword alignment',
          items: [
            {
              id: 'sk-1',
              title: 'Cloud & Distributed Systems',
              tags: ['AWS', 'Azure', 'Kubernetes', 'Terraform', 'Event-Driven Architecture', 'Zero-Trust'],
            },
            {
              id: 'sk-2',
              title: 'AI & Data Platforms',
              tags: ['LLM Orchestration', 'RAG', 'Evaluation Harnesses', 'MongoDB', 'PostgreSQL'],
            },
          ],
        },
        {
          id: 'col-edu',
          key: 'education_certifications',
          title: 'Education & Certifications',
          items: [
            {
              id: 'edu-1',
              title: 'M.S. in Computer Science',
              subtitle: 'Distributed Systems Focus',
              period: 'Completed',
              tags: ['AWS Solutions Architect Professional', 'TOGAF'],
            },
          ],
        },
      ],
      conflicts: [
        {
          id: 'conf-1',
          severity: 'Blocking',
          title: 'Atlas project end date differs across sources',
          description: 'Atlas governance project end date is listed as Dec 2023 in Career History and Mar 2024 in Project Portfolio.',
          sourceA: 'SRC-01 Career History.docx v2: Led the Atlas architecture governance initiative (listed through Dec 2023).',
          sourceB: 'SRC-02 Project Portfolio.pdf v1: Atlas Architecture Governance Initiative (Completed Mar 2024).',
          resolved: false,
        },
        {
          id: 'conf-2',
          severity: 'Advisory',
          title: 'Optional project budget not documented',
          description: 'Program budget figures are omitted for the GenAI Knowledge Workbench initiative.',
          resolved: false,
        },
      ],
    },
    jobs: [
      {
        id: 'MA-310',
        company: 'Meridian Advisory',
        title: 'Head of Enterprise AI & Cloud Architecture',
        location: 'New York, NY (Hybrid)',
        jdFileName: 'Meridian_Advisory_JD.txt',
        jdText:
          'Meridian Advisory is seeking a Head of Enterprise AI & Cloud Architecture to lead platform modernization, AI workflow adoption, and FinOps governance across global client portfolios. Requirements: 12+ years in enterprise architecture, hands-on leadership with LLM/RAG platforms, AWS/Azure multi-region systems, measurable cloud cost optimization, and executive stakeholder communication.',
        addedAt: '2026-12-09 11:00',
        fitment: {
          score: 91,
          recommendation: 'Strong Fit',
          analyzedAt: '2026-12-09 11:05',
          promptUsed: 'JD Fitment & Gap Analyzer v2',
          summary:
            'Hylifen aligns closely with Meridian Advisory’s mandate across enterprise AI platforms, multi-region cloud governance, and quantified FinOps savings ($1.8M). Minor opportunity to highlight client-facing advisory engagements explicitly.',
          strengths: [
            'Direct ownership of an Enterprise GenAI Knowledge Workbench serving 1,200+ analysts (3.4x speedup).',
            'Proven multi-cloud governance (Atlas initiative, 99.98% SLA) and $1.8M cloud FinOps reduction.',
            'Strong executive communication and cross-squad technical leadership across 14 squads.',
          ],
          gaps: [
            'Highlight external/client-facing advisory revenue impact more explicitly in the executive summary.',
          ],
          keywordsMatched: ['Enterprise Architecture', 'AI/RAG Platforms', 'AWS', 'Azure', 'FinOps', 'Governance'],
          keywordsMissing: ['Client Advisory P&L'],
          proceedConfirmed: true,
        },
        versions: [
          {
            id: 'V1',
            label: 'V1 — Initial Tailored Draft',
            createdAt: '2026-12-09 11:15',
            templateId: 'tpl-exec-clean',
            promptUsed: 'Tailored Resume Generator v2',
            notes: 'Focused on AI Workbench + FinOps governance metrics aligned to Meridian Advisory.',
            sections: [
              {
                id: 's-sum',
                title: 'Professional Summary',
                body: 'Principal Enterprise Architect & AI Platform Leader with 15+ years modernizing regulated financial platforms, delivering production GenAI workbenches (3.4x analyst throughput), and institutionalizing multi-cloud FinOps governance ($1.8M annual savings).',
              },
              {
                id: 's-comp',
                title: 'Core Competencies',
                body: 'Enterprise Architecture · GenAI & RAG Platforms · AWS & Azure Multi-Region · FinOps & Cloud Governance · Zero-Trust Security · MongoDB & Data Platforms · Executive Advisory',
              },
              {
                id: 's-exp',
                title: 'Experience',
                body: '**VP of Platform Architecture — Northstar Financial Systems (2022–Present)**\n- Architected enterprise GenAI Knowledge Workbench for 1,200+ analysts, accelerating research & RFP turnaround by 3.4x.\n- Led cloud platform modernization across 14 squads, reducing deployment lead time by 62% and cutting annual cloud spend by $1.8M.\n\n**Principal Solutions Architect — Meridian Cloud Group (2019–2022)**\n- Directed the Atlas Architecture Governance Initiative across 40+ regulated banking workloads achieving 99.98% availability.\n- Built zero-trust multi-region landing zones and automated policy-as-code guardrails on AWS and Azure.',
              },
              {
                id: 's-edu',
                title: 'Education & Certifications',
                body: 'M.S. in Computer Science · AWS Solutions Architect Professional · TOGAF Certified',
              },
            ],
          },
        ],
        finalVersionId: 'V1',
        trackingNotes: [
          {
            id: 'tn-1',
            createdAt: '2026-12-09 15:30',
            text: 'Submitted tailored V1 resume via executive recruiter; intro call scheduled with Managing Partner next Tuesday.',
          },
        ],
      },
      {
        id: 'HF-204',
        company: 'Harbor Finance',
        title: 'VP, Cloud Platform & Data Engineering',
        location: 'Remote / Boston, MA',
        jdText:
          'Harbor Finance seeks a VP of Cloud Platform & Data Engineering to modernize core trading data pipelines, strengthen cloud resilience, and scale Kubernetes & NoSQL data engineering practices.',
        addedAt: '2026-12-10 08:45',
        fitment: {
          score: 84,
          recommendation: 'Strong Fit',
          analyzedAt: '2026-12-10 08:50',
          promptUsed: 'JD Fitment & Gap Analyzer v2',
          summary:
            'Strong match on cloud resilience, Kubernetes, MongoDB/PostgreSQL platforms, and financial-services architecture. Recommend emphasizing low-latency data pipeline metrics.',
          strengths: [
            'Regulated financial systems track record at Northstar and Meridian.',
            'Hands-on MongoDB, PostgreSQL, and Kubernetes platform scale.',
          ],
          gaps: [
            'Low-latency trading pipeline throughput numbers not yet highlighted.',
          ],
          keywordsMatched: ['Cloud Platform', 'Kubernetes', 'MongoDB', 'Resilience', 'Financial Services'],
          keywordsMissing: ['Low-Latency Trading Pipelines'],
          proceedConfirmed: false,
        },
        versions: [],
        trackingNotes: [],
      },
    ],
    config: {
      mongoUri: '',
      mongoDbName: 'resume_workbench',
      aiMode: 'hybrid',
      aiProvider: 'openai',
      aiModel: 'gpt-4o-mini',
      aiApiKey: '',
      aiBaseUrl: '',
      exportFolder: '',
      candidateName: 'Hylifen',
    },
    updatedAt: now,
  }
}
