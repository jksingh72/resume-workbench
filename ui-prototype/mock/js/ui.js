(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function announce(msg) {
    const el = document.getElementById('sr-announcer');
    if (!el) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 50);
  }

  function toast(message, tone) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    while (root.children.length >= 2) {
      root.firstElementChild.remove();
    }
    const div = document.createElement('div');
    div.className = `toast ${tone ? 'is-' + tone : ''}`;
    div.innerHTML = `<span>${esc(message)}</span><button type="button" class="btn btn-sm" style="background:transparent;color:#cbd5e1;border-color:#334155" aria-label="Dismiss notification">×</button>`;
    const closeBtn = div.querySelector('button');
    const remove = () => div.remove();
    closeBtn.addEventListener('click', remove);
    root.appendChild(div);
    announce(message);
    setTimeout(remove, 4200);
  }

  function statusBadge(label) {
    const key = String(label || '').toLowerCase();
    let cls = 'badge';
    let symbol = '●';
    if (['active', 'published', 'completed', 'supported', 'finalized', 'final', 'resolved', 'applied', 'offer'].some((k) => key.includes(k))) {
      cls = 'badge badge-success';
      symbol = '✓';
    } else if (['draft', 'partial', 'advisory', 'on hold', 'pending', 'outdated', 'running', 'deferred', 'interview', 'refinement'].some((k) => key.includes(k))) {
      cls = 'badge badge-warn';
      symbol = '▲';
    } else if (['failed', 'blocking', 'unsupported', 'rejected', 'error', 'cancelled', 'conflict'].some((k) => key.includes(k))) {
      cls = 'badge badge-danger';
      symbol = '✕';
    } else if (['default', 'ready', 'analysis', 'fitment', 'latest', 'demo', 'illustrative'].some((k) => key.includes(k))) {
      cls = 'badge badge-info';
      symbol = '◆';
    } else if (['inactive', 'not assessed', 'not applied', 'closed', 'archived'].some((k) => key.includes(k))) {
      cls = 'badge';
      symbol = '○';
    }
    return `<span class="${cls}"><span aria-hidden="true">${symbol}</span> ${esc(label)}</span>`;
  }

  function erpBadge(screenKey) {
    const st = RW.store.get();
    if (!st.ui.showERPBages) return '';
    const meta = RW.SCREEN_META[screenKey];
    if (!meta) return '';
    const isProposed = meta.status.startsWith('P');
    return `<span class="erp-badge ${isProposed ? 'is-proposed' : ''}" title="Specification status: ${esc(meta.badge)}">${esc(meta.id)} · ${esc(meta.badge)}</span>`;
  }

  // Native <dialog> modal manager following Modern Web Guidance
  let activeDialogCleanup = null;

  function openDialog({ title, bodyHtml, footerHtml, onMount, onClose, allowBackdropDismiss }) {
    const dialog = document.getElementById('app-dialog');
    if (!dialog) return;
    if (dialog.open) dialog.close();
    if (activeDialogCleanup) { activeDialogCleanup(); activeDialogCleanup = null; }

    dialog.innerHTML = `
      <div class="dialog-header">
        <h1 id="app-dialog-title" class="dialog-title">${esc(title)}</h1>
        <button type="button" class="btn btn-subtle btn-sm" data-dialog-close aria-label="Close dialog">✕</button>
      </div>
      <div class="dialog-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="dialog-footer">${footerHtml}</div>` : ''}
    `;

    const closeBtn = dialog.querySelector('[data-dialog-close]');
    if (closeBtn) closeBtn.addEventListener('click', () => dialog.close('cancel'));

    const handleClose = () => {
      const rv = dialog.returnValue;
      dialog.returnValue = '';
      if (onClose) onClose(rv);
    };
    dialog.addEventListener('close', handleClose, { once: true });

    let pointerDownOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e) => { pointerDownOutside = isOutside(e); };
    const onUp = (e) => {
      if (allowBackdropDismiss && pointerDownOutside && isOutside(e)) {
        dialog.close('cancel');
      }
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);

    activeDialogCleanup = () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };

    dialog.showModal();
    if (onMount) onMount(dialog);
  }

  function closeDialog(returnValue) {
    const dialog = document.getElementById('app-dialog');
    if (dialog && dialog.open) dialog.close(returnValue || '');
  }

  function confirmDialog({ title, message, confirmLabel, cancelLabel, tone, onConfirm }) {
    openDialog({
      title,
      bodyHtml: `<p style="margin:0">${message}</p>`,
      footerHtml: `
        <button type="button" class="btn" data-act="cancel" autofocus>${esc(cancelLabel || 'Cancel')}</button>
        <button type="button" class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}" data-act="confirm">${esc(confirmLabel || 'Confirm')}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('[data-act="cancel"]').addEventListener('click', () => closeDialog('cancel'));
        dialog.querySelector('[data-act="confirm"]').addEventListener('click', () => {
          closeDialog('confirm');
          if (onConfirm) onConfirm();
        });
      }
    });
  }

  function unsavedGuardDialog({ onSave, onDiscard, onStay }) {
    openDialog({
      title: 'Unsaved Changes',
      bodyHtml: `<p style="margin:0">You have unsaved edits on this screen. Choose whether to save your work, discard your edits, or stay on this screen.</p>`,
      footerHtml: `
        <button type="button" class="btn" data-act="stay" autofocus>Stay</button>
        <button type="button" class="btn btn-danger" data-act="discard">Discard Changes</button>
        <button type="button" class="btn btn-primary" data-act="save">Save &amp; Continue</button>
      `,
      onMount(dialog) {
        dialog.querySelector('[data-act="stay"]').addEventListener('click', () => {
          closeDialog('stay');
          if (onStay) onStay();
        });
        dialog.querySelector('[data-act="discard"]').addEventListener('click', () => {
          closeDialog('discard');
          if (onDiscard) onDiscard();
        });
        dialog.querySelector('[data-act="save"]').addEventListener('click', () => {
          closeDialog('save');
          if (onSave) onSave();
        });
      }
    });
  }

  // Accessible tabs with ArrowLeft/ArrowRight/Home/End keyboard support
  function wireTabs(container, onChange) {
    if (!container) return;
    const tablists = container.querySelectorAll('[role="tablist"]');
    tablists.forEach((list) => {
      const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
      const selectTab = (tab, moveFocus) => {
        const groupName = list.dataset.tabGroup;
        tabs.forEach((t) => {
          const active = t === tab;
          t.setAttribute('aria-selected', active ? 'true' : 'false');
          t.tabIndex = active ? 0 : -1;
          const panel = container.querySelector(`[data-panel-for="${t.id}"]`);
          if (panel) {
            if (active) {
              panel.removeAttribute('hidden');
            } else {
              panel.setAttribute('hidden', '');
            }
          }
        });
        if (moveFocus) tab.focus();
        if (onChange) onChange(tab.dataset.tabKey || tab.id, groupName);
      };

      tabs.forEach((tab, idx) => {
        tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
        tab.addEventListener('click', () => selectTab(tab, false));
        tab.addEventListener('keydown', (e) => {
          let next = null;
          if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
          else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
          else if (e.key === 'Home') next = tabs[0];
          else if (e.key === 'End') next = tabs[tabs.length - 1];
          if (next) {
            e.preventDefault();
            selectTab(next, true);
          }
        });
      });
    });
  }

  // Synchronized :user-invalid + aria-invalid helper
  function initAccessibleValidation() {
    const sync = (el) => {
      if (!el || !el.matches || !el.matches('input, select, textarea')) return;
      let isInvalid = false;
      try {
        isInvalid = el.matches(':user-invalid');
      } catch (_) {
        isInvalid = !el.validity.valid;
      }
      el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
      const errId = el.dataset.error;
      if (errId) {
        const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errId);
        if (isInvalid) ids.push(errId);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
      }
    };
    document.addEventListener('blur', (e) => sync(e.target), true);
    document.addEventListener('input', (e) => { if (e.target.hasAttribute && e.target.hasAttribute('aria-invalid')) sync(e.target); });
    document.addEventListener('change', (e) => sync(e.target), true);
  }

  function renderResumePaper(candidate, sections, opts) {
    const o = opts || {};
    const zoom = o.zoom || 100;
    const scale = zoom / 100;
    const omitNotice = o.omitCertificationsNotice
      ? `<p class="small muted" style="margin-top:10px;border-top:1px dashed var(--border);padding-top:8px"><em>Note: Optional Education/Certifications omitted because sample profile contains none.</em></p>`
      : '';
    return `
      <div class="paper-sheet" style="transform:scale(${scale});">
        <div class="row-between" style="margin-bottom:6px">
          <h2>${esc(candidate.name)}</h2>
          <span class="badge badge-info">Illustrative Preview${o.templateLabel ? ' · ' + esc(o.templateLabel) : ''}</span>
        </div>
        <div class="paper-contact">${esc(candidate.headline)} · ${esc(candidate.email)} · ${esc(candidate.location)}</div>
        <div class="paper-section" data-resume-section="summary">
          <h3>Professional Summary</h3>
          <p>${esc(sections.summary || '')}</p>
        </div>
        <div class="paper-section" data-resume-section="experience">
          <h3>Experience</h3>
          <pre>${esc(sections.experience || '')}</pre>
        </div>
        <div class="paper-section" data-resume-section="skills">
          <h3>Skills</h3>
          <p>${esc(sections.skills || '')}</p>
        </div>
        ${omitNotice}
      </div>
    `;
  }

  RW.ui = {
    esc,
    announce,
    toast,
    statusBadge,
    erpBadge,
    openDialog,
    closeDialog,
    confirmDialog,
    unsavedGuardDialog,
    wireTabs,
    initAccessibleValidation,
    renderResumePaper
  };
})(window);
