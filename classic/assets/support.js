/* SG STORE — بلوك «الدعم»
   بيبعت طلب الدعم عن طريق وركر Cloudflare (نفس طريقة الطلبات والتقييمات)،
   ولينك تيليجرام fallback بس لو الإرسال فشل. */
(function () {
  var TG_URL = 'https://t.me/SG_STORE_1';

  function apiReady() {
    try {
      if (typeof SG_SUPPORT_TG !== 'undefined' && SG_SUPPORT_TG && SG_SUPPORT_TG.enabled && typeof SG_BOT_API !== 'undefined' && SG_BOT_API) return true;
    } catch (e) {}
    return false;
  }
  function escHtml(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function isoNum(t) { return '\u2066' + t + '\u2069'; }
  function digits(v) {
    return String(v == null ? '' : v)
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 1632); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 1776); })
      .replace(/[\s\-_().]/g, '');
  }

  function sendToBot(html) {
    if (!apiReady()) return Promise.reject(new Error('no-config'));
    return fetch(SG_BOT_API + '/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'support', text: html, parse_mode: 'HTML' }),
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j || !j.ok) throw new Error('api-fail'); return j; }); });
  }

  function init() {
    var typeEl = document.getElementById('sgSupType');
    var btn = document.getElementById('sgSupSubmit');
    if (!typeEl || !btn) return;
    var orderEl = document.getElementById('sgSupOrder');
    var idEl = document.getElementById('sgSupId');
    var waEl = document.getElementById('sgSupWa');
    var tgEl = document.getElementById('sgSupTg');
    var txtEl = document.getElementById('sgSupText');
    var errEl = document.getElementById('sgSupErr');
    var statusEl = document.getElementById('sgSupStatus');

    var errs = {
      type: document.getElementById('sgSupTypeErr'),
      order: document.getElementById('sgSupOrderErr'),
      id: document.getElementById('sgSupIdErr'),
      wa: document.getElementById('sgSupWaErr'),
      tg: document.getElementById('sgSupTgErr'),
      text: document.getElementById('sgSupTextErr')
    };

    function fieldErr(key, msg) {
      var el = errs[key];
      if (!el) return;
      el.textContent = msg || '';
      if (msg) el.classList.remove('hidden'); else el.classList.add('hidden');
    }
    function clearAll() {
      Object.keys(errs).forEach(function (k) { fieldErr(k, ''); });
      if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
    }
    function setStatus(kind, msg) {
      if (!statusEl) return;
      statusEl.textContent = msg || '';
      statusEl.classList.remove('hidden', 'text-emerald-400', 'text-amber-300');
      if (!msg) { statusEl.classList.add('hidden'); return; }
      statusEl.classList.add(kind === 'ok' ? 'text-emerald-400' : 'text-amber-300');
    }
    function reset() {
      typeEl.value = '';
      if (orderEl) orderEl.value = '';
      if (idEl) idEl.value = '';
      if (waEl) waEl.value = '';
      if (tgEl) tgEl.value = '';
      if (txtEl) txtEl.value = '';
    }

    btn.addEventListener('click', function () {
      clearAll();
      setStatus('', '');

      var type = typeEl.value || '';
      var order = (orderEl && orderEl.value || '').trim();
      var pid = (idEl && idEl.value || '').trim();
      var wa = (waEl && waEl.value || '').trim();
      var tg = (tgEl && tgEl.value || '').trim();
      var text = (txtEl && txtEl.value || '').trim();

      var bad = null;

      if (!type) { fieldErr('type', 'اختار نوع المشكلة الأول.'); bad = bad || typeEl; }

      if (!order) { fieldErr('order', 'اكتب رقم الطلب.'); bad = bad || orderEl; }
      else if (!/^[A-Za-z0-9]{4,10}$/.test(order)) { fieldErr('order', 'رقم الطلب لازم 4 لـ 10 حروف أو أرقام، زي 5123456789 أو B37UW4.'); bad = bad || orderEl; }

      if (!pid) { fieldErr('id', 'اكتب الـ ID بتاعك في اللعبة.'); bad = bad || idEl; }
      else if (!/^[0-9]{6,15}$/.test(digits(pid).replace(/[^0-9]/g, ''))) { fieldErr('id', 'الـ ID لازم أرقام إنجليزي من 6 لـ 15 رقم.'); bad = bad || idEl; }

      if (!wa) { fieldErr('wa', 'اكتب رقم الواتساب عشان نرد عليك.'); bad = bad || waEl; }
      else if (!/^\+?[0-9]{7,15}$/.test(digits(wa).replace(/[^0-9+]/g, ''))) { fieldErr('wa', 'رقم الواتساب مش مظبوط — اكتبه بالكود، مثال: 01012345678.'); bad = bad || waEl; }

      if (tg) {
        var tgClean = tg.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^@/, '').replace(/\/+$/, '');
        if (!/^[A-Za-z0-9_]{4,32}$/.test(tgClean)) {
          fieldErr('tg', 'يوزر التيليجرام مش مظبوط — اكتبه زي كده: @user');
          bad = bad || tgEl;
        } else {
          tg = '@' + tgClean;
        }
      }

      if (text.length < 5) { fieldErr('text', 'اكتب مشكلتك في سطرين على الأقل.'); bad = bad || txtEl; }

      if (bad) {
        try { bad.focus(); bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        return;
      }

      var rows = [
        '🆘 <b>طلب دعم — SG STORE</b>',
        'النوع: ' + escHtml(type),
        'رقم الطلب: ' + isoNum(escHtml(order)),
        'ID اللاعب: ' + isoNum(escHtml(pid)),
        'واتساب: ' + isoNum(escHtml(wa))
      ];
      var plainRows = [
        '🆘 طلب دعم — SG STORE',
        'النوع: ' + type,
        'رقم الطلب: ' + order,
        'ID اللاعب: ' + pid,
        'واتساب: ' + wa
      ];
      if (tg) { rows.push('تيليجرام: ' + isoNum(escHtml(tg))); plainRows.push('تيليجرام: ' + tg); }
      rows.push('الكلام: ' + escHtml(text));
      plainRows.push('الكلام: ' + text);

      btn.disabled = true;
      btn.classList.add('opacity-60');
      setStatus('', '');

      sendToBot(rows.join('\n'))
        .then(function () {
          setStatus('ok', 'وصلنا طلبك ✅');
          reset();
        })
        .catch(function () {
          setStatus('warn', 'مقدرناش نبعت الطلب لوحده — فتحنالك تيليجرام، دوس إرسال.');
          window.open(TG_URL + '?text=' + encodeURIComponent(plainRows.join('\n')), '_blank', 'noopener,noreferrer');
        })
        .then(function () {
          btn.disabled = false;
          btn.classList.remove('opacity-60');
        });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
