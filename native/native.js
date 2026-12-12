/* Second Half: iPhone app (Capacitor) hooks.
   Added to www/index.html only, by `python3 build.py --native`.
   Does nothing in a normal browser, GitHub Pages or the Claude artifact.
   The app talks to this file through plain window events (sh:timer, sh:awake, sh:haptic). */
(function () {
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;
  function noop() {}
  function plug(n) { try { return (C.Plugins && C.Plugins[n]) || C.registerPlugin(n); } catch (e) { return null; } }
  var LN = plug('LocalNotifications'), PREF = plug('Preferences'), HAP = plug('Haptics'), SB = plug('StatusBar'),
    SHR = plug('Share'), FS = plug('Filesystem'), AWAKE = plug('KeepAwake');
  var DATA_KEY = 'second-half-v1';

  // The installed app counts as "on the Home Screen": skips that onboarding step.
  try { Object.defineProperty(navigator, 'standalone', { get: function () { return true; }, configurable: true }); } catch (e) {}

  /* ---- Storage: localStorage stays the fast copy; every write is mirrored to Preferences
     (iOS UserDefaults, on the device only), so the plan survives iOS clearing web storage. ---- */
  var ls = null;
  try { ls = window.localStorage; } catch (e) {}
  var store = { ready: false, restored: false };
  if (ls && PREF) {
    var S0 = Storage.prototype, set0 = S0.setItem, rm0 = S0.removeItem, clr0 = S0.clear;
    var pend = {}, timer = 0, bootEmpty = ls.getItem(DATA_KEY) === null;
    var flush = function () {
      clearTimeout(timer); timer = 0;
      if (!store.ready) return;
      var q = pend; pend = {};
      Object.keys(q).forEach(function (k) {
        (q[k] === null ? PREF.remove({ key: k }) : PREF.set({ key: k, value: q[k] })).catch(noop);
      });
    };
    var queue = function (k, v) { pend[k] = v; if (!timer) timer = setTimeout(flush, 300); };
    S0.setItem = function (k, v) { set0.call(this, k, v); if (this === ls) queue(String(k), String(v)); };
    S0.removeItem = function (k) { rm0.call(this, k); if (this === ls) queue(String(k), null); };
    S0.clear = function () { clr0.call(this); if (this === ls) { pend = {}; PREF.clear().catch(noop); } };
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
    store.done = PREF.keys().then(function (r) {
      var keys = (r && r.keys) || [];
      // Web storage was wiped but the backup has a plan: put everything back, then reload once.
      if (bootEmpty && keys.indexOf(DATA_KEY) >= 0) {
        return Promise.all(keys.map(function (k) {
          return PREF.get({ key: k }).then(function (g) { if (g && g.value != null) set0.call(ls, k, g.value); });
        })).then(function () {
          pend = {}; // drop anything the fresh start wrote meanwhile
          store.restored = true;
          var once = false;
          try { once = sessionStorage.getItem('sh-restored') === '1'; sessionStorage.setItem('sh-restored', '1'); } catch (e) {}
          if (!once) location.reload();
        });
      }
      // Otherwise local data wins: copy all of it to the backup.
      for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (!(k in pend)) pend[k] = ls.getItem(k); }
    }).catch(noop).then(function () { store.ready = true; flush(); });
  }

  /* ---- Local notifications ---- */
  function permission() {
    if (!LN) return Promise.resolve('unavailable');
    return LN.checkPermissions().then(function (r) { return r.display; }, function () { return 'unavailable'; });
  }
  function askPermission() {
    if (!LN) return Promise.resolve('unavailable');
    return permission().then(function (p) {
      if (p === 'granted' || p === 'denied' || p === 'unavailable') return p;
      return LN.requestPermissions().then(function (r) { return r.display; });
    });
  }
  function testNotification() {
    return askPermission().then(function (p) {
      if (p !== 'granted') return p;
      return LN.schedule({ notifications: [{
        id: 9001, title: 'Second Half',
        body: 'Test notification. Reminders are working on this iPhone.',
        schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, foreground: true, extra: { kind: 'test' }
      }] }).then(function () { return 'scheduled'; });
    });
  }

  // Timers: the app sends every upcoming end time. Alerts fire on time with the screen locked;
  // while the app is open they stay silent, because the app plays its own chime.
  var TIMER_IDS = { g: 100, w: 200 }, timerHeld = { g: [], w: [] };
  window.addEventListener('sh:timer', function (e) {
    var d = e.detail || {}, base = TIMER_IDS[d.id];
    if (base == null || !LN) return;
    var old = timerHeld[d.id]; timerHeld[d.id] = [];
    var gone = old.length ? LN.cancel({ notifications: old.map(function (id) { return { id: id }; }) }).catch(noop) : Promise.resolve();
    var now = Date.now();
    var list = (d.at || []).filter(function (x) { return x && x.at > now + 500; }).slice(0, 60).map(function (x, i) {
      return { id: base + i, title: d.title || 'Second Half', body: x.body, foreground: false,
        schedule: { at: new Date(x.at), allowWhileIdle: true }, extra: { kind: 'timer' } };
    });
    if (!list.length) return;
    timerHeld[d.id] = list.map(function (n) { return n.id; });
    gone.then(askPermission).then(function (p) { if (p === 'granted') return LN.schedule({ notifications: list }); }).catch(noop);
  });

  /* ---- Keep the screen on during a workout or a fitness test ---- */
  var awakeOn = {};
  window.addEventListener('sh:awake', function (e) {
    var d = e.detail || {};
    if (!AWAKE) return;
    var was = Object.keys(awakeOn).length > 0;
    if (d.on) awakeOn[d.id || 'x'] = 1; else delete awakeOn[d.id || 'x'];
    var is = Object.keys(awakeOn).length > 0;
    if (is && !was) AWAKE.keepAwake().catch(noop);
    if (!is && was) AWAKE.allowSleep().catch(noop);
  });

  /* ---- Haptics: interval changes, logging an exercise or set, personal bests ---- */
  window.addEventListener('sh:haptic', function (e) {
    var k = (e.detail || {}).k;
    if (!HAP) return;
    if (k === 'turn') HAP.impact({ style: 'HEAVY' }).catch(noop);
    else if (k === 'log') HAP.impact({ style: 'LIGHT' }).catch(noop);
    else if (k === 'win') HAP.notification({ type: 'SUCCESS' }).catch(noop);
  });

  /* ---- Status bar follows light and dark mode ---- */
  var dark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function bar() { if (SB) SB.setStyle({ style: dark && dark.matches ? 'DARK' : 'LIGHT' }).catch(noop); }
  bar();
  if (dark && dark.addEventListener) dark.addEventListener('change', bar);

  /* ---- Share sheet: the app's share and backup buttons use the native iOS share sheet ---- */
  if (SHR) {
    var b64 = function (f) {
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { res(String(r.result).split(',')[1] || ''); };
        r.onerror = function () { rej(r.error); };
        r.readAsDataURL(f);
      });
    };
    var nshare = function (d) {
      d = d || {};
      var files = (d.files && FS) ? Array.prototype.slice.call(d.files) : [];
      return Promise.all(files.map(function (f, i) {
        return b64(f).then(function (data) {
          var name = String(f.name || ('file-' + i)).replace(/[^\w.\- ]+/g, '_');
          return FS.writeFile({ path: 'share/' + name, data: data, directory: 'CACHE', recursive: true }).then(function (r) { return r.uri; });
        });
      })).then(function (uris) {
        var o = {};
        if (d.title) o.title = d.title;
        if (d.text) o.text = d.text;
        if (d.url) o.url = d.url;
        if (uris.length) o.files = uris;
        return SHR.share(o);
      }).then(function () {}, function (err) {
        var x = new Error(String(err && err.message || err));
        if (/cancel/i.test(x.message)) x.name = 'AbortError';
        throw x;
      });
    };
    try {
      Object.defineProperty(navigator, 'share', { value: nshare, configurable: true, writable: true });
      Object.defineProperty(navigator, 'canShare', { value: function (d) { return !!d && (!d.files || !!FS); }, configurable: true, writable: true });
    } catch (e) {}
  }

  /* ---- Dynamic Type: scale text with the iPhone's text size setting ---- */
  function dynType() {
    if (!document.body) return;
    var s = document.createElement('span');
    s.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden';
    if (!s.style.font) return; // not WebKit on iOS
    s.textContent = 'x';
    document.body.appendChild(s);
    var px = parseFloat(getComputedStyle(s).fontSize) || 17;
    s.remove();
    var pct = Math.round(Math.max(0.85, Math.min(1.4, px / 17)) * 100) + '%';
    var h = document.documentElement.style;
    h.webkitTextSizeAdjust = pct; h.textSizeAdjust = pct;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) dynType(); });

  /* ---- Menu: hide "Save to Home Screen" (already an app) and add a test notification row ---- */
  function say(m) {
    var t = document.getElementById('toast'); if (!t) return;
    t.textContent = m; t.classList.add('on');
    clearTimeout(say.t); say.t = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }
  function patchMenu() {
    var sb = document.querySelector('#panel .msheet');
    if (!sb || sb.querySelector('[data-nact]')) return;
    var hs = sb.querySelector('[data-act="mhome"]');
    if (hs && hs.parentNode) hs.parentNode.remove();
    var list = sb.querySelectorAll('.mlist')[1] || sb.querySelector('.mlist');
    if (!list) return;
    var li = document.createElement('li');
    li.innerHTML = '<button type="button" data-nact="ntest"><span>Test notification</span><small>Arrives in about 5 seconds</small></button>';
    list.appendChild(li);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-nact="ntest"]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    testNotification().then(function (r) {
      if (r === 'scheduled') say('Test notification set. It arrives in about 5 seconds.');
      else if (r === 'denied') say('Notifications are off. Turn them on in iPhone Settings, Second Half.');
      else say('Notifications are not available here.');
    }, function () { say('Could not set a test notification.'); });
  }, true);
  function start() {
    dynType();
    var panel = document.getElementById('panel');
    if (panel) new MutationObserver(patchMenu).observe(panel, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.SecondHalfNative = { platform: C.getPlatform(), permission: permission, askPermission: askPermission,
    testNotification: testNotification, store: store };
})();
