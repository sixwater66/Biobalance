const exhibitionSession = (() => {
  const key = 'biobalance-experience-v1';
  const query = new URLSearchParams(location.search);
  let mode = query.get('mode') === 'kiosk' ? 'kiosk' : 'personal';
  const seconds = (name, fallback) => {
    const value = Number(query.get(name));
    return Number.isInteger(value) && value >= 1 && value <= 86400 ? value * 1000 : fallback;
  };
  const idleMs = seconds('idle', 300000);
  const graceMs = seconds('grace', 30000);
  let current = null;
  let releaseLock;
  let activity;
  let timer;
  let busy = 0;
  let warning;
  let onExpire;
  let fallbackChannel;

  const pad = value => String(value).padStart(2, '0');
  function identity(sessionId, date, offset = -date.getTimezoneOffset()) {
    const local = new Date(+date + offset * 60000);
    const day = [local.getUTCFullYear(), pad(local.getUTCMonth() + 1), pad(local.getUTCDate())].join('-');
    return {
      day, dateTime: day + ' ' + pad(local.getUTCHours()) + ':' + pad(local.getUTCMinutes()),
      displayId: 'BB-' + day.replaceAll('-', '') + '-' + sessionId.slice(0, 8).toUpperCase()
    };
  }

  function claim(id) {
    if (!navigator.locks) {
      if (!globalThis.BroadcastChannel) return Promise.resolve(false);
      return new Promise(resolve => {
        const channel = new BroadcastChannel(key + ':' + id);
        let contested = false;
        const nonce = crypto.getRandomValues(new Uint32Array(2)).join('-');
        channel.onmessage = ({data}) => {
          if (data === 'owned' || (data?.claim && data.claim < nonce)) contested = true;
          if (data?.claim && data.claim > nonce) channel.postMessage({ claim: nonce });
        };
        channel.postMessage({ claim: nonce });
        setTimeout(() => {
          if (contested) { channel.close(); resolve(false); return; }
          channel.onmessage = ({data}) => { if (data?.claim) channel.postMessage('owned'); };
          fallbackChannel = channel;
          resolve(true);
        }, 100);
      });
    }
    return new Promise(resolve => {
      navigator.locks.request(key + ':' + id, { ifAvailable: true }, lock => {
        if (!lock) return resolve(false);
        return new Promise(release => { releaseLock = release; resolve(true); });
      }).catch(() => resolve(false));
    });
  }

  function write() {
    try { sessionStorage.setItem(key, JSON.stringify(current)); } catch {}
  }

  async function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (!query.has('mode') && saved?.mode === 'kiosk') mode = 'kiosk';
      sessionStorage.removeItem('biobalance-ecology-v1');
      localStorage.removeItem('biobalance-demo-v1');
      const valid = saved && /^[\da-f-]{36}$/.test(saved.sessionId) && saved.mode === mode &&
        ['active','completed'].includes(saved.status);
      if (!valid || (mode === 'kiosk' && Date.now() - saved.lastActivity >= idleMs + graceMs) || !(await claim(saved.sessionId))) {
        sessionStorage.removeItem(key);
        return;
      }
      current = saved;
      activity = saved.lastActivity;
      schedule();
    } catch {}
  }

  function start() {
    if (current) return;
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = bytes[6] & 15 | 64;
    bytes[8] = bytes[8] & 63 | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    const sessionId = hex.replace(/^(........)(....)(....)(....)/, '$1-$2-$3-$4-');
    const now = new Date();
    current = {
      sessionId, displayId: identity(sessionId, now).displayId, startedAt: now.toISOString(),
      offset: -now.getTimezoneOffset(), updatedAt: now.toISOString(), mode, status: 'active',
      answers: {}, surveyProgress: null, ecologyProfile: null, managementState: null, completedAt: null
    };
    claim(sessionId);
    activity = Date.now();
    update({});
    schedule();
  }

  function update(patch) {
    if (!current) return;
    Object.assign(current, patch, { updatedAt: new Date().toISOString(), lastActivity: activity });
    write();
  }

  function finish() {
    if (current && !current.completedAt) update({ status: 'completed', completedAt: new Date().toISOString() });
  }

  function clear() {
    clearTimeout(timer);
    if (warning?.open) warning.close();
    current = null;
    try { sessionStorage.removeItem(key); } catch {}
    releaseLock?.();
    releaseLock = undefined;
    fallbackChannel?.close();
    fallbackChannel = undefined;
  }

  function activityNow(event) {
    if (!current || mode !== 'kiosk' || busy) return;
    if (warning?.open && event?.type === 'pointermove') return;
    if (warning?.open && event?.type !== 'click' && event?.type !== 'cancel' &&
        warning.contains(event?.target instanceof Node ? event.target : null)) return;
    activity = Date.now();
    if (warning?.open) warning.close();
    if (activity - current.lastActivity >= 1000) {
      current.lastActivity = activity;
      write();
    }
    schedule();
  }

  function tick() {
    if (!current || busy) return;
    const remaining = idleMs + graceMs - (Date.now() - activity);
    if (remaining <= 0) { onExpire?.(); return; }
    if (!warning) {
      warning = document.createElement('dialog');
      warning.setAttribute('aria-labelledby', 'idle-title');
      warning.innerHTML = '<h2 id="idle-title">继续本次体验？</h2><p role="status"></p><button type="button" class="primary">继续体验</button>';
      warning.addEventListener('cancel', activityNow);
      warning.querySelector('button').addEventListener('click', activityNow);
      document.body.append(warning);
    }
    if (!warning.open) warning.showModal();
    warning.querySelector('p').textContent = Math.ceil(remaining / 1000) + ' 秒后将结束并清除本次体验。';
    timer = setTimeout(tick, Math.min(1000, remaining));
  }

  function schedule() {
    clearTimeout(timer);
    if (current && mode === 'kiosk' && !busy) timer = setTimeout(tick, Math.max(0, idleMs - (Date.now() - activity)));
  }

  function protect() {
    busy++;
    clearTimeout(timer);
    return () => { busy--; activityNow(); };
  }

  function bind(expire) {
    onExpire = expire;
    if (mode !== 'kiosk') return;
    for (const event of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'input']) {
      window.addEventListener(event, activityNow, { passive: true });
    }
    let releasePrint;
    window.addEventListener('beforeprint', () => { releasePrint ??= protect(); });
    window.addEventListener('afterprint', () => {
      releasePrint?.();
      releasePrint = undefined;
    });
    window.addEventListener('pagehide', () => {
      if (!current) return;
      current.lastActivity = activity;
      write();
    });
  }

  return { restore, start, update, finish, clear, bind, protect, identity, get busy() { return busy > 0; }, get current() { return current; } };
})();
