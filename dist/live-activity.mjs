// Serialize bridge calls so a slow start or end can't race the next run.
// A null snapshot means camp or defeat. Only request a new activity in foreground.
export function activitySync(plugin, snapshot, visible, report = console.error) {
  let active = null, busy = false, dirty = false, urgent = false, restart = false;
  let sent = '', phase, floor, nextUpdate = 0, retryAt = 0, timer;
  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(() => { timer = undefined; void sync(); }, delay);
  }
  async function sync(force = false, reset = false) {
    if (!plugin) return;
    urgent ||= force;
    restart ||= reset;
    if (busy) { dirty = true; return; }
    const state = snapshot();
    const signature = JSON.stringify(state);
    const now = Date.now();
    if (!urgent && !restart) {
      if (signature === sent) return;
      const wait = state && state.phase === phase && state.floor === floor ? nextUpdate : 0;
      const due = Math.max(wait, state ? retryAt : 0);
      if (now < due) {
        if (!timer) schedule(due - now);
        return;
      }
    }
    clearTimeout(timer);
    timer = undefined;
    const resetting = restart;
    urgent = restart = dirty = false;
    busy = true;
    try {
      if (!state || resetting) {
        if (active !== false || resetting) await plugin.end({text:'Run ended'});
        active = false;
        sent = 'null';
        if (!state) return;
      }
      if (active) {
        const result = await plugin.update(state);
        active = result?.updated === true;
      }
      if (!active) {
        sent = '';
        if (!visible() || dirty && !snapshot()) return;
        // Native start also reattaches to an existing activity after a WebView reload.
        const result = await plugin.start(state);
        active = result?.started === true;
        if (!active) {
          retryAt = Date.now() + 30000;
          if (resetting) report('Enable Live Activities in iPhone Settings.');
          return;
        }
      }
      if (resetting) report('Live Activity restarted.');
      sent = signature;
      phase = state.phase;
      floor = state.floor;
      nextUpdate = Date.now() + 5000;
      retryAt = 0;
    } catch (error) {
      sent = '';
      retryAt = Date.now() + 5000;
      if (visible()) schedule(5000);
      console.error('Live Activity sync failed:', error);
      if (resetting) report('Live Activity restart failed. Check iPhone Settings.');
    } finally {
      busy = false;
      if (dirty) void sync();
    }
  }
  return sync;
}
