/* Second Half: iPhone app (Capacitor) hooks.
   Added to www/index.html only, by `python3 build.py --native`.
   Does nothing in a normal browser, GitHub Pages or the Claude artifact.
   The app talks to this file through plain window events (sh:timer, sh:awake, sh:haptic, sh:finish, sh:summary; sh:do comes back from Siri). */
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
          if (!once) { store.reloading = true; location.reload(); }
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

  /* ---- Apple Health: each finished training session is saved as a Soccer workout.
     Start = first workout tap of the day (Start workout or a check-off); end = when the session is finished.
     Calories are an estimate made on the phone: (MET - 1) x latest body mass from Health x hours,
     MET 3.5 (2024 Adult Compendium 02054, resistance training, multiple exercises). No body mass, no calories.
     Nothing here is ever sent off the phone. ---- */
  var HK = plug('SecondHalfHealth'), HK_OFF = 'second-half-hk', HK_START = 'second-half-hk-start', HK_MET = 3.5;
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function hkOn() { try { return localStorage.getItem(HK_OFF) !== '0'; } catch (e) { return true; } }
  function hkMark() {
    try {
      var k = dayKey(new Date()), s = JSON.parse(localStorage.getItem(HK_START) || 'null');
      if (!s || s.d !== k) localStorage.setItem(HK_START, JSON.stringify({ d: k, t: Date.now() }));
    } catch (e) {}
  }
  window.addEventListener('sh:awake', function (e) { if ((e.detail || {}).on && (e.detail || {}).id === 'gym') hkMark(); });
  window.addEventListener('sh:haptic', function (e) { if ((e.detail || {}).k === 'log') hkMark(); });
  function hkTimes(d) {
    var end = Date.now(), mins = Math.max(5, +d.mins || 0), s = null;
    try { s = JSON.parse(localStorage.getItem(HK_START) || 'null'); } catch (e) {}
    var start = s && s.d === d.k && end - s.t >= 120000 && end - s.t <= 4 * 3600000 ? s.t : end - mins * 60000;
    return { start: start, end: end };
  }
  function hkSave(d) {
    if (!HK || !hkOn()) return Promise.resolve('off');
    var t = hkTimes(d);
    return HK.isAvailable().then(function (a) {
      if (!a || !a.available) return { available: false };
      return a.authorized ? { granted: true } : HK.requestAuthorization();
    }).then(function (r) {
      if (!r || !r.granted) return 'denied';
      return HK.saveSoccerWorkout({ start: t.start, end: t.end, met: HK_MET }).then(function (x) {
        try { localStorage.removeItem(HK_START); } catch (e) {}
        say('Saved to Apple Health as a Soccer workout' + (x && x.kcal ? ', about ' + Math.round(x.kcal) + ' kcal (estimate).' : '.'));
        return 'saved';
      });
    }).catch(function () { return 'error'; });
  }
  window.addEventListener('sh:finish', function (e) { hkSave(e.detail || {}); });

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
    if (HK) {
      var hl = document.createElement('li');
      hl.innerHTML = '<button type="button" data-nact="health"><span>Apple Health</span><small>' + (hkOn() ? 'On: saves each finished session' : 'Off') + '</small></button>';
      list.appendChild(hl);
    }
  }
  document.addEventListener('click', function (e) {
    var h = e.target.closest && e.target.closest('[data-nact="health"]');
    if (h) {
      e.preventDefault(); e.stopPropagation();
      var on = !hkOn();
      try { localStorage.setItem(HK_OFF, on ? '1' : '0'); } catch (x) {}
      h.querySelector('small').textContent = on ? 'On: saves each finished session' : 'Off';
      if (on && HK) HK.requestAuthorization().catch(noop);
      say(on ? 'Finished sessions will be saved to Apple Health.' : 'Apple Health saving is off.');
      return;
    }
    var b = e.target.closest && e.target.closest('[data-nact="ntest"]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    testNotification().then(function (r) {
      if (r === 'scheduled') say('Test notification set. It arrives in about 5 seconds.');
      else if (r === 'denied') say('Notifications are off. Turn them on in iPhone Settings, Second Half.');
      else say('Notifications are not available here.');
    }, function () { say('Could not set a test notification.'); });
  }, true);
  /* ---- Lock Screen timer (Live Activity and Dynamic Island), Home Screen widget, Siri ---- */
  var LA = plug('SecondHalfActivity'), laOn = null, sumLast = '', sumT = 0;
  window.addEventListener('sh:timer', function (e) {
    var d = e.detail || {}, v = d.live;
    if (!LA) return;
    if (v && v.end > Date.now()) {
      laOn = d.id;
      LA.timer({ title: d.title || 'Second Half', kick: v.kick || '', short: v.short || '', sub: v.sub || '', start: v.start, end: v.end }).catch(noop);
    } else if (laOn === d.id) { laOn = null; LA.endTimer().catch(noop); }
  });
  // what the widget and the streak question show: streak, next session, week dots. Only sent when it changes.
  window.addEventListener('sh:summary', function (e) {
    if (!LA) return;
    var d = e.detail || {}, n = d.next,
      // whole numbers only: the widget and Siri read streak and mins as Swift Int, and 7.5 would fail to decode
      json = JSON.stringify({ streak: Math.round(+d.streak || 0), next: n ? { title: String(n.title || ''), day: String(n.day || ''), mins: Math.round(+n.mins || 0) } : undefined, week: d.week || [] });
    if (json === sumLast) return;
    sumLast = json; clearTimeout(sumT);
    sumT = setTimeout(function () { LA.setSummary({ json: json }).catch(noop); }, 400);
  });
  // "Start my workout" and "Log my session" from Siri or Shortcuts open the app and leave an action here
  function siri(n) {
    if (!LA || store.reloading) return;
    if (!store.ready && PREF) { if ((n || 0) < 20) setTimeout(function () { siri((n || 0) + 1); }, 300); return; }
    LA.consumeAction().then(function (r) {
      var a = r && r.action;
      if (a === 'start' || a === 'log') window.dispatchEvent(new CustomEvent('sh:do', { detail: { action: a } }));
    }).catch(noop);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) siri(); });

  function start() {
    dynType();
    setTimeout(siri, 600);
    var panel = document.getElementById('panel');
    if (panel) new MutationObserver(patchMenu).observe(panel, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.SecondHalfNative = { platform: C.getPlatform(), permission: permission, askPermission: askPermission,
    testNotification: testNotification, store: store, healthTimes: hkTimes };
})();
