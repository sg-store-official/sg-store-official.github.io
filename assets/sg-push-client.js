/* SG STORE — عميل إشعارات المتصفح (web push).
   الملف ده بيتحط في الموقع (sg-store-official.github.io) وبيشتغل لوحده:
   بيعرض نافذة صغيرة أول زيارة فيها زرار «فعّل الإشعارات»، وبيطلب السماح لما العميل يدوس.

   الشغل كله على الووركر: هو اللي بيدّي المفتاح، بيحفظ الاشتراك، وبيبعت الإشعارات.
   مفيش أي خدمة مدفوعة ومفيش كارت.
*/
(function () {
  var API = 'https://sg-store-relay.sgstore.workers.dev';
  var SNOOZE_KEY = 'sg_push_snooze';
  var SNOOZE_DAYS = 30;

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

  // ===== النافذة الصغيرة اللي بتطلع أول زيارة =====
  function isEn() {
    var d = (document.documentElement.getAttribute('dir') || '').toLowerCase();
    var l = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    if (d === 'ltr') return true;
    return l.indexOf('en') === 0;
  }
  function snoozed() {
    try {
      var t = Number(localStorage.getItem(SNOOZE_KEY) || 0);
      return !!t && (Date.now() - t) < (SNOOZE_DAYS * 86400000);
    } catch (e) { return false; }
  }
  function snooze() {
    try { localStorage.setItem(SNOOZE_KEY, String(Date.now())); } catch (e) {}
  }
  function shouldPrompt() {
    if (!supported()) return false;
    if (Notification.permission !== 'default') return false;   // وافق أو رفض خلاص — مش بنسأل تاني
    if (snoozed()) return false;
    return true;
  }

  function buildPrompt() {
    if (document.getElementById('sgPushPrompt')) return document.getElementById('sgPushPrompt');
    var en = isEn();
    var wrap = document.createElement('div');
    wrap.id = 'sgPushPrompt';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-live', 'polite');
    wrap.setAttribute('dir', en ? 'ltr' : 'rtl');
    wrap.style.cssText = 'position:fixed;z-index:9999;bottom:14px;left:12px;right:12px;max-width:420px;margin:0 auto;'
      + 'background:#0F1520;border:1px solid rgba(255,255,255,.14);border-radius:16px;'
      + 'box-shadow:0 18px 40px rgba(0,0,0,.55);padding:14px 14px 12px;'
      + 'font-family:inherit;color:#E7EDF6;text-align:' + (en ? 'left' : 'right');

    var title = en ? 'Store notifications' : 'إشعارات المتجر';
    var body = en
      ? "Get a notification when today's deal or something new drops in the store."
      : 'نبعتلك إشعار لما ينزل عرض اليوم أو حاجة جديدة في المتجر.';
    var cta = en ? 'Turn on notifications' : 'فعّل الإشعارات';
    var closeLbl = en ? 'Close' : 'قفل';

    wrap.innerHTML = ''
      + '<button type="button" id="sgPushPromptClose" aria-label="' + closeLbl + '" '
      + 'style="position:absolute;top:6px;' + (en ? 'right' : 'left') + ':8px;width:28px;height:28px;border:0;'
      + 'background:transparent;color:#94A3B8;font-size:18px;line-height:1;cursor:pointer;font-family:inherit">×</button>'
      + '<div style="font-weight:900;font-size:13.5px;margin-bottom:4px;padding-' + (en ? 'right' : 'left') + ':26px">🔔 ' + title + '</div>'
      + '<div style="font-size:12px;font-weight:700;color:#AFC1D6;line-height:1.6;margin-bottom:10px">' + body + '</div>'
      + '<button type="button" id="sgPushPromptGo" '
      + 'style="width:100%;border:0;border-radius:12px;padding:11px 12px;background:#00D4FF;color:#07101C;'
      + 'font-weight:900;font-size:13px;font-family:inherit;cursor:pointer">' + cta + '</button>';

    document.body.appendChild(wrap);

    function hide() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }

    document.getElementById('sgPushPromptClose').addEventListener('click', function () {
      snooze();
      hide();
    });
    var go = document.getElementById('sgPushPromptGo');
    go.addEventListener('click', function () {
      go.disabled = true;
      go.textContent = en ? 'Waiting for permission…' : 'مستنيين السماح…';
      enable().then(function () {
        hide();
      }).catch(function () {
        snooze();
        hide();
      });
    });
    return wrap;
  }

  function maybePrompt() {
    if (!shouldPrompt()) return;
    current().then(function (on) {
      if (on) return;                    // مشترك خلاص — مفيش نافذة
      setTimeout(function () {
        if (!shouldPrompt()) return;
        try { buildPrompt(); } catch (e) {}
      }, 900);
    }).catch(function () {});
  }

  // زرار قديم لو موجود في أي صفحة — بيفضل شغال
  function wireButton() {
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { wireButton(); maybePrompt(); });
  } else {
    wireButton(); maybePrompt();
  }
})();
