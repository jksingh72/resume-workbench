(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});
  RW.screens = RW.screens || {};

  function runCombinedFitment(job, master, ins) {
    const text = job.description || '';
    const hasFinance = /financ|regulat/i.test(text);
    const hasCloud = /cloud/i.test(text);

    job.analysis = {
      runAt: RW.store.nowStamp(),
      instructionUsed: 'Job Analysis (Combined)',
      roleSummary: `${job.title} at ${job.company} guiding enterprise architecture strategy, governance standards, and cross-functional delivery.`,
      leadershipScope: 'Lead cross-functional architecture and delivery teams with executive stakeholder alignment.',
      domain: hasFinance ? 'Regulated financial services' : 'Enterprise technology & cloud platforms',
      qualifications: hasFinance ? 'Leadership & regulated financial-services experience required; cloud preferred.' : 'Enterprise architecture governance and leadership required.',
      keywords: ['Enterprise AI strategy', 'Architecture governance', 'Cross-functional leadership', hasCloud ? 'Cloud architecture' : 'Technical roadmaps', hasFinance ? 'Regulated financial services' : 'Delivery standards'],
      requirements: [
        { id: 'REQ-01', label: 'Enterprise AI strategy', category: 'Required', excerpt: 'guide enterprise AI strategy / AI adoption and translate business priorities into roadmaps' },
        { id: 'REQ-02', label: 'Architecture governance', category: 'Required', excerpt: 'establish or strengthen architecture governance standards' },
        { id: 'REQ-03', label: 'Cross-functional team leadership', category: 'Required', excerpt: 'lead or mentor cross-functional delivery teams' },
        hasFinance
          ? { id: 'REQ-04', label: 'Regulated financial-services experience', category: 'Required', excerpt: 'requires experience in regulated financial services' }
          : { id: 'REQ-04', label: 'Enterprise technical roadmapping', category: 'Required', excerpt: 'translate business priorities into multi-region architecture roadmaps' },
        { id: 'REQ-05', label: 'Cloud architecture', category: 'Preferred', excerpt: hasCloud ? 'Cloud architecture experience highlighted/preferred.' : 'Not specified in posting — marked Needs review.' }
      ]
    };

    const rows = [
      { reqId: 'REQ-01', requirement: job.analysis.requirements[0].label, weight: 30, status: 'Supported', contribution: 30, masterSection: 'summary', evidence: `${master.label} — Executive Summary & Roles`, explanation: 'Directly supported by AI strategy and enterprise roadmap evidence.' },
      { reqId: 'REQ-02', requirement: job.analysis.requirements[1].label, weight: 25, status: 'Supported', contribution: 25, masterSection: 'projects', evidence: `${master.label} — Projects: Atlas Governance`, explanation: 'Directly supported by architecture review board and delivery standards.' },
      { reqId: 'REQ-03', requirement: job.analysis.requirements[2].label, weight: 25, status: 'Supported', contribution: 25, masterSection: 'roles', evidence: `${master.label} — Career Roles: Northstar Systems`, explanation: 'Directly supported by Enterprise Architecture Director leadership scope.' },
      hasFinance
        ? { reqId: 'REQ-04', requirement: 'Regulated financial-services experience', weight: 20, status: 'Unsupported', contribution: 0, masterSection: null, evidence: `No supporting evidence in ${master.label}`, explanation: 'Finance-sector experience is absent from Master Dataset; disclosed honestly as a gap.' }
        : { reqId: 'REQ-04', requirement: job.analysis.requirements[3].label, weight: 20, status: 'Supported', contribution: 20, masterSection: 'projects', evidence: `${master.label} — Projects & Roles`, explanation: 'Supported by cloud modernization and technology roadmapping evidence.' }
    ];
    const score = rows.reduce((s, r) => s + r.contribution, 0);

    job.fitment = {
      runAt: RW.store.nowStamp(),
      masterVersionId: master.id,
      masterLabel: master.label,
      instructionUsed: ins ? `${ins.name} v${ins.version}` : 'Job Fitment v2',
      score,
      strengths: [
        'Verified enterprise AI strategy and practical technology roadmapping.',
        'Direct leadership of enterprise architecture governance and review boards.',
        'Cross-functional leadership across delivery teams.'
      ],
      gaps: hasFinance
        ? [`No verified regulated financial-services experience in ${master.label}. Never invent finance credentials.`]
        : ['No major required capability gaps identified; tailor emphasis during Resume Build.'],
      recommendations: [
        'Lead summary with architecture governance and executive roadmap delivery.',
        'Emphasize cross-functional stakeholder alignment.'
      ],
      rows,
      preferred: [
        { reqId: 'REQ-05', requirement: 'Cloud architecture', status: 'Supported', masterSection: 'skills', evidence: `${master.label} — Skills & Projects`, explanation: 'Shown separately as a preferred qualification; not added to core weighted denominator.' }
      ]
    };
    job.analysisOutdated = false;
    job.fitmentOutdated = false;
    if (!job.versions.length) job.status = 'Fitment Completed';
    job.updated = RW.store.todayDate();
  }

  function detectUnsupportedClaims(text) {
    const flags = [];
    if (/financ|bank|wall street|goldman|jpmorgan/i.test(text)) {
      flags.push('Potential unsupported claim: Financial-services experience is not supported by Master Dataset.');
    }
    if (/mba|ph\.?d|aws certified/i.test(text)) {
      flags.push('Potential unsupported credential: Degrees/certifications are absent from Master Dataset.');
    }
    return flags;
  }

  function computeLineDiff(aText, bText) {
    const aLines = (aText || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const bLines = (bText || '').split('\n').map((s) => s.trim()).filter(Boolean);
    return {
      removed: aLines.filter((l) => !bLines.includes(l)),
      added: bLines.filter((l) => !aLines.includes(l))
    };
  }

  /* ==================== UNIFIED RESUME CREATION PIPELINE (C01) ==================== */
  RW.screens.c01 = function renderResumeCreation(main, params) {
    const st = RW.store.get();
    const f = st.ui.filters.c01;
    const uiCfg = st.ui.creationUi || (st.ui.creationUi = {
      jobsCollapsed: false,
      fitmentCollapsed: false,
      fitmentTab: 'matrix',
      buildTab: 'workbench'
    });

    if (params && params.job && RW.store.getJob(params.job)) {
      RW.store.setActiveJob(params.job);
    }
    if (params && params.tab && ['workbench', 'versions', 'final'].includes(params.tab)) {
      uiCfg.buildTab = params.tab;
    }

    // Transient UI state scoped to this render lifecycle
    let activeVersionId = (params && params.version) || null;
    let wbLeftTab = 'wb-jd';
    let wbCenterMode = 'preview'; // preview | edit
    let wbZoom = 100;
    let wbRefineScope = 'general';
    let wbRefineSection = 'summary';
    let wbRefinePrompt = '';
    let wbMobileDrawer = 'none';
    let wbEditSections = null;

    let compareSet = [];
    let compareSync = true;
    let compareSubTab = 'content'; // content | formatting
    let finalCandidateId = null;
    let exportFmt = 'PDF';

    let genState = 'idle'; // idle | running | failed | cancelled | completed
    let genStageIdx = 0;
    let genTimer = null;
    const genStages = ['Preparing Inputs', 'Drafting Content', 'Applying Format', 'Checking Content'];

    let fitmentInsId = '';
    let expandedReqId = null;
    let trackingDrafts = {};

    function setActiveSidebarAnchor(anchorId) {
      document.querySelectorAll('#module-sidebar [data-nav-anchor]').forEach((a) => {
        if (a.dataset.navAnchor === anchorId) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }

    function scrollToSection(anchorId) {
      setActiveSidebarAnchor(anchorId);
      if (anchorId === 'sec-jobs' && uiCfg.jobsCollapsed) {
        uiCfg.jobsCollapsed = false;
        RW.store.save();
        draw();
      } else if (anchorId === 'sec-fitment' && uiCfg.fitmentCollapsed) {
        uiCfg.fitmentCollapsed = false;
        RW.store.save();
        draw();
      }
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    }

    RW.jumpCreationSection = scrollToSection;

    function resetJobTransient(job) {
      activeVersionId = job ? (job.finalVersionId || (job.versions[job.versions.length - 1] && job.versions[job.versions.length - 1].id) || null) : null;
      wbCenterMode = 'preview';
      wbEditSections = null;
      wbRefinePrompt = '';
      finalCandidateId = activeVersionId;
      compareSet = job && job.versions.length >= 2 ? [job.versions[0].id, job.versions[job.versions.length - 1].id] : [];
      genState = 'idle';
      clearTimeout(genTimer);
      expandedReqId = null;
    }

    /* ---------- Inline Modal: Add / Edit Job Opportunity (Upload JD File OR Paste Text) ---------- */
    function openJobModal(existingJob) {
      const isNew = !existingJob;
      const draft = {
        company: existingJob ? existingJob.company : '',
        title: existingJob ? existingJob.title : '',
        location: existingJob ? existingJob.location : '',
        reference: existingJob ? existingJob.reference : '',
        descriptionMethod: existingJob ? (existingJob.descriptionMethod || 'paste') : 'paste',
        descriptionFileName: existingJob ? (existingJob.descriptionFileName || '') : '',
        description: existingJob ? (existingJob.description || '') : ''
      };
      const origDesc = existingJob ? existingJob.description : '';
      let modalErr = '';

      function renderModalBody(dlg) {
        const body = dlg.querySelector('.dialog-body');
        body.innerHTML = `
          ${modalErr ? `<div class="banner banner-danger mb-12 small">${RW.ui.esc(modalErr)}</div>` : ''}
          ${existingJob && existingJob.fitment ? '<div class="banner banner-warn mb-12 small">Editing an analyzed job description flags prior fitment as <strong>Outdated</strong> without removing saved resumes.</div>' : ''}
          <div class="form-grid-2">
            <div class="field">
              <label for="jm-comp">Company <span class="req-star">*</span></label>
              <input id="jm-comp" class="input" type="text" value="${RW.ui.esc(draft.company)}" placeholder="e.g., Apex Cloud Systems" />
            </div>
            <div class="field">
              <label for="jm-title">Job Title <span class="req-star">*</span></label>
              <input id="jm-title" class="input" type="text" value="${RW.ui.esc(draft.title)}" placeholder="e.g., VP, Enterprise Architecture" />
            </div>
            <div class="field">
              <label for="jm-loc">Location</label>
              <input id="jm-loc" class="input" type="text" value="${RW.ui.esc(draft.location)}" placeholder="e.g., Remote / New York" />
            </div>
            <div class="field">
              <label for="jm-ref">Job Reference</label>
              <input id="jm-ref" class="input" type="text" value="${RW.ui.esc(draft.reference)}" placeholder="e.g., AC-402" />
            </div>
          </div>

          <div class="field" style="margin-bottom:0">
            <label>Job Description Input <span class="req-star">*</span></label>
            <div class="row mb-8" style="gap:8px">
              <label class="chip" style="cursor:pointer;padding:6px 12px">
                <input type="radio" name="jm-method" value="paste" ${draft.descriptionMethod === 'paste' ? 'checked' : ''} /> Paste JD Text
              </label>
              <label class="chip" style="cursor:pointer;padding:6px 12px">
                <input type="radio" name="jm-method" value="upload" ${draft.descriptionMethod === 'upload' ? 'checked' : ''} /> Upload JD File (${RW.ui.esc(RW.FILE_POLICY.job.label)})
              </label>
            </div>
            ${draft.descriptionMethod === 'upload' ? `
              <input id="jm-file" type="file" accept=".pdf,.docx,.txt,.md" class="input mb-8" />
              <div class="row mb-8" style="gap:6px">
                <button type="button" class="btn btn-sm" id="jm-sim-jd">Simulate Valid JD Upload (Apex-Cloud-JD.pdf)</button>
                <button type="button" class="btn btn-sm" id="jm-sim-bad">Simulate Invalid File</button>
              </div>
              ${draft.descriptionFileName ? `<div class="small mb-8" style="color:var(--success-fg)"><strong>Loaded file:</strong> ${RW.ui.esc(draft.descriptionFileName)}</div>` : ''}
            ` : ''}
            <textarea id="jm-desc" class="textarea" style="min-height:145px" placeholder="Paste the full job description text here (or upload a JD file above)...">${RW.ui.esc(draft.description)}</textarea>
          </div>
        `;

        body.querySelector('#jm-comp').addEventListener('input', (e) => { draft.company = e.target.value; });
        body.querySelector('#jm-title').addEventListener('input', (e) => { draft.title = e.target.value; });
        body.querySelector('#jm-loc').addEventListener('input', (e) => { draft.location = e.target.value; });
        body.querySelector('#jm-ref').addEventListener('input', (e) => { draft.reference = e.target.value; });
        body.querySelector('#jm-desc').addEventListener('input', (e) => { draft.description = e.target.value; });
        body.querySelectorAll('[name="jm-method"]').forEach((r) => {
          r.addEventListener('change', () => {
            draft.descriptionMethod = r.value;
            modalErr = '';
            renderModalBody(dlg);
          });
        });

        if (body.querySelector('#jm-file')) {
          body.querySelector('#jm-file').addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const v = RW.store.validateFile(file.name, file.size, 'job');
            if (!v.ok) { modalErr = v.error; renderModalBody(dlg); return; }
            modalErr = '';
            draft.descriptionFileName = file.name;
            draft.description = `Uploaded JD from ${file.name}: Seeking an enterprise architecture leader to drive AI strategy, cloud architecture governance, and cross-functional delivery teams.`;
            renderModalBody(dlg);
          });
          body.querySelector('#jm-sim-jd').addEventListener('click', () => {
            modalErr = '';
            draft.descriptionFileName = 'Apex-Cloud-JD.pdf';
            draft.description = 'Apex Cloud Systems seeks a VP of Enterprise Architecture to guide enterprise AI strategy, establish architecture governance, and lead cross-functional cloud platform teams. Cloud architecture and executive technical roadmapping required.';
            if (!draft.company) draft.company = 'Apex Cloud Systems';
            if (!draft.title) draft.title = 'VP, Enterprise Architecture';
            renderModalBody(dlg);
          });
          body.querySelector('#jm-sim-bad').addEventListener('click', () => {
            const v = RW.store.validateFile('jd-archive.zip', 24 * 1024 * 1024, 'job');
            modalErr = v.error;
            renderModalBody(dlg);
          });
        }
      }

      RW.ui.openDialog({
        title: isNew ? 'Add Job Opportunity' : `Edit Job — ${existingJob.company}`,
        bodyHtml: '',
        footerHtml: `
          <button type="button" class="btn" data-act="cancel">Cancel</button>
          <button type="button" class="btn" data-act="save">Save Job</button>
          <button type="button" class="btn btn-primary" data-act="save-fit">Save &amp; Run Fitment →</button>
        `,
        onMount(dlg) {
          renderModalBody(dlg);
          const commit = (andRunFitment) => {
            if (!draft.company.trim() || !draft.title.trim()) {
              modalErr = 'Company and Job Title are required.';
              renderModalBody(dlg);
              return;
            }
            if (andRunFitment && !draft.description.trim()) {
              modalErr = 'Provide a job description (paste text or upload a file) before running Fitment Analysis.';
              renderModalBody(dlg);
              return;
            }

            let targetJob = existingJob;
            if (isNew) {
              const newId = draft.reference.trim() || `JOB-${101 + st.jobs.length}`;
              targetJob = {
                id: newId,
                company: draft.company.trim(),
                title: draft.title.trim(),
                location: draft.location.trim(),
                reference: draft.reference.trim() || newId,
                status: draft.description.trim() ? 'Ready for Analysis' : 'New',
                updated: RW.store.todayDate(),
                descriptionMethod: draft.descriptionMethod,
                descriptionFileName: draft.descriptionFileName,
                description: draft.description.trim(),
                analysisOutdated: false,
                fitmentOutdated: false,
                proceedConfirmed: false,
                decision: null,
                analysis: null,
                fitment: null,
                additionalInputs: [],
                genConfig: {
                  templateId: (RW.store.getDefaultTemplate() || {}).id || 'TPL-01',
                  masterVersionId: (RW.store.getLatestPublishedMaster() || {}).id || 'M-v3',
                  instructionId: (RW.store.getDefaultInstructionForStage('generation') || {}).id || 'INS-05',
                  targetLength: '2 pages',
                  extraInstructions: '',
                  useFitmentRecs: true,
                  validateAgainstSource: true
                },
                versions: [],
                finalVersionId: null,
                activity: [],
                tracker: { statusText: 'New opportunity captured', updatedAt: RW.store.todayDate() }
              };
              st.jobs.unshift(targetJob);
            } else {
              targetJob.company = draft.company.trim();
              targetJob.title = draft.title.trim();
              targetJob.location = draft.location.trim();
              targetJob.reference = draft.reference.trim() || targetJob.id;
              targetJob.descriptionMethod = draft.descriptionMethod;
              targetJob.descriptionFileName = draft.descriptionFileName;
              targetJob.description = draft.description.trim();
              targetJob.updated = RW.store.todayDate();
              if (targetJob.description !== origDesc && targetJob.fitment) {
                RW.store.markJobDescriptionChanged(targetJob.id);
              }
            }

            RW.store.setActiveJob(targetJob.id);
            resetJobTransient(targetJob);

            if (andRunFitment) {
              const master = RW.store.getLatestPublishedMaster();
              const ins = RW.store.getDefaultInstructionForStage('fitment');
              if (master) {
                runCombinedFitment(targetJob, master, ins);
                uiCfg.fitmentCollapsed = false;
              }
            }

            RW.store.save();
            RW.shell.render('c01');
            RW.ui.closeDialog('save');
            RW.ui.toast(andRunFitment ? `Saved "${targetJob.company}" and completed Fitment Analysis.` : `Saved "${targetJob.company}".`, 'success');
            draw();
            if (andRunFitment) scrollToSection('sec-fitment');
          };

          dlg.querySelector('[data-act="cancel"]').addEventListener('click', () => RW.ui.closeDialog('cancel'));
          dlg.querySelector('[data-act="save"]').addEventListener('click', () => commit(false));
          dlg.querySelector('[data-act="save-fit"]').addEventListener('click', () => commit(true));
        }
      });
    }

    /* ---------- Inline Modal: Add Job-Specific Context / Input (replaces separate C08) ---------- */
    function openAddInputModal(job) {
      let type = 'Additional Experience';
      let text = '';
      let sourceRef = 'Project Portfolio v1';
      let scope = 'job_only';

      RW.ui.openDialog({
        title: `Add Context / Input — ${job.company}`,
        bodyHtml: `
          <p class="small muted" style="margin-top:0">Attach job-specific notes or verified project highlights. Defaults to Current Job Only (never silently modifies Master Dataset).</p>
          <div class="field">
            <label for="ai-type">Input Type</label>
            <select id="ai-type" class="select">
              ${['Additional Experience', 'General Instruction', 'Section Instruction', 'Correction', 'Formatting Request'].map((t) => `<option value="${t}">${t}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="ai-text">Details <span class="req-star">*</span></label>
            <textarea id="ai-text" class="textarea" style="min-height:90px" placeholder="e.g., Highlight the Atlas governance initiative completed March 2024."></textarea>
          </div>
          <div class="field">
            <label for="ai-src">Supporting Source Reference</label>
            <input id="ai-src" class="input" type="text" value="${RW.ui.esc(sourceRef)}" />
          </div>
          <div class="field" style="margin-bottom:0">
            <label>Scope</label>
            <div class="stack" style="gap:6px">
              <label class="row small" style="cursor:pointer"><input type="radio" name="ai-scope" value="job_only" checked /> <strong>Current Job Only (Default)</strong></label>
              <label class="row small" style="cursor:pointer"><input type="radio" name="ai-scope" value="propose_master" /> <strong>Also queue enrichment note in Resume Data Setup</strong></label>
            </div>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn" data-act="cancel">Cancel</button>
          <button type="button" class="btn btn-primary" data-act="add">Attach Input</button>
        `,
        onMount(dlg) {
          dlg.querySelector('#ai-type').addEventListener('change', (e) => { type = e.target.value; });
          dlg.querySelector('#ai-text').addEventListener('input', (e) => { text = e.target.value; });
          dlg.querySelector('#ai-src').addEventListener('input', (e) => { sourceRef = e.target.value; });
          dlg.querySelectorAll('[name="ai-scope"]').forEach((r) => r.addEventListener('change', () => { scope = r.value; }));
          dlg.querySelector('[data-act="cancel"]').addEventListener('click', () => RW.ui.closeDialog('cancel'));
          dlg.querySelector('[data-act="add"]').addEventListener('click', () => {
            if (!text.trim()) { RW.ui.toast('Enter input details before attaching.', 'error'); return; }
            const entry = { id: `INP-${Date.now()}`, type, text: text.trim(), sourceRef: sourceRef.trim() || 'User-provided', scope, appliedInVersion: null };
            job.additionalInputs.push(entry);
            if (scope === 'propose_master') {
              st.pendingMasterEnrichments.push({ id: entry.id, jobId: job.id, jobCompany: job.company, text: entry.text, sourceRef: entry.sourceRef, date: RW.store.todayDate() });
            }
            RW.store.save();
            RW.ui.closeDialog('add');
            RW.ui.toast(scope === 'propose_master' ? 'Attached to job AND queued in Resume Data Setup.' : `Attached input to ${job.company}.`, 'success');
            draw();
          });
        }
      });
    }

    function draw() {
      const job = RW.store.getActiveJob();
      if (!job) {
        main.innerHTML = `<div class="empty-state"><h3>No Job Opportunities</h3><p>Add a job description by uploading a file or pasting text to get started.</p><button type="button" class="btn btn-primary" id="empty-add-job">+ Add Job Opportunity</button></div>`;
        main.querySelector('#empty-add-job').addEventListener('click', () => openJobModal(null));
        return;
      }

      if (!activeVersionId || !job.versions.some((v) => v.id === activeVersionId)) {
        activeVersionId = job.finalVersionId || (job.versions[job.versions.length - 1] && job.versions[job.versions.length - 1].id) || null;
      }
      if (!finalCandidateId || !job.versions.some((v) => v.id === finalCandidateId)) {
        finalCandidateId = job.finalVersionId || activeVersionId;
      }
      compareSet = compareSet.filter((id) => job.versions.some((v) => v.id === id));
      if (compareSet.length < 2 && job.versions.length >= 2) {
        compareSet = [job.versions[0].id, job.versions[job.versions.length - 1].id];
      }

      const master = RW.store.getLatestPublishedMaster();
      const fitmentInstructions = RW.store.getActiveInstructionsByStage('fitment');
      if (!fitmentInstructions.some((i) => i.id === fitmentInsId)) {
        fitmentInsId = fitmentInstructions[0] ? fitmentInstructions[0].id : '';
      }
      const activeTpls = RW.store.getActiveTemplates();
      const genInstructions = RW.store.getActiveInstructionsByStage('generation');
      const filteredJobs = st.jobs.filter((j) =>
        !f.search || j.company.toLowerCase().includes(f.search.toLowerCase()) || j.title.toLowerCase().includes(f.search.toLowerCase()) || j.reference.toLowerCase().includes(f.search.toLowerCase())
      );

      const allCollapsed = uiCfg.jobsCollapsed && uiCfg.fitmentCollapsed;
      const curVer = job.versions.find((v) => v.id === activeVersionId) || null;
      const pendingJobInputs = (job.additionalInputs || []).filter((x) => !x.appliedInVersion);

      const canGenerate = Boolean(master && activeTpls.length && genInstructions.length && job.fitment && !job.fitmentOutdated && job.proceedConfirmed && genState !== 'running');

      /* ---------- Render Section 3 Tab Body ---------- */
      let buildBodyHtml = '';
      if (!job.versions.length) {
        buildBodyHtml = `
          <div class="empty-state">
            <h3>No Resume Versions for ${RW.ui.esc(job.company)} Yet</h3>
            <p>${job.proceedConfirmed ? 'Choose your template and prompt in the Generate Draft strip above and click Generate Draft.' : 'Run Fitment Analysis in Section 2 and confirm Proceed to unlock Resume Generation.'}</p>
            ${!job.proceedConfirmed ? '<button type="button" class="btn btn-primary" id="s3-go-fitment">Go to Fitment Analysis ↑</button>' : ''}
          </div>
        `;
      } else if (uiCfg.buildTab === 'workbench' && curVer) {
        if (wbCenterMode === 'edit' && !wbEditSections) {
          wbEditSections = Object.assign({}, curVer.sections);
        }
        buildBodyHtml = `
          <div class="workbench-toolbar">
            <div class="row">
              <label for="wb-ver-sel" class="small fw-600">Version:</label>
              <select id="wb-ver-sel" class="select" style="width:auto;padding:5px 9px">
                ${job.versions.map((v) => `<option value="${v.id}" ${v.id === curVer.id ? 'selected' : ''}>${v.id}${v.parentId ? ' (from ' + v.parentId + ')' : ''}${job.finalVersionId === v.id ? ' ★ Final' : ''}</option>`).join('')}
              </select>
              ${job.finalVersionId === curVer.id ? RW.ui.statusBadge('Current Final') : '<span class="badge">Working Draft</span>'}
              <label for="wb-tpl-sel" class="small fw-600">Format:</label>
              <select id="wb-tpl-sel" class="select" style="width:auto;padding:5px 9px" title="Switching format creates a new formatted version without changing facts">
                ${activeTpls.map((t) => `<option value="${t.id}" ${t.id === curVer.templateId ? 'selected' : ''}>${RW.ui.esc(t.name)} v${t.version}</option>`).join('')}
              </select>
            </div>
            <div class="row" style="gap:6px">
              <button type="button" class="btn btn-sm" id="wb-to-versions">Versions &amp; Compare (${job.versions.length})</button>
              <button type="button" class="btn btn-sm btn-primary" id="wb-to-final">Review as Final →</button>
            </div>
          </div>

          ${curVer.factualFlags && curVer.factualFlags.length ? `
            <div class="banner banner-danger mb-12 small">
              <strong>Factual Integrity Warning(s) on ${RW.ui.esc(curVer.id)}:</strong>
              ${curVer.factualFlags.map((fl) => `<div>• ${RW.ui.esc(fl)}</div>`).join('')}
            </div>
          ` : ''}

          <div class="workbench-drawer-controls">
            <button type="button" class="btn btn-sm ${wbMobileDrawer === 'left' ? 'btn-primary' : ''}" id="wb-mob-left">${wbMobileDrawer === 'left' ? 'Hide' : 'Show'} Job Context Drawer</button>
            <button type="button" class="btn btn-sm ${wbMobileDrawer === 'right' ? 'btn-primary' : ''}" id="wb-mob-right">${wbMobileDrawer === 'right' ? 'Hide' : 'Show'} Refinement Drawer</button>
          </div>

          <div class="workbench-grid">
            <section class="wb-panel wb-panel-left ${wbMobileDrawer === 'left' ? 'is-drawer-open' : ''}" aria-label="Job context panel">
              <div class="wb-panel-header">
                <strong class="small">Job Context</strong>
                <span class="small muted">${RW.ui.esc(job.reference)}</span>
              </div>
              <div class="tablist" role="tablist" aria-label="Job context tabs" style="padding:0 6px">
                <button type="button" role="tab" id="tab-wb-jd" data-tab-key="wb-jd" aria-selected="${wbLeftTab === 'wb-jd' ? 'true' : 'false'}" style="padding:8px 9px;font-size:12.5px">Job Desc</button>
                <button type="button" role="tab" id="tab-wb-fit" data-tab-key="wb-fit" aria-selected="${wbLeftTab === 'wb-fit' ? 'true' : 'false'}" style="padding:8px 9px;font-size:12.5px">Fitment</button>
                <button type="button" role="tab" id="tab-wb-ev" data-tab-key="wb-ev" aria-selected="${wbLeftTab === 'wb-ev' ? 'true' : 'false'}" style="padding:8px 9px;font-size:12.5px">Provenance</button>
              </div>
              <div class="wb-panel-body small">
                <div role="tabpanel" data-panel-for="tab-wb-jd" aria-labelledby="tab-wb-jd" ${wbLeftTab !== 'wb-jd' ? 'hidden' : ''}>
                  <p style="margin-top:0;white-space:pre-wrap">${RW.ui.esc(job.description)}</p>
                </div>
                <div role="tabpanel" data-panel-for="tab-wb-fit" aria-labelledby="tab-wb-fit" ${wbLeftTab !== 'wb-fit' ? 'hidden' : ''}>
                  ${job.fitment ? `
                    <div class="mb-8"><strong>Alignment:</strong> ${job.fitment.score}% (illustrative)</div>
                    ${job.fitment.rows.map((r) => `<div class="mb-8" style="padding-bottom:6px;border-bottom:1px solid var(--border)"><div><strong>${RW.ui.esc(r.requirement)}</strong></div><div>${RW.ui.statusBadge(r.status)}</div></div>`).join('')}
                  ` : '<p class="muted">No fitment run.</p>'}
                </div>
                <div role="tabpanel" data-panel-for="tab-wb-ev" aria-labelledby="tab-wb-ev" ${wbLeftTab !== 'wb-ev' ? 'hidden' : ''}>
                  <div class="muted mb-8">Base Dataset: ${RW.ui.esc(curVer.masterLabel)}</div>
                  <div class="muted mb-8">Parent: ${RW.ui.esc(curVer.parentId || 'Initial Generation')}</div>
                  <div class="muted mb-8">Prompt: ${RW.ui.esc(curVer.instructionLabel)}</div>
                  <a href="#/d01?jump=sec-master" class="btn btn-sm mt-8">Inspect Master Dataset →</a>
                </div>
              </div>
            </section>

            <section class="wb-panel" aria-label="Resume preview and editor">
              <div class="wb-panel-header">
                <div class="row" style="gap:6px">
                  <button type="button" class="btn btn-sm ${wbCenterMode === 'preview' ? 'btn-primary' : ''}" id="wb-mode-prev">Preview</button>
                  <button type="button" class="btn btn-sm ${wbCenterMode === 'edit' ? 'btn-primary' : ''}" id="wb-mode-edit">Manual Edit</button>
                  <span class="small muted">Base: <strong>${RW.ui.esc(curVer.id)}</strong></span>
                </div>
                <div class="row" style="gap:5px">
                  <button type="button" class="btn btn-sm" id="wb-z-out" aria-label="Zoom out">−</button>
                  <span class="small fw-600">${wbZoom}%</span>
                  <button type="button" class="btn btn-sm" id="wb-z-in" aria-label="Zoom in">+</button>
                </div>
              </div>
              <div class="wb-center-canvas">
                ${wbCenterMode === 'preview' ? RW.ui.renderResumePaper(st.candidate, curVer.sections, {
                  zoom: wbZoom,
                  templateLabel: curVer.templateLabel,
                  omitCertificationsNotice: true
                }) : `
                  <div class="card">
                    <div class="card-body">
                      <div class="banner banner-neutral small mb-12">Manual editing saves as a new numbered version derived from <strong>${RW.ui.esc(curVer.id)}</strong>; ${RW.ui.esc(curVer.id)} is never overwritten.</div>
                      <div class="field"><label for="wb-ed-sum">Professional Summary</label><textarea id="wb-ed-sum" class="textarea" style="min-height:80px">${RW.ui.esc(wbEditSections.summary)}</textarea></div>
                      <div class="field"><label for="wb-ed-exp">Experience</label><textarea id="wb-ed-exp" class="textarea" style="min-height:130px">${RW.ui.esc(wbEditSections.experience)}</textarea></div>
                      <div class="field" style="margin-bottom:0"><label for="wb-ed-skl">Skills</label><textarea id="wb-ed-skl" class="textarea" style="min-height:60px">${RW.ui.esc(wbEditSections.skills)}</textarea></div>
                    </div>
                    <div class="card-footer">
                      <button type="button" class="btn" id="wb-ed-cancel">Cancel</button>
                      <button type="button" class="btn btn-primary" id="wb-ed-save">Save Manual Edit as New Version</button>
                    </div>
                  </div>
                `}
              </div>
            </section>

            <section class="wb-panel wb-panel-right ${wbMobileDrawer === 'right' ? 'is-drawer-open' : ''}" aria-label="Refinement controls">
              <div class="wb-panel-header">
                <strong class="small">Refinement &amp; Inputs</strong>
                <button type="button" class="btn btn-sm" id="wb-add-inp">+ Add Input</button>
              </div>
              <div class="wb-panel-body stack" style="gap:12px">
                <div>
                  <div class="small fw-600 mb-8">Refinement Scope</div>
                  <div class="row" style="gap:6px">
                    <label class="chip" style="cursor:pointer"><input type="radio" name="wb-scope" value="general" ${wbRefineScope === 'general' ? 'checked' : ''} /> General</label>
                    <label class="chip" style="cursor:pointer"><input type="radio" name="wb-scope" value="section" ${wbRefineScope === 'section' ? 'checked' : ''} /> Section</label>
                  </div>
                  ${wbRefineScope === 'section' ? `
                    <select id="wb-sec-pick" class="select mt-8" aria-label="Target resume section">
                      <option value="summary" ${wbRefineSection === 'summary' ? 'selected' : ''}>Professional Summary</option>
                      <option value="experience" ${wbRefineSection === 'experience' ? 'selected' : ''}>Experience</option>
                      <option value="skills" ${wbRefineSection === 'skills' ? 'selected' : ''}>Skills</option>
                    </select>
                  ` : ''}
                </div>
                <div class="field" style="margin:0">
                  <label for="wb-prompt">Refinement Instruction</label>
                  <textarea id="wb-prompt" class="textarea" style="min-height:84px" placeholder="e.g., Rewrite summary for executive board leadership...">${RW.ui.esc(wbRefinePrompt)}</textarea>
                </div>
                ${pendingJobInputs.length ? `
                  <div class="banner banner-warn small">
                    <strong>Pending Attached Input(s) (${pendingJobInputs.length}):</strong>
                    ${pendingJobInputs.map((x) => `<div class="mt-8">• [${RW.ui.esc(x.type)}] ${RW.ui.esc(x.text)}</div>`).join('')}
                  </div>
                ` : ''}
                <button type="button" class="btn btn-primary" style="width:100%" id="wb-apply">Apply Refinement → New Version</button>
                <div class="small muted">Branches a new version from <strong>${RW.ui.esc(curVer.id)}</strong> without overwriting it.</div>
              </div>
            </section>
          </div>
        `;
      } else if (uiCfg.buildTab === 'versions') {
        const isBranch = (v) => {
          if (!v.parentId) return false;
          const sibs = job.versions.filter((x) => x.parentId === v.parentId);
          return sibs.length > 1 && sibs[0].id !== v.id;
        };
        const vL = compareSet.length === 2 ? job.versions.find((v) => v.id === compareSet[0]) : null;
        const vR = compareSet.length === 2 ? job.versions.find((v) => v.id === compareSet[1]) : null;
        const sumChanged = vL && vR && vL.sections.summary !== vR.sections.summary;
        const expDiff = vL && vR ? computeLineDiff(vL.sections.experience, vR.sections.experience) : { added: [], removed: [] };

        buildBodyHtml = `
          <div class="stack" style="gap:14px">
            <div class="card" style="box-shadow:none">
              <div class="card-header">
                <h3 class="card-title">Version Lineage (${job.versions.length})</h3>
                <span class="small muted">Check any 2 versions to compare side-by-side below</span>
              </div>
              <div class="card-body">
                ${job.versions.map((v) => {
                  const checked = compareSet.includes(v.id);
                  const branched = isBranch(v);
                  return `
                    <div class="version-node ${branched ? 'is-branch' : ''} ${curVer && curVer.id === v.id ? 'is-selected' : ''}">
                      <div class="row-between">
                        <div class="row" style="gap:8px">
                          <input type="checkbox" data-cmp="${v.id}" ${checked ? 'checked' : ''} aria-label="Compare ${v.id}" />
                          <strong>${RW.ui.esc(v.id)}</strong>
                          ${v.parentId ? `<span class="badge">Parent: ${RW.ui.esc(v.parentId)}</span>` : '<span class="badge badge-info">Root</span>'}
                          ${branched ? '<span class="badge badge-purple">Branch</span>' : ''}
                          ${job.finalVersionId === v.id ? RW.ui.statusBadge('Final') : ''}
                          <span class="small muted">${RW.ui.esc(v.creationType)} · ${RW.ui.esc(v.templateLabel)} · ${RW.ui.esc(v.date)}</span>
                        </div>
                        <div class="row" style="gap:6px">
                          <button type="button" class="btn btn-sm" data-branch-ver="${v.id}">Open / Branch from ${RW.ui.esc(v.id)}</button>
                          <button type="button" class="btn btn-sm" data-final-ver="${v.id}">Review as Final</button>
                        </div>
                      </div>
                      <div class="small muted mt-8">${RW.ui.esc(v.note)}</div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            ${vL && vR ? `
              <div class="card" style="box-shadow:none">
                <div class="card-header">
                  <div class="row" style="gap:10px">
                    <h3 class="card-title">Side-by-Side Compare: ${RW.ui.esc(vL.id)} vs. ${RW.ui.esc(vR.id)}</h3>
                    <label class="row small" style="cursor:pointer"><input type="checkbox" id="cmp-sync" ${compareSync ? 'checked' : ''} /> Sync Scroll</label>
                  </div>
                  <div class="row" style="gap:6px">
                    <button type="button" class="btn btn-sm ${compareSubTab === 'content' ? 'btn-primary' : ''}" id="cmp-tab-content">Content Diff</button>
                    <button type="button" class="btn btn-sm ${compareSubTab === 'formatting' ? 'btn-primary' : ''}" id="cmp-tab-fmt">Formatting</button>
                  </div>
                </div>
                <div class="card-body">
                  ${compareSubTab === 'content' ? `
                    <div class="compare-grid">
                      <div class="compare-pane" id="cmp-pane-l">
                        <div class="compare-pane-head"><span>${RW.ui.esc(vL.id)} (${RW.ui.esc(vL.creationType)})</span></div>
                        <div class="card-body">
                          <div class="small fw-600 muted mb-8">Summary</div>
                          <div class="diff-block ${sumChanged ? 'diff-modified' : ''}">${sumChanged ? '<span class="diff-tag">Modified</span>' : ''}${RW.ui.esc(vL.sections.summary)}</div>
                          <div class="small fw-600 muted mb-8 mt-12">Experience</div>
                          ${vL.sections.experience.split('\n').filter(Boolean).map((line) => {
                            const isRem = expDiff.removed.includes(line.trim());
                            return `<div class="diff-block ${isRem ? 'diff-removed' : ''}">${isRem ? '<span class="diff-tag">Removed</span>' : ''}${RW.ui.esc(line)}</div>`;
                          }).join('')}
                        </div>
                      </div>
                      <div class="compare-pane" id="cmp-pane-r">
                        <div class="compare-pane-head"><span>${RW.ui.esc(vR.id)} (${RW.ui.esc(vR.creationType)})</span></div>
                        <div class="card-body">
                          <div class="small fw-600 muted mb-8">Summary</div>
                          <div class="diff-block ${sumChanged ? 'diff-modified' : ''}">${sumChanged ? '<span class="diff-tag">Modified</span>' : ''}${RW.ui.esc(vR.sections.summary)}</div>
                          <div class="small fw-600 muted mb-8 mt-12">Experience</div>
                          ${vR.sections.experience.split('\n').filter(Boolean).map((line) => {
                            const isAdd = expDiff.added.includes(line.trim());
                            return `<div class="diff-block ${isAdd ? 'diff-added' : ''}">${isAdd ? '<span class="diff-tag">Added</span>' : ''}${RW.ui.esc(line)}</div>`;
                          }).join('')}
                        </div>
                      </div>
                    </div>
                  ` : `
                    <div class="table-wrapper">
                      <table class="data-table">
                        <thead><tr><th>Property</th><th>${RW.ui.esc(vL.id)}</th><th>${RW.ui.esc(vR.id)}</th><th>Status</th></tr></thead>
                        <tbody>
                          <tr><td>Template</td><td>${RW.ui.esc(vL.templateLabel)}</td><td>${RW.ui.esc(vR.templateLabel)}</td><td>${vL.templateLabel === vR.templateLabel ? 'Unchanged' : RW.ui.statusBadge('Modified')}</td></tr>
                          <tr><td>Target Length</td><td>${RW.ui.esc(vL.targetPages)}</td><td>${RW.ui.esc(vR.targetPages)}</td><td>${vL.targetPages === vR.targetPages ? 'Unchanged' : RW.ui.statusBadge('Modified')}</td></tr>
                        </tbody>
                      </table>
                    </div>
                  `}
                </div>
              </div>
            ` : '<div class="banner banner-neutral small">Check exactly two versions above to inspect a side-by-side diff.</div>'}
          </div>
        `;
      } else {
        const cand = job.versions.find((v) => v.id === finalCandidateId) || job.versions[job.versions.length - 1];
        const isCurrentFinal = job.finalVersionId === cand.id;
        const hasFlags = cand.factualFlags && cand.factualFlags.length > 0;
        const slug = (s) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
        const extMap = { PDF: 'pdf', DOCX: 'docx', 'Plain text': 'txt' };
        const suggestedFile = `${slug(job.company)}_${slug(job.title)}_Resume-${cand.id}.${extMap[exportFmt]}`;

        buildBodyHtml = `
          <div class="split-grid">
            <div class="card" style="box-shadow:none">
              <div class="card-header">
                <div class="row" style="gap:8px">
                  <label for="fin-cand-sel" class="small fw-600">Preview Version:</label>
                  <select id="fin-cand-sel" class="select" style="width:auto;padding:4px 8px">
                    ${job.versions.map((v) => `<option value="${v.id}" ${v.id === cand.id ? 'selected' : ''}>${v.id}${job.finalVersionId === v.id ? ' ★ Current Final' : ''}</option>`).join('')}
                  </select>
                </div>
                <span class="badge badge-info">Target: ${RW.ui.esc(cand.targetPages)} · Illustrative: ${cand.previewPages} pages</span>
              </div>
              <div class="wb-center-canvas">
                ${RW.ui.renderResumePaper(st.candidate, cand.sections, { zoom: 100, templateLabel: cand.templateLabel, omitCertificationsNotice: true })}
              </div>
            </div>

            <div class="stack">
              <div class="card" style="box-shadow:none">
                <div class="card-header"><h3 class="card-title">Final Readiness &amp; Selection</h3></div>
                <div class="card-body small stack" style="gap:8px">
                  <div><strong>Job:</strong> ${RW.ui.esc(job.company)} — ${RW.ui.esc(job.title)}</div>
                  <div><strong>Version:</strong> ${RW.ui.esc(cand.id)} (Parent: ${RW.ui.esc(cand.parentId || 'Initial')})</div>
                  <div><strong>Template:</strong> ${RW.ui.esc(cand.templateLabel)}</div>
                  ${hasFlags
                    ? `<div class="banner banner-danger"><strong>Blocking Factual Warnings (${cand.factualFlags.length}):</strong> Resolve unsupported claims in Workbench before selecting as Final.</div>`
                    : `<div class="banner banner-success">✓ No blocking factual warnings on ${RW.ui.esc(cand.id)}.</div>`}
                </div>
                <div class="card-footer">
                  ${isCurrentFinal
                    ? `<span class="small fw-600" style="color:var(--success-fg)">✓ ${RW.ui.esc(cand.id)} is the active Final Resume</span>`
                    : `<button type="button" class="btn btn-primary" style="width:100%" id="fin-select-btn" ${hasFlags ? 'disabled' : ''}>${job.finalVersionId ? `Replace Final (${job.finalVersionId} → ${cand.id})` : `Select ${cand.id} as Final Resume`}</button>`}
                </div>
              </div>

              <div class="card" style="box-shadow:none">
                <div class="card-header">
                  <h3 class="card-title">Export Preview</h3>
                  ${RW.ui.statusBadge('Illustrative Only')}
                </div>
                <div class="card-body stack" style="gap:10px">
                  <div class="field" style="margin:0">
                    <label for="fin-exp-fmt">Format</label>
                    <select id="fin-exp-fmt" class="select">
                      ${['PDF', 'DOCX', 'Plain text'].map((fmt) => `<option value="${fmt}" ${exportFmt === fmt ? 'selected' : ''}>${fmt}</option>`).join('')}
                    </select>
                  </div>
                  <div class="small"><strong>Filename:</strong> <code style="word-break:break-all">${RW.ui.esc(suggestedFile)}</code></div>
                  <button type="button" class="btn btn-primary" id="fin-export-btn" ${!job.finalVersionId ? 'disabled title="Select a Final Resume version first"' : ''}>Preview Export (${RW.ui.esc(job.finalVersionId || cand.id)} · ${RW.ui.esc(exportFmt)})</button>
                </div>
              </div>
            </div>
          </div>
        `;
      }

      /* ---------- Render Main Unified Single-Page Pipeline ---------- */
      main.innerHTML = `
        <div class="breadcrumbs"><span>Resume Creation</span> <span>›</span> <span>Unified Creation Pipeline</span></div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">Resume Creation</h1>
              ${RW.ui.erpBadge('c01')}
            </div>
            <p class="screen-subtitle">Add jobs, run fitment analysis, build/refine resumes, and record free-text tracking notes on one page.</p>
          </div>
          <div class="screen-actions">
            <button type="button" class="btn btn-primary" id="c01-add-top">+ Add Job Opportunity</button>
          </div>
        </div>

        <!-- Sticky Pipeline Jump Bar with Active Job Switcher -->
        <nav class="pipeline-jump-bar" aria-label="Resume Creation pipeline steps">
          <div class="pipeline-steps">
            <label for="c01-job-switcher" class="small fw-600 muted">Job:</label>
            <select id="c01-job-switcher" class="select" style="width:auto;padding:5px 9px;font-size:13px;font-weight:600">
              ${st.jobs.map((j) => `<option value="${j.id}" ${j.id === job.id ? 'selected' : ''}>${RW.ui.esc(j.company)} — ${RW.ui.esc(j.title)}</option>`).join('')}
            </select>
            <button type="button" class="pipeline-jump-btn" data-jump="sec-jobs"><span class="pipeline-step-badge step-tone-1">1</span> Jobs <span class="muted small">(${st.jobs.length})</span></button>
            <span class="pipeline-arrow" aria-hidden="true">→</span>
            <button type="button" class="pipeline-jump-btn" data-jump="sec-fitment"><span class="pipeline-step-badge step-tone-2">2</span> Fitment <span class="muted small">(${job.fitment ? job.fitment.score + '%' : '—'})</span></button>
            <span class="pipeline-arrow" aria-hidden="true">→</span>
            <button type="button" class="pipeline-jump-btn" data-jump="sec-build"><span class="pipeline-step-badge step-tone-3">3</span> Resume Build <span class="muted small">(${job.versions.length}v)</span></button>
            <span class="pipeline-arrow" aria-hidden="true">→</span>
            <button type="button" class="pipeline-jump-btn" data-jump="sec-tracking"><span class="pipeline-step-badge step-tone-4">4</span> Tracking</button>
          </div>
          <button type="button" class="btn btn-sm btn-focus-toggle" id="c01-focus-toggle">
            ${allCollapsed ? 'Expand Jobs & Fitment' : 'Focus Resume Build (Collapse 1 & 2)'}
          </button>
        </nav>

        <div class="stack">
          <!-- ================= SECTION 1: JOB OPPORTUNITIES ================= -->
          <section id="sec-jobs" class="card pipeline-section section-tone-blue" aria-labelledby="h-sec-jobs">
            <div class="card-header">
              <div class="row" style="gap:10px">
                <span class="pipeline-step-badge step-tone-1">1</span>
                <h2 id="h-sec-jobs" class="card-title">Job Opportunities</h2>
                <span class="badge badge-info">Active: ${RW.ui.esc(job.company)} (${RW.ui.esc(job.reference)})</span>
              </div>
              <div class="pipeline-action-col is-wide-col">
                <button type="button" class="btn btn-sm pipeline-slot-left-wide" id="s1-add-job">+ Add Job</button>
                <button type="button" class="btn btn-sm btn-expand-toggle" id="s1-collapse" aria-expanded="${!uiCfg.jobsCollapsed}">${uiCfg.jobsCollapsed ? 'Expand ▾' : 'Collapse ▴'}</button>
              </div>
            </div>

            ${uiCfg.jobsCollapsed ? `
              <div class="pipeline-collapsed-summary small">
                <span><strong>${RW.ui.esc(job.company)}</strong> — ${RW.ui.esc(job.title)} (${RW.ui.esc(job.location || 'Location unspecified')}) · ${job.fitment ? `<strong>${job.fitment.score}% Fitment</strong>` : 'Not assessed'} · ${job.versions.length} version(s)</span>
                <div class="pipeline-action-col is-wide-col is-aligned-left">
                  <button type="button" class="btn btn-sm pipeline-slot-left-wide" id="s1-edit-active">View / Edit JD</button>
                  <button type="button" class="btn btn-sm pipeline-slot-right" id="s1-expand-inline">Show All (${st.jobs.length})</button>
                </div>
              </div>
            ` : `
              <div class="card-body">
                <div class="filter-bar">
                  <input id="c01-search" class="input" type="search" placeholder="Search company, role, or ref…" value="${RW.ui.esc(f.search)}" aria-label="Search job opportunities" />
                  ${f.search ? '<button type="button" class="btn btn-sm" id="c01-clear">Clear</button>' : ''}
                  <span class="small muted">Click any row to switch Sections 2–4 to that job.</span>
                </div>

                ${filteredJobs.length ? `
                  <div class="table-wrapper" tabindex="0" role="region" aria-label="Job opportunities table">
                    <table class="data-table is-stackable">
                      <thead>
                        <tr><th>Company &amp; Role</th><th>Fitment</th><th>Versions</th><th>Application Status (Text)</th><th>Updated</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        ${filteredJobs.map((j) => `
                          <tr class="${j.id === job.id ? 'is-selected' : ''}" data-job-row="${j.id}">
                            <td data-label="Opportunity">
                              <div><strong>${RW.ui.esc(j.company)}</strong> <span class="small muted">(${RW.ui.esc(j.reference)})</span></div>
                              <div class="small muted">${RW.ui.esc(j.title)}${j.location ? ' · ' + RW.ui.esc(j.location) : ''}</div>
                            </td>
                            <td data-label="Fitment">${j.fitment ? `<span class="badge badge-info">${j.fitment.score}% demo</span>` : RW.ui.statusBadge('Not assessed')}</td>
                            <td data-label="Versions">${j.versions.length}${j.finalVersionId ? ` (${RW.ui.esc(j.finalVersionId)} Final)` : ''}</td>
                            <td data-label="Tracking" class="small muted" style="max-width:260px">${RW.ui.esc((j.tracker && j.tracker.statusText) || '—')}</td>
                            <td data-label="Updated" class="small muted">${RW.ui.esc(j.updated)}</td>
                            <td data-label="Actions">
                              <button type="button" class="btn btn-sm" data-edit-job="${j.id}">View / Edit JD</button>
                            </td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : '<div class="empty-state"><p>No matching jobs. Clear search or add a new job opportunity.</p></div>'}
              </div>
            `}
          </section>

          <!-- ================= SECTION 2: FITMENT ANALYSIS ================= -->
          <section id="sec-fitment" class="card pipeline-section section-tone-violet" aria-labelledby="h-sec-fitment">
            <div class="card-header">
              <div class="row" style="gap:10px">
                <span class="pipeline-step-badge step-tone-2">2</span>
                <h2 id="h-sec-fitment" class="card-title">Fitment Analysis — ${RW.ui.esc(job.company)}</h2>
                ${job.fitment ? `<span class="badge badge-info">${job.fitment.score}% Illustrative</span>` : RW.ui.statusBadge('Not assessed')}
                ${job.fitmentOutdated ? RW.ui.statusBadge('Outdated — Rerun') : ''}
                ${job.proceedConfirmed ? RW.ui.statusBadge('Proceed Confirmed') : ''}
              </div>
              <div class="pipeline-action-col is-wide-col">
                <button type="button" class="btn btn-sm pipeline-slot-left-wide" id="s2-add-ctx">+ Add Job Context</button>
                <button type="button" class="btn btn-sm btn-expand-toggle" id="s2-collapse" aria-expanded="${!uiCfg.fitmentCollapsed}">${uiCfg.fitmentCollapsed ? 'Expand ▾' : 'Collapse ▴'}</button>
              </div>
            </div>

            ${uiCfg.fitmentCollapsed ? `
              <div class="pipeline-collapsed-summary small">
                <span>${job.fitment
                  ? `<strong>${job.fitment.score}% illustrative alignment</strong> against <em>${RW.ui.esc(job.fitment.masterLabel)}</em> · ${job.fitment.gaps.length} disclosed gap(s) · ${job.proceedConfirmed ? 'Proceed Confirmed' : 'Awaiting Proceed confirmation'}`
                  : `Fitment not assessed yet for ${RW.ui.esc(job.company)}.`}</span>
                <div class="pipeline-action-col is-wide-col is-aligned-left">
                  ${!job.fitment ? `
                    <button type="button" class="btn btn-sm pipeline-slot-left-wide" id="s2-expand-inline">Show Fitment</button>
                    <button type="button" class="btn btn-primary btn-sm pipeline-slot-right" id="s2-quick-run">Run Fitment →</button>
                  ` : `
                    <button type="button" class="btn btn-sm pipeline-slot-full-wide" id="s2-expand-inline">Show Fitment Matrix</button>
                  `}
                </div>
              </div>
            ` : `
              <div class="card-body stack" style="gap:14px">
                ${!master ? `<div class="banner banner-danger small"><span>Master Dataset is not marked Ready for Resumes.</span><a href="#/d01?jump=sec-master" class="btn btn-sm">Open Master Dataset</a></div>` : ''}

                <div class="compile-strip">
                  <div class="field" style="margin:0">
                    <label class="small">Master Dataset Source</label>
                    <div class="input" style="background:var(--bg-subtle)">${master ? `${RW.ui.esc(master.label)} (${master.collections.length} flexible sections)` : 'No ready dataset'}</div>
                  </div>
                  <div class="field" style="margin:0">
                    <label for="s2-fit-ins" class="small">Fitment Prompt (<a href="#/a04">manage in A04</a>)</label>
                    <select id="s2-fit-ins" class="select">
                      ${fitmentInstructions.map((i) => `<option value="${i.id}" ${i.id === fitmentInsId ? 'selected' : ''}>${RW.ui.esc(i.name)} v${i.version}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <button type="button" class="btn btn-primary" id="s2-run-fit" ${(!master || !job.description.trim()) ? 'disabled' : ''}>
                      ${job.fitment ? 'Rerun Fitment Analysis' : 'Run Fitment Analysis →'}
                    </button>
                  </div>
                </div>

                ${job.fitment ? `
                  <div>
                    <div class="row-between mb-8">
                      <div>
                        <span style="font-size:26px;font-weight:800">${job.fitment.score}%</span>
                        <span class="badge badge-info" style="margin-left:8px">Illustrative Alignment — Not a Hiring Prediction</span>
                      </div>
                      <span class="small muted">Evaluated against <strong>${RW.ui.esc(job.fitment.masterLabel)}</strong> · ${RW.ui.esc(job.fitment.runAt)}</span>
                    </div>
                    <div class="score-bar-track"><div class="score-bar-fill" style="width:${job.fitment.score}%"></div></div>
                  </div>

                  <div class="tablist" role="tablist" aria-label="Fitment analysis views">
                    <button type="button" role="tab" id="tab-fit-matrix" data-tab-key="matrix" aria-selected="${uiCfg.fitmentTab === 'matrix' ? 'true' : 'false'}">Fitment Matrix &amp; Gaps</button>
                    <button type="button" role="tab" id="tab-fit-jd" data-tab-key="jd" aria-selected="${uiCfg.fitmentTab === 'jd' ? 'true' : 'false'}">Parsed JD &amp; Excerpts (${job.analysis ? job.analysis.requirements.length : 0})</button>
                  </div>

                  ${uiCfg.fitmentTab === 'matrix' ? `
                    <div class="split-grid">
                      <div class="stack" style="gap:12px">
                        <div class="table-wrapper" tabindex="0" role="region" aria-label="Fitment matrix">
                          <table class="data-table is-stackable">
                            <thead><tr><th>Requirement</th><th>Weight</th><th>Status</th><th>Evidence &amp; Explanation</th></tr></thead>
                            <tbody>
                              ${job.fitment.rows.map((r) => `
                                <tr>
                                  <td data-label="Requirement"><strong>${RW.ui.esc(r.reqId)}</strong> ${RW.ui.esc(r.requirement)}</td>
                                  <td data-label="Weight">${r.contribution}/${r.weight}%</td>
                                  <td data-label="Status">${RW.ui.statusBadge(r.status)}</td>
                                  <td data-label="Evidence" class="small">
                                    <div>${RW.ui.esc(r.explanation)}</div>
                                    ${r.masterSection
                                      ? `<a href="#/d01?jump=sec-master" class="small fw-600" style="display:inline-block;margin-top:4px">Inspect ${RW.ui.esc(r.evidence)} →</a>`
                                      : `<span class="muted">${RW.ui.esc(r.evidence)}</span>`}
                                  </td>
                                </tr>
                              `).join('')}
                            </tbody>
                          </table>
                        </div>
                        ${job.fitment.preferred && job.fitment.preferred.length ? `
                          <div class="banner banner-neutral small">
                            <strong>Preferred Qualifications (Separate from core score):</strong>
                            ${job.fitment.preferred.map((p) => `<div class="mt-8">• <strong>${RW.ui.esc(p.requirement)}</strong> — ${RW.ui.statusBadge(p.status)} ${RW.ui.esc(p.explanation)}</div>`).join('')}
                          </div>
                        ` : ''}
                      </div>

                      <div class="stack" style="gap:10px">
                        <div class="nosql-record-item small">
                          <strong>Strengths</strong>
                          <ul style="margin:6px 0 0 18px;padding:0">${job.fitment.strengths.map((s) => `<li class="mb-8">${RW.ui.esc(s)}</li>`).join('')}</ul>
                        </div>
                        <div class="nosql-record-item small" style="border-color:var(--warn-border);background:var(--warn-bg)">
                          <strong>Disclosed Gaps (Never Invented)</strong>
                          <ul style="margin:6px 0 0 18px;padding:0">${job.fitment.gaps.map((g) => `<li class="mb-8">${RW.ui.esc(g)}</li>`).join('')}</ul>
                        </div>
                        <div class="nosql-record-item small">
                          <strong>Tailoring Recommendations</strong>
                          <ul style="margin:6px 0 0 18px;padding:0">${job.fitment.recommendations.map((r) => `<li class="mb-8">${RW.ui.esc(r)}</li>`).join('')}</ul>
                        </div>
                      </div>
                    </div>
                  ` : `
                    <div class="split-grid">
                      <div class="nosql-record-item small">
                        <div class="fw-600 mb-8">Original Job Description</div>
                        <div style="white-space:pre-wrap;line-height:1.6">${RW.ui.esc(job.description)}</div>
                      </div>
                      <div class="stack" style="gap:8px">
                        ${job.analysis ? `
                          <div class="chip-list">${job.analysis.keywords.map((k) => `<span class="chip">${RW.ui.esc(k)}</span>`).join('')}</div>
                          ${job.analysis.requirements.map((r) => `
                            <div class="version-node" data-req-id="${r.id}">
                              <div class="row-between">
                                <strong>${RW.ui.esc(r.id)} — ${RW.ui.esc(r.label)}</strong>
                                <span class="badge ${r.category === 'Required' ? 'badge-info' : 'badge-purple'}">${RW.ui.esc(r.category)}</span>
                              </div>
                              ${expandedReqId === r.id ? `<div class="small muted mt-8"><strong>Excerpt:</strong> “${RW.ui.esc(r.excerpt)}”</div>` : ''}
                            </div>
                          `).join('')}
                        ` : '<p class="small muted">Run Fitment Analysis to view parsed JD requirements.</p>'}
                      </div>
                    </div>
                  `}

                  <div class="row-between" style="border-top:1px solid var(--border);padding-top:12px">
                    <div class="row" style="gap:8px">
                      <button type="button" class="btn btn-sm" id="s2-hold">Hold</button>
                      <button type="button" class="btn btn-sm btn-danger" id="s2-reject">Not Pursuing</button>
                    </div>
                    <button type="button" class="btn btn-primary" id="s2-proceed" ${job.fitmentOutdated ? 'disabled' : ''}>
                      ${job.proceedConfirmed ? 'Proceed Confirmed — Jump to Resume Build ↓' : 'Confirm & Proceed to Resume Build ↓'}
                    </button>
                  </div>
                ` : `
                  <div class="empty-state">
                    <h3>Fitment Not Assessed Yet</h3>
                    <p>Click <strong>Run Fitment Analysis</strong> above to parse ${RW.ui.esc(job.company)}'s job description and score alignment against your MongoDB Master Dataset.</p>
                  </div>
                `}
              </div>
            `}
          </section>

          <!-- ================= SECTION 3: RESUME BUILD ================= -->
          <section id="sec-build" class="card pipeline-section section-tone-emerald" aria-labelledby="h-sec-build">
            <div class="card-header">
              <div class="row" style="gap:10px">
                <span class="pipeline-step-badge step-tone-3">3</span>
                <h2 id="h-sec-build" class="card-title">Resume Build — ${RW.ui.esc(job.company)}</h2>
                <span class="badge badge-info">${job.versions.length} version(s)</span>
                ${job.finalVersionId ? RW.ui.statusBadge('Final: ' + job.finalVersionId) : ''}
              </div>
              <div class="tablist" role="tablist" aria-label="Resume build views" style="border-bottom:none">
                <button type="button" role="tab" id="tab-b-wb" data-tab-key="workbench" aria-selected="${uiCfg.buildTab === 'workbench' ? 'true' : 'false'}">Workbench (3-Panel)</button>
                <button type="button" role="tab" id="tab-b-ver" data-tab-key="versions" aria-selected="${uiCfg.buildTab === 'versions' ? 'true' : 'false'}">Versions &amp; Compare (${job.versions.length})</button>
                <button type="button" role="tab" id="tab-b-fin" data-tab-key="final" aria-selected="${uiCfg.buildTab === 'final' ? 'true' : 'false'}">Final Preview &amp; Export</button>
              </div>
            </div>

            <div class="card-body stack" style="gap:14px">
              <!-- Compact Generate New Draft Strip -->
              <div class="nosql-record-item">
                <div class="row-between mb-8">
                  <strong class="small">Generate Tailored Draft</strong>
                  ${!job.proceedConfirmed ? '<span class="small muted">Confirm Proceed in Section 2 to unlock generation</span>' : `<span class="small muted">Grounded in ${master ? RW.ui.esc(master.label) : 'Master Dataset'}</span>`}
                </div>
                <div class="form-grid-2" style="grid-template-columns:1fr 1fr 130px auto;align-items:end">
                  <div class="field" style="margin:0">
                    <label for="s3-tpl" class="small">Template (<a href="#/a01">A01</a>)</label>
                    <select id="s3-tpl" class="select">
                      ${activeTpls.map((t) => `<option value="${t.id}" ${job.genConfig.templateId === t.id ? 'selected' : ''}>${RW.ui.esc(t.name)} v${t.version} (${t.format})</option>`).join('')}
                    </select>
                  </div>
                  <div class="field" style="margin:0">
                    <label for="s3-ins" class="small">Generation Prompt (<a href="#/a04">A04</a>)</label>
                    <select id="s3-ins" class="select">
                      ${genInstructions.map((i) => `<option value="${i.id}" ${job.genConfig.instructionId === i.id ? 'selected' : ''}>${RW.ui.esc(i.name)} v${i.version}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field" style="margin:0">
                    <label for="s3-len" class="small">Target</label>
                    <select id="s3-len" class="select">
                      ${['2 pages', '3 pages', '4 pages', 'Automatic'].map((opt) => `<option value="${opt}" ${job.genConfig.targetLength === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                    </select>
                  </div>
                  <button type="button" class="btn btn-primary" id="s3-generate" ${canGenerate ? '' : 'disabled'}>
                    ${genState === 'running' ? 'Generating…' : '+ Generate Draft'}
                  </button>
                </div>

                ${genState === 'running' ? `
                  <div class="banner mt-12 small">
                    <span><strong>Demo Generation (${genStageIdx + 1}/4):</strong> ${RW.ui.esc(genStages[genStageIdx])}… (Illustrative — no live AI request)</span>
                    <button type="button" class="btn btn-sm btn-danger" id="s3-gen-cancel">Cancel</button>
                  </div>
                ` : genState === 'failed' ? `
                  <div class="banner banner-danger mt-12 small">
                    <span><strong>Generation Failed (Simulated)</strong> at Applying Format. Prior versions remain intact.</span>
                    <button type="button" class="btn btn-sm btn-primary" id="s3-gen-retry">Retry</button>
                  </div>
                ` : genState === 'cancelled' ? `
                  <div class="banner banner-warn mt-12 small">Generation cancelled; no incomplete version created.</div>
                ` : ''}
              </div>

              ${buildBodyHtml}
            </div>
          </section>

          <!-- ================= SECTION 4: APPLICATION TRACKING (FREE-TEXT STATUS ONLY) ================= -->
          <section id="sec-tracking" class="card pipeline-section section-tone-amber" aria-labelledby="h-sec-tracking">
            <div class="card-header">
              <div class="row" style="gap:10px">
                <span class="pipeline-step-badge step-tone-4">4</span>
                <h2 id="h-sec-tracking" class="card-title">Application Tracking</h2>
                <span class="badge">Free-Text Status Notes</span>
              </div>
              <span class="small muted">Manual text record only — never sends emails or submits applications</span>
            </div>

            <div class="card-body stack" style="gap:14px">
              <div class="nosql-record-item" style="background:var(--primary-soft);border-color:var(--primary-border)">
                <div class="row-between mb-8">
                  <strong>Active Job Status — ${RW.ui.esc(job.company)} (${RW.ui.esc(job.title)})</strong>
                  <span class="small muted">Last updated: ${RW.ui.esc((job.tracker && job.tracker.updatedAt) || '—')}</span>
                </div>
                <div class="row" style="gap:8px;align-items:flex-start">
                  <textarea id="s4-active-status" class="textarea" style="min-height:64px;flex:1" placeholder="Type any status note freely (e.g., Applied 11 Dec via recruiter — sent V4, waiting for phone screen)...">${RW.ui.esc(trackingDrafts[job.id] !== undefined ? trackingDrafts[job.id] : ((job.tracker && job.tracker.statusText) || ''))}</textarea>
                  <button type="button" class="btn btn-primary" id="s4-save-active">Save Status</button>
                </div>
              </div>

              <div class="table-wrapper" tabindex="0" role="region" aria-label="All jobs application tracking status">
                <table class="data-table is-stackable">
                  <thead>
                    <tr><th>Job Opportunity</th><th>Status (Free Text)</th><th>Updated</th><th style="width:90px">Save</th></tr>
                  </thead>
                  <tbody>
                    ${st.jobs.map((j) => {
                      const val = trackingDrafts[j.id] !== undefined ? trackingDrafts[j.id] : ((j.tracker && j.tracker.statusText) || '');
                      return `
                        <tr class="${j.id === job.id ? 'is-selected' : ''}">
                          <td data-label="Opportunity">
                            <strong>${RW.ui.esc(j.company)}</strong>
                            <div class="small muted">${RW.ui.esc(j.title)}${j.finalVersionId ? ' · Final ' + RW.ui.esc(j.finalVersionId) : ''}</div>
                          </td>
                          <td data-label="Status Text">
                            <input type="text" class="input" data-tr-inp="${j.id}" value="${RW.ui.esc(val)}" placeholder="Enter status text..." aria-label="Status text for ${RW.ui.esc(j.company)}" />
                          </td>
                          <td data-label="Updated" class="small muted">${RW.ui.esc((j.tracker && j.tracker.updatedAt) || '—')}</td>
                          <td data-label="Save">
                            <button type="button" class="btn btn-sm" data-tr-save="${j.id}">Save</button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      `;

      /* ---------- Wire Top Jump Bar & Switcher ---------- */
      main.querySelector('#c01-add-top').addEventListener('click', () => openJobModal(null));
      main.querySelector('#c01-job-switcher').addEventListener('change', (e) => {
        const nextJob = RW.store.getJob(e.target.value);
        if (!nextJob) return;
        RW.store.setActiveJob(nextJob.id);
        resetJobTransient(nextJob);
        RW.shell.render('c01');
        draw();
      });
      main.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => scrollToSection(b.dataset.jump)));
      main.querySelector('#c01-focus-toggle').addEventListener('click', () => {
        const next = !allCollapsed;
        uiCfg.jobsCollapsed = next;
        uiCfg.fitmentCollapsed = next;
        RW.store.save();
        draw();
      });

      /* ---------- Wire Section 1 (Job Opportunities) ---------- */
      main.querySelector('#s1-add-job').addEventListener('click', () => openJobModal(null));
      main.querySelector('#s1-collapse').addEventListener('click', () => { uiCfg.jobsCollapsed = !uiCfg.jobsCollapsed; RW.store.save(); draw(); });
      if (main.querySelector('#s1-expand-inline')) main.querySelector('#s1-expand-inline').addEventListener('click', () => { uiCfg.jobsCollapsed = false; RW.store.save(); draw(); });
      if (main.querySelector('#s1-edit-active')) main.querySelector('#s1-edit-active').addEventListener('click', () => openJobModal(job));

      if (!uiCfg.jobsCollapsed) {
        main.querySelector('#c01-search').addEventListener('input', (e) => { f.search = e.target.value; RW.store.save(); draw(); });
        if (main.querySelector('#c01-clear')) main.querySelector('#c01-clear').addEventListener('click', () => { f.search = ''; RW.store.save(); draw(); });
        main.querySelectorAll('[data-job-row]').forEach((tr) => {
          tr.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            const nextJob = RW.store.getJob(tr.dataset.jobRow);
            if (!nextJob || nextJob.id === job.id) return;
            RW.store.setActiveJob(nextJob.id);
            resetJobTransient(nextJob);
            RW.shell.render('c01');
            draw();
          });
        });
        main.querySelectorAll('[data-edit-job]').forEach((b) => {
          b.addEventListener('click', () => {
            const target = RW.store.getJob(b.dataset.editJob);
            if (target) openJobModal(target);
          });
        });
      }

      /* ---------- Wire Section 2 (Fitment Analysis) ---------- */
      main.querySelector('#s2-add-ctx').addEventListener('click', () => openAddInputModal(job));
      main.querySelector('#s2-collapse').addEventListener('click', () => { uiCfg.fitmentCollapsed = !uiCfg.fitmentCollapsed; RW.store.save(); draw(); });
      if (main.querySelector('#s2-expand-inline')) main.querySelector('#s2-expand-inline').addEventListener('click', () => { uiCfg.fitmentCollapsed = false; RW.store.save(); draw(); });

      const executeFitment = () => {
        if (!master || !job.description.trim()) return;
        const ins = RW.store.getInstruction(fitmentInsId) || fitmentInstructions[0];
        runCombinedFitment(job, master, ins);
        uiCfg.fitmentCollapsed = false;
        RW.store.save();
        RW.shell.render('c01');
        RW.ui.toast(`Fitment completed for ${job.company}: ${job.fitment.score}% illustrative alignment.`, 'success');
        draw();
      };
      if (main.querySelector('#s2-quick-run')) main.querySelector('#s2-quick-run').addEventListener('click', executeFitment);
      if (main.querySelector('#s2-run-fit')) main.querySelector('#s2-run-fit').addEventListener('click', executeFitment);
      if (main.querySelector('#s2-fit-ins')) main.querySelector('#s2-fit-ins').addEventListener('change', (e) => { fitmentInsId = e.target.value; });

      main.querySelectorAll('[data-req-id]').forEach((el) => {
        el.addEventListener('click', () => {
          expandedReqId = expandedReqId === el.dataset.reqId ? null : el.dataset.reqId;
          draw();
        });
      });

      if (main.querySelector('#s2-hold')) {
        main.querySelector('#s2-hold').addEventListener('click', () => {
          job.status = 'On Hold';
          job.proceedConfirmed = false;
          RW.store.save();
          RW.ui.toast(`${job.company} marked On Hold. No resume generated.`, 'info');
          draw();
        });
      }
      if (main.querySelector('#s2-reject')) {
        main.querySelector('#s2-reject').addEventListener('click', () => {
          job.status = 'Rejected';
          job.proceedConfirmed = false;
          RW.store.save();
          RW.ui.toast(`${job.company} marked Not Pursuing.`, 'warn');
          draw();
        });
      }
      if (main.querySelector('#s2-proceed')) {
        main.querySelector('#s2-proceed').addEventListener('click', () => {
          if (job.proceedConfirmed) {
            scrollToSection('sec-build');
            return;
          }
          RW.ui.confirmDialog({
            title: `Proceed to Resume Build — ${job.company}`,
            message: `Confirm generating a tailored resume for <strong>${RW.ui.esc(job.company)} — ${RW.ui.esc(job.title)}</strong> using <strong>${RW.ui.esc(job.fitment.masterLabel)}</strong> (${job.fitment.score}% illustrative alignment). Disclosed gaps will never be invented.`,
            confirmLabel: 'Confirm & Proceed',
            onConfirm() {
              job.proceedConfirmed = true;
              job.decision = 'Proceed';
              RW.store.save();
              RW.ui.toast(`Proceed confirmed for ${job.company}. Ready to generate in Section 3.`, 'success');
              draw();
              scrollToSection('sec-build');
            }
          });
        });
      }

      /* ---------- Wire Section 3 (Resume Build) ---------- */
      main.querySelector('#s3-tpl').addEventListener('change', (e) => { job.genConfig.templateId = e.target.value; RW.store.save(); });
      main.querySelector('#s3-ins').addEventListener('change', (e) => { job.genConfig.instructionId = e.target.value; RW.store.save(); });
      main.querySelector('#s3-len').addEventListener('change', (e) => { job.genConfig.targetLength = e.target.value; RW.store.save(); });
      if (main.querySelector('#s3-go-fitment')) main.querySelector('#s3-go-fitment').addEventListener('click', () => scrollToSection('sec-fitment'));

      const startGenerate = () => {
        if (!canGenerate) return;
        genState = 'running';
        genStageIdx = 0;
        draw();

        const stepForward = () => {
          if (genState !== 'running') return;
          if (genStageIdx === 2 && st.ui.simulateNextRunFailure) {
            st.ui.simulateNextRunFailure = false;
            genState = 'failed';
            RW.store.save();
            RW.ui.toast('Resume generation failed (simulated). Prior versions preserved.', 'error');
            draw();
            return;
          }
          if (genStageIdx < genStages.length - 1) {
            genTimer = setTimeout(() => { genStageIdx += 1; draw(); stepForward(); }, 320);
          } else {
            genTimer = setTimeout(() => {
              if (genState !== 'running') return;
              const tpl = RW.store.getTemplate(job.genConfig.templateId) || activeTpls[0];
              const ins = RW.store.getInstruction(job.genConfig.instructionId) || genInstructions[0];
              const created = RW.store.createResumeVersion(job.id, {
                parentId: null,
                creationType: 'Initial Generation',
                note: `Generated from ${master.label} using ${tpl.name} v${tpl.version}.`,
                templateId: tpl.id,
                masterLabel: master.label,
                instructionLabel: `${ins.name} v${ins.version}`,
                targetPages: job.genConfig.targetLength,
                previewPages: 2,
                sections: {
                  summary: 'Enterprise architecture leader with experience in AI strategy, architecture governance and cross-functional delivery. Connects business priorities to practical technology roadmaps.',
                  experience: 'Northstar Systems — Enterprise Architecture Director (2020–2025)\n• Established architecture review practices for the Atlas initiative.\n• Guided cloud architecture decisions and aligned delivery teams around shared standards.',
                  skills: 'Enterprise architecture; AI strategy; cloud architecture; architecture governance; team leadership.'
                }
              });
              activeVersionId = created.id;
              finalCandidateId = created.id;
              uiCfg.buildTab = 'workbench';
              genState = 'completed';
              RW.shell.render('c01');
              RW.ui.toast(`Generated ${created.id} for ${job.company}!`, 'success');
              draw();
            }, 340);
          }
        };
        stepForward();
      };

      main.querySelector('#s3-generate').addEventListener('click', startGenerate);
      if (main.querySelector('#s3-gen-retry')) main.querySelector('#s3-gen-retry').addEventListener('click', startGenerate);
      if (main.querySelector('#s3-gen-cancel')) {
        main.querySelector('#s3-gen-cancel').addEventListener('click', () => {
          clearTimeout(genTimer);
          genState = 'cancelled';
          RW.ui.toast('Generation cancelled.', 'warn');
          draw();
        });
      }

      // Wire all tabs (Section 2 fitment tabs, Section 3 build tabs, C07 left tabs)
      RW.ui.wireTabs(main, (key) => {
        if (key === 'matrix' || key === 'jd') {
          uiCfg.fitmentTab = key;
          RW.store.save();
          draw();
        } else if (key === 'workbench' || key === 'versions' || key === 'final') {
          uiCfg.buildTab = key;
          RW.store.save();
          draw();
        } else if (key === 'wb-jd' || key === 'wb-fit' || key === 'wb-ev') {
          wbLeftTab = key;
        }
      });

      // Wire Workbench controls
      if (uiCfg.buildTab === 'workbench' && curVer) {
        main.querySelector('#wb-ver-sel').addEventListener('change', (e) => { activeVersionId = e.target.value; wbCenterMode = 'preview'; wbEditSections = null; draw(); });
        main.querySelector('#wb-tpl-sel').addEventListener('change', (e) => {
          const nextTpl = RW.store.getTemplate(e.target.value);
          if (!nextTpl || nextTpl.id === curVer.templateId) return;
          const created = RW.store.createResumeVersion(job.id, {
            parentId: curVer.id,
            creationType: 'Format Switch',
            note: `Switched template to ${nextTpl.name} v${nextTpl.version} (facts unchanged).`,
            templateId: nextTpl.id,
            masterLabel: curVer.masterLabel,
            instructionLabel: 'Template Format Switch',
            sections: Object.assign({}, curVer.sections)
          });
          activeVersionId = created.id;
          RW.shell.render('c01');
          RW.ui.toast(`Created ${created.id} with format "${nextTpl.name} v${nextTpl.version}".`, 'success');
          draw();
        });
        main.querySelector('#wb-to-versions').addEventListener('click', () => { uiCfg.buildTab = 'versions'; RW.store.save(); draw(); });
        main.querySelector('#wb-to-final').addEventListener('click', () => { finalCandidateId = curVer.id; uiCfg.buildTab = 'final'; RW.store.save(); draw(); });
        main.querySelector('#wb-mob-left').addEventListener('click', () => { wbMobileDrawer = wbMobileDrawer === 'left' ? 'none' : 'left'; draw(); });
        main.querySelector('#wb-mob-right').addEventListener('click', () => { wbMobileDrawer = wbMobileDrawer === 'right' ? 'none' : 'right'; draw(); });
        main.querySelector('#wb-mode-prev').addEventListener('click', () => { wbCenterMode = 'preview'; wbEditSections = null; draw(); });
        main.querySelector('#wb-mode-edit').addEventListener('click', () => { wbCenterMode = 'edit'; wbEditSections = Object.assign({}, curVer.sections); draw(); });
        main.querySelector('#wb-z-in').addEventListener('click', () => { wbZoom = Math.min(125, wbZoom + 10); draw(); });
        main.querySelector('#wb-z-out').addEventListener('click', () => { wbZoom = Math.max(75, wbZoom - 10); draw(); });
        main.querySelector('#wb-add-inp').addEventListener('click', () => openAddInputModal(job));
        main.querySelectorAll('[name="wb-scope"]').forEach((r) => r.addEventListener('change', () => { wbRefineScope = r.value; draw(); }));
        if (main.querySelector('#wb-sec-pick')) main.querySelector('#wb-sec-pick').addEventListener('change', (e) => { wbRefineSection = e.target.value; });
        main.querySelector('#wb-prompt').addEventListener('input', (e) => { wbRefinePrompt = e.target.value; });

        if (wbCenterMode === 'edit') {
          main.querySelector('#wb-ed-sum').addEventListener('input', (e) => { wbEditSections.summary = e.target.value; });
          main.querySelector('#wb-ed-exp').addEventListener('input', (e) => { wbEditSections.experience = e.target.value; });
          main.querySelector('#wb-ed-skl').addEventListener('input', (e) => { wbEditSections.skills = e.target.value; });
          main.querySelector('#wb-ed-cancel').addEventListener('click', () => { wbCenterMode = 'preview'; wbEditSections = null; draw(); });
          main.querySelector('#wb-ed-save').addEventListener('click', () => {
            const flags = detectUnsupportedClaims(`${wbEditSections.summary} ${wbEditSections.experience} ${wbEditSections.skills}`);
            const created = RW.store.createResumeVersion(job.id, {
              parentId: curVer.id,
              creationType: 'Manual Edit',
              note: `Manual edit based on ${curVer.id}`,
              templateId: curVer.templateId,
              masterLabel: curVer.masterLabel,
              instructionLabel: 'Manual Workbench Edit',
              factualFlags: flags,
              sections: Object.assign({}, wbEditSections)
            });
            activeVersionId = created.id;
            wbCenterMode = 'preview';
            wbEditSections = null;
            RW.shell.render('c01');
            RW.ui.toast(`Saved manual edit as ${created.id} (parent ${created.parentId}).`, flags.length ? 'warn' : 'success');
            draw();
          });
        }

        main.querySelector('#wb-apply').addEventListener('click', () => {
          if (!wbRefinePrompt.trim() && !pendingJobInputs.length) {
            RW.ui.toast('Enter a refinement instruction or attach input first.', 'error');
            return;
          }
          const nextSections = Object.assign({}, curVer.sections);
          const combined = `${wbRefinePrompt} ${pendingJobInputs.map((x) => x.text).join(' ')}`;
          const flags = detectUnsupportedClaims(combined);
          if (wbRefineScope === 'section' && wbRefineSection === 'summary') {
            nextSections.summary = `Executive architecture leader directing enterprise AI strategy, architecture governance, and cross-functional transformation. (${wbRefinePrompt.trim()})`;
          } else if (wbRefineScope === 'section' && wbRefineSection === 'skills') {
            nextSections.skills = curVer.sections.skills + (wbRefinePrompt.trim() ? ` | Focus: ${wbRefinePrompt.trim()}` : '');
          } else {
            if (pendingJobInputs.length) nextSections.experience = curVer.sections.experience + '\n• ' + pendingJobInputs.map((x) => x.text).join('\n• ');
            if (wbRefinePrompt.trim()) nextSections.summary = `Executive enterprise architecture leader guiding AI strategy, Atlas governance standards, and cross-functional delivery. Tailored note: ${wbRefinePrompt.trim()}`;
          }
          const created = RW.store.createResumeVersion(job.id, {
            parentId: curVer.id,
            creationType: 'AI Refinement',
            note: wbRefinePrompt.trim() || `Incorporated ${pendingJobInputs.length} job input(s)`,
            templateId: curVer.templateId,
            masterLabel: curVer.masterLabel,
            instructionLabel: 'Resume Refinement v1',
            factualFlags: flags,
            sections: nextSections
          });
          pendingJobInputs.forEach((x) => { x.appliedInVersion = created.id; });
          wbRefinePrompt = '';
          activeVersionId = created.id;
          if (created.parentId) compareSet = [created.parentId, created.id];
          RW.store.save();
          RW.shell.render('c01');
          RW.ui.toast(`Created ${created.id} branched from ${created.parentId}.`, flags.length ? 'warn' : 'success');
          draw();
        });
      }

      // Wire Versions & Compare controls
      if (uiCfg.buildTab === 'versions' && job.versions.length) {
        main.querySelectorAll('[data-cmp]').forEach((chk) => {
          chk.addEventListener('change', () => {
            const id = chk.dataset.cmp;
            if (chk.checked) {
              if (compareSet.length >= 2) {
                chk.checked = false;
                RW.ui.toast('Uncheck one version first to compare a different pair.', 'warn');
                return;
              }
              compareSet.push(id);
            } else {
              compareSet = compareSet.filter((x) => x !== id);
            }
            draw();
          });
        });
        main.querySelectorAll('[data-branch-ver]').forEach((b) => {
          b.addEventListener('click', () => {
            activeVersionId = b.dataset.branchVer;
            uiCfg.buildTab = 'workbench';
            RW.store.save();
            RW.ui.toast(`Opened ${activeVersionId} in Workbench — applying a refinement branches a new version.`, 'info');
            draw();
          });
        });
        main.querySelectorAll('[data-final-ver]').forEach((b) => {
          b.addEventListener('click', () => {
            finalCandidateId = b.dataset.finalVer;
            uiCfg.buildTab = 'final';
            RW.store.save();
            draw();
          });
        });
        if (main.querySelector('#cmp-sync')) main.querySelector('#cmp-sync').addEventListener('change', (e) => { compareSync = e.target.checked; });
        if (main.querySelector('#cmp-tab-content')) main.querySelector('#cmp-tab-content').addEventListener('click', () => { compareSubTab = 'content'; draw(); });
        if (main.querySelector('#cmp-tab-fmt')) main.querySelector('#cmp-tab-fmt').addEventListener('click', () => { compareSubTab = 'formatting'; draw(); });
        const pL = main.querySelector('#cmp-pane-l');
        const pR = main.querySelector('#cmp-pane-r');
        if (pL && pR) {
          let lock = false;
          pL.addEventListener('scroll', () => { if (!compareSync || lock) return; lock = true; pR.scrollTop = pL.scrollTop; lock = false; });
          pR.addEventListener('scroll', () => { if (!compareSync || lock) return; lock = true; pL.scrollTop = pR.scrollTop; lock = false; });
        }
      }

      // Wire Final Preview & Export controls
      if (uiCfg.buildTab === 'final' && job.versions.length) {
        const cand = job.versions.find((v) => v.id === finalCandidateId) || job.versions[job.versions.length - 1];
        main.querySelector('#fin-cand-sel').addEventListener('change', (e) => { finalCandidateId = e.target.value; draw(); });
        main.querySelector('#fin-exp-fmt').addEventListener('change', (e) => { exportFmt = e.target.value; draw(); });
        if (main.querySelector('#fin-select-btn')) {
          main.querySelector('#fin-select-btn').addEventListener('click', () => {
            const prev = job.finalVersionId;
            RW.ui.confirmDialog({
              title: prev ? `Replace Final Resume (${prev} → ${cand.id})?` : `Select ${cand.id} as Final Resume?`,
              message: prev
                ? `Replace current final <strong>${RW.ui.esc(prev)}</strong> with <strong>${RW.ui.esc(cand.id)}</strong> for <strong>${RW.ui.esc(job.company)}</strong>? ${RW.ui.esc(prev)} remains preserved in Versions.`
                : `Confirm <strong>${RW.ui.esc(cand.id)}</strong> as the Final Resume for <strong>${RW.ui.esc(job.company)}</strong>?`,
              confirmLabel: prev ? 'Confirm Replacement' : 'Confirm Final Resume',
              onConfirm() {
                RW.store.setFinalVersion(job.id, cand.id);
                RW.shell.render('c01');
                RW.ui.toast(`${cand.id} set as Final Resume for ${job.company}.`, 'success');
                draw();
              }
            });
          });
        }
        main.querySelector('#fin-export-btn').addEventListener('click', () => {
          if (!job.finalVersionId) return;
          const fVer = job.versions.find((v) => v.id === job.finalVersionId);
          RW.ui.openDialog({
            title: 'Preview Export — Illustrative Demonstration',
            bodyHtml: `
              <div class="banner banner-warn mb-12 small"><strong>No real file produced:</strong> Demonstrates the exact export metadata packaged in production.</div>
              <div class="small stack" style="gap:6px">
                <div><strong>Job:</strong> ${RW.ui.esc(job.company)} — ${RW.ui.esc(job.title)}</div>
                <div><strong>Final Version:</strong> ${RW.ui.esc(job.finalVersionId)} (${RW.ui.esc(fVer.templateLabel)})</div>
                <div><strong>Format:</strong> ${RW.ui.esc(exportFmt)}</div>
              </div>
            `,
            footerHtml: '<button type="button" class="btn btn-primary" data-act="ok" autofocus>Close Preview</button>',
            onMount(dlg) { dlg.querySelector('[data-act="ok"]').addEventListener('click', () => RW.ui.closeDialog('ok')); }
          });
        });
      }

      /* ---------- Wire Section 4 (Free-Text Application Tracking) ---------- */
      main.querySelector('#s4-active-status').addEventListener('input', (e) => { trackingDrafts[job.id] = e.target.value; });
      main.querySelector('#s4-save-active').addEventListener('click', () => {
        const val = main.querySelector('#s4-active-status').value;
        RW.store.updateJobTrackingText(job.id, val);
        delete trackingDrafts[job.id];
        RW.ui.toast(`Saved application status note for ${job.company}.`, 'success');
        draw();
      });
      main.querySelectorAll('[data-tr-inp]').forEach((inp) => {
        inp.addEventListener('input', (e) => { trackingDrafts[inp.dataset.trInp] = e.target.value; });
      });
      main.querySelectorAll('[data-tr-save]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const jid = btn.dataset.trSave;
          const inp = main.querySelector(`[data-tr-inp="${jid}"]`);
          const target = RW.store.getJob(jid);
          if (!inp || !target) return;
          RW.store.updateJobTrackingText(jid, inp.value);
          delete trackingDrafts[jid];
          RW.ui.toast(`Saved status text for ${target.company}.`, 'success');
          draw();
        });
      });
    }

    // Live scroll-spy for pinned sticky sidebar across Sections 1 -> 2 -> 3 -> 4
    if (RW._creationScrollHandler) {
      window.removeEventListener('scroll', RW._creationScrollHandler);
    }
    RW._creationScrollHandler = function syncCreationSidebarOnScroll() {
      if (RW.router.current().screen !== 'c01') return;
      const ids = ['sec-jobs', 'sec-fitment', 'sec-build', 'sec-tracking'];
      let activeId = 'sec-jobs';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 180) activeId = id;
      }
      setActiveSidebarAnchor(activeId);
    };
    window.addEventListener('scroll', RW._creationScrollHandler, { passive: true });

    draw();

    if (params && params.jump) {
      scrollToSection(params.jump);
    }
  };
})(window);
