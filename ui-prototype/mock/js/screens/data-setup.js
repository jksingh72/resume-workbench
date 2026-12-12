(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});
  RW.screens = RW.screens || {};

  const CATEGORIES = ['Resume / CV', 'Career History', 'Projects / Write-up', 'Achievements', 'Skills', 'Education/Certifications', 'Other'];

  RW.screens.d01 = function renderResumeDataSetup(main, params) {
    const st = RW.store.get();
    const f = st.ui.filters.d01;
    const ds = st.masterDataset;
    const uiCfg = st.ui.dataSetupUi || (st.ui.dataSetupUi = { sourcesCollapsed: false, compileCollapsed: false, datasetViewMode: 'structured' });

    // Local transient state for Section 2 prompt runner & Section 3 inline editing
    let compileMode = 'enrich'; // 'fresh' | 'enrich'
    let instructionId = '';
    let extraNotes = st.pendingMasterEnrichments.map((p) => `[From ${p.jobCompany}] ${p.text}`).join('\n');
    let runState = 'idle'; // idle | running | completed | failed | cancelled
    let runStepText = '';
    let runTimer = null;
    let editingColKey = null;
    let conflictDrafts = {};

    function setActiveSidebarAnchor(anchorId) {
      document.querySelectorAll('#module-sidebar [data-nav-anchor]').forEach((a) => {
        if (a.dataset.navAnchor === anchorId) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }

    function scrollToSection(anchorId) {
      setActiveSidebarAnchor(anchorId);
      if (anchorId === 'sec-sources' && uiCfg.sourcesCollapsed) {
        uiCfg.sourcesCollapsed = false;
        RW.store.save();
        draw();
      } else if (anchorId === 'sec-compile' && uiCfg.compileCollapsed) {
        uiCfg.compileCollapsed = false;
        RW.store.save();
        draw();
      }
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    }

    RW.jumpDataSection = scrollToSection;

    function getStageInstructions() {
      const stageKey = compileMode === 'enrich' ? 'enrichment' : 'compilation';
      const list = RW.store.getActiveInstructionsByStage(stageKey);
      return list.length ? list : RW.store.getActiveInstructionsByStage('compilation');
    }

    /* ---------- Inline Modal: Upload Source Documents ---------- */
    function openUploadDialog() {
      let stagedFiles = [];
      let fileErrors = [];

      function renderBody(dlg) {
        const body = dlg.querySelector('.dialog-body');
        body.innerHTML = `
          <p class="small muted" style="margin-top:0">Upload multiple resumes, portfolios, or career write-ups (${RW.ui.esc(RW.FILE_POLICY.source.label)}). Same-name files offer Replace/New Version or Keep Separate.</p>
          <div class="field">
            <label for="d01-file-input">Choose Files</label>
            <input id="d01-file-input" type="file" multiple accept=".pdf,.docx,.txt,.md" class="input" />
            <div class="row mt-8" style="gap:6px">
              <button type="button" class="btn btn-sm" id="d01-sim-valid">+ Simulate Write-up (AI-Architecture-Writeup.md)</button>
              <button type="button" class="btn btn-sm" id="d01-sim-dup">+ Simulate Same-Name (Career History.docx)</button>
              <button type="button" class="btn btn-sm" id="d01-sim-bad">+ Simulate Oversized / Bad File</button>
            </div>
          </div>
          ${fileErrors.length ? `<div class="banner banner-danger mb-12 small">${fileErrors.map((e) => `<div>• ${RW.ui.esc(e)}</div>`).join('')}</div>` : ''}
          ${stagedFiles.length ? `
            <div class="stack" style="gap:10px">
              ${stagedFiles.map((item, idx) => {
                const dup = st.sources.find((s) => s.name.toLowerCase() === item.name.toLowerCase());
                return `
                  <div class="card" style="box-shadow:none">
                    <div class="card-body" style="padding:12px">
                      <div class="row-between mb-8">
                        <strong>${RW.ui.esc(item.name)} <span class="muted small">(${RW.ui.esc(item.sizeLabel)})</span></strong>
                        <button type="button" class="btn btn-subtle btn-sm" data-rm-file="${idx}">Remove</button>
                      </div>
                      ${dup ? `
                        <div class="banner banner-warn mb-8 small">
                          <span>Existing "${RW.ui.esc(dup.name)}" found.</span>
                          <select class="select" style="width:auto;padding:4px 8px;font-size:12px" data-dup-mode="${idx}">
                            <option value="version" ${item.dupMode === 'version' ? 'selected' : ''}>Update Existing (v${dup.version + 1})</option>
                            <option value="distinct" ${item.dupMode === 'distinct' ? 'selected' : ''}>Keep as Separate File</option>
                          </select>
                        </div>
                      ` : ''}
                      <div class="form-grid-2">
                        <div class="field" style="margin:0">
                          <label class="small">Category</label>
                          <select class="select" data-file-cat="${idx}">
                            ${CATEGORIES.map((c) => `<option value="${c}" ${item.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                          </select>
                        </div>
                        <div class="field" style="margin:0">
                          <label class="small">Optional Description</label>
                          <input type="text" class="input" data-file-desc="${idx}" value="${RW.ui.esc(item.description)}" placeholder="Brief note on contents..." />
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<div class="empty-state" style="padding:18px"><p style="margin:0">No valid files staged yet.</p></div>'}
        `;

        const addFiles = (fileList) => {
          Array.from(fileList).forEach((file) => {
            const v = RW.store.validateFile(file.name, file.size, 'source');
            if (!v.ok) fileErrors.push(v.error);
            else {
              stagedFiles.push({
                name: file.name,
                ext: v.ext,
                sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                category: file.name.toLowerCase().includes('writeup') ? 'Projects / Write-up' : 'Resume / CV',
                description: '',
                dupMode: 'version'
              });
            }
          });
          renderBody(dlg);
        };

        body.querySelector('#d01-file-input').addEventListener('change', (e) => addFiles(e.target.files));
        body.querySelector('#d01-sim-valid').addEventListener('click', () => addFiles([{ name: 'AI-Architecture-Writeup.md', size: 16 * 1024 }]));
        body.querySelector('#d01-sim-dup').addEventListener('click', () => addFiles([{ name: 'Career History.docx', size: 88 * 1024 }]));
        body.querySelector('#d01-sim-bad').addEventListener('click', () => addFiles([{ name: 'Demo-Video.mp4', size: 25 * 1024 * 1024 }]));

        body.querySelectorAll('[data-rm-file]').forEach((b) => b.addEventListener('click', () => { stagedFiles.splice(Number(b.dataset.rmFile), 1); renderBody(dlg); }));
        body.querySelectorAll('[data-file-cat]').forEach((s) => s.addEventListener('change', () => { stagedFiles[Number(s.dataset.fileCat)].category = s.value; }));
        body.querySelectorAll('[data-file-desc]').forEach((i) => i.addEventListener('input', () => { stagedFiles[Number(i.dataset.fileDesc)].description = i.value; }));
        body.querySelectorAll('[data-dup-mode]').forEach((s) => s.addEventListener('change', () => { stagedFiles[Number(s.dataset.dupMode)].dupMode = s.value; }));
      }

      RW.ui.openDialog({
        title: 'Upload Resumes & Write-ups',
        bodyHtml: '',
        footerHtml: `
          <button type="button" class="btn" data-act="cancel">Cancel</button>
          <button type="button" class="btn btn-primary" data-act="save">Add to Source Documents</button>
        `,
        onMount(dlg) {
          renderBody(dlg);
          dlg.querySelector('[data-act="cancel"]').addEventListener('click', () => RW.ui.closeDialog('cancel'));
          dlg.querySelector('[data-act="save"]').addEventListener('click', () => {
            if (!stagedFiles.length) {
              fileErrors.push('Select at least one valid file before adding.');
              renderBody(dlg);
              return;
            }
            stagedFiles.forEach((item) => {
              const dup = st.sources.find((s) => s.name.toLowerCase() === item.name.toLowerCase());
              if (dup && item.dupMode === 'version') {
                dup.version += 1;
                dup.uploaded = RW.store.todayDate();
                dup.fileSize = item.sizeLabel;
                dup.previewText += `\n\n[Updated upload on ${dup.uploaded}]`;
                if (!st.ui.selectedIds.d01SelectedForCompile.includes(dup.id)) {
                  st.ui.selectedIds.d01SelectedForCompile.push(dup.id);
                }
              } else {
                const distinctName = dup ? item.name.replace(/(\.[^.]+)$/, ' (2)$1') : item.name;
                const newId = `SRC-0${st.sources.length + 1}`;
                const editable = item.ext === 'md' || item.ext === 'txt';
                st.sources.unshift({
                  id: newId,
                  name: distinctName,
                  category: item.category,
                  version: 1,
                  active: true,
                  uploaded: RW.store.todayDate(),
                  fileSize: item.sizeLabel,
                  editable,
                  description: item.description || 'Uploaded resume or career write-up.',
                  previewText: `${distinctName} — Illustrative uploaded preview content for Hylifen.\nCategory: ${item.category}.\nKey topics: Enterprise AI platform architecture, multi-team delivery governance, and executive advisory.`
                });
                st.ui.selectedIds.d01SelectedForCompile.push(newId);
              }
            });
            uiCfg.sourcesCollapsed = false;
            RW.store.save();
            RW.ui.closeDialog('save');
            RW.ui.toast(`Added ${stagedFiles.length} document(s) and selected for prompt parsing.`, 'success');
            draw();
          });
        }
      });
    }

    /* ---------- Inline Modal: Preview / Edit Single Source Document ---------- */
    function openSourceModal(doc) {
      let draftText = doc.previewText;
      let draftCat = doc.category;
      let draftDesc = doc.description;

      RW.ui.openDialog({
        title: `${doc.name} (${doc.id})`,
        allowBackdropDismiss: true,
        bodyHtml: `
          <div class="row mb-12" style="gap:6px">
            ${RW.ui.statusBadge(doc.active ? 'Active' : 'Inactive')}
            <span class="badge">${RW.ui.esc(doc.fileSize)}</span>
            <span class="small muted">Uploaded ${RW.ui.esc(doc.uploaded)}</span>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label for="src-m-cat">Category</label>
              <select id="src-m-cat" class="select">
                ${CATEGORIES.map((c) => `<option value="${c}" ${draftCat === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="src-m-desc">Description</label>
              <input id="src-m-desc" class="input" type="text" value="${RW.ui.esc(draftDesc)}" />
            </div>
          </div>
          ${!doc.editable ? `<div class="banner banner-neutral small mb-12"><strong>Binary File Preview:</strong> Showing illustrative extracted text for ${RW.ui.esc(doc.name)}. Use Replace File to swap the underlying document.</div>` : ''}
          <div class="field" style="margin-bottom:0">
            <label for="src-m-text">${doc.editable ? 'Editable Document Text (Markdown / Plain Text)' : 'Extracted Preview Text'}</label>
            <textarea id="src-m-text" class="textarea is-mono" style="min-height:190px" ${doc.editable ? '' : 'readonly'}>${RW.ui.esc(draftText)}</textarea>
          </div>
          ${!doc.editable ? `
            <div class="mt-12">
              <button type="button" class="btn btn-sm" id="src-m-sim-rep">Simulate Replacement File Upload</button>
            </div>
          ` : ''}
        `,
        footerHtml: `
          <button type="button" class="btn" data-act="cancel">Close</button>
          <button type="button" class="btn btn-primary" data-act="save">Save Changes</button>
        `,
        onMount(dlg) {
          dlg.querySelector('#src-m-cat').addEventListener('change', (e) => { draftCat = e.target.value; });
          dlg.querySelector('#src-m-desc').addEventListener('input', (e) => { draftDesc = e.target.value; });
          dlg.querySelector('#src-m-text').addEventListener('input', (e) => { draftText = e.target.value; });
          const repBtn = dlg.querySelector('#src-m-sim-rep');
          if (repBtn) {
            repBtn.addEventListener('click', () => {
              draftText = doc.previewText + `\n\n[Replaced file staged on ${RW.store.todayDate()}]`;
              dlg.querySelector('#src-m-text').value = draftText;
              RW.ui.toast('Replacement file staged. Click Save Changes to apply.', 'info');
            });
          }
          dlg.querySelector('[data-act="cancel"]').addEventListener('click', () => RW.ui.closeDialog('cancel'));
          dlg.querySelector('[data-act="save"]').addEventListener('click', () => {
            if (doc.editable && !draftText.trim()) {
              RW.ui.toast('Document text cannot be empty.', 'error');
              return;
            }
            doc.category = draftCat;
            doc.description = draftDesc.trim();
            doc.previewText = draftText;
            doc.uploaded = RW.store.todayDate();
            RW.store.save();
            RW.ui.closeDialog('save');
            RW.ui.toast(`Updated "${doc.name}".`, 'success');
            draw();
          });
        }
      });
    }

    /* ---------- Inline Modal: Add Custom Flexible MongoDB Section ---------- */
    function openAddCollectionModal() {
      let title = '';
      let key = '';
      let kind = 'records';
      let sampleVal = '';

      RW.ui.openDialog({
        title: 'Add Custom NoSQL Collection / Section',
        bodyHtml: `
          <p class="small muted" style="margin-top:0">MongoDB stores your career data in a flexible schema—add any custom section your prompts or write-ups produce (e.g., <code>publications</code>, <code>patents</code>, <code>board_advisory</code>, <code>speaking</code>).</p>
          <div class="form-grid-2">
            <div class="field">
              <label for="nc-title">Display Title <span class="req-star">*</span></label>
              <input id="nc-title" class="input" type="text" placeholder="e.g., Advisory Boards & Speaking" />
            </div>
            <div class="field">
              <label for="nc-key">MongoDB Field Key <span class="req-star">*</span></label>
              <input id="nc-key" class="input" type="text" placeholder="e.g., advisory_boards" style="font-family:var(--font-mono)" />
            </div>
          </div>
          <div class="field">
            <label for="nc-kind">Flexible Data Shape</label>
            <select id="nc-kind" class="select">
              <option value="records">Structured Records (objects with custom attributes)</option>
              <option value="list">Bullet List (array of strings)</option>
              <option value="tags">Tag Array (keywords / badges)</option>
              <option value="text">Rich Narrative Text</option>
            </select>
          </div>
          <div class="field" style="margin-bottom:0">
            <label for="nc-init">Initial Content (one item per line, or comma-separated for tags)</label>
            <textarea id="nc-init" class="textarea" style="min-height:80px" placeholder="e.g., Enterprise AI Architecture Summit — Keynote Speaker (2025)"></textarea>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn" data-act="cancel">Cancel</button>
          <button type="button" class="btn btn-primary" data-act="add">Add to MongoDB Dataset</button>
        `,
        onMount(dlg) {
          const titleInp = dlg.querySelector('#nc-title');
          const keyInp = dlg.querySelector('#nc-key');
          titleInp.addEventListener('input', (e) => {
            title = e.target.value;
            if (!keyInp.dataset.touched) {
              key = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
              keyInp.value = key;
            }
          });
          keyInp.addEventListener('input', (e) => { keyInp.dataset.touched = '1'; key = e.target.value.trim(); });
          dlg.querySelector('#nc-kind').addEventListener('change', (e) => { kind = e.target.value; });
          dlg.querySelector('#nc-init').addEventListener('input', (e) => { sampleVal = e.target.value; });
          dlg.querySelector('[data-act="cancel"]').addEventListener('click', () => RW.ui.closeDialog('cancel'));
          dlg.querySelector('[data-act="add"]').addEventListener('click', () => {
            const cleanKey = (key || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
            if (!title.trim() || !cleanKey) {
              RW.ui.toast('Provide both a Display Title and a valid MongoDB field key.', 'error');
              return;
            }
            if (ds.collections.some((c) => c.key === cleanKey)) {
              RW.ui.toast(`A section with key "${cleanKey}" already exists.`, 'error');
              return;
            }
            const lines = sampleVal.split('\n').map((s) => s.trim()).filter(Boolean);
            const newCol = { key: cleanKey, title: title.trim(), kind, custom: true, sources: ['User-added'] };
            if (kind === 'text') newCol.value = sampleVal.trim() || 'Add narrative details here.';
            else if (kind === 'tags') newCol.items = (sampleVal.trim() ? sampleVal.split(/[,\n]+/) : ['Example Tag']).map((s) => s.trim()).filter(Boolean);
            else if (kind === 'list') newCol.items = lines.length ? lines : ['Add item details here.'];
            else {
              newCol.items = (lines.length ? lines : ['New Record']).map((l) => ({
                name: l,
                period: '2025',
                summary: 'Flexible schema entry added to MongoDB dataset.',
                extraFields: { category: title.trim() }
              }));
            }
            ds.collections.push(newCol);
            ds.date = RW.store.todayDate();
            RW.store.save();
            RW.shell.render('d01');
            RW.ui.closeDialog('add');
            RW.ui.toast(`Added flexible section "${newCol.title}" (data.${newCol.key}) to MongoDB dataset.`, 'success');
            draw();
          });
        }
      });
    }

    function renderCollectionCard(col) {
      const isEditing = editingColKey === col.key;
      let bodyHtml = '';

      if (isEditing) {
        let initialEditStr = '';
        if (col.kind === 'text') initialEditStr = col.value || '';
        else if (col.kind === 'tags') initialEditStr = (col.items || []).join(', ');
        else if (col.kind === 'list') initialEditStr = (col.items || []).join('\n');
        else initialEditStr = JSON.stringify(col.items, null, 2);

        bodyHtml = `
          <div class="field" style="margin-bottom:10px">
            <label class="small">${col.kind === 'records' ? 'Flexible JSON Records Array (add or rename any attributes freely)' : col.kind === 'tags' ? 'Comma-separated tags' : col.kind === 'list' ? 'One item per line' : 'Narrative text'}</label>
            <textarea class="textarea ${col.kind === 'records' ? 'is-mono' : ''}" id="col-edit-ta" style="min-height:${col.kind === 'records' ? '200px' : '110px'}">${RW.ui.esc(initialEditStr)}</textarea>
          </div>
          <div class="row" style="gap:8px">
            <button type="button" class="btn btn-primary btn-sm" id="col-edit-save">Save Section to Dataset</button>
            <button type="button" class="btn btn-sm" id="col-edit-cancel">Cancel</button>
          </div>
        `;
      } else if (col.kind === 'text') {
        bodyHtml = `<p style="margin:0;line-height:1.65">${RW.ui.esc(col.value)}</p>`;
      } else if (col.kind === 'tags') {
        bodyHtml = `<div class="chip-list">${(col.items || []).map((t) => `<span class="chip">${RW.ui.esc(t)}</span>`).join('')}</div>`;
      } else if (col.kind === 'list') {
        bodyHtml = `<ul style="margin:0;padding-left:18px;line-height:1.6">${(col.items || []).map((i) => `<li class="mb-8">${RW.ui.esc(i)}</li>`).join('')}</ul>`;
      } else {
        bodyHtml = `
          <div class="stack" style="gap:10px">
            ${(col.items || []).map((rec) => {
              const titleText = rec.role ? `${rec.company} — ${rec.role}` : (rec.name || rec.title || 'Record');
              const bodyText = rec.highlights || rec.summary || rec.description || '';
              const extraEntries = Object.entries(rec.extraFields || {});
              return `
                <div class="nosql-record-item">
                  <div class="row-between">
                    <strong>${RW.ui.esc(titleText)}</strong>
                    ${rec.period ? `<span class="badge">${RW.ui.esc(rec.period)}</span>` : ''}
                  </div>
                  ${bodyText ? `<p class="small mt-8" style="margin-bottom:0;line-height:1.55">${RW.ui.esc(bodyText)}</p>` : ''}
                  ${extraEntries.length ? `
                    <div class="kv-chip-row">
                      ${extraEntries.map(([k, v]) => `<span class="kv-chip"><code>${RW.ui.esc(k)}:</code> ${RW.ui.esc(v)}</span>`).join('')}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      return `
        <article class="nosql-collection-card" data-col-card="${RW.ui.esc(col.key)}">
          <div class="nosql-collection-head">
            <div class="row" style="gap:8px">
              <h3 class="card-title">${RW.ui.esc(col.title)}</h3>
              <span class="nosql-key-pill">data.${RW.ui.esc(col.key)}</span>
              <span class="badge">${RW.ui.esc(col.kind)}</span>
            </div>
            <div class="row" style="gap:6px">
              ${(col.sources || []).map((s) => `<span class="small muted">📄 ${RW.ui.esc(s)}</span>`).join('')}
              <button type="button" class="btn btn-sm" data-edit-col="${RW.ui.esc(col.key)}">${isEditing ? 'Editing…' : 'Edit'}</button>
              ${col.custom ? `<button type="button" class="btn btn-sm btn-danger" data-del-col="${RW.ui.esc(col.key)}">Remove</button>` : ''}
            </div>
          </div>
          <div class="card-body">${bodyHtml}</div>
        </article>
      `;
    }

    function draw() {
      // Keep only active selected IDs
      st.ui.selectedIds.d01SelectedForCompile = (st.ui.selectedIds.d01SelectedForCompile || []).filter((id) => {
        const src = RW.store.getSource(id);
        return src && src.active;
      });
      const selectedIds = st.ui.selectedIds.d01SelectedForCompile;
      const selectedSources = selectedIds.map((id) => RW.store.getSource(id)).filter(Boolean);

      const filteredSources = st.sources.filter((s) => {
        const mSearch = !f.search || s.name.toLowerCase().includes(f.search.toLowerCase()) || s.description.toLowerCase().includes(f.search.toLowerCase());
        const mCat = f.category === 'all' || s.category === f.category;
        const mStat = f.status === 'all' || (f.status === 'active' && s.active) || (f.status === 'inactive' && !s.active);
        return mSearch && mCat && mStat;
      });

      const stageInstructions = getStageInstructions();
      if (!stageInstructions.some((i) => i.id === instructionId)) {
        instructionId = stageInstructions[0] ? stageInstructions[0].id : '';
      }
      const selectedIns = RW.store.getInstruction(instructionId);
      const canRun = Boolean(runState !== 'running' && selectedIns && (selectedSources.length > 0 || (compileMode === 'enrich' && extraNotes.trim().length > 0)));
      const openConflicts = (ds.conflicts || []).filter((c) => c.status === 'Open');
      const allCollapsed = uiCfg.sourcesCollapsed && uiCfg.compileCollapsed;

      main.innerHTML = `
        <div class="breadcrumbs"><span>Resume Data Setup</span> <span>›</span> <span>Unified Dataset Pipeline</span></div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">Resume Data Setup</h1>
              ${RW.ui.erpBadge('d01')}
            </div>
            <p class="screen-subtitle">Upload multiple resumes and write-ups, parse them with prompts, and curate your flexible MongoDB master dataset on one page.</p>
          </div>
          <div class="screen-actions">
            <button type="button" class="btn btn-primary" id="d01-upload-top">+ Upload Documents</button>
          </div>
        </div>

        <!-- Sticky Pipeline Step Jump Bar -->
        <nav class="pipeline-jump-bar" aria-label="Resume Data Setup pipeline steps">
          <div class="pipeline-steps">
            <button type="button" class="pipeline-jump-btn" data-jump="sec-sources">
              <span class="pipeline-step-badge step-tone-1">1</span> Source Documents <span class="muted small">(${selectedSources.length} selected)</span>
            </button>
            <span class="pipeline-arrow" aria-hidden="true">→</span>
            <button type="button" class="pipeline-jump-btn" data-jump="sec-compile">
              <span class="pipeline-step-badge step-tone-2">2</span> Parse &amp; Enrich
              ${st.pendingMasterEnrichments.length ? `<span class="badge badge-warn" style="padding:0 5px;font-size:11px">${st.pendingMasterEnrichments.length}</span>` : ''}
            </button>
            <span class="pipeline-arrow" aria-hidden="true">→</span>
            <button type="button" class="pipeline-jump-btn" data-jump="sec-master">
              <span class="pipeline-step-badge step-tone-3">3</span> Master Dataset <span class="muted small">(${ds.collections.length} sections)</span>
            </button>
          </div>
          <button type="button" class="btn btn-sm btn-focus-toggle" id="btn-toggle-setup-panels">
            ${allCollapsed ? 'Expand Sources & Parse Panels' : 'Focus Master Dataset (Collapse 1 & 2)'}
          </button>
        </nav>

        <div class="stack">
          <!-- ================= SECTION 1: SOURCE DOCUMENTS ================= -->
          <section id="sec-sources" class="card pipeline-section section-tone-blue" aria-labelledby="h-sec-sources">
            <div class="card-header">
              <div class="row" style="gap:10px">
                <span class="pipeline-step-badge step-tone-1">1</span>
                <h2 id="h-sec-sources" class="card-title">Source Documents</h2>
                <span class="badge badge-info">${selectedSources.length} of ${st.sources.filter((s) => s.active).length} active selected</span>
              </div>
              <div class="pipeline-action-col">
                <button type="button" class="btn btn-sm pipeline-slot-left" id="s1-upload">+ Upload</button>
                <button type="button" class="btn btn-sm btn-expand-toggle" id="s1-collapse" aria-expanded="${!uiCfg.sourcesCollapsed}">${uiCfg.sourcesCollapsed ? 'Expand ▾' : 'Collapse ▴'}</button>
              </div>
            </div>

            ${uiCfg.sourcesCollapsed ? `
              <div class="pipeline-collapsed-summary small">
                <span><strong>Selected for prompt parsing:</strong> ${selectedSources.length ? selectedSources.map((s) => RW.ui.esc(s.name)).join(', ') : 'None selected'}</span>
                <div class="pipeline-action-col is-aligned-left">
                  <button type="button" class="btn btn-sm pipeline-slot-full" id="s1-expand-inline">Show Document Table</button>
                </div>
              </div>
            ` : `
              <div class="card-body">
                <div class="filter-bar">
                  <input id="d01-search" class="input" type="search" placeholder="Search resumes & write-ups…" value="${RW.ui.esc(f.search)}" aria-label="Search source documents" />
                  <select id="d01-cat" class="select" aria-label="Filter by category">
                    <option value="all">All Categories</option>
                    ${CATEGORIES.map((c) => `<option value="${c}" ${f.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                  <select id="d01-status" class="select" aria-label="Filter by status">
                    <option value="all" ${f.status === 'all' ? 'selected' : ''}>All Statuses</option>
                    <option value="active" ${f.status === 'active' ? 'selected' : ''}>Active</option>
                    <option value="inactive" ${f.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                  </select>
                  ${(f.search || f.category !== 'all' || f.status !== 'all') ? '<button type="button" class="btn btn-sm" id="d01-clear">Clear filters</button>' : ''}
                </div>

                ${filteredSources.length ? `
                  <div class="table-wrapper" tabindex="0" role="region" aria-label="Source documents table">
                    <table class="data-table is-stackable">
                      <thead>
                        <tr><th style="width:42px">Parse</th><th>Document</th><th>Category</th><th>Status</th><th>Updated</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        ${filteredSources.map((s) => {
                          const checked = selectedIds.includes(s.id);
                          return `
                            <tr class="${checked ? 'is-selected' : ''}">
                              <td data-label="Include">
                                <input type="checkbox" data-inc="${s.id}" ${checked ? 'checked' : ''} ${!s.active ? 'disabled title="Activate document to include in parsing"' : ''} aria-label="Select ${RW.ui.esc(s.name)}" />
                              </td>
                              <td data-label="Document">
                                <div><strong>${RW.ui.esc(s.name)}</strong> <span class="small muted">(${RW.ui.esc(s.id)} · ${RW.ui.esc(s.fileSize)})</span></div>
                                <div class="small muted">${RW.ui.esc(s.description)}</div>
                              </td>
                              <td data-label="Category"><span class="badge">${RW.ui.esc(s.category)}</span></td>
                              <td data-label="Status">${RW.ui.statusBadge(s.active ? 'Active' : 'Inactive')}</td>
                              <td data-label="Updated" class="small muted">${RW.ui.esc(s.uploaded)}</td>
                              <td data-label="Actions">
                                <div class="row" style="gap:6px">
                                  <button type="button" class="btn btn-sm" data-preview-src="${s.id}">Preview / Edit</button>
                                  <button type="button" class="btn btn-sm" data-tog-src="${s.id}">${s.active ? 'Deactivate' : 'Activate'}</button>
                                </div>
                              </td>
                            </tr>
                          `;
                        }).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : `
                  <div class="empty-state">
                    <h3>No matching source documents</h3>
                    <p>Clear filters or upload resumes and write-ups to parse.</p>
                    <button type="button" class="btn" id="d01-empty-clear">Clear filters</button>
                  </div>
                `}
              </div>
            `}
          </section>

          <!-- ================= SECTION 2: PARSE & ENRICH WITH PROMPTS ================= -->
          <section id="sec-compile" class="card pipeline-section section-tone-violet" aria-labelledby="h-sec-compile">
            <div class="card-header">
              <div class="row" style="gap:10px">
                <span class="pipeline-step-badge step-tone-2">2</span>
                <h2 id="h-sec-compile" class="card-title">Compile &amp; Enrich Dataset with Prompts</h2>
                <span class="badge badge-purple">Flexible MongoDB Extraction</span>
              </div>
              <div class="pipeline-action-col">
                <button type="button" class="btn btn-sm btn-expand-toggle" id="s2-collapse" aria-expanded="${!uiCfg.compileCollapsed}">${uiCfg.compileCollapsed ? 'Expand ▾' : 'Collapse ▴'}</button>
              </div>
            </div>

            ${uiCfg.compileCollapsed ? `
              <div class="pipeline-collapsed-summary small">
                <span><strong>${compileMode === 'enrich' ? 'Enrich Existing Dataset' : 'Parse Fresh Dataset'}</strong> using <em>${selectedIns ? RW.ui.esc(selectedIns.name) + ' v' + selectedIns.version : 'No prompt'}</em> on <strong>${selectedSources.length} source(s)</strong></span>
                <div class="pipeline-action-col is-aligned-left">
                  <button type="button" class="btn btn-sm pipeline-slot-left" id="s2-expand-inline">Configure</button>
                  <button type="button" class="btn btn-primary btn-sm pipeline-slot-right" id="s2-quick-run" ${canRun ? '' : 'disabled'}>Run Prompt →</button>
                </div>
              </div>
            ` : `
              <div class="card-body stack" style="gap:12px">
                ${st.pendingMasterEnrichments.length ? `
                  <div class="banner banner-warn small">
                    <strong>${st.pendingMasterEnrichments.length} pending addition(s) proposed from Resume Creation (C08)</strong> are pre-filled below for review and enrichment.
                  </div>
                ` : ''}

                <div>
                  <div class="small fw-600 mb-8">Selected Inputs (${selectedSources.length})</div>
                  <div class="chip-list">
                    ${selectedSources.length
                      ? selectedSources.map((s) => `<span class="chip">📄 ${RW.ui.esc(s.name)}</span>`).join('')
                      : '<span class="small muted">Check at least one active document in Section 1 above (or enter notes below in Enrich mode).</span>'}
                  </div>
                </div>

                <div class="compile-strip">
                  <div class="field" style="margin:0">
                    <label>Parsing Mode</label>
                    <div class="row" style="gap:6px">
                      <label class="chip" style="cursor:pointer;padding:6px 10px">
                        <input type="radio" name="s2-mode" value="enrich" ${compileMode === 'enrich' ? 'checked' : ''} /> Enrich Existing Dataset
                      </label>
                      <label class="chip" style="cursor:pointer;padding:6px 10px">
                        <input type="radio" name="s2-mode" value="fresh" ${compileMode === 'fresh' ? 'checked' : ''} /> Parse Fresh Dataset
                      </label>
                    </div>
                  </div>

                  <div class="field" style="margin:0">
                    <label for="s2-prompt">Parsing Prompt (<a href="#/a04">manage in A04</a>)</label>
                    ${stageInstructions.length ? `
                      <select id="s2-prompt" class="select">
                        ${stageInstructions.map((i) => `<option value="${i.id}" ${i.id === instructionId ? 'selected' : ''}>${RW.ui.esc(i.name)} v${i.version}${i.isDefault ? ' (Default)' : ''}</option>`).join('')}
                      </select>
                    ` : '<div class="banner banner-danger small">No active Compilation/Enrichment prompt. <a href="#/a04">Configure in A04</a></div>'}
                  </div>

                  <div>
                    <button type="button" class="btn btn-primary" id="s2-run" ${canRun ? '' : 'disabled'}>
                      ${runState === 'running' ? 'Parsing Documents…' : 'Parse & Update Dataset →'}
                    </button>
                  </div>
                </div>

                <div class="field" style="margin:0">
                  <label for="s2-notes" class="small">Optional Prompt Guidance / Additional Write-up Notes</label>
                  <textarea id="s2-notes" class="textarea" style="min-height:60px" placeholder="e.g., Extract speaking engagements or patents into their own flexible MongoDB section if found...">${RW.ui.esc(extraNotes)}</textarea>
                </div>

                ${runState === 'running' ? `
                  <div class="banner">
                    <span><strong>Demo Prompt Parsing:</strong> ${RW.ui.esc(runStepText)} (Illustrative — no live AI request)</span>
                    <button type="button" class="btn btn-sm btn-danger" id="s2-cancel-run">Cancel</button>
                  </div>
                ` : runState === 'failed' ? `
                  <div class="banner banner-danger">
                    <span><strong>Parsing Failed (Simulated):</strong> One source could not be parsed. Your selections were preserved and existing dataset is intact.</span>
                    <button type="button" class="btn btn-sm btn-primary" id="s2-retry-run">Retry Parsing</button>
                  </div>
                ` : runState === 'cancelled' ? `
                  <div class="banner banner-warn small">Parsing cancelled before completion. Existing dataset was not altered.</div>
                ` : runState === 'completed' ? `
                  <div class="banner banner-success">
                    <span><strong>Dataset Updated!</strong> Parsed ${selectedSources.length} source(s) into MongoDB collection <code>${RW.ui.esc(ds.collectionName)}</code>. Review below in Section 3.</span>
                    <button type="button" class="btn btn-sm" id="s2-jump-master">Jump to Dataset ↓</button>
                  </div>
                ` : ''}
              </div>
            `}
          </section>

          <!-- ================= SECTION 3: MASTER EXPERIENCE DATASET (FLEXIBLE MONGODB) ================= -->
          <section id="sec-master" class="card pipeline-section section-tone-emerald" aria-labelledby="h-sec-master">
            <div class="card-header">
              <div>
                <div class="row" style="gap:8px">
                  <span class="pipeline-step-badge step-tone-3">3</span>
                  <h2 id="h-sec-master" class="card-title">Master Experience Dataset</h2>
                  <span class="nosql-key-pill">MongoDB · ${RW.ui.esc(ds.collectionName)}</span>
                  ${RW.ui.statusBadge(ds.readyForResumes ? 'Ready for Resumes' : 'Needs Review')}
                </div>
                <div class="small muted mt-8">
                  _id: <code>${RW.ui.esc(ds._id)}</code> · Last parsed: ${RW.ui.esc(ds.lastCompiledAt)} · Prompt: ${RW.ui.esc(ds.promptUsed)} · ${ds.collections.length} flexible schema section(s)
                </div>
              </div>
              <div class="row" style="gap:8px">
                <button type="button" class="btn btn-sm" id="s3-add-col">+ Add Custom Section</button>
                <button type="button" class="btn btn-sm btn-ready-toggle ${ds.readyForResumes ? '' : 'btn-primary'}" id="s3-toggle-ready">
                  ${ds.readyForResumes ? '✓ Ready for Resumes' : 'Mark Ready for Resumes'}
                </button>
              </div>
            </div>

            <div class="card-body stack" style="gap:14px">
              <!-- Inline Conflicts (replaces separate D05 screen) -->
              ${openConflicts.length ? `
                <div class="card" style="border-color:var(--warn-border);background:#fffdf5;box-shadow:none">
                  <div class="card-header" style="background:var(--warn-bg)">
                    <div class="row" style="gap:8px">
                      <strong>Inline Fact-Check Findings (${openConflicts.length} open)</strong>
                      <span class="small muted">Resolve discrepancies right here without leaving the page</span>
                    </div>
                  </div>
                  <div class="card-body stack" style="gap:12px">
                    ${openConflicts.map((c) => `
                      <div style="padding-bottom:10px;border-bottom:1px solid var(--warn-border)">
                        <div class="row-between mb-8">
                          <div class="row" style="gap:6px">
                            ${RW.ui.statusBadge(c.severity)}
                            <strong>${RW.ui.esc(c.title)}</strong>
                          </div>
                        </div>
                        <p class="small" style="margin:0 0 8px 0">${RW.ui.esc(c.summary)}</p>
                        <div class="form-grid-2 small mb-8">
                          <div class="nosql-record-item"><strong>${RW.ui.esc(c.evidenceA.source)}:</strong> ${RW.ui.esc(c.evidenceA.excerpt)}</div>
                          <div class="nosql-record-item"><strong>${RW.ui.esc(c.evidenceB.source)}:</strong> ${RW.ui.esc(c.evidenceB.excerpt)}</div>
                        </div>
                        <div class="row" style="gap:8px">
                          <input type="text" class="input" style="max-width:440px" data-cfl-inp="${c.id}" value="${RW.ui.esc(conflictDrafts[c.id] || '')}" placeholder="${c.severity === 'Blocking' ? 'e.g., Confirmed Mar 2024 per Project Portfolio v1' : 'e.g., Not documented — leave omitted'}" aria-label="Resolution note for ${RW.ui.esc(c.title)}" />
                          <button type="button" class="btn btn-primary btn-sm" data-cfl-resolve="${c.id}">Resolve</button>
                          ${c.severity !== 'Blocking' ? `<button type="button" class="btn btn-sm" data-cfl-dismiss="${c.id}">Dismiss Advisory</button>` : ''}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <!-- View Switcher: Structured Cards vs MongoDB JSON Document -->
              <div class="row-between">
                <div class="tablist" role="tablist" aria-label="Master dataset view mode" style="border-bottom:none">
                  <button type="button" role="tab" id="tab-ds-struct" data-tab-key="structured" aria-selected="${uiCfg.datasetViewMode === 'structured' ? 'true' : 'false'}">Structured Schema View (${ds.collections.length})</button>
                  <button type="button" role="tab" id="tab-ds-json" data-tab-key="json" aria-selected="${uiCfg.datasetViewMode === 'json' ? 'true' : 'false'}">MongoDB JSON Document</button>
                </div>
                ${uiCfg.datasetViewMode === 'json' ? '<button type="button" class="btn btn-sm" id="s3-copy-json">Copy JSON</button>' : '<span class="small muted">Flexible schema: edit any section or add custom fields freely.</span>'}
              </div>

              ${uiCfg.datasetViewMode === 'structured' ? `
                <div class="stack" style="gap:12px">
                  ${ds.collections.map((col) => renderCollectionCard(col)).join('')}
                </div>
              ` : `
                <div>
                  <div class="banner banner-neutral small mb-12">
                    <strong>Flexible NoSQL Document Preview:</strong> Any custom sections or record attributes you add in Structured View appear directly under <code>data.*</code> in this MongoDB document.
                  </div>
                  <div class="json-viewer" id="s3-json-pre">${RW.ui.esc(JSON.stringify(RW.store.buildMongoDocument(), null, 2))}</div>
                </div>
              `}
            </div>

            <div class="card-footer">
              <span class="small muted">Sources parsed: ${RW.ui.esc(ds.sourcesParsed.join(', '))}</span>
              <a href="#/c01" class="btn btn-primary btn-sm">Use Dataset in Resume Creation →</a>
            </div>
          </section>
        </div>
      `;

      /* ---------- Wire Top & Jump Controls ---------- */
      main.querySelector('#d01-upload-top').addEventListener('click', openUploadDialog);
      main.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => scrollToSection(b.dataset.jump)));
      main.querySelector('#btn-toggle-setup-panels').addEventListener('click', () => {
        const next = !allCollapsed;
        uiCfg.sourcesCollapsed = next;
        uiCfg.compileCollapsed = next;
        RW.store.save();
        draw();
      });

      /* ---------- Wire Section 1 ---------- */
      main.querySelector('#s1-upload').addEventListener('click', openUploadDialog);
      main.querySelector('#s1-collapse').addEventListener('click', () => { uiCfg.sourcesCollapsed = !uiCfg.sourcesCollapsed; RW.store.save(); draw(); });
      if (main.querySelector('#s1-expand-inline')) main.querySelector('#s1-expand-inline').addEventListener('click', () => { uiCfg.sourcesCollapsed = false; RW.store.save(); draw(); });

      if (!uiCfg.sourcesCollapsed) {
        main.querySelector('#d01-search').addEventListener('input', (e) => { f.search = e.target.value; RW.store.save(); draw(); });
        main.querySelector('#d01-cat').addEventListener('change', (e) => { f.category = e.target.value; RW.store.save(); draw(); });
        main.querySelector('#d01-status').addEventListener('change', (e) => { f.status = e.target.value; RW.store.save(); draw(); });
        const clearFn = () => { f.search = ''; f.category = 'all'; f.status = 'all'; RW.store.save(); draw(); };
        if (main.querySelector('#d01-clear')) main.querySelector('#d01-clear').addEventListener('click', clearFn);
        if (main.querySelector('#d01-empty-clear')) main.querySelector('#d01-empty-clear').addEventListener('click', clearFn);

        main.querySelectorAll('[data-inc]').forEach((chk) => {
          chk.addEventListener('change', () => {
            const id = chk.dataset.inc;
            const list = st.ui.selectedIds.d01SelectedForCompile;
            if (chk.checked && !list.includes(id)) list.push(id);
            if (!chk.checked) st.ui.selectedIds.d01SelectedForCompile = list.filter((x) => x !== id);
            RW.store.save();
            draw();
          });
        });
        main.querySelectorAll('[data-preview-src]').forEach((b) => b.addEventListener('click', () => {
          const doc = RW.store.getSource(b.dataset.previewSrc);
          if (doc) openSourceModal(doc);
        }));
        main.querySelectorAll('[data-tog-src]').forEach((b) => b.addEventListener('click', () => {
          const s = RW.store.getSource(b.dataset.togSrc);
          if (!s) return;
          s.active = !s.active;
          RW.store.save();
          RW.ui.toast(`"${s.name}" marked ${s.active ? 'Active' : 'Inactive'}.`, 'info');
          draw();
        }));
      }

      /* ---------- Wire Section 2 ---------- */
      const executeParse = () => {
        if (!canRun) return;
        uiCfg.compileCollapsed = false;
        runState = 'running';
        runStepText = `Reading ${selectedSources.length} selected source document(s)…`;
        draw();

        const shouldFail = st.ui.simulateNextRunFailure;
        if (shouldFail) st.ui.simulateNextRunFailure = false;

        runTimer = setTimeout(() => {
          if (runState !== 'running') return;
          runStepText = `Extracting flexible NoSQL attributes using "${selectedIns.name}"…`;
          draw();
          runTimer = setTimeout(() => {
            if (runState !== 'running') return;
            if (shouldFail) {
              runState = 'failed';
              RW.store.save();
              RW.ui.toast('Prompt parsing failed (simulated). Selections preserved.', 'error');
              draw();
              return;
            }
            ds.lastCompiledAt = RW.store.nowStamp();
            ds.date = RW.store.todayDate();
            ds.promptUsed = `${selectedIns.name} v${selectedIns.version}`;
            ds.mode = compileMode === 'enrich' ? 'Enrich Existing Dataset' : 'Parse Fresh Dataset';
            ds.sourcesParsed = selectedSources.map((s) => `${s.id} ${s.name} v${s.version}`);

            // If extra notes or new write-ups were provided, enrich the projects/custom section visibly
            if (extraNotes.trim()) {
              const projCol = ds.collections.find((c) => c.key === 'projects');
              if (projCol) {
                projCol.items.push({
                  name: 'Enriched Write-up Note',
                  period: RW.store.todayDate(),
                  summary: extraNotes.trim(),
                  extraFields: { origin: 'Prompt enrichment input' }
                });
              }
            }
            // If any newly uploaded write-up exists, reflect its parsed extraction
            const writeup = selectedSources.find((s) => s.name.toLowerCase().includes('writeup'));
            if (writeup && !ds.collections.some((c) => c.key === 'architecture_writeups')) {
              ds.collections.push({
                key: 'architecture_writeups',
                title: 'Parsed Architecture Write-ups',
                kind: 'records',
                custom: true,
                sources: [writeup.id],
                items: [{
                  name: writeup.name,
                  period: writeup.uploaded,
                  summary: 'Automatically extracted into a flexible MongoDB section from uploaded write-up.',
                  extraFields: { sourceFile: writeup.name, schemaMode: 'Dynamic NoSQL' }
                }]
              });
            }

            st.pendingMasterEnrichments = [];
            extraNotes = '';
            runState = 'completed';
            RW.store.save();
            RW.shell.render('d01');
            RW.ui.toast('Prompt parsing complete — MongoDB Master Dataset updated!', 'success');
            draw();
          }, 500);
        }, 450);
      };

      main.querySelector('#s2-collapse').addEventListener('click', () => { uiCfg.compileCollapsed = !uiCfg.compileCollapsed; RW.store.save(); draw(); });
      if (main.querySelector('#s2-expand-inline')) main.querySelector('#s2-expand-inline').addEventListener('click', () => { uiCfg.compileCollapsed = false; RW.store.save(); draw(); });
      if (main.querySelector('#s2-quick-run')) main.querySelector('#s2-quick-run').addEventListener('click', executeParse);

      if (!uiCfg.compileCollapsed) {
        main.querySelectorAll('[name="s2-mode"]').forEach((r) => r.addEventListener('change', () => { compileMode = r.value; draw(); }));
        if (main.querySelector('#s2-prompt')) main.querySelector('#s2-prompt').addEventListener('change', (e) => { instructionId = e.target.value; draw(); });
        main.querySelector('#s2-notes').addEventListener('input', (e) => { extraNotes = e.target.value; });
        main.querySelector('#s2-run').addEventListener('click', executeParse);
        if (main.querySelector('#s2-retry-run')) main.querySelector('#s2-retry-run').addEventListener('click', executeParse);
        if (main.querySelector('#s2-cancel-run')) {
          main.querySelector('#s2-cancel-run').addEventListener('click', () => {
            clearTimeout(runTimer);
            runState = 'cancelled';
            RW.ui.toast('Prompt parsing cancelled.', 'warn');
            draw();
          });
        }
        if (main.querySelector('#s2-jump-master')) main.querySelector('#s2-jump-master').addEventListener('click', () => scrollToSection('sec-master'));
      }

      /* ---------- Wire Section 3 ---------- */
      main.querySelector('#s3-add-col').addEventListener('click', openAddCollectionModal);
      main.querySelector('#s3-toggle-ready').addEventListener('click', () => {
        const blocking = (ds.conflicts || []).filter((c) => c.severity === 'Blocking' && c.status === 'Open');
        if (!ds.readyForResumes && blocking.length) {
          RW.ui.toast('Resolve the blocking date conflict above before marking Ready for Resumes.', 'error');
          return;
        }
        ds.readyForResumes = !ds.readyForResumes;
        RW.store.save();
        RW.shell.render('d01');
        RW.ui.toast(ds.readyForResumes ? 'Master Dataset marked Ready for Resumes.' : 'Master Dataset marked Needs Review.', 'info');
        draw();
      });

      RW.ui.wireTabs(main, (key) => {
        if (key === 'structured' || key === 'json') {
          uiCfg.datasetViewMode = key;
          RW.store.save();
          draw();
        }
      });

      if (main.querySelector('#s3-copy-json')) {
        main.querySelector('#s3-copy-json').addEventListener('click', () => {
          const text = JSON.stringify(RW.store.buildMongoDocument(), null, 2);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => RW.ui.toast('Copied MongoDB JSON document to clipboard.', 'success'));
          } else {
            RW.ui.toast('JSON ready in preview viewer.', 'info');
          }
        });
      }

      // Wire inline conflict actions
      main.querySelectorAll('[data-cfl-inp]').forEach((inp) => {
        inp.addEventListener('input', (e) => { conflictDrafts[inp.dataset.cflInp] = e.target.value; });
      });
      main.querySelectorAll('[data-cfl-resolve]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.cflResolve;
          const note = (conflictDrafts[id] || '').trim();
          if (!note) { RW.ui.toast('Enter a short resolution note supported by your source.', 'error'); return; }
          const c = ds.conflicts.find((x) => x.id === id);
          if (c) {
            c.status = 'Resolved';
            c.resolution = note;
            if (id === 'FND-01') {
              const projCol = ds.collections.find((x) => x.key === 'projects');
              if (projCol && projCol.items[0]) projCol.items[0].period = `Completed Mar 2024 (${note})`;
            }
          }
          RW.store.save();
          RW.ui.toast('Conflict resolved and reflected in Master Dataset.', 'success');
          draw();
        });
      });
      main.querySelectorAll('[data-cfl-dismiss]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const c = ds.conflicts.find((x) => x.id === btn.dataset.cflDismiss);
          if (c) { c.status = 'Dismissed'; c.resolution = 'Dismissed optional detail'; }
          RW.store.save();
          RW.ui.toast('Advisory finding dismissed.', 'info');
          draw();
        });
      });

      // Wire flexible collection edit/remove
      main.querySelectorAll('[data-edit-col]').forEach((b) => {
        b.addEventListener('click', () => {
          editingColKey = (editingColKey === b.dataset.editCol) ? null : b.dataset.editCol;
          draw();
        });
      });
      main.querySelectorAll('[data-del-col]').forEach((b) => {
        b.addEventListener('click', () => {
          const key = b.dataset.delCol;
          const col = ds.collections.find((c) => c.key === key);
          if (!col) return;
          RW.ui.confirmDialog({
            title: `Remove "${col.title}"?`,
            message: `Remove flexible section <code>data.${RW.ui.esc(col.key)}</code> from your MongoDB Master Dataset?`,
            confirmLabel: 'Remove Section',
            tone: 'danger',
            onConfirm() {
              ds.collections = ds.collections.filter((c) => c.key !== key);
              RW.store.save();
              RW.shell.render('d01');
              RW.ui.toast(`Removed "${col.title}".`, 'info');
              draw();
            }
          });
        });
      });

      if (editingColKey && main.querySelector('#col-edit-save')) {
        main.querySelector('#col-edit-cancel').addEventListener('click', () => { editingColKey = null; draw(); });
        main.querySelector('#col-edit-save').addEventListener('click', () => {
          const col = ds.collections.find((c) => c.key === editingColKey);
          const val = main.querySelector('#col-edit-ta').value;
          if (!col) return;
          if (col.kind === 'text') col.value = val.trim();
          else if (col.kind === 'tags') col.items = val.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
          else if (col.kind === 'list') col.items = val.split('\n').map((s) => s.trim()).filter(Boolean);
          else {
            try {
              const parsed = JSON.parse(val);
              if (!Array.isArray(parsed)) throw new Error('Must be a JSON array of objects');
              col.items = parsed;
            } catch (err) {
              RW.ui.toast(`Invalid JSON format: ${err.message}`, 'error');
              return;
            }
          }
          editingColKey = null;
          ds.date = RW.store.todayDate();
          RW.store.save();
          RW.ui.toast(`Saved "${col.title}" in MongoDB Master Dataset.`, 'success');
          draw();
        });
      }
    }

    // Keep pinned sidebar active highlight synced while scrolling through Sections 1 -> 2 -> 3
    if (RW._dataScrollHandler) {
      window.removeEventListener('scroll', RW._dataScrollHandler);
    }
    RW._dataScrollHandler = function syncSidebarOnScroll() {
      if (RW.router.current().screen !== 'd01') return;
      const ids = ['sec-sources', 'sec-compile', 'sec-master'];
      let activeId = 'sec-sources';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 180) {
          activeId = id;
        }
      }
      setActiveSidebarAnchor(activeId);
    };
    window.addEventListener('scroll', RW._dataScrollHandler, { passive: true });

    draw();

    if (params && params.jump) {
      scrollToSection(params.jump);
    }
  };
})(window);
