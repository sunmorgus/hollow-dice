// Screen power is optional. Never hold up the game for a platform request.
export function createScreenLock(native, browser = globalThis.navigator?.wakeLock) {
  let wanted = false, pending = false, held = null;
  async function acquire() {
    if (!wanted || pending || held || !browser) return;
    pending = true;
    try {
      const lock = await browser.request('screen');
      if (!wanted) {
        lock.release().catch(()=>{});
        return;
      }
      held = lock;
      lock.addEventListener('release', () => {
        if (held === lock) held = null;
      }, {once:true});
    } catch { /* Battery saver or browser policy can deny a request. */ }
    finally { pending = false; }
  }
  return (active, retry = false) => {
    if (active === wanted && !retry) return;
    wanted = active;
    if (native) {
      try {
        Promise.resolve(native(active)).catch(()=>{ native = null; acquire(); });
        return;
      } catch { native = null; }
    }
    if (active) acquire();
    else if (held) {
      const previous = held;
      held = null;
      previous.release().catch(()=>{});
    }
  };
}
