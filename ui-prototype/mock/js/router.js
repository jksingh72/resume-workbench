(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});

  let currentHash = '#/c01';
  let revertingHash = false;
  let historyStack = [];
  let historyIdx = -1;
  let steppingHistory = false;

  function parseHash(hash) {
    const cleaned = (hash || '#/c01').replace(/^#\/?/, '');
    const [rawScreen, rawQuery] = cleaned.split('?');
    let screen = (rawScreen || 'c01').toLowerCase();
    const params = {};
    if (rawQuery) {
      new URLSearchParams(rawQuery).forEach((v, k) => { params[k] = v; });
    }
    // Redirect legacy D02-D07 and C02-C13 routes cleanly into the unified pipelines
    if (['d02', 'd03', 'd04', 'd05', 'd06', 'd07'].includes(screen)) {
      if (screen === 'd03') params.jump = params.jump || 'sec-compile';
      else if (screen === 'd04' || screen === 'd05') params.jump = params.jump || 'sec-master';
      screen = 'd01';
    } else if (['c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11', 'c12', 'c13'].includes(screen)) {
      if (screen === 'c03' || screen === 'c04') params.jump = params.jump || 'sec-fitment';
      else if (['c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11', 'c12'].includes(screen)) {
        params.jump = params.jump || 'sec-build';
        if (screen === 'c09' || screen === 'c10') params.tab = params.tab || 'versions';
        else if (screen === 'c11') params.tab = params.tab || 'final';
      } else if (screen === 'c13') params.jump = params.jump || 'sec-tracking';
      screen = 'c01';
    }
    return { screen: RW.SCREEN_META[screen] ? screen : 'c01', params };
  }

  function buildHash(screen, params) {
    const entries = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
    if (!entries.length) return `#/${screen}`;
    return `#/${screen}?${new URLSearchParams(entries).toString()}`;
  }

  function renderCurrent() {
    const parsed = parseHash(global.location.hash || '#/c01');
    const meta = RW.SCREEN_META[parsed.screen];
    const st = RW.store.get();

    // If user tries to navigate to hidden optional screen, re-enable optional visibility or inform
    if (meta.status === 'P-opt' && !st.ui.showOptionalScreens) {
      st.ui.showOptionalScreens = true;
    }

    // Track last visited screen per module (01-SHARED-LAYOUT-AND-NAVIGATION.md)
    st.ui.lastRouteByModule[meta.module] = parsed.screen;
    if (parsed.params.job && RW.store.getJob(parsed.params.job)) {
      st.ui.activeJobId = parsed.params.job;
      st.ui.selectedIds.c01 = parsed.params.job;
    }
    RW.store.save();

    currentHash = global.location.hash || `#/${parsed.screen}`;
    if (steppingHistory) {
      steppingHistory = false;
    } else if (historyIdx < 0 || historyStack[historyIdx] !== currentHash) {
      historyStack = historyStack.slice(0, historyIdx + 1);
      historyStack.push(currentHash);
      historyIdx = historyStack.length - 1;
    }
    RW.shell.render(parsed.screen, parsed.params);

    const main = document.getElementById('main-content');
    main.classList.remove('is-wide');

    const renderer = RW.screens && RW.screens[parsed.screen];
    if (renderer) {
      renderer(main, parsed.params);
    } else {
      main.innerHTML = `<div class="empty-state"><h3>Screen ${RW.ui.esc(parsed.screen.toUpperCase())}</h3><p>Renderer not registered.</p></div>`;
    }

    // Close mobile sidebar after navigation
    RW.shell.closeMobileSidebar();
    if (!parsed.params.jump) {
      main.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (RW.bridge && typeof RW.bridge.notifyNavState === 'function') {
      RW.bridge.notifyNavState();
    }
  }

  function go(screen, params) {
    const targetHash = buildHash(screen, params);
    if (targetHash === currentHash) {
      renderCurrent();
      return;
    }
    if (RW.store.isDirty()) {
      RW.ui.unsavedGuardDialog({
        onSave() {
          const saved = RW.store.trySaveDirty();
          if (saved !== false) {
            RW.store.setDirty(false);
            global.location.hash = targetHash;
          }
        },
        onDiscard() {
          RW.store.setDirty(false);
          global.location.hash = targetHash;
        },
        onStay() {
          // Stay on current screen
        }
      });
      return;
    }
    global.location.hash = targetHash;
  }

  function handleHashChange() {
    if (revertingHash) {
      revertingHash = false;
      return;
    }
    const targetHash = global.location.hash || '#/c01';
    if (RW.store.isDirty() && targetHash !== currentHash) {
      // Revert temporarily until user chooses
      revertingHash = true;
      global.location.hash = currentHash;
      RW.ui.unsavedGuardDialog({
        onSave() {
          const saved = RW.store.trySaveDirty();
          if (saved !== false) {
            RW.store.setDirty(false);
            global.location.hash = targetHash;
          }
        },
        onDiscard() {
          RW.store.setDirty(false);
          global.location.hash = targetHash;
        },
        onStay() {}
      });
      return;
    }
    renderCurrent();
  }

  function canGoBack() {
    return historyIdx > 0;
  }

  function canGoForward() {
    return historyIdx >= 0 && historyIdx < historyStack.length - 1;
  }

  function back() {
    if (!canGoBack()) return false;
    steppingHistory = true;
    historyIdx -= 1;
    global.location.hash = historyStack[historyIdx];
    return true;
  }

  function forward() {
    if (!canGoForward()) return false;
    steppingHistory = true;
    historyIdx += 1;
    global.location.hash = historyStack[historyIdx];
    return true;
  }

  RW.router = {
    parseHash,
    buildHash,
    go,
    back,
    forward,
    canGoBack,
    canGoForward,
    refresh: renderCurrent,
    current() {
      return parseHash(global.location.hash || '#/c01');
    },
    start() {
      global.addEventListener('hashchange', handleHashChange);
      if (!global.location.hash) {
        global.location.hash = '#/c01';
      } else {
        renderCurrent();
      }
    }
  };
})(window);
