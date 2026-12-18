// Register separately from the game so the browser can offer installation during loading.
const install = document.getElementById('install-game');
const help = document.getElementById('install-help');
const standalone = window.matchMedia('(display-mode: standalone)');
let pending;
let installed = false;

function update() {
  install.hidden = installed || standalone.matches || navigator.standalone === true;
}
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  pending = event;
  update();
});
window.addEventListener('appinstalled',()=>{
  installed = true;
  pending = null;
  update();
});
standalone.addEventListener('change',update);
update();

install.addEventListener('click',async ()=>{
  if (pending) {
    const prompt = pending;
    pending = null;
    install.disabled = true;
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === 'accepted') {
        installed = true;
        update();
      }
      return;
    } catch {
      // A stale prompt can fail. The browser menu still works.
    } finally {
      install.disabled = false;
    }
  }
  const apple = /iPhone|iPod|iPad/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  document.getElementById('install-steps').textContent = apple
    ? 'Tap Share in Chrome, then Add to Home Screen. If you see Open as Web App, leave it on. Tap Add.'
    : /Android/.test(navigator.userAgent)
      ? 'Open Chrome’s three-dot menu, tap Add to Home screen, then Install.'
      : 'Open Chrome’s three-dot menu, choose Cast, save, and share, then Install page as app.';
  help.showModal();
});
