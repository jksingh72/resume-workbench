(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});

  const MODULE_NAV = {
    admin: {
      label: 'Administration',
      items: [
        { screen: 'a01', label: 'Resume Templates', matches: ['a01', 'a02', 'a03'] },
        { screen: 'a04', label: 'AI Instructions', matches: ['a04', 'a05', 'a06'] },
        { screen: 'a07', label: 'Configuration', matches: ['a07'] },
        { screen: 'a08', label: 'Advanced Settings', matches: ['a08'], optional: true }
      ]
    },
    data: {
      label: 'Resume Data Setup',
      items: [
        { screen: 'd01', label: '1. Source Documents', anchor: 'sec-sources', matches: ['d01'] },
        { screen: 'd01', label: '2. Parse & Enrich', anchor: 'sec-compile', matches: [] },
        { screen: 'd01', label: '3. Master Dataset', anchor: 'sec-master', matches: [] }
      ]
    },
    creation: {
      label: 'Resume Creation',
      items: [
        { screen: 'c01', label: '1. Job Opportunities', anchor: 'sec-jobs', matches: ['c01'] },
        { screen: 'c01', label: '2. Fitment Analysis', anchor: 'sec-fitment', matches: [] },
        { screen: 'c01', label: '3. Resume Build', anchor: 'sec-build', matches: [] },
        { screen: 'c01', label: '4. Application Tracking', anchor: 'sec-tracking', matches: [] }
      ]
    }
  };

  function renderTopBar(activeModule) {
    const header = document.getElementById('top-bar');
    const st = RW.store.get();
    const last = st.ui.lastRouteByModule;
    const isDirty = RW.store.isDirty();

    header.innerHTML = `
      <div class="top-bar-left">
        <button type="button" class="mobile-menu-btn" id="btn-mobile-menu" aria-label="Toggle module menu" aria-expanded="false">☰</button>
        <a href="#/c01" class="brand" style="text-decoration:none">
          <span class="brand-mark" aria-hidden="true">RW</span>
          <span>Resume Workbench</span>
        </a>
        <nav class="primary-nav" aria-label="Primary modules">
          <a href="#/${last.admin || 'a01'}" class="primary-nav-link" data-mod="admin" ${activeModule === 'admin' ? 'aria-current="page"' : ''}>Administration</a>
          <a href="#/${last.data || 'd01'}" class="primary-nav-link" data-mod="data" ${activeModule === 'data' ? 'aria-current="page"' : ''}>Resume Data Setup</a>
          <a href="#/${last.creation || 'c01'}" class="primary-nav-link" data-mod="creation" ${activeModule === 'creation' ? 'aria-current="page"' : ''}>Resume Creation</a>
        </nav>
      </div>
      <div class="top-bar-right">
        ${isDirty ? '<span class="dirty-chip" id="dirty-chip">● Unsaved Edits</span>' : ''}
        <span class="demo-chip" title="All scores, previews, and AI runs are illustrative demonstration data">Demo Prototype · Hylifen</span>
      </div>
    `;

    header.querySelector('#btn-mobile-menu').addEventListener('click', () => {
      const sb = document.getElementById('module-sidebar');
      const scrim = document.getElementById('sidebar-scrim');
      const open = sb.classList.toggle('is-open');
      scrim.hidden = !open;
      header.querySelector('#btn-mobile-menu').setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    header.querySelectorAll('.primary-nav-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const mod = link.dataset.mod;
        const target = st.ui.lastRouteByModule[mod] || (mod === 'admin' ? 'a01' : mod === 'data' ? 'd01' : 'c01');
        RW.router.go(target);
      });
    });
  }

  function renderSidebar(activeScreen, activeModule) {
    const sb = document.getElementById('module-sidebar');
    const st = RW.store.get();
    const cfg = MODULE_NAV[activeModule];
    const pendingCount = st.pendingMasterEnrichments.length;

    const itemsHtml = cfg.items
      .filter((item) => !item.optional || st.ui.showOptionalScreens)
      .map((item) => {
        const isCurrent = item.anchor
          ? ((activeScreen === 'd01' && item.anchor === 'sec-sources') || (activeScreen === 'c01' && item.anchor === 'sec-jobs'))
          : item.matches.includes(activeScreen);
        let suffix = '';
        const activeJob = RW.store.getActiveJob();
        if (item.optional) suffix = '<span class="badge" style="font-size:10px;padding:1px 5px">Opt</span>';
        else if (item.anchor === 'sec-compile' && pendingCount > 0) suffix = `<span class="badge badge-warn" style="font-size:10px;padding:1px 6px">${pendingCount}</span>`;
        else if (item.anchor === 'sec-master') suffix = `<span class="badge badge-info" style="font-size:10px;padding:1px 6px">${st.masterDataset.collections.length}</span>`;
        else if (item.anchor === 'sec-jobs') suffix = `<span class="badge badge-info" style="font-size:10px;padding:1px 6px">${st.jobs.length}</span>`;
        else if (item.anchor === 'sec-fitment' && activeJob && activeJob.fitment) suffix = `<span class="badge badge-info" style="font-size:10px;padding:1px 6px">${activeJob.fitment.score}%</span>`;
        else if (item.anchor === 'sec-build' && activeJob && activeJob.versions.length) suffix = `<span class="badge badge-info" style="font-size:10px;padding:1px 6px">${activeJob.versions.length}v</span>`;
        return `
          <a href="#/${item.screen}${item.anchor ? '?jump=' + item.anchor : ''}" class="sidebar-link" data-nav-screen="${item.screen}" data-nav-anchor="${item.anchor || ''}" ${isCurrent ? 'aria-current="page"' : ''}>
            <span class="sidebar-link-main"><span class="sidebar-link-text">${RW.ui.esc(item.label)}</span></span>
            ${suffix}
          </a>
        `;
      }).join('');

    let contextBox = '';
    if (activeModule === 'creation') {
      const job = RW.store.getActiveJob();
      if (job) {
        contextBox = `
          <div class="sidebar-job-card">
            <div class="label">Active Job</div>
            <div class="title">${RW.ui.esc(job.company)}</div>
            <div class="meta">${RW.ui.esc(job.title)}</div>
            <div class="mt-8">${job.fitment ? RW.ui.statusBadge(job.fitment.score + '% Fitment') : RW.ui.statusBadge('Not assessed')}</div>
            <div class="meta mt-8">${job.versions.length} version(s)${job.finalVersionId ? ' · Final ' + RW.ui.esc(job.finalVersionId) : ''}</div>
          </div>
        `;
      }
    } else if (activeModule === 'data') {
      const ds = RW.store.getMasterDataset();
      contextBox = `
        <div class="sidebar-job-card">
          <div class="label">MongoDB Dataset</div>
          <div class="title">${RW.ui.esc(ds.label)}</div>
          <div class="meta">${ds.collections.length} flexible sections · ${st.sources.filter((s) => s.active).length} active docs</div>
          <div class="mt-8">${RW.ui.statusBadge(ds.readyForResumes ? 'Ready for Resumes' : 'Needs Review')}</div>
        </div>
      `;
    } else {
      const defTpl = RW.store.getDefaultTemplate();
      contextBox = `
        <div class="sidebar-job-card">
          <div class="label">Default Format</div>
          <div class="title">${defTpl ? RW.ui.esc(defTpl.name) + ' v' + defTpl.version : 'No default set'}</div>
          <div class="meta">${st.instructions.filter((i) => i.active).length} active AI instructions</div>
        </div>
      `;
    }

    sb.innerHTML = `
      <div>
        <div class="sidebar-section-label">${RW.ui.esc(cfg.label)}</div>
        <nav class="sidebar-nav" aria-label="${RW.ui.esc(cfg.label)} screens">
          ${itemsHtml}
        </nav>
      </div>
      ${contextBox}
    `;

    sb.querySelectorAll('[data-nav-screen]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const anchor = a.dataset.navAnchor;
        const curScreen = RW.router.current().screen;
        if (anchor && curScreen === 'd01' && a.dataset.navScreen === 'd01' && RW.jumpDataSection) {
          RW.jumpDataSection(anchor);
          RW.shell.closeMobileSidebar();
        } else if (anchor && curScreen === 'c01' && a.dataset.navScreen === 'c01' && RW.jumpCreationSection) {
          RW.jumpCreationSection(anchor);
          RW.shell.closeMobileSidebar();
        } else {
          RW.router.go(a.dataset.navScreen, anchor ? { jump: anchor } : {});
        }
      });
    });

    const openBtn = sb.querySelector('#sb-open-job');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        const job = RW.store.getActiveJob();
        if (!job) return;
        RW.router.go(RW.shell.bestStageForJob(job), { job: job.id });
      });
    }
  }

  function renderReviewBar(activeScreen) {
    const bar = document.getElementById('review-bar');
    if (!bar) return;
    if (RW.isEmbedded) {
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }
    bar.hidden = false;
    const st = RW.store.get();
    const meta = RW.SCREEN_META[activeScreen];

    const isCollapsed = st.ui.reviewBarCollapsed === true || (st.ui.reviewBarCollapsed === null && window.innerWidth <= 860);
    if (isCollapsed) {
      bar.className = 'review-bar is-collapsed';
      bar.innerHTML = `
        <button type="button" class="review-btn" id="rb-expand">
          Review Bar (${RW.ui.esc(meta.id)}) ▴
        </button>
      `;
      bar.querySelector('#rb-expand').addEventListener('click', () => {
        st.ui.reviewBarCollapsed = false;
        RW.store.save();
        renderReviewBar(activeScreen);
      });
      return;
    }

    bar.className = 'review-bar';
    const screenOptions = Object.keys(RW.SCREEN_META).map((k) => {
      const m = RW.SCREEN_META[k];
      return `<option value="${k}" ${k === activeScreen ? 'selected' : ''}>${m.id} — ${m.title} (${m.status})</option>`;
    }).join('');

    bar.innerHTML = `
      <div class="review-bar-group">
        <strong>Review Bar</strong>
        <label class="visually-hidden" for="rb-jump">Jump to screen</label>
        <select id="rb-jump" class="review-select" title="Jump directly to any of the 28 screens">${screenOptions}</select>
        <select id="rb-walkthrough" class="review-select" aria-label="Walkthrough launcher">
          <option value="">Walkthroughs (1–5)…</option>
          <option value="w1">W1: Configure shared settings (A01→A07)</option>
          <option value="w2">W2: Source docs → Parse with prompt → MongoDB Dataset (D01)</option>
          <option value="w3">W3: Add/Select Job → Fitment → Build Resume (HF-204)</option>
          <option value="w4">W4: Workbench, Branch V2→V5, Compare & Finalize (MA-310)</option>
          <option value="w5">W5: Free-Text Application Tracking (Sec 4)</option>
        </select>
      </div>
      <div class="review-bar-group">
        <button type="button" class="review-btn ${st.ui.showERPBages ? 'is-active' : ''}" id="rb-erp" title="Toggle E / R / P specification badges">E/R/P Tags</button>
        <button type="button" class="review-btn ${st.ui.showOptionalScreens ? 'is-active' : ''}" id="rb-opt" title="Toggle optional A08 Advanced Settings">Optional (A08)</button>
        <button type="button" class="review-btn ${st.ui.simulateNextRunFailure ? 'is-active' : ''}" id="rb-fail" title="Next D03 or C06 run will simulate a recoverable processing failure">Simulate Next Fail</button>
        <button type="button" class="review-btn" id="rb-reset" title="Restore initial Hylifen seeded demo">Reset Demo</button>
        <button type="button" class="review-btn" id="rb-collapse" aria-label="Collapse review bar">▾</button>
      </div>
    `;

    bar.querySelector('#rb-jump').addEventListener('change', (e) => {
      RW.router.go(e.target.value);
    });

    bar.querySelector('#rb-walkthrough').addEventListener('change', (e) => {
      const v = e.target.value;
      e.target.value = '';
      if (v === 'w1') {
        RW.ui.toast('Walkthrough 1: Upload template in A02, preview in A03, create prompt in A05, name folders in A07.', 'info');
        RW.router.go('a01');
      } else if (v === 'w2') {
        RW.ui.toast('Walkthrough 2: Select sources, run Parse & Enrich prompt, and curate your flexible MongoDB Master Dataset on one page.', 'info');
        RW.router.go('d01');
      } else if (v === 'w3') {
        RW.store.setActiveJob('HF-204');
        RW.ui.toast('Walkthrough 3: Harbor Finance (HF-204) selected — inspect Fitment Analysis, confirm Proceed, and generate V1 in Resume Build.', 'info');
        RW.router.go('c01', { job: 'HF-204', jump: 'sec-fitment' });
      } else if (v === 'w4') {
        RW.store.setActiveJob('MA-310');
        RW.ui.toast('Walkthrough 4: Meridian Advisory (MA-310) selected — branch V5 from V2 in Resume Build, compare side-by-side, and update Final.', 'info');
        RW.router.go('c01', { job: 'MA-310', jump: 'sec-build', tab: 'versions' });
      } else if (v === 'w5') {
        RW.store.setActiveJob('MA-310');
        RW.ui.toast('Walkthrough 5: Record plain-text application status updates in Section 4.', 'info');
        RW.router.go('c01', { job: 'MA-310', jump: 'sec-tracking' });
      }
    });

    bar.querySelector('#rb-erp').addEventListener('click', () => {
      st.ui.showERPBages = !st.ui.showERPBages;
      RW.store.save();
      RW.router.refresh();
    });
    bar.querySelector('#rb-opt').addEventListener('click', () => {
      st.ui.showOptionalScreens = !st.ui.showOptionalScreens;
      RW.store.save();
      if (!st.ui.showOptionalScreens && (activeScreen === 'a08' || activeScreen === 'c13')) {
        RW.router.go(activeScreen === 'a08' ? 'a01' : 'c01');
      } else {
        RW.router.refresh();
      }
    });
    bar.querySelector('#rb-fail').addEventListener('click', () => {
      st.ui.simulateNextRunFailure = !st.ui.simulateNextRunFailure;
      RW.store.save();
      RW.ui.toast(st.ui.simulateNextRunFailure ? 'Next compilation (D03) or generation (C06) will simulate a recoverable failure.' : 'Normal demo processing restored.', 'warn');
      renderReviewBar(activeScreen);
    });
    bar.querySelector('#rb-reset').addEventListener('click', () => {
      RW.ui.confirmDialog({
        title: 'Reset Seeded Demo Data?',
        message: 'This restores the initial Hylifen dataset (3 sources, Master v3/v4, 3 templates, 7 instructions, and 3 jobs) and clears all prototype edits.',
        confirmLabel: 'Reset Demo',
        tone: 'danger',
        onConfirm() {
          RW.store.reset();
          RW.ui.toast('Demo restored to initial Hylifen seeded state.', 'success');
          RW.router.go('c01');
        }
      });
    });
    bar.querySelector('#rb-collapse').addEventListener('click', () => {
      st.ui.reviewBarCollapsed = true;
      RW.store.save();
      renderReviewBar(activeScreen);
    });
  }

  function bestStageForJob(job) {
    if (!job.description || !job.description.trim()) return 'c02';
    if (!job.analysis) return 'c03';
    if (!job.fitment) return 'c04';
    if (!job.versions.length) return job.proceedConfirmed ? 'c05' : 'c04';
    if (job.finalVersionId) return 'c11';
    return 'c07';
  }

  function renderJobContextBar(job, activeScreen) {
    const st = RW.store.get();
    const jobOpts = st.jobs.map((j) =>
      `<option value="${j.id}" ${j.id === job.id ? 'selected' : ''}>${RW.ui.esc(j.company)} — ${RW.ui.esc(j.title)} (${RW.ui.esc(j.reference)})</option>`
    ).join('');

    const canAnalysis = Boolean(job.description && job.description.trim());
    const canFitment = Boolean(job.analysis && !job.analysisOutdated);
    const canGenerate = Boolean(job.fitment && !job.fitmentOutdated && job.proceedConfirmed);
    const hasVersions = job.versions.length > 0;

    const stages = [
      { key: 'c03', label: 'Job Analysis', ok: canAnalysis, reason: 'Add a job description first' },
      { key: 'c04', label: 'Job Fitment', ok: canFitment, reason: job.analysisOutdated ? 'Rerun outdated job analysis first' : 'Complete job analysis first' },
      { key: 'c05', label: 'Generate Resume', ok: canGenerate, reason: 'Confirm Proceed in Job Fitment first', matches: ['c05', 'c06'] },
      { key: 'c07', label: 'Resume Workbench', ok: hasVersions, reason: 'Generate a resume version first', matches: ['c07', 'c08'] },
      { key: 'c09', label: `Versions (${job.versions.length})`, ok: hasVersions, reason: 'No saved resume versions yet', matches: ['c09', 'c10'] },
      { key: 'c11', label: 'Final Resume', ok: hasVersions, reason: 'Generate a resume version first' },
      { key: 'c12', label: 'Activity', ok: true, reason: '' }
    ];

    const navLinks = stages.map((s) => {
      const isCurr = s.key === activeScreen || (s.matches && s.matches.includes(activeScreen));
      if (!s.ok && !isCurr) {
        return `<button type="button" class="job-stage-link is-locked" data-locked-reason="${RW.ui.esc(s.reason)}" title="${RW.ui.esc(s.reason)}" aria-disabled="true"><span aria-hidden="true">🔒</span> ${RW.ui.esc(s.label)}</button>`;
      }
      return `<a href="#/${s.key}?job=${encodeURIComponent(job.id)}" class="job-stage-link" data-job-stage="${s.key}" ${isCurr ? 'aria-current="page"' : ''}>${RW.ui.esc(s.label)}</a>`;
    }).join('');

    return `
      <section class="job-context-bar" aria-label="Selected job context">
        <div class="job-context-top">
          <div class="job-context-identity">
            <span class="job-context-name">${RW.ui.esc(job.company)}</span>
            <span class="job-context-role">${RW.ui.esc(job.title)} · ${RW.ui.esc(job.reference)}</span>
            ${RW.ui.statusBadge(job.status)}
            ${job.finalVersionId ? RW.ui.statusBadge('Final: ' + job.finalVersionId) : ''}
            ${job.analysisOutdated || job.fitmentOutdated ? RW.ui.statusBadge('Outdated — Rerun Required') : ''}
          </div>
          <div class="row">
            <label for="job-ctx-switcher" class="small muted fw-600">Switch Job:</label>
            <select id="job-ctx-switcher" class="select" style="width:auto;padding:5px 9px;font-size:12.5px">${jobOpts}</select>
            <button type="button" class="btn btn-sm" id="job-ctx-edit">Edit Job</button>
          </div>
        </div>
        <nav class="job-stage-nav" aria-label="Job workflow stages">
          ${navLinks}
        </nav>
      </section>
    `;
  }

  function wireJobContextBar(container, job, activeScreen) {
    const sw = container.querySelector('#job-ctx-switcher');
    if (sw) {
      sw.addEventListener('change', () => {
        const nextJob = RW.store.getJob(sw.value);
        if (!nextJob) return;
        RW.store.setActiveJob(nextJob.id);
        // Never retain previous job's document under a new title: jump to valid stage for new job
        RW.router.go(bestStageForJob(nextJob), { job: nextJob.id });
      });
    }
    const editBtn = container.querySelector('#job-ctx-edit');
    if (editBtn) {
      editBtn.addEventListener('click', () => RW.router.go('c02', { job: job.id }));
    }
    container.querySelectorAll('[data-job-stage]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        RW.router.go(a.dataset.jobStage, { job: job.id });
      });
    });
    container.querySelectorAll('[data-locked-reason]').forEach((btn) => {
      btn.addEventListener('click', () => {
        RW.ui.toast(`Stage unavailable: ${btn.dataset.lockedReason}.`, 'warn');
      });
    });
  }

  RW.shell = {
    render(activeScreen) {
      const meta = RW.SCREEN_META[activeScreen] || RW.SCREEN_META.c01;
      renderTopBar(meta.module);
      renderSidebar(activeScreen, meta.module);
      renderReviewBar(activeScreen);
    },
    updateDirtyIndicator() {
      const cur = RW.router.current();
      const meta = RW.SCREEN_META[cur.screen] || RW.SCREEN_META.c01;
      renderTopBar(meta.module);
    },
    closeMobileSidebar() {
      const sb = document.getElementById('module-sidebar');
      const scrim = document.getElementById('sidebar-scrim');
      if (sb) sb.classList.remove('is-open');
      if (scrim) scrim.hidden = true;
    },
    bestStageForJob,
    renderJobContextBar,
    wireJobContextBar
  };
})(window);
