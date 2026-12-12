/* Second Half: iPhone app (Capacitor) hooks.
   Injected only into the native build (www/) by native/make-www.py.
   Does nothing in a normal browser, GitHub Pages or the Claude artifact. */
(function () {
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;

  // The installed app counts as "on the Home Screen": skips the Add to Home Screen onboarding step.
  try { Object.defineProperty(navigator, 'standalone', { get: function () { return true; }, configurable: true }); } catch (e) {}

  var LN = null;
  try { LN = (C.Plugins && C.Plugins.LocalNotifications) || C.registerPlugin('LocalNotifications'); } catch (e) {}

  function permission() {
    if (!LN) return Promise.resolve('unavailable');
    return LN.checkPermissions().then(function (r) { return r.display; }, function () { return 'unavailable'; });
  }
  function askPermission() {
    if (!LN) return Promise.resolve('unavailable');
    return permission().then(function (p) {
      if (p === 'granted' || p === 'denied') return p;
      return LN.requestPermissions().then(function (r) { return r.display; });
    });
  }
  // Test path only. Real reminders (what they say, when they fire) are a separate feature.
  function testNotification() {
    return askPermission().then(function (p) {
      if (p !== 'granted') return p;
      return LN.schedule({ notifications: [{
        id: 9001,
        title: 'Second Half',
        body: 'Test notification. Reminders are working on this iPhone.',
        schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
        extra: { kind: 'test' }
      }] }).then(function () { return 'scheduled'; });
    });
  }
  window.SecondHalfNative = { platform: C.getPlatform(), permission: permission, askPermission: askPermission, testNotification: testNotification };

  function say(m) {
    var t = document.getElementById('toast'); if (!t) return;
    t.textContent = m; t.classList.add('on');
    clearTimeout(say.t); say.t = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }

  // Menu: hide "Save to Home Screen" (already an app) and add a test notification row.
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
  function watch() {
    var panel = document.getElementById('panel');
    if (!panel) return;
    new MutationObserver(patchMenu).observe(panel, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
