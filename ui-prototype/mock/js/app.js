(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});

  const isEmbedded = new URLSearchParams(global.location.search).get('embedded') === '1';
  RW.isEmbedded = isEmbedded;

  function postToParent(payload) {
    if (global.parent && global.parent !== global) {
      try {
        global.parent.postMessage(payload, '*');
      } catch (_) {}
    }
  }

  function notifyNavState() {
    if (!RW.router) return;
    const cur = RW.router.current();
    const meta = (RW.SCREEN_META && RW.SCREEN_META[cur.screen]) || { title: 'Resume Workbench' };
    const hash = global.location.hash || `#/${cur.screen}`;
    postToParent({
      type: 'resume-ui:nav-state',
      route: cur.screen,
      hash,
      title: `${meta.title} — Resume Workbench`,
      url: `resume-ui://app/${hash}`,
      canGoBack: Boolean(RW.router.canGoBack && RW.router.canGoBack()),
      canGoForward: Boolean(RW.router.canGoForward && RW.router.canGoForward()),
    });
  }

  RW.bridge = {
    notifyNavState,
  };

  function initParentBridge() {
    if (global.parent === global) return;

    global.addEventListener('message', (event) => {
      const data = event && event.data;
      if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;
      if (!data.type.startsWith('resume-ui:')) return;

      switch (data.type) {
        case 'resume-ui:back':
          if (RW.router && RW.router.back) RW.router.back();
          break;
        case 'resume-ui:forward':
          if (RW.router && RW.router.forward) RW.router.forward();
          break;
        case 'resume-ui:home':
          if (RW.router && RW.router.go) RW.router.go('c01');
          break;
        case 'resume-ui:reload':
          global.location.reload();
          break;
        case 'resume-ui:set-zoom': {
          const factor = Number(data.zoomFactor);
          if (Number.isFinite(factor) && factor >= 0.5 && factor <= 2.5) {
            document.documentElement.style.zoom = String(factor);
          }
          break;
        }
        case 'resume-ui:get-nav-state':
          notifyNavState();
          break;
        case 'resume-ui:get-selection': {
          const text = (global.getSelection ? global.getSelection().toString() : '').trim();
          postToParent({
            type: 'resume-ui:selection',
            requestId: data.requestId,
            text,
          });
          break;
        }
        default:
          break;
      }
    });

    // Forward Ctrl/Cmd+Shift+A from inside the embedded UI to the host desktop Ask AI flow
    global.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const text = (global.getSelection ? global.getSelection().toString() : '').trim();
        postToParent({
          type: 'resume-ui:ask-ai',
          text,
        });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (isEmbedded) {
      document.body.classList.add('is-embedded');
    }

    RW.store.init();
    RW.ui.initAccessibleValidation();

    const scrim = document.getElementById('sidebar-scrim');
    if (scrim) {
      scrim.addEventListener('click', () => RW.shell.closeMobileSidebar());
    }

    initParentBridge();
    RW.router.start();
  });
})(window);
