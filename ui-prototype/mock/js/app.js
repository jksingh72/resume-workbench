(function (global) {
  'use strict';
  const RW = (global.RW = global.RW || {});

  document.addEventListener('DOMContentLoaded', () => {
    RW.store.init();
    RW.ui.initAccessibleValidation();

    const scrim = document.getElementById('sidebar-scrim');
    if (scrim) {
      scrim.addEventListener('click', () => RW.shell.closeMobileSidebar());
    }

    RW.router.start();
  });
})(window);
