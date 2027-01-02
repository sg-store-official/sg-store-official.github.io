/* SG STORE — عميل إشعارات المتصفح (web push).
   الملف ده بيتحط في الموقع (sg-store-official.github.io) ويتربط بأي زرار عنده id="sgPushBtn".
   لازم يكون جنبه /sw.js على أصل الموقع نفسه (الملف اللي اسمه sg-push-sw.js).

   الشغل كله على الووركر: هو اللي بيدّي المفتاح، بيحفظ الاشتراك، وبيبعت الإشعارات.
   مفيش أي خدمة مدفوعة ومفيش كارت.
*/
(function () {
  var API = 'https://sg-store-relay.sgstore.workers.dev';

  function supported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }
  function keyBytes(b64) {
    var s = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function registration() {
    return navigator.serviceWorker.register('/sw.js?v=1', { scope: '/' }).then(function () {
      return navigator.serviceWorker.ready;
    });
  }
  function current() {
    if (!supported()) return Promise.resolve(false);
    return navigator.serviceWorker.getRegistration('/').then(function (reg) {
      if (!reg) return false;
      return reg.pushManager.getSubscription().then(function (sub) { return !!sub; });
    }).catch(function () { return false; });
  }
  function enable() {
    if (!supported()) return Promise.reject(new Error('unsupported'));
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') throw new Error('denied');
      return registration();
    }).then(function (reg) {
      return fetch(API + '/push/key?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok || !j.key) throw new Error('nokey');
        return reg.pushManager.getSubscription().then(function (have) {
          if (have) return have;
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(j.key) });
        });
      });
    }).then(function (sub) {
      return fetch(API + '/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON() })
      }).then(function (r) { return r.json(); });
    }).then(function (j) {
      if (!j || !j.ok) throw new Error('nosave');
      return true;
    });
  }
  function disable() {
    return navigator.serviceWorker.getRegistration('/').then(function (reg) {
      if (!reg) return null;
      return reg.pushManager.getSubscription().then(function (sub) {
        if (!sub) return null;
        var endpoint = sub.endpoint;
        return sub.unsubscribe().then(function () {
          return fetch(API + '/push/unsubscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: endpoint })
          });
        });
      });
    }).then(function () { return true; });
  }

  window.SGPush = { supported: supported, enable: enable, disable: disable, isOn: current };

  // أي زرار في الموقع عنده id="sgPushBtn" بيشتغل لوحده
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('sgPushBtn');
    if (!btn) return;
    var label = btn.getAttribute('data-label-off') || 'شغّل إشعارات المتجر';
    var labelOn = btn.getAttribute('data-label-on') || 'الإشعارات شغالة ✓';
    if (!supported()) { btn.style.display = 'none'; return; }
    function paint(on) { btn.textContent = on ? labelOn : label; btn.setAttribute('data-on', on ? '1' : '0'); }
    current().then(paint);
    btn.addEventListener('click', function () {
      if (btn.getAttribute('data-on') === '1') { disable().then(function () { paint(false); }); return; }
      btn.disabled = true;
      enable().then(function () { paint(true); }).catch(function () { paint(false); }).then(function () { btn.disabled = false; });
    });
  });
})();
