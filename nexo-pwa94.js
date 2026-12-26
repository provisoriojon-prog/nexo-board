/* Safari and the installed app share one compact mobile layout. Only the
   installed shell reserves extra space below the system status bar. */
(() => {
  'use strict';
  if (window.NexoMobileShell94 || window.top !== window.self) return;
  const root = document.documentElement;
  const installed = matchMedia('(display-mode: standalone)');
  const mobile = window.NexoBrand92?.mobile ?? (
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
  const themes = [...document.querySelectorAll('meta[name="theme-color"]')];
  const originalThemes = themes.map(meta => meta.content);
  function update() {
    const active = !!mobile && (installed.matches || navigator.standalone === true);
    const changed = root.classList.contains('nexo-pwa94') !== active ||
      root.classList.contains('nexo-mobile94') !== !!mobile;
    root.classList.toggle('nexo-mobile94', !!mobile);
    root.classList.toggle('nexo-pwa94', active);
    // Match the opaque status-area background instead of tinting it dark blue.
    themes.forEach((meta, i) => { meta.content = active ? '#edf2f6' : originalThemes[i]; });
    if (changed) window.dispatchEvent(new CustomEvent('nexo:pwa-mode', {detail:{active, mobile:!!mobile}}));
  }
  window.NexoMobileShell94 = Object.freeze({state:()=>({
    mobile:!!mobile,
    installed:root.classList.contains('nexo-pwa94')
  })});
  if (installed.addEventListener) installed.addEventListener('change', update);
  else installed.addListener(update);
  window.addEventListener('pageshow', update);
  update();
})();
