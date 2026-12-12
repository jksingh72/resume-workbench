(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});
  RW.screens = RW.screens || {};

  // Temporary draft cache for unsaved preview/test round-trips (A02<->A03, A05<->A06)
  const tempDrafts = { template: null, instruction: null };

  /* ==================== A01 — Resume Templates ==================== */
  RW.screens.a01 = function renderA01(main) {
    const st = RW.store.get();
    const f = st.ui.filters.a01;

    const filtered = st.templates.filter((t) => {
      const matchSearch = !f.search || t.name.toLowerCase().includes(f.search.toLowerCase()) || t.format.toLowerCase().includes(f.search.toLowerCase());
      const matchStatus = f.status === 'all' || (f.status === 'active' && t.active) || (f.status === 'inactive' && !t.active);
      return matchSearch && matchStatus;
    });

    if (filtered.length && !filtered.some((t) => t.id === st.ui.selectedIds.a01)) {
      st.ui.selectedIds.a01 = filtered[0].id;
    }
    const sel = st.templates.find((t) => t.id === st.ui.selectedIds.a01) || filtered[0] || null;

    const rowsHtml = filtered.map((t) => `
      <tr class="${sel && sel.id === t.id ? 'is-selected' : ''}" data-row-id="${t.id}">
        <td data-label="Template">
          <strong>${RW.ui.esc(t.name)}</strong>
          ${t.isDefault ? ' ' + RW.ui.statusBadge('Default') : ''}
        </td>
        <td data-label="Format"><span class="badge">${RW.ui.esc(t.format)}</span></td>
        <td data-label="Version">v${t.version}</td>
        <td data-label="Status">${RW.ui.statusBadge(t.active ? 'Active' : 'Inactive')}</td>
        <td data-label="Updated" class="muted">${RW.ui.esc(t.updated)}</td>
        <td data-label="Actions">
          <div class="row" style="gap:6px">
            <button type="button" class="btn btn-sm" data-open="${t.id}">Open</button>
            <button type="button" class="btn btn-sm" data-preview="${t.id}">Preview</button>
          </div>
        </td>
      </tr>
    `).join('');

    const previewHtml = sel ? `
      <div class="card section-tone-emerald">
        <div class="card-header">
          <div>
            <h2 class="card-title">${RW.ui.esc(sel.name)} <span class="muted">v${sel.version}</span></h2>
            <div class="small muted">${RW.ui.esc(sel.fileName)} · ${RW.ui.esc(sel.fileSize)}</div>
          </div>
          ${RW.ui.statusBadge(sel.active ? 'Active' : 'Inactive')}
        </div>
        <div class="card-body stack">
          <p style="margin:0">${RW.ui.esc(sel.description)}</p>
          <div class="row" style="gap:6px">
            ${sel.isDefault ? RW.ui.statusBadge('Default Format') : ''}
            ${sel.referencedByJobs.length ? `<span class="badge badge-info">Referenced by ${sel.referencedByJobs.length} job(s)</span>` : ''}
          </div>
          <div>
            <div class="small fw-600 mb-8">Mapped Sections (${sel.mappings.filter((m) => m.mapped).length}/${sel.mappings.length})</div>
            <div class="chip-list">
              ${sel.mappings.map((m) => `<span class="chip">${RW.ui.esc(m.placeholder)} → ${RW.ui.esc(m.section)}${m.mapped ? '' : ' (Unmapped)'}</span>`).join('')}
            </div>
          </div>
          <div class="banner banner-neutral small">
            Deactivating a template hides it from future generation choices while keeping existing resume previews readable.
          </div>
        </div>
        <div class="card-footer">
          <div class="row" style="gap:6px">
            <button type="button" class="btn btn-sm" id="a01-open">Edit Details</button>
            <button type="button" class="btn btn-sm" id="a01-preview">Preview &amp; Test</button>
          </div>
          <div class="row" style="gap:6px">
            <button type="button" class="btn btn-sm" id="a01-default" ${!sel.active || sel.isDefault ? 'disabled' : ''}>Set Default</button>
            <button type="button" class="btn btn-sm ${sel.active ? 'btn-danger' : 'btn-primary'}" id="a01-toggle">${sel.active ? 'Deactivate' : 'Activate'}</button>
          </div>
        </div>
      </div>
    ` : `<div class="empty-state"><h3>No template selected</h3><p>Select a template from the list or upload a new resume template.</p></div>`;

    main.innerHTML = `
      <div class="breadcrumbs"><span>Administration</span> <span>›</span> <span>Resume Templates</span></div>
      <div class="screen-header">
        <div class="screen-title-group">
          <div class="screen-title-row">
            <h1 class="screen-title">Resume Templates</h1>
            ${RW.ui.erpBadge('a01')}
          </div>
          <p class="screen-subtitle">Manage reusable resume presentation formats available during resume generation.</p>
        </div>
        <div class="screen-actions">
          <button type="button" class="btn btn-primary" id="a01-upload">+ Upload Template</button>
        </div>
      </div>

      <div class="filter-bar">
        <label class="visually-hidden" for="a01-search">Search templates</label>
        <input id="a01-search" class="input" type="search" placeholder="Search templates by name or format…" value="${RW.ui.esc(f.search)}" />
        <label class="visually-hidden" for="a01-status">Filter by status</label>
        <select id="a01-status" class="select">
          <option value="all" ${f.status === 'all' ? 'selected' : ''}>All statuses (${st.templates.length})</option>
          <option value="active" ${f.status === 'active' ? 'selected' : ''}>Active (${st.templates.filter((t) => t.active).length})</option>
          <option value="inactive" ${f.status === 'inactive' ? 'selected' : ''}>Inactive (${st.templates.filter((t) => !t.active).length})</option>
        </select>
        ${(f.search || f.status !== 'all') ? '<button type="button" class="btn btn-sm" id="a01-clear">Clear filters</button>' : ''}
      </div>

      <div class="split-grid">
        <div>
          ${filtered.length ? `
            <div class="table-wrapper" tabindex="0" role="region" aria-label="Resume templates table">
              <table class="data-table is-stackable">
                <thead>
                  <tr><th>Template</th><th>Format</th><th>Version</th><th>Status</th><th>Updated</th><th>Actions</th></tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          ` : `
            <div class="empty-state">
              <h3>${st.templates.length ? 'No matching templates' : 'No resume templates yet'}</h3>
              <p>${st.templates.length ? 'No templates match your current search and status filters.' : 'Upload a DOCX or HTML template to make it selectable during resume generation.'}</p>
              ${st.templates.length ? '<button type="button" class="btn" id="a01-empty-clear">Clear filters</button>' : '<button type="button" class="btn btn-primary" id="a01-empty-upload">Upload Template</button>'}
            </div>
          `}
        </div>
        <div>${previewHtml}</div>
      </div>
    `;

    main.querySelector('#a01-upload').addEventListener('click', () => {
      tempDrafts.template = null;
      RW.router.go('a02');
    });
    main.querySelector('#a01-search').addEventListener('input', (e) => {
      f.search = e.target.value;
      RW.store.save();
      RW.screens.a01(main);
    });
    main.querySelector('#a01-status').addEventListener('change', (e) => {
      f.status = e.target.value;
      RW.store.save();
      RW.screens.a01(main);
    });
    const clearFn = () => { f.search = ''; f.status = 'all'; RW.store.save(); RW.screens.a01(main); };
    if (main.querySelector('#a01-clear')) main.querySelector('#a01-clear').addEventListener('click', clearFn);
    if (main.querySelector('#a01-empty-clear')) main.querySelector('#a01-empty-clear').addEventListener('click', clearFn);
    if (main.querySelector('#a01-empty-upload')) main.querySelector('#a01-empty-upload').addEventListener('click', () => RW.router.go('a02'));

    main.querySelectorAll('tbody tr').forEach((tr) => {
      tr.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        st.ui.selectedIds.a01 = tr.dataset.rowId;
        RW.store.save();
        RW.screens.a01(main);
      });
    });
    main.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
      tempDrafts.template = null;
      RW.router.go('a02', { id: b.dataset.open });
    }));
    main.querySelectorAll('[data-preview]').forEach((b) => b.addEventListener('click', () => {
      tempDrafts.template = null;
      RW.router.go('a03', { id: b.dataset.preview });
    }));

    if (sel) {
      main.querySelector('#a01-open').addEventListener('click', () => { tempDrafts.template = null; RW.router.go('a02', { id: sel.id }); });
      main.querySelector('#a01-preview').addEventListener('click', () => { tempDrafts.template = null; RW.router.go('a03', { id: sel.id }); });
      main.querySelector('#a01-default').addEventListener('click', () => {
        if (!sel.active) return;
        st.templates.forEach((t) => { t.isDefault = (t.id === sel.id); });
        RW.store.save();
        RW.ui.toast(`${sel.name} v${sel.version} set as default template.`, 'success');
        RW.screens.a01(main);
      });
      main.querySelector('#a01-toggle').addEventListener('click', () => {
        if (sel.active && sel.isDefault) {
          const otherActives = st.templates.filter((t) => t.active && t.id !== sel.id);
          const opts = otherActives.map((t) => `<option value="${t.id}">${RW.ui.esc(t.name)} v${t.version}</option>`).join('');
          RW.ui.openDialog({
            title: `Deactivate Default Template "${sel.name}"?`,
            bodyHtml: `
              <p>Inactive templates cannot remain the default. Existing resume previews referencing <strong>${RW.ui.esc(sel.name)}</strong> will remain unchanged.</p>
              <div class="field">
                <label for="new-def-tpl">Replacement default template</label>
                <select id="new-def-tpl" class="select">
                  <option value="">Leave no default template selected</option>
                  ${opts}
                </select>
              </div>
            `,
            footerHtml: `
              <button type="button" class="btn" data-act="cancel" autofocus>Cancel</button>
              <button type="button" class="btn btn-danger" data-act="confirm">Confirm Deactivation</button>
            `,
            onMount(dlg) {
              dlg.querySelector('[data-act="cancel"]').addEventListener('click', () => RW.ui.closeDialog('cancel'));
              dlg.querySelector('[data-act="confirm"]').addEventListener('click', () => {
                const nextDef = dlg.querySelector('#new-def-tpl').value;
                sel.active = false;
                sel.isDefault = false;
                if (nextDef) {
                  const rep = RW.store.getTemplate(nextDef);
                  if (rep) rep.isDefault = true;
                }
                RW.store.save();
                RW.ui.closeDialog('confirm');
                RW.ui.toast(`${sel.name} deactivated. Historical previews remain unaffected.`, 'warn');
                RW.screens.a01(main);
              });
            }
          });
        } else {
          sel.active = !sel.active;
          if (!sel.active) sel.isDefault = false;
          RW.store.save();
          RW.ui.toast(`${sel.name} marked ${sel.active ? 'Active' : 'Inactive'}.`, 'success');
          RW.screens.a01(main);
        }
      });
    }
  };

  /* ==================== A02 — Template Details & Upload ==================== */
  RW.screens.a02 = function renderA02(main, params) {
    const st = RW.store.get();
    const existing = params.id ? RW.store.getTemplate(params.id) : null;
    const isNew = !existing;

    const draft = (tempDrafts.template && tempDrafts.template.sourceId === (existing ? existing.id : 'NEW'))
      ? tempDrafts.template
      : {
          sourceId: existing ? existing.id : 'NEW',
          name: existing ? existing.name : '',
          description: existing ? existing.description : '',
          format: existing ? existing.format : 'DOCX',
          fileName: existing ? existing.fileName : '',
          fileSize: existing ? existing.fileSize : '',
          active: existing ? existing.active : true,
          isDefault: existing ? existing.isDefault : false,
          revisionNote: '',
          mappings: existing
            ? existing.mappings.map((m) => Object.assign({}, m))
            : [
                { section: 'Name', placeholder: '{{name}}', required: true, mapped: true },
                { section: 'Contact', placeholder: '{{contact}}', required: true, mapped: true },
                { section: 'Summary', placeholder: '{{summary}}', required: true, mapped: true },
                { section: 'Skills', placeholder: '{{skills}}', required: true, mapped: true },
                { section: 'Experience', placeholder: '{{experience}}', required: true, mapped: true },
                { section: 'Education', placeholder: '{{education}}', required: false, mapped: false },
                { section: 'Certifications', placeholder: '{{certifications}}', required: false, mapped: false }
              ]
        };

    let fileError = '';
    let duplicateMatch = null;

    function validateAndSave() {
      const nameTrim = draft.name.trim();
      const missingReq = draft.mappings.filter((m) => m.required && !m.mapped);
      const errBox = main.querySelector('#a02-errors');
      const errs = [];
      if (!nameTrim) errs.push('Template name is required.');
      if (!draft.fileName) errs.push('A valid DOCX or HTML template file is required.');
      if (missingReq.length) errs.push(`Required section mappings incomplete: ${missingReq.map((m) => m.section).join(', ')}.`);
      duplicateMatch = st.templates.find((t) => t.name.toLowerCase() === nameTrim.toLowerCase() && (!existing || t.id !== existing.id));
      if (duplicateMatch) errs.push(`A template named "${duplicateMatch.name}" already exists.`);

      if (errs.length) {
        errBox.hidden = false;
        errBox.innerHTML = `
          <div>
            <strong>Please resolve before saving:</strong>
            <ul style="margin:6px 0 0 18px;padding:0">${errs.map((e) => `<li>${RW.ui.esc(e)}</li>`).join('')}</ul>
            ${duplicateMatch ? `<button type="button" class="btn btn-sm mt-8" id="a02-open-dup">Open Existing "${RW.ui.esc(duplicateMatch.name)}"</button>` : ''}
          </div>
        `;
        if (duplicateMatch) {
          errBox.querySelector('#a02-open-dup').addEventListener('click', () => {
            RW.store.setDirty(false);
            RW.router.go('a02', { id: duplicateMatch.id });
          });
        }
        return false;
      }

      if (draft.isDefault && draft.active) {
        st.templates.forEach((t) => { t.isDefault = false; });
      }

      if (isNew) {
        const newId = `TPL-0${st.templates.length + 1}`;
        const created = {
          id: newId,
          name: nameTrim,
          format: draft.format,
          version: 1,
          active: draft.active,
          isDefault: draft.active && draft.isDefault,
          updated: RW.store.todayDate(),
          description: draft.description.trim() || 'Uploaded resume format template.',
          fileName: draft.fileName,
          fileSize: draft.fileSize || '24 KB',
          referencedByJobs: [],
          mappings: draft.mappings,
          history: [{ version: 1, date: RW.store.todayDate(), note: draft.revisionNote.trim() || 'Initial upload', fileName: draft.fileName }]
        };
        st.templates.unshift(created);
        st.ui.selectedIds.a01 = newId;
        RW.store.setDirty(false);
        tempDrafts.template = null;
        RW.store.save();
        RW.ui.toast(`Saved "${created.name}" v1. It is now selectable in Resume Generation.`, 'success');
      } else {
        existing.name = nameTrim;
        existing.description = draft.description.trim();
        existing.format = draft.format;
        existing.fileName = draft.fileName;
        existing.fileSize = draft.fileSize;
        existing.active = draft.active;
        existing.isDefault = draft.active && draft.isDefault;
        existing.version += 1;
        existing.updated = RW.store.todayDate();
        existing.mappings = draft.mappings;
        existing.history.push({
          version: existing.version,
          date: existing.updated,
          note: draft.revisionNote.trim() || 'Updated template details/mappings',
          fileName: existing.fileName
        });
        RW.store.setDirty(false);
        tempDrafts.template = null;
        RW.store.save();
        RW.ui.toast(`Saved "${existing.name}" as new version v${existing.version}.`, 'success');
      }
      RW.router.go('a01');
      return true;
    }

    function draw() {
      const mappingRows = draft.mappings.map((m, idx) => `
        <tr>
          <td><strong>${RW.ui.esc(m.section)}</strong> ${m.required ? '<span class="badge badge-info">Required</span>' : '<span class="badge">Optional</span>'}</td>
          <td><input type="text" class="input" data-map-ph="${idx}" value="${RW.ui.esc(m.placeholder)}" aria-label="Placeholder for ${RW.ui.esc(m.section)}" /></td>
          <td>
            <label class="row" style="gap:6px;cursor:pointer">
              <input type="checkbox" data-map-ok="${idx}" ${m.mapped ? 'checked' : ''} />
              <span>${m.mapped ? 'Mapped' : (m.required ? 'Missing' : 'Excluded')}</span>
            </label>
          </td>
        </tr>
      `).join('');

      main.innerHTML = `
        <div class="breadcrumbs">
          <a href="#/a01" id="a02-bc-back">Administration › Resume Templates</a> <span>›</span>
          <span>${isNew ? 'Upload Template' : RW.ui.esc(existing.name) + ' v' + existing.version}</span>
        </div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">${isNew ? 'Upload New Template' : RW.ui.esc(existing.name)}</h1>
              ${!isNew ? `<span class="badge badge-info">Current: v${existing.version} → saves as v${existing.version + 1}</span>` : ''}
              ${RW.ui.erpBadge('a02')}
            </div>
            <p class="screen-subtitle">Upload a DOCX or HTML presentation format and verify section placeholder mappings.</p>
          </div>
          <div class="screen-actions">
            <button type="button" class="btn" id="a02-preview">Preview &amp; Test</button>
          </div>
        </div>

        <div id="a02-errors" class="banner banner-danger mb-12" hidden></div>

        <div class="split-grid">
          <div class="card section-tone-blue">
            <div class="card-header"><h2 class="card-title">Template Metadata &amp; File</h2></div>
            <div class="card-body">
              <div class="field">
                <label for="tpl-name">Template Name <span class="req-star">*</span></label>
                <input id="tpl-name" class="input" type="text" required value="${RW.ui.esc(draft.name)}" placeholder="e.g., Board Advisory Executive" />
              </div>
              <div class="field">
                <label for="tpl-desc">Description</label>
                <textarea id="tpl-desc" class="textarea" style="min-height:76px" placeholder="Describe intended role level and layout emphasis...">${RW.ui.esc(draft.description)}</textarea>
              </div>
              <div class="field">
                <label for="tpl-file">Template File <span class="req-star">*</span></label>
                <div class="hint">Allowed: ${RW.ui.esc(RW.FILE_POLICY.template.label)}</div>
                <input id="tpl-file" type="file" accept=".docx,.html" class="input" />
                <div class="row mt-8" style="gap:6px">
                  <button type="button" class="btn btn-sm" id="tpl-sim-ok">Simulate Valid DOCX (38 KB)</button>
                  <button type="button" class="btn btn-sm" id="tpl-sim-bad">Simulate Invalid .EXE / Oversized</button>
                </div>
                ${fileError ? `<div class="field-error mt-8">${RW.ui.esc(fileError)}</div>` : ''}
                ${draft.fileName ? `<div class="banner banner-success mt-8 small"><span>Selected file: <strong>${RW.ui.esc(draft.fileName)}</strong> (${RW.ui.esc(draft.format)} · ${RW.ui.esc(draft.fileSize)})</span></div>` : ''}
              </div>
              <div class="form-grid-2">
                <label class="row" style="cursor:pointer">
                  <input type="checkbox" id="tpl-active" ${draft.active ? 'checked' : ''} />
                  <span>Active (selectable for generation)</span>
                </label>
                <label class="row" style="cursor:pointer">
                  <input type="checkbox" id="tpl-default" ${draft.isDefault ? 'checked' : ''} ${!draft.active ? 'disabled' : ''} />
                  <span>Set as Default template</span>
                </label>
              </div>
              <div class="field mt-12">
                <label for="tpl-note">Revision Note</label>
                <input id="tpl-note" class="input" type="text" value="${RW.ui.esc(draft.revisionNote)}" placeholder="Explain what changed in this template version..." />
              </div>
            </div>
          </div>

          <div class="stack">
            <div class="card section-tone-violet">
              <div class="card-header">
                <h2 class="card-title">Detected Placeholder Mapping</h2>
                <span class="small muted">Required sections must be mapped</span>
              </div>
              <div class="card-body" style="padding:0">
                <div class="table-wrapper" style="border:none;border-radius:0">
                  <table class="data-table">
                    <thead><tr><th>Resume Section</th><th>Template Placeholder</th><th>Mapping</th></tr></thead>
                    <tbody>${mappingRows}</tbody>
                  </table>
                </div>
              </div>
            </div>

            ${existing ? `
              <div class="card section-tone-amber">
                <div class="card-header"><h2 class="card-title">Template Version History</h2></div>
                <div class="card-body">
                  ${existing.history.slice().reverse().map((h) => `
                    <div class="row-between small" style="padding:6px 0;border-bottom:1px solid var(--border)">
                      <div><strong>v${h.version}</strong> · ${RW.ui.esc(h.fileName)} — <span class="muted">${RW.ui.esc(h.note)}</span></div>
                      <span class="muted">${RW.ui.esc(h.date)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="card mt-16">
          <div class="card-footer">
            <button type="button" class="btn" id="a02-cancel">Cancel</button>
            <button type="button" class="btn btn-primary" id="a02-save">${isNew ? 'Save Template v1' : 'Save New Version (v' + (existing.version + 1) + ')'}</button>
          </div>
        </div>
      `;

      const markDirty = () => { RW.store.setDirty(true, validateAndSave); };
      main.querySelector('#a02-bc-back').addEventListener('click', (e) => { e.preventDefault(); RW.router.go('a01'); });
      main.querySelector('#tpl-name').addEventListener('input', (e) => { draft.name = e.target.value; markDirty(); });
      main.querySelector('#tpl-desc').addEventListener('input', (e) => { draft.description = e.target.value; markDirty(); });
      main.querySelector('#tpl-note').addEventListener('input', (e) => { draft.revisionNote = e.target.value; markDirty(); });
      main.querySelector('#tpl-active').addEventListener('change', (e) => {
        draft.active = e.target.checked;
        if (!draft.active) draft.isDefault = false;
        markDirty();
        draw();
      });
      main.querySelector('#tpl-default').addEventListener('change', (e) => { draft.isDefault = e.target.checked; markDirty(); });

      main.querySelector('#tpl-file').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const res = RW.store.validateFile(f.name, f.size, 'template');
        if (!res.ok) {
          fileError = res.error + ' Other entered fields were preserved.';
        } else {
          fileError = '';
          draft.fileName = f.name;
          draft.format = res.ext.toUpperCase();
          draft.fileSize = `${Math.max(1, Math.round(f.size / 1024))} KB`;
          markDirty();
        }
        draw();
      });

      main.querySelector('#tpl-sim-ok').addEventListener('click', () => {
        fileError = '';
        draft.fileName = (draft.name.trim() || 'Board-Advisory').replace(/\s+/g, '-') + '.docx';
        draft.format = 'DOCX';
        draft.fileSize = '38 KB';
        markDirty();
        draw();
      });
      main.querySelector('#tpl-sim-bad').addEventListener('click', () => {
        const res = RW.store.validateFile('bad-template.pdf', 26 * 1024 * 1024, 'template');
        fileError = res.error + ' Entered template metadata was preserved.';
        draw();
      });

      main.querySelectorAll('[data-map-ph]').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          draft.mappings[Number(inp.dataset.mapPh)].placeholder = e.target.value;
          markDirty();
        });
      });
      main.querySelectorAll('[data-map-ok]').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          draft.mappings[Number(chk.dataset.mapOk)].mapped = e.target.checked;
          markDirty();
          draw();
        });
      });

      main.querySelector('#a02-preview').addEventListener('click', () => {
        tempDrafts.template = draft;
        RW.store.setDirty(false);
        RW.router.go('a03', { id: existing ? existing.id : 'DRAFT', unsaved: '1' });
      });
      main.querySelector('#a02-cancel').addEventListener('click', () => {
        tempDrafts.template = null;
        RW.store.setDirty(false);
        RW.router.go('a01');
      });
      main.querySelector('#a02-save').addEventListener('click', validateAndSave);
    }

    draw();
  };

  /* ==================== A03 — Template Preview & Test [P] ==================== */
  RW.screens.a03 = function renderA03(main, params) {
    const st = RW.store.get();
    const isUnsaved = params.unsaved === '1' && tempDrafts.template;
    const tpl = isUnsaved ? tempDrafts.template : (RW.store.getTemplate(params.id) || st.templates[0]);

    let hasRun = true;
    let failed = false;
    let zoom = 100;
    let sampleKey = 'hylifen_standard';

    function draw() {
      const sampleSections = {
        summary: 'Enterprise architecture leader with experience in AI strategy, architecture governance and cross-functional delivery. Connects business priorities to practical technology roadmaps.',
        experience: 'Northstar Systems — Enterprise Architecture Director (2020–2025)\n• Established architecture review practices for the Atlas initiative.\n• Guided cloud architecture decisions and aligned delivery teams around shared standards.',
        skills: 'Enterprise architecture; AI strategy; cloud architecture; architecture governance; team leadership.'
      };
      const unmapped = (tpl.mappings || []).filter((m) => !m.mapped);
      const warnings = [];
      if (sampleKey === 'hylifen_standard') warnings.push('Certifications omitted because the Hylifen sample profile has none.');
      unmapped.forEach((u) => warnings.push(`Section "${u.section}" (${u.placeholder}) is unmapped in this template.`));

      main.innerHTML = `
        <div class="breadcrumbs">
          <a href="#/a01">Administration › Resume Templates</a> <span>›</span>
          <span>Preview &amp; Test</span>
        </div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">Template Preview &amp; Test</h1>
              ${RW.ui.statusBadge('Illustrative Demo')}
              ${isUnsaved ? RW.ui.statusBadge('Unsaved Draft Preview') : ''}
              ${RW.ui.erpBadge('a03')}
            </div>
            <p class="screen-subtitle">Testing <strong>${RW.ui.esc(tpl.name || 'Untitled Template')}</strong> ${tpl.version ? 'v' + tpl.version : '(unsaved draft)'} — testing never activates or saves a template.</p>
          </div>
          <div class="screen-actions">
            <button type="button" class="btn" id="a03-back">← Back to ${params.returnTo === 'c05' ? 'Generation Config' : 'Template'}</button>
          </div>
        </div>

        <div class="banner banner-warn mb-12">
          <span><strong>Illustrative pagination only:</strong> Sample rendering demonstrates section mapping with fictional Hylifen content and does not guarantee exact production DOCX/PDF page breaks.</span>
        </div>

        <div class="split-grid">
          <div class="card section-tone-emerald">
            <div class="card-header">
              <div class="row">
                <span class="fw-600">Document Preview</span>
                <span class="badge">Illustrative 2 pages</span>
              </div>
              <div class="row" style="gap:6px">
                <button type="button" class="btn btn-sm" id="a03-zoom-out" aria-label="Zoom out">−</button>
                <span class="small fw-600">${zoom}%</span>
                <button type="button" class="btn btn-sm" id="a03-zoom-in" aria-label="Zoom in">+</button>
              </div>
            </div>
            <div class="wb-center-canvas">
              ${failed ? `
                <div class="empty-state">
                  <h3>Sample preview test failed</h3>
                  <p>Simulated template test error occurred. Your template definition was not altered.</p>
                  <button type="button" class="btn btn-primary" id="a03-retry">Retry Sample Test</button>
                </div>
              ` : !hasRun ? `
                <div class="empty-state">
                  <h3>No sample rendered yet</h3>
                  <p>Select a sample profile on the right and click Run Sample Test to inspect placeholder placement.</p>
                </div>
              ` : RW.ui.renderResumePaper(st.candidate, sampleSections, {
                zoom,
                templateLabel: `${tpl.name || 'Draft'} ${tpl.version ? 'v' + tpl.version : '(Unsaved)'}`,
                omitCertificationsNotice: sampleKey === 'hylifen_standard'
              })}
            </div>
          </div>

          <div class="stack">
            <div class="card section-tone-violet">
              <div class="card-header"><h2 class="card-title">Test Controls</h2></div>
              <div class="card-body">
                <div class="field">
                  <label for="a03-sample">Sample Profile</label>
                  <select id="a03-sample" class="select">
                    <option value="hylifen_standard" ${sampleKey === 'hylifen_standard' ? 'selected' : ''}>Hylifen — Standard Sample (No Certifications)</option>
                    <option value="hylifen_extended" ${sampleKey === 'hylifen_extended' ? 'selected' : ''}>Hylifen — Extended Leadership Sample</option>
                  </select>
                </div>
                <div class="row">
                  <button type="button" class="btn btn-primary" id="a03-run">Run Sample Test</button>
                  <button type="button" class="btn btn-sm" id="a03-sim-fail">Simulate Test Error</button>
                </div>
              </div>
            </div>

            <div class="card section-tone-blue">
              <div class="card-header"><h2 class="card-title">Section Outline &amp; Mapping</h2></div>
              <div class="card-body">
                <div class="stack" style="gap:6px">
                  ${(tpl.mappings || []).map((m) => `
                    <div class="row-between small" style="padding:6px 8px;border:1px solid var(--border);border-radius:6px">
                      <button type="button" class="btn btn-subtle btn-sm" data-jump-sec="${m.section.toLowerCase()}" style="padding:2px 4px">${RW.ui.esc(m.section)} (${RW.ui.esc(m.placeholder)})</button>
                      ${RW.ui.statusBadge(m.mapped ? 'Mapped' : (m.required ? 'Missing' : 'Omitted'))}
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="card section-tone-amber">
              <div class="card-header"><h2 class="card-title">Warnings (${warnings.length})</h2></div>
              <div class="card-body">
                ${warnings.length
                  ? `<ul style="margin:0;padding-left:18px" class="small">${warnings.map((w) => `<li class="mb-8">${RW.ui.esc(w)}</li>`).join('')}</ul>`
                  : '<p class="small muted" style="margin:0">No mapping warnings detected for this sample profile.</p>'}
              </div>
            </div>
          </div>
        </div>
      `;

      main.querySelector('#a03-back').addEventListener('click', () => {
        if (params.returnTo === 'c05') {
          RW.router.go('c05', { job: params.job || st.ui.activeJobId });
        } else if (isUnsaved || params.id) {
          RW.router.go('a02', { id: isUnsaved ? (tempDrafts.template.sourceId === 'NEW' ? '' : tempDrafts.template.sourceId) : params.id });
        } else {
          RW.router.go('a01');
        }
      });
      main.querySelector('#a03-sample').addEventListener('change', (e) => { sampleKey = e.target.value; });
      main.querySelector('#a03-run').addEventListener('click', () => { failed = false; hasRun = true; RW.ui.toast('Illustrative sample preview refreshed.', 'info'); draw(); });
      main.querySelector('#a03-sim-fail').addEventListener('click', () => { failed = true; draw(); });
      if (main.querySelector('#a03-retry')) main.querySelector('#a03-retry').addEventListener('click', () => { failed = false; hasRun = true; draw(); });
      main.querySelector('#a03-zoom-in').addEventListener('click', () => { zoom = Math.min(130, zoom + 10); draw(); });
      main.querySelector('#a03-zoom-out').addEventListener('click', () => { zoom = Math.max(70, zoom - 10); draw(); });
      main.querySelectorAll('[data-jump-sec]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = main.querySelector(`[data-resume-section="${btn.dataset.jumpSec}"]`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          else RW.ui.toast(`Section "${btn.dataset.jumpSec}" is omitted or not present in this sample.`, 'info');
        });
      });
    }
    draw();
  };

  /* ==================== A04 — AI Instructions Library ==================== */
  RW.screens.a04 = function renderA04(main) {
    const st = RW.store.get();
    const f = st.ui.filters.a04;
    const stageLabel = (sid) => (RW.STAGES.find((s) => s.id === sid) || { label: sid }).label;

    const filtered = st.instructions.filter((i) => {
      const mSearch = !f.search || i.name.toLowerCase().includes(f.search.toLowerCase()) || i.description.toLowerCase().includes(f.search.toLowerCase());
      const mStage = f.stage === 'all' || i.stage === f.stage;
      const mStatus = f.status === 'all' || (f.status === 'active' && i.active) || (f.status === 'inactive' && !i.active);
      return mSearch && mStage && mStatus;
    });

    main.innerHTML = `
      <div class="breadcrumbs"><span>Administration</span> <span>›</span> <span>AI Instructions</span></div>
      <div class="screen-header">
        <div class="screen-title-group">
          <div class="screen-title-row">
            <h1 class="screen-title">AI Instructions Library</h1>
            ${RW.ui.erpBadge('a04')}
          </div>
          <p class="screen-subtitle">Maintain reusable AI prompts organized by processing stage. Changing defaults never alters completed results.</p>
        </div>
        <div class="screen-actions">
          <button type="button" class="btn btn-primary" id="a04-new">+ New Instruction</button>
        </div>
      </div>

      <div class="filter-bar">
        <input id="a04-search" class="input" type="search" placeholder="Search instructions…" value="${RW.ui.esc(f.search)}" aria-label="Search instructions" />
        <select id="a04-stage" class="select" aria-label="Filter by processing stage">
          <option value="all">All Stages</option>
          ${RW.STAGES.map((s) => `<option value="${s.id}" ${f.stage === s.id ? 'selected' : ''}>${RW.ui.esc(s.label)}</option>`).join('')}
        </select>
        <select id="a04-status" class="select" aria-label="Filter by active status">
          <option value="all" ${f.status === 'all' ? 'selected' : ''}>All Statuses</option>
          <option value="active" ${f.status === 'active' ? 'selected' : ''}>Active</option>
          <option value="inactive" ${f.status === 'inactive' ? 'selected' : ''}>Inactive</option>
        </select>
        ${(f.search || f.stage !== 'all' || f.status !== 'all') ? '<button type="button" class="btn btn-sm" id="a04-clear">Clear filters</button>' : ''}
      </div>

      ${filtered.length ? `
        <div class="table-wrapper" tabindex="0" role="region" aria-label="AI Instructions table">
          <table class="data-table is-stackable">
            <thead>
              <tr><th>Instruction</th><th>Stage</th><th>Ver</th><th>Status</th><th>Updated</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${filtered.map((i) => `
                <tr>
                  <td data-label="Instruction">
                    <div><strong>${RW.ui.esc(i.name)}</strong> ${i.isDefault ? RW.ui.statusBadge('Default for Stage') : ''}</div>
                    <div class="small muted">${RW.ui.esc(i.description)}</div>
                  </td>
                  <td data-label="Stage"><span class="badge badge-purple">${RW.ui.esc(stageLabel(i.stage))}</span></td>
                  <td data-label="Ver">v${i.version}</td>
                  <td data-label="Status">${RW.ui.statusBadge(i.active ? 'Active' : 'Inactive')}</td>
                  <td data-label="Updated" class="muted">${RW.ui.esc(i.updated)}</td>
                  <td data-label="Actions">
                    <div class="row" style="gap:5px">
                      <button type="button" class="btn btn-sm" data-open="${i.id}">Open</button>
                      <button type="button" class="btn btn-sm" data-dup="${i.id}">Duplicate</button>
                      <button type="button" class="btn btn-sm" data-test="${i.id}">Test</button>
                      <button type="button" class="btn btn-sm" data-def="${i.id}" ${!i.active || i.isDefault ? 'disabled' : ''}>Set Default</button>
                      <button type="button" class="btn btn-sm" data-tog="${i.id}">${i.active ? 'Deactivate' : 'Activate'}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state">
          <h3>No matching AI instructions</h3>
          <p>Adjust your search/stage filters or create a new instruction for a processing stage.</p>
          <button type="button" class="btn" id="a04-empty-clear">Clear filters</button>
        </div>
      `}
    `;

    main.querySelector('#a04-new').addEventListener('click', () => { tempDrafts.instruction = null; RW.router.go('a05'); });
    main.querySelector('#a04-search').addEventListener('input', (e) => { f.search = e.target.value; RW.store.save(); RW.screens.a04(main); });
    main.querySelector('#a04-stage').addEventListener('change', (e) => { f.stage = e.target.value; RW.store.save(); RW.screens.a04(main); });
    main.querySelector('#a04-status').addEventListener('change', (e) => { f.status = e.target.value; RW.store.save(); RW.screens.a04(main); });
    const clearFn = () => { f.search = ''; f.stage = 'all'; f.status = 'all'; RW.store.save(); RW.screens.a04(main); };
    if (main.querySelector('#a04-clear')) main.querySelector('#a04-clear').addEventListener('click', clearFn);
    if (main.querySelector('#a04-empty-clear')) main.querySelector('#a04-empty-clear').addEventListener('click', clearFn);

    main.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { tempDrafts.instruction = null; RW.router.go('a05', { id: b.dataset.open }); }));
    main.querySelectorAll('[data-dup]').forEach((b) => b.addEventListener('click', () => { tempDrafts.instruction = null; RW.router.go('a05', { dup: b.dataset.dup }); }));
    main.querySelectorAll('[data-test]').forEach((b) => b.addEventListener('click', () => { tempDrafts.instruction = null; RW.router.go('a06', { id: b.dataset.test }); }));
    main.querySelectorAll('[data-def]').forEach((b) => b.addEventListener('click', () => {
      const target = RW.store.getInstruction(b.dataset.def);
      if (!target || !target.active) return;
      st.instructions.filter((i) => i.stage === target.stage).forEach((i) => { i.isDefault = (i.id === target.id); });
      RW.store.save();
      RW.ui.toast(`"${target.name}" set as stage default for ${stageLabel(target.stage)}.`, 'success');
      RW.screens.a04(main);
    }));
    main.querySelectorAll('[data-tog]').forEach((b) => b.addEventListener('click', () => {
      const target = RW.store.getInstruction(b.dataset.tog);
      if (!target) return;
      target.active = !target.active;
      if (!target.active) target.isDefault = false;
      RW.store.save();
      RW.ui.toast(`"${target.name}" marked ${target.active ? 'Active' : 'Inactive'}.`, 'info');
      RW.screens.a04(main);
    }));
  };

  /* ==================== A05 — AI Instruction Editor ==================== */
  RW.screens.a05 = function renderA05(main, params) {
    const st = RW.store.get();
    const existing = params.id ? RW.store.getInstruction(params.id) : null;
    const dupFrom = params.dup ? RW.store.getInstruction(params.dup) : null;
    const sourceKey = existing ? existing.id : (dupFrom ? 'DUP:' + dupFrom.id : 'NEW');

    const draft = (tempDrafts.instruction && tempDrafts.instruction.sourceKey === sourceKey)
      ? tempDrafts.instruction
      : {
          sourceKey,
          name: existing ? existing.name : (dupFrom ? dupFrom.name + ' (Copy)' : ''),
          stage: existing ? existing.stage : (dupFrom ? dupFrom.stage : 'generation'),
          description: existing ? existing.description : (dupFrom ? dupFrom.description : ''),
          outputFormat: existing ? existing.outputFormat : (dupFrom ? dupFrom.outputFormat : 'Markdown'),
          text: existing ? existing.text : (dupFrom ? dupFrom.text : ''),
          active: existing ? existing.active : true,
          isDefault: existing ? existing.isDefault : false,
          revisionNote: '',
          inspectingHistoryVer: null
        };

    function getUnknownTokens() {
      const stageCfg = RW.STAGES.find((s) => s.id === draft.stage) || { inputs: [] };
      const matches = draft.text.match(/\{\{[^}]+\}\}/g) || [];
      return [...new Set(matches.filter((m) => !stageCfg.inputs.includes(m)))];
    }

    function saveInstruction() {
      const errs = [];
      if (!draft.name.trim()) errs.push('Instruction name is required.');
      if (!draft.text.trim()) errs.push('Instruction text cannot be blank.');
      const errBox = main.querySelector('#a05-errors');
      if (errs.length) {
        errBox.hidden = false;
        errBox.innerHTML = errs.map((e) => `<div>• ${RW.ui.esc(e)}</div>`).join('');
        return false;
      }

      if (draft.isDefault && draft.active) {
        st.instructions.filter((i) => i.stage === draft.stage).forEach((i) => { i.isDefault = false; });
      }

      if (existing) {
        existing.name = draft.name.trim();
        existing.stage = draft.stage;
        existing.description = draft.description.trim();
        existing.outputFormat = draft.outputFormat;
        existing.text = draft.text;
        existing.active = draft.active;
        existing.isDefault = draft.active && draft.isDefault;
        existing.version += 1;
        existing.updated = RW.store.todayDate();
        existing.history.push({ version: existing.version, date: existing.updated, note: draft.revisionNote.trim() || 'Updated instruction text', text: draft.text });
        RW.ui.toast(`Saved "${existing.name}" as v${existing.version}.`, 'success');
      } else {
        const created = {
          id: `INS-0${st.instructions.length + 1}`,
          name: draft.name.trim(),
          stage: draft.stage,
          version: 1,
          active: draft.active,
          isDefault: draft.active && draft.isDefault,
          outputFormat: draft.outputFormat,
          updated: RW.store.todayDate(),
          description: draft.description.trim() || 'Custom stage AI instruction.',
          text: draft.text,
          history: [{ version: 1, date: RW.store.todayDate(), note: draft.revisionNote.trim() || 'Initial version', text: draft.text }]
        };
        st.instructions.unshift(created);
        RW.ui.toast(`Created "${created.name}" v1 in ${draft.stage} stage.`, 'success');
      }
      RW.store.setDirty(false);
      tempDrafts.instruction = null;
      RW.store.save();
      RW.router.go('a04');
      return true;
    }

    function draw() {
      const stageCfg = RW.STAGES.find((s) => s.id === draft.stage) || RW.STAGES[0];
      const unknownTokens = getUnknownTokens();
      const inspecting = existing && draft.inspectingHistoryVer
        ? existing.history.find((h) => h.version === draft.inspectingHistoryVer)
        : null;

      main.innerHTML = `
        <div class="breadcrumbs">
          <a href="#/a04" id="a05-bc">Administration › AI Instructions</a> <span>›</span>
          <span>${existing ? RW.ui.esc(existing.name) + ' v' + existing.version : (dupFrom ? 'Duplicate Instruction' : 'New Instruction')}</span>
        </div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">${existing ? RW.ui.esc(existing.name) : (dupFrom ? 'Duplicate AI Instruction' : 'New AI Instruction')}</h1>
              ${existing ? `<span class="badge badge-info">v${existing.version} → saves as v${existing.version + 1}</span>` : ''}
              ${RW.ui.erpBadge('a05')}
            </div>
            <p class="screen-subtitle">Define clear stage instructions and verified input references. Earlier versions remain inspectable.</p>
          </div>
          <div class="screen-actions">
            <button type="button" class="btn" id="a05-test">Test Instruction</button>
          </div>
        </div>

        <div id="a05-errors" class="banner banner-danger mb-12" hidden></div>
        ${unknownTokens.length ? `
          <div class="banner banner-warn mb-12">
            <span><strong>Unavailable input reference(s) for ${RW.ui.esc(stageCfg.label)}:</strong> ${unknownTokens.map((t) => `<code>${RW.ui.esc(t)}</code>`).join(', ')}. Review references before saving.</span>
          </div>
        ` : ''}
        ${inspecting ? `
          <div class="banner mb-12">
            <span>Inspecting historical read-only <strong>v${inspecting.version}</strong> (${RW.ui.esc(inspecting.date)}).</span>
            <div class="row" style="gap:6px">
              <button type="button" class="btn btn-sm btn-primary" id="a05-copy-hist">Copy to New Version</button>
              <button type="button" class="btn btn-sm" id="a05-exit-hist">Return to Current Draft</button>
            </div>
          </div>
        ` : ''}

        <div class="split-grid">
          <div class="card section-tone-blue">
            <div class="card-header"><h2 class="card-title">Instruction Definition</h2></div>
            <div class="card-body">
              <div class="form-grid-2">
                <div class="field">
                  <label for="ins-name">Instruction Name <span class="req-star">*</span></label>
                  <input id="ins-name" class="input" type="text" required value="${RW.ui.esc(draft.name)}" placeholder="e.g., Technical Executive Generation" ${inspecting ? 'disabled' : ''} />
                </div>
                <div class="field">
                  <label for="ins-stage">Processing Stage <span class="req-star">*</span></label>
                  <select id="ins-stage" class="select" ${inspecting ? 'disabled' : ''}>
                    ${RW.STAGES.map((s) => `<option value="${s.id}" ${draft.stage === s.id ? 'selected' : ''}>${RW.ui.esc(s.label)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="ins-desc">Short Description</label>
                  <input id="ins-desc" class="input" type="text" value="${RW.ui.esc(draft.description)}" ${inspecting ? 'disabled' : ''} />
                </div>
                <div class="field">
                  <label for="ins-fmt">Expected Output Format</label>
                  <select id="ins-fmt" class="select" ${inspecting ? 'disabled' : ''}>
                    ${['Markdown', 'JSON', 'Plain text'].map((fmt) => `<option value="${fmt}" ${draft.outputFormat === fmt ? 'selected' : ''}>${fmt}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="ins-text">Instruction Text <span class="req-star">*</span></label>
                <textarea id="ins-text" class="textarea is-mono" style="min-height:170px" ${inspecting ? 'readonly' : ''}>${RW.ui.esc(inspecting ? inspecting.text : draft.text)}</textarea>
              </div>
              <div class="row mb-12">
                <label class="row" style="cursor:pointer"><input type="checkbox" id="ins-active" ${draft.active ? 'checked' : ''} ${inspecting ? 'disabled' : ''} /> Active</label>
                <label class="row" style="cursor:pointer"><input type="checkbox" id="ins-def" ${draft.isDefault ? 'checked' : ''} ${(!draft.active || inspecting) ? 'disabled' : ''} /> Default for Stage</label>
              </div>
              <div class="field">
                <label for="ins-note">Revision Note</label>
                <input id="ins-note" class="input" type="text" value="${RW.ui.esc(draft.revisionNote)}" placeholder="Summarize changes in this revision..." ${inspecting ? 'disabled' : ''} />
              </div>
            </div>
            <div class="card-footer">
              <button type="button" class="btn" id="a05-cancel">Cancel</button>
              <div class="row" style="gap:8px">
                <button type="button" class="btn" id="a05-test-foot">Test Instruction</button>
                <button type="button" class="btn btn-primary" id="a05-save" ${inspecting ? 'disabled' : ''}>Save as New Version</button>
              </div>
            </div>
          </div>

          <div class="stack">
            <div class="card section-tone-violet">
              <div class="card-header"><h2 class="card-title">Available Inputs (${RW.ui.esc(stageCfg.label)})</h2></div>
              <div class="card-body">
                <p class="small muted" style="margin-top:0">Click any supported input reference to insert it into the instruction text:</p>
                <div class="chip-list">
                  ${stageCfg.inputs.map((tok) => `<button type="button" class="chip chip-btn" data-insert="${RW.ui.esc(tok)}" ${inspecting ? 'disabled' : ''}>+ ${RW.ui.esc(tok)}</button>`).join('')}
                </div>
              </div>
            </div>

            ${existing ? `
              <div class="card section-tone-amber">
                <div class="card-header"><h2 class="card-title">Version History</h2></div>
                <div class="card-body">
                  ${existing.history.slice().reverse().map((h) => `
                    <div class="row-between small" style="padding:7px 0;border-bottom:1px solid var(--border)">
                      <div>
                        <strong>v${h.version}</strong> (${RW.ui.esc(h.date)})
                        <div class="muted">${RW.ui.esc(h.note)}</div>
                      </div>
                      <button type="button" class="btn btn-sm" data-view-ver="${h.version}">${draft.inspectingHistoryVer === h.version ? 'Viewing' : 'Inspect'}</button>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      const markDirty = () => { RW.store.setDirty(true, saveInstruction); };
      main.querySelector('#a05-bc').addEventListener('click', (e) => { e.preventDefault(); RW.router.go('a04'); });

      if (!inspecting) {
        main.querySelector('#ins-name').addEventListener('input', (e) => { draft.name = e.target.value; markDirty(); });
        main.querySelector('#ins-stage').addEventListener('change', (e) => {
          draft.stage = e.target.value;
          draft.isDefault = false;
          markDirty();
          RW.ui.toast('Stage changed — review input references and stage default designation.', 'warn');
          draw();
        });
        main.querySelector('#ins-desc').addEventListener('input', (e) => { draft.description = e.target.value; markDirty(); });
        main.querySelector('#ins-fmt').addEventListener('change', (e) => { draft.outputFormat = e.target.value; markDirty(); });
        main.querySelector('#ins-text').addEventListener('input', (e) => { draft.text = e.target.value; markDirty(); });
        main.querySelector('#ins-text').addEventListener('blur', () => draw());
        main.querySelector('#ins-active').addEventListener('change', (e) => { draft.active = e.target.checked; if (!draft.active) draft.isDefault = false; markDirty(); draw(); });
        main.querySelector('#ins-def').addEventListener('change', (e) => { draft.isDefault = e.target.checked; markDirty(); });
        main.querySelector('#ins-note').addEventListener('input', (e) => { draft.revisionNote = e.target.value; markDirty(); });
        main.querySelectorAll('[data-insert]').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.text = (draft.text ? draft.text + ' ' : '') + btn.dataset.insert;
            markDirty();
            draw();
          });
        });
      } else {
        main.querySelector('#a05-copy-hist').addEventListener('click', () => {
          draft.text = inspecting.text;
          draft.inspectingHistoryVer = null;
          draft.revisionNote = `Copied from v${inspecting.version}`;
          markDirty();
          RW.ui.toast(`Copied v${inspecting.version} text into editable draft.`, 'info');
          draw();
        });
        main.querySelector('#a05-exit-hist').addEventListener('click', () => { draft.inspectingHistoryVer = null; draw(); });
      }

      main.querySelectorAll('[data-view-ver]').forEach((b) => {
        b.addEventListener('click', () => {
          const v = Number(b.dataset.viewVer);
          draft.inspectingHistoryVer = (v === existing.version) ? null : v;
          draw();
        });
      });

      const goTest = () => {
        tempDrafts.instruction = draft;
        RW.store.setDirty(false);
        RW.router.go('a06', { id: existing ? existing.id : 'DRAFT', unsaved: '1' });
      };
      main.querySelector('#a05-test').addEventListener('click', goTest);
      main.querySelector('#a05-test-foot').addEventListener('click', goTest);
      main.querySelector('#a05-cancel').addEventListener('click', () => {
        tempDrafts.instruction = null;
        RW.store.setDirty(false);
        RW.router.go('a04');
      });
      main.querySelector('#a05-save').addEventListener('click', saveInstruction);
    }

    draw();
  };

  /* ==================== A06 — Test AI Instruction [P] ==================== */
  RW.screens.a06 = function renderA06(main, params) {
    const st = RW.store.get();
    const isUnsaved = params.unsaved === '1' && tempDrafts.instruction;
    const ins = isUnsaved ? tempDrafts.instruction : (RW.store.getInstruction(params.id) || st.instructions[0]);

    let runStatus = 'idle'; // idle | running | done | failed
    let sampleChoice = 'hylifen_sources';

    function sampleOutputForStage(stage) {
      if (stage === 'compilation' || stage === 'enrichment') {
        return 'DEMO OUTPUT (No master record changed):\n\n- Employer preserved: Northstar Systems (2020–2025)\n- Finding [Blocking — Conflicting Date]: Atlas project end date is Dec 2023 in Career History.docx v2 and Mar 2024 in Project Portfolio.pdf v1.\n- Finding [Advisory]: Optional project budget not documented.\n- Guardrail check: 0 invented facts.';
      }
      if (stage === 'job_analysis') {
        return 'DEMO JSON OUTPUT (No job record changed):\n{\n  "required": ["Enterprise AI strategy", "Architecture governance", "Cross-functional leadership", "Regulated financial services"],\n  "preferred": ["Cloud architecture"],\n  "fitment_score_omitted": true\n}';
      }
      if (stage === 'fitment') {
        return 'DEMO FITMENT OUTPUT (Illustrative):\n- Weighted Alignment: 80% (REQ-01 30/30, REQ-02 25/25, REQ-03 25/25, REQ-04 0/20)\n- Preferred: Cloud architecture (Supported — separate)\n- Disclosed Gap: No regulated financial-services evidence in Master v3.';
      }
      return 'DEMO GENERATION/REFINEMENT OUTPUT (Illustrative — no resume version saved):\n\nProfessional Summary:\nEnterprise architecture leader with verified experience in AI strategy, architecture governance and cross-functional delivery.\n\nObservations: Grounded strictly in Master v3; no finance-sector experience or metrics invented.';
    }

    function draw() {
      main.innerHTML = `
        <div class="breadcrumbs">
          <a href="#/a04">Administration › AI Instructions</a> <span>›</span> <span>Test Instruction</span>
        </div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">Test AI Instruction</h1>
              ${RW.ui.statusBadge('Demo Sandbox')}
              ${isUnsaved ? RW.ui.statusBadge('Unsaved Draft Text') : `<span class="badge">v${ins.version}</span>`}
              ${RW.ui.erpBadge('a06')}
            </div>
            <p class="screen-subtitle">Testing <strong>${RW.ui.esc(ins.name || 'Untitled Instruction')}</strong> (${RW.ui.esc(ins.stage)}). Tests never publish master data or create resume versions.</p>
          </div>
          <div class="screen-actions">
            <button type="button" class="btn" id="a06-back">← Back to Editor</button>
          </div>
        </div>

        <div class="split-grid">
          <div class="card section-tone-violet">
            <div class="card-header"><h2 class="card-title">Sample Inputs &amp; Prompt</h2></div>
            <div class="card-body">
              <div class="field">
                <label for="a06-sample">Stage Sample Input</label>
                <select id="a06-sample" class="select">
                  <option value="hylifen_sources" ${sampleChoice === 'hylifen_sources' ? 'selected' : ''}>Hylifen — Career History v2 + Project Portfolio v1</option>
                  <option value="harbor_jd" ${sampleChoice === 'harbor_jd' ? 'selected' : ''}>Harbor Finance (HF-204) — Sample Job Description</option>
                </select>
              </div>
              <div class="field">
                <label>Instruction Preview (${isUnsaved ? 'Unsaved draft' : 'Saved v' + ins.version})</label>
                <div class="mono-box">${RW.ui.esc(ins.text || '(Empty instruction)')}</div>
              </div>
              <div class="row">
                <button type="button" class="btn btn-primary" id="a06-run" ${runStatus === 'running' ? 'disabled' : ''}>${runStatus === 'running' ? 'Running Demo Test…' : 'Run Test'}</button>
                <button type="button" class="btn btn-sm" id="a06-fail">Simulate Failure</button>
              </div>
            </div>
          </div>

          <div class="card section-tone-emerald">
            <div class="card-header">
              <h2 class="card-title">Illustrative Result &amp; Observations</h2>
              ${runStatus === 'done' ? RW.ui.statusBadge('Demo Completed') : (runStatus === 'failed' ? RW.ui.statusBadge('Failed') : '')}
            </div>
            <div class="card-body">
              ${runStatus === 'idle' ? `
                <div class="empty-state">
                  <h3>Ready to run demo test</h3>
                  <p>Click Run Test to inspect an illustrative output. No business records will be created or modified.</p>
                </div>
              ` : runStatus === 'running' ? `
                <div class="banner">Running illustrative stage test… (No live AI request)</div>
              ` : runStatus === 'failed' ? `
                <div class="banner banner-danger mb-12">
                  <span>Simulated test error: Sample parser timed out. Selected inputs were preserved.</span>
                </div>
                <button type="button" class="btn btn-primary" id="a06-retry">Retry Test</button>
              ` : `
                <div class="banner banner-warn mb-12 small"><strong>Demo Output Only:</strong> Illustrative result produced locally; no master draft or resume version was saved.</div>
                <div class="mono-box">${RW.ui.esc(sampleOutputForStage(ins.stage))}</div>
              `}
            </div>
          </div>
        </div>
      `;

      main.querySelector('#a06-back').addEventListener('click', () => {
        if (isUnsaved) {
          const sk = tempDrafts.instruction.sourceKey;
          if (sk.startsWith('DUP:')) RW.router.go('a05', { dup: sk.slice(4) });
          else if (sk === 'NEW') RW.router.go('a05');
          else RW.router.go('a05', { id: sk });
        } else {
          RW.router.go('a05', { id: ins.id });
        }
      });
      main.querySelector('#a06-sample').addEventListener('change', (e) => { sampleChoice = e.target.value; });
      const triggerRun = (shouldFail) => {
        runStatus = 'running';
        draw();
        setTimeout(() => {
          runStatus = shouldFail ? 'failed' : 'done';
          draw();
        }, 450);
      };
      main.querySelector('#a06-run').addEventListener('click', () => triggerRun(false));
      main.querySelector('#a06-fail').addEventListener('click', () => triggerRun(true));
      if (main.querySelector('#a06-retry')) main.querySelector('#a06-retry').addEventListener('click', () => triggerRun(false));
    }
    draw();
  };

  /* ==================== A07 — Folder Configuration ==================== */
  RW.screens.a07 = function renderA07(main) {
    const st = RW.store.get();
    let draftFolders = st.folders.map((f) => Object.assign({}, f));
    let rowErrors = {};

    function validateAll() {
      rowErrors = {};
      const seen = new Map();
      draftFolders.forEach((f) => {
        const v = f.name.trim();
        if (!v) rowErrors[f.id] = 'Folder name cannot be blank.';
        else if (/[\\/]/.test(v)) rowErrors[f.id] = 'Do not include path separators (/ or \\) in logical folder names.';
        else if (seen.has(v.toLowerCase())) {
          rowErrors[f.id] = `Duplicate folder name "${v}".`;
          rowErrors[seen.get(v.toLowerCase())] = `Duplicate folder name "${v}".`;
        } else {
          seen.set(v.toLowerCase(), f.id);
        }
      });
      return Object.keys(rowErrors).length === 0;
    }

    function saveFolders() {
      if (!validateAll()) {
        draw();
        RW.ui.toast('Fix highlighted folder name errors before saving.', 'error');
        return false;
      }
      st.folders = draftFolders.map((f) => Object.assign({}, f, { name: f.name.trim(), location: `/workspace/${f.name.trim()}` }));
      RW.store.setDirty(false);
      RW.store.save();
      RW.ui.toast('Stage folder names saved. (Folder naming preview only — no files moved.)', 'success');
      draw();
      return true;
    }

    function draw() {
      const treeLines = ['resume-workbench/'].concat(
        draftFolders.map((f, idx) => `${idx === draftFolders.length - 1 ? '└──' : '├──'} ${f.name.trim() || '(blank)'}/   # ${f.stage}`)
      ).join('\n');

      main.innerHTML = `
        <div class="breadcrumbs"><span>Administration</span> <span>›</span> <span>Configuration</span></div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">Folder Configuration</h1>
              ${RW.ui.erpBadge('a07')}
            </div>
            <p class="screen-subtitle">Name the logical folders used for each processing stage across the workspace.</p>
          </div>
        </div>

        <div class="banner banner-warn mb-12">
          <span><strong>Folder naming preview — no files moved.</strong> Physical filesystem selection and file migration are outside this screen prototype.</span>
        </div>

        <div class="card section-tone-blue mb-12">
          <div class="card-header"><h2 class="card-title">Stage Folder Mappings</h2></div>
          <div class="card-body" style="padding:0">
            <div class="table-wrapper" style="border:none;border-radius:0" tabindex="0" role="region" aria-label="Stage folders table">
              <table class="data-table">
                <thead><tr><th>Processing Stage</th><th>Logical Folder Name</th><th>Proposed Path Display</th><th>Purpose</th></tr></thead>
                <tbody>
                  ${draftFolders.map((f) => `
                    <tr>
                      <td><strong>${RW.ui.esc(f.stage)}</strong></td>
                      <td>
                        <input type="text" class="input" data-fld-id="${f.id}" value="${RW.ui.esc(f.name)}" aria-label="Folder name for ${RW.ui.esc(f.stage)}" aria-invalid="${rowErrors[f.id] ? 'true' : 'false'}" />
                        ${rowErrors[f.id] ? `<div class="field-error mt-8">${RW.ui.esc(rowErrors[f.id])}</div>` : ''}
                      </td>
                      <td class="small muted" style="font-family:var(--font-mono)">/workspace/${RW.ui.esc(f.name.trim() || '…')}</td>
                      <td class="small muted">${RW.ui.esc(f.description)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div class="card-footer">
            <button type="button" class="btn" id="a07-reset">Reset Edits</button>
            <button type="button" class="btn btn-primary" id="a07-save">Save Folder Names</button>
          </div>
        </div>

        <div class="card section-tone-emerald">
          <div class="card-header">
            <h2 class="card-title">Sample Hierarchy Preview</h2>
            <span class="badge badge-info">Preview Only — No Files Moved</span>
          </div>
          <div class="card-body">
            <div class="mono-box">${RW.ui.esc(treeLines)}</div>
          </div>
        </div>
      `;

      main.querySelectorAll('[data-fld-id]').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          const item = draftFolders.find((x) => x.id === inp.dataset.fldId);
          if (item) item.name = e.target.value;
          validateAll();
          RW.store.setDirty(true, saveFolders);
          // Update preview & row errors lightly without losing focus
          const pre = main.querySelector('.mono-box');
          if (pre) {
            pre.textContent = ['resume-workbench/'].concat(
              draftFolders.map((f, idx) => `${idx === draftFolders.length - 1 ? '└──' : '├──'} ${f.name.trim() || '(blank)'}/   # ${f.stage}`)
            ).join('\n');
          }
        });
        inp.addEventListener('blur', () => { validateAll(); draw(); });
      });

      main.querySelector('#a07-reset').addEventListener('click', () => {
        draftFolders = st.folders.map((f) => Object.assign({}, f));
        rowErrors = {};
        RW.store.setDirty(false);
        RW.ui.toast('Restored last saved folder configuration.', 'info');
        draw();
      });
      main.querySelector('#a07-save').addEventListener('click', saveFolders);
    }
    draw();
  };

  /* ==================== A08 — AI Settings & Generation Rules [P optional] ==================== */
  RW.screens.a08 = function renderA08(main) {
    const st = RW.store.get();
    const draft = JSON.parse(JSON.stringify(st.aiSettings));
    let activeTab = 'stage';

    function saveSettings() {
      const w = draft.fitmentWeights;
      const sum = Number(w.coreSkills) + Number(w.leadership) + Number(w.domain) + Number(w.education);
      if (sum !== 100) {
        RW.ui.toast(`Fitment weights must total 100% (currently ${sum}%).`, 'error');
        return false;
      }
      st.aiSettings = draft;
      RW.store.setDirty(false);
      RW.store.save();
      RW.ui.toast('Advanced AI settings saved for future runs. Historical results remain unchanged.', 'success');
      draw();
      return true;
    }

    function draw() {
      const w = draft.fitmentWeights;
      const totalW = Number(w.coreSkills) + Number(w.leadership) + Number(w.domain) + Number(w.education);

      main.innerHTML = `
        <div class="breadcrumbs"><span>Administration</span> <span>›</span> <span>Advanced Settings</span></div>
        <div class="screen-header">
          <div class="screen-title-group">
            <div class="screen-title-row">
              <h1 class="screen-title">AI Settings &amp; Generation Rules</h1>
              ${RW.ui.erpBadge('a08')}
            </div>
            <p class="screen-subtitle">Optional screen: configure illustrative stage defaults and generation guardrails for future runs.</p>
          </div>
        </div>

        <div class="banner banner-neutral mb-12 small">
          <span>Model choices below are <strong>illustrative labels only</strong> (no credentials requested). Changes apply to future runs only and never alter historical results.</span>
        </div>

        <div class="card section-tone-blue">
          <div class="card-body">
            <div class="tablist" role="tablist" aria-label="AI settings sections">
              <button type="button" role="tab" id="tab-a08-stage" data-tab-key="stage" aria-selected="${activeTab === 'stage' ? 'true' : 'false'}">Stage Settings</button>
              <button type="button" role="tab" id="tab-a08-rules" data-tab-key="rules" aria-selected="${activeTab === 'rules' ? 'true' : 'false'}">Generation Rules</button>
            </div>

            <div role="tabpanel" data-panel-for="tab-a08-stage" aria-labelledby="tab-a08-stage" ${activeTab !== 'stage' ? 'hidden' : ''}>
              <div class="tabpanel-inner">
                <div class="table-wrapper" tabindex="0" role="region" aria-label="Stage defaults">
                  <table class="data-table">
                    <thead><tr><th>Processing Stage</th><th>Default Instruction</th><th>Illustrative Model Choice</th></tr></thead>
                    <tbody>
                      ${RW.STAGES.map((s) => {
                        const defIns = RW.store.getDefaultInstructionForStage(s.id);
                        return `
                          <tr>
                            <td><strong>${RW.ui.esc(s.label)}</strong></td>
                            <td>
                              ${defIns
                                ? `<a href="#/a05?id=${defIns.id}">${RW.ui.esc(defIns.name)} v${defIns.version}</a>`
                                : '<span class="muted">None set (explicit selection required)</span>'}
                            </td>
                            <td>
                              <select class="select" data-stage-model="${s.id}" aria-label="Illustrative model for ${RW.ui.esc(s.label)}">
                                ${['Illustrative Reasoning Model A', 'Illustrative Fast Model B', 'Illustrative Writing Model C', 'Illustrative Verification Model D'].map((m) =>
                                  `<option value="${m}" ${draft.stageModels[s.id] === m ? 'selected' : ''}>${m}</option>`
                                ).join('')}
                              </select>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div role="tabpanel" data-panel-for="tab-a08-rules" aria-labelledby="tab-a08-rules" ${activeTab !== 'rules' ? 'hidden' : ''}>
              <div class="tabpanel-inner stack">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="a08-len">Default Target Resume Length</label>
                    <select id="a08-len" class="select">
                      ${['2 pages', '3 pages', '4 pages', 'Automatic'].map((opt) => `<option value="${opt}" ${draft.defaultTargetLength === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label>Factual Integrity &amp; Quality Checks</label>
                    <label class="row small" style="cursor:pointer"><input type="checkbox" id="a08-fact" ${draft.factualEvidenceReminder ? 'checked' : ''} /> Show factual-evidence reminder ("Do not invent experience")</label>
                    <label class="row small mt-8" style="cursor:pointer"><input type="checkbox" id="a08-qc" ${draft.runQualityCheckByDefault ? 'checked' : ''} /> Enable Validate Against Source Experience by default</label>
                  </div>
                </div>

                <div class="card section-tone-violet" style="box-shadow:none">
                  <div class="card-header">
                    <h3 class="card-title">Proposed Fitment Scoring Weights</h3>
                    <span class="badge ${totalW === 100 ? 'badge-success' : 'badge-danger'}">Total: ${totalW}% (must equal 100%)</span>
                  </div>
                  <div class="card-body">
                    <div class="form-grid-2">
                      <div class="field"><label for="w-core">Core Skills (%)</label><input id="w-core" type="number" min="0" max="100" class="input" value="${w.coreSkills}" /></div>
                      <div class="field"><label for="w-lead">Leadership (%)</label><input id="w-lead" type="number" min="0" max="100" class="input" value="${w.leadership}" /></div>
                      <div class="field"><label for="w-dom">Domain Experience (%)</label><input id="w-dom" type="number" min="0" max="100" class="input" value="${w.domain}" /></div>
                      <div class="field"><label for="w-edu">Education / Qualifications (%)</label><input id="w-edu" type="number" min="0" max="100" class="input" value="${w.education}" /></div>
                    </div>
                    <p class="small muted" style="margin:0">Preview: Supported = 1.0× weight, Partial = 0.5× weight, Unsupported = 0.0× weight. Never implies inventing facts to raise a score.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="card-footer">
            <button type="button" class="btn" id="a08-cancel">Cancel</button>
            <button type="button" class="btn btn-primary" id="a08-save">Save Settings</button>
          </div>
        </div>
      `;

      RW.ui.wireTabs(main, (key) => { activeTab = key; });
      main.querySelectorAll('[data-stage-model]').forEach((sel) => {
        sel.addEventListener('change', (e) => { draft.stageModels[sel.dataset.stageModel] = e.target.value; RW.store.setDirty(true, saveSettings); });
      });
      main.querySelector('#a08-len').addEventListener('change', (e) => { draft.defaultTargetLength = e.target.value; RW.store.setDirty(true, saveSettings); });
      main.querySelector('#a08-fact').addEventListener('change', (e) => { draft.factualEvidenceReminder = e.target.checked; RW.store.setDirty(true, saveSettings); });
      main.querySelector('#a08-qc').addEventListener('change', (e) => { draft.runQualityCheckByDefault = e.target.checked; RW.store.setDirty(true, saveSettings); });
      [['#w-core', 'coreSkills'], ['#w-lead', 'leadership'], ['#w-dom', 'domain'], ['#w-edu', 'education']].forEach(([q, k]) => {
        main.querySelector(q).addEventListener('change', (e) => {
          draft.fitmentWeights[k] = Number(e.target.value) || 0;
          RW.store.setDirty(true, saveSettings);
          draw();
        });
      });
      main.querySelector('#a08-cancel').addEventListener('click', () => { RW.store.setDirty(false); RW.router.go('a01'); });
      main.querySelector('#a08-save').addEventListener('click', saveSettings);
    }
    draw();
  };
})(window);
