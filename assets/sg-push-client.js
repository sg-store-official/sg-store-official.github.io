/* SG STORE — عميل إشعارات المتصفح (web push).
   الملف ده بيتحط في الموقع (sg-store-official.github.io) وبيشتغل لوحده:
   بيعرض نافذة صغيرة أول زيارة فيها زرار «فعّل الإشعارات»، وبيطلب السماح لما العميل يدوس.

   قواعد مهمة في الملف ده:
   - طلب السماح لازم يتحصل جوه ضغطة الزرار نفسه، من غير أي await قبله،
     وإلا كروم بيرفض الطلب من غير ما يظهر أي رسالة.
   - لو المتصفح ماظهرش سؤال السماح (متصفح جوه تليجرام/فيسبوك، أو الطلب مش مسموح)،
     بنستنى ٨ ثواني بالكتير وبعدها بنقول للعميل يعمل إيه. مفيش زرار يفضل واقف على «مستنيين السماح».
   - لو الصلاحية مرفوضة قبل كده، بنقول للعميل يفتحها من إعدادات الموقع بدل ما الزرار يعلّق.

   الشغل كله على الووركر: هو اللي بيدّي المفتاح، بيحفظ الاشتراك، وبيبعت الإشعارات.
*/
(function () {
  var API = 'https://sg-store-relay.sgstore.workers.dev';
  var SNOOZE_KEY = 'sg_push_snooze';
  var SNOOZE_DAYS = 30;
  var ASK_TIMEOUT = 8000;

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

  // متصفح جوه تطبيق (تليجرام، فيسبوك، انستجرام، واتساب...) — ده اللي بيعلّق طلب السماح
  function inApp() {
    var ua = navigator.userAgent || '';
    if (/(FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|Twitter|musical_ly|TikTok)/i.test(ua)) return true;
    if (/Telegram/i.test(ua)) return true;
    if (/Android/i.test(ua) && /;\s*wv\)/i.test(ua)) return true;
    return false;
  }
  function openInChrome() {
    // أندرويد: نفتح نفس اللينك في كروم
    location.href = 'intent://sg-store-official.github.io/#Intent;scheme=https;package=com.android.chrome;end';
  }

  function fail(code) {
    var e = new Error(code);
    e.code = code;
    return e;
  }

  // طلب السماح: لازم يتنده من جوه ضغطة الزرار على طول
  function requestPerm() {
    return new Promise(function (resolve) {
      var settled = false;
      function done(v) {
        if (settled) return;
        settled = true;
        resolve(String(v || (window.Notification && Notification.permission) || 'default'));
      }
      var ret;
      try {
        ret = Notification.requestPermission(done);
      } catch (e) {
        done('error');
        return;
      }
      if (ret && typeof ret.then === 'function') {
        ret.then(done, function () { done('error'); });
      }
      setTimeout(function () { done('noprompt'); }, ASK_TIMEOUT);
    });
  }

  function enable() {
    if (!supported()) return Promise.reject(fail('unsupported'));
    if (inApp()) return Promise.reject(fail('inapp'));
    if (Notification.permission === 'denied') return Promise.reject(fail('blocked'));
    return requestPerm().then(function (perm) {
      if (perm === 'granted' || Notification.permission === 'granted') return true;
      if (perm === 'noprompt') throw fail('noprompt');
      if (perm === 'denied' || Notification.permission === 'denied') throw fail('blocked');
      throw fail('dismissed');
    }).then(function () {
      return registration();
    }).then(function (reg) {
      return fetch(API + '/push/key?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok || !j.key) throw fail('nokey');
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
      if (!j || !j.ok) throw fail('nosave');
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

  window.SGPush = { supported: supported, enable: enable, disable: disable, isOn: current, inApp: inApp };

  // ===== الكلام اللي بيظهر للعميل =====
  var TEXT = {
    ar: {
      title: 'إشعارات المتجر',
      body: 'نبعتلك إشعار لما ينزل عرض اليوم أو حاجة جديدة في المتجر.',
      cta: 'فعّل الإشعارات',
      asking: 'بنسأل المتصفح…',
      close: 'قفل',
      ok: 'الإشعارات اتفعلت ✓',
      chrome: 'افتح الموقع في كروم عشان تقدر تفعّل الإشعارات، وبعدها دوس «فعّل الإشعارات» تاني.',
      chromeBtn: 'افتح في كروم',
      blocked: 'الإشعارات مقفولة للموقع ده من إعدادات المتصفح. دوس على علامة القفل (🔒) اللي جنب اللينك فوق ← الإشعارات ← السماح، وبعدين جرّب تاني.',
      howBtn: 'تمام، هعمل كده',
      unsupported: 'المتصفح ده مش بيدعم الإشعارات. جرّب من كروم.',
      dismissed: 'انت قفلت سؤال السماح من غير ما تدوس «السماح». دوس الزرار تاني واختار «السماح».',
      noprompt: 'المتصفح ماظهرش سؤال السماح. لو انت فاتح الموقع من تليجرام أو فيسبوك، افتحه من كروم وجرّب تاني.',
      nokey: 'السيرفر مش راضي يدّي المفتاح. جرّب تاني بعد شوية.',
      nosave: 'المتصفح وافق بس الاشتراك ماتسجلش على السيرفر. جرّب تاني.',
      other: 'حصلت مشكلة. جرّب تاني.'
    },
    en: {
      title: 'Store notifications',
      body: "Get a notification when today's deal or something new drops in the store.",
      cta: 'Turn on notifications',
      asking: 'Waiting for permission…',
      close: 'Close',
      ok: 'Notifications are on ✓',
      chrome: 'Open the site in Chrome to turn notifications on, then tap the button again.',
      chromeBtn: 'Open in Chrome',
      blocked: 'Notifications are blocked for this site. Tap the lock (🔒) next to the address, open Notifications, choose Allow, then try again.',
      howBtn: 'Got it',
      unsupported: 'This browser does not support notifications. Try Chrome.',
      dismissed: 'The permission question was closed without tapping Allow. Tap the button again and choose Allow.',
      noprompt: 'The browser did not show the permission question. If you opened the site inside Telegram or Facebook, open it in Chrome and try again.',
      nokey: 'The server did not return the key. Try again shortly.',
      nosave: 'The browser agreed but the subscription was not saved. Try again.',
      other: 'Something went wrong. Try again.'
    }
  };
  function msg(code) {
    var t = TEXT[isEn() ? 'en' : 'ar'];
    return t[code] || t.other;
  }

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
    if (Notification.permission === 'granted') return false;   // شغالة خلاص
    if (snoozed()) return false;                                // قفلها بنفسه
    return true;   // default = لسه مسألناش، denied = لازم نقوله يفتحها من الإعدادات
  }

  function buildPrompt() {
    if (document.getElementById('sgPushPrompt')) return document.getElementById('sgPushPrompt');
    var en = isEn();
    var t = TEXT[en ? 'en' : 'ar'];
    var blocked = (Notification.permission === 'denied');
    var wrap = document.createElement('div');
    wrap.id = 'sgPushPrompt';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-live', 'polite');
    wrap.setAttribute('dir', en ? 'ltr' : 'rtl');
    wrap.style.cssText = 'position:fixed;z-index:9999;bottom:14px;left:12px;right:12px;max-width:420px;margin:0 auto;'
      + 'background:#0F1520;border:1px solid rgba(255,255,255,.14);border-radius:16px;'
      + 'box-shadow:0 18px 40px rgba(0,0,0,.55);padding:14px 14px 12px;'
      + 'font-family:inherit;color:#E7EDF6;text-align:' + (en ? 'left' : 'right');

    var bodyText = blocked ? t.blocked : (inApp() ? t.chrome : t.body);
    var cta = blocked ? t.howBtn : (inApp() ? t.chromeBtn : t.cta);

    wrap.innerHTML = ''
      + '<button type="button" id="sgPushPromptClose" aria-label="' + t.close + '" '
      + 'style="position:absolute;top:6px;' + (en ? 'right' : 'left') + ':8px;width:28px;height:28px;border:0;'
      + 'background:transparent;color:#94A3B8;font-size:18px;line-height:1;cursor:pointer;font-family:inherit">×</button>'
      + '<div style="font-weight:900;font-size:13.5px;margin-bottom:4px;padding-' + (en ? 'right' : 'left') + ':26px">🔔 ' + t.title + '</div>'
      + '<div id="sgPushPromptBody" style="font-size:12px;font-weight:700;color:#AFC1D6;line-height:1.7;margin-bottom:10px">' + bodyText + '</div>'
      + '<button type="button" id="sgPushPromptGo" '
      + 'style="width:100%;border:0;border-radius:12px;padding:11px 12px;background:#00D4FF;color:#07101C;'
      + 'font-weight:900;font-size:13px;font-family:inherit;cursor:pointer">' + cta + '</button>';

    document.body.appendChild(wrap);

    function hide() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    var body = document.getElementById('sgPushPromptBody');
    var go = document.getElementById('sgPushPromptGo');
    function say(text, color) {
      body.textContent = text;
      body.style.color = color || '#AFC1D6';
    }

    document.getElementById('sgPushPromptClose').addEventListener('click', function () {
      snooze();
      hide();
    });

    go.addEventListener('click', function () {
      // الصلاحية مرفوضة: مفيش سؤال هيتعرض، فبنقول له يعمل إيه
      if (Notification.permission === 'denied') {
        say(t.blocked, '#FBBF24');
        go.textContent = t.cta;
        return;
      }
      // متصفح جوه تطبيق: مفيش سماح ممكن، بنوديه كروم
      if (inApp()) {
        openInChrome();
        return;
      }
      go.disabled = true;
      go.textContent = t.asking;
      // الطلب نفسه جوه الضغطة، من غير أي انتظار قبله
      enable().then(function () {
        go.disabled = false;
        go.textContent = t.ok;
        say(t.ok, '#34D399');
        setTimeout(hide, 1800);
      }).catch(function (err) {
        go.disabled = false;
        var code = (err && err.code) || 'other';
        if (code === 'blocked') {
          say(t.blocked, '#FBBF24');
          go.textContent = t.howBtn;
        } else if (code === 'noprompt') {
          say(t.noprompt, '#FBBF24');
          go.textContent = t.cta;
        } else if (code === 'dismissed') {
          say(t.dismissed, '#FBBF24');
          go.textContent = t.cta;
        } else if (code === 'unsupported') {
          say(t.unsupported, '#FBBF24');
          go.textContent = t.close;
        } else {
          say(msg(code), '#FBBF24');
          go.textContent = t.cta;
        }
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
    function note(text) {
      var el = document.getElementById('sgPushNote');
      if (!el) {
        el = document.createElement('div');
        el.id = 'sgPushNote';
        el.style.cssText = 'font-size:11.5px;font-weight:800;color:#FBBF24;margin-top:6px;line-height:1.6';
        if (btn.parentNode) btn.parentNode.insertBefore(el, btn.nextSibling);
      }
      el.textContent = text;
    }
    current().then(paint);
    btn.addEventListener('click', function () {
      if (btn.getAttribute('data-on') === '1') { disable().then(function () { paint(false); }); return; }
      if (Notification.permission === 'denied') { note(msg('blocked')); return; }
      if (inApp()) { openInChrome(); return; }
      btn.disabled = true;
      enable().then(function () {
        paint(true);
      }).catch(function (err) {
        paint(false);
        note(msg((err && err.code) || 'other'));
      }).then(function () { btn.disabled = false; });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { wireButton(); maybePrompt(); });
  } else {
    wireButton(); maybePrompt();
  }
})();
