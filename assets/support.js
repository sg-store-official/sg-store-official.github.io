/* SG STORE — بلوك «الدعم»
   بيبعت طلب الدعم مباشرة على البوت (نفس طريقة التقييمات)، ولينك تيليجرام fallback بس لو الإرسال فشل.
   البوت والشات في مكان واحد: SG_SUPPORT_TG في index.html. */
(function () {
  var TG_URL = 'https://t.me/SG_STORE_1';

  function tgConfig() {
    try {
      if (typeof SG_SUPPORT_TG !== 'undefined' && SG_SUPPORT_TG && SG_SUPPORT_TG.enabled && SG_SUPPORT_TG.token && SG_SUPPORT_TG.chatId) return SG_SUPPORT_TG;
    } catch (e) {}
    return null;
  }
  function escHtml(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function isoNum(t) { return '\u2066' + t + '\u2069'; }

  function sendToBot(html) {
    var cfg = tgConfig();
    if (!cfg) return Promise.reject(new Error('no-config'));
    var body = new URLSearchParams();
    body.append('chat_id', cfg.chatId);
    body.append('text', html);
    body.append('parse_mode', 'HTML');
    body.append('disable_web_page_preview', 'true');
    return fetch('https://api.telegram.org/bot' + cfg.token + '/sendMessage', { method: 'POST', body: body })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j || !j.ok) throw new Error('tg-fail'); return j; }); });
  }

  function init() {
    var typeEl = document.getElementById('sgSupType');
    var btn = document.getElementById('sgSupSubmit');
    if (!typeEl || !btn) return;
    var refEl = document.getElementById('sgSupRef');
    var waEl = document.getElementById('sgSupWa');
    var txtEl = document.getElementById('sgSupText');
    var errEl = document.getElementById('sgSupErr');
    var statusEl = document.getElementById('sgSupStatus');

    function showErr(msg) {
      if (!errEl) return;
      errEl.textContent = msg || '';
      if (msg) errEl.classList.remove('hidden'); else errEl.classList.add('hidden');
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
      if (refEl) refEl.value = '';
      if (waEl) waEl.value = '';
      if (txtEl) txtEl.value = '';
    }

    btn.addEventListener('click', function () {
      var type = typeEl.value || '';
      var text = (txtEl && txtEl.value || '').trim();
      var ref = (refEl && refEl.value || '').trim();
      var wa = (waEl && waEl.value || '').trim();

      if (!type) { showErr('اختار نوع المشكلة الأول.'); return; }
      if (text.length < 5) { showErr('اكتب مشكلتك في سطرين على الأقل.'); return; }
      showErr('');

      var plain = ['🆘 طلب دعم — SG STORE', 'النوع: ' + type];
      if (ref) plain.push('رقم الطلب / الـ ID: ' + isoNum(ref));
      if (wa) plain.push('واتساب: ' + isoNum(wa));
      plain.push('الكلام: ' + text);

      var html = ['🆘 <b>طلب دعم — SG STORE</b>', 'النوع: ' + escHtml(type)];
      if (ref) html.push('رقم الطلب / الـ ID: ' + isoNum(escHtml(ref)));
      if (wa) html.push('واتساب: ' + isoNum(escHtml(wa)));
      html.push('الكلام: ' + escHtml(text));

      btn.disabled = true;
      btn.classList.add('opacity-60');
      setStatus('', '');

      sendToBot(html.join('\n'))
        .then(function () {
          setStatus('ok', 'وصلنا طلبك ✅');
          reset();
        })
        .catch(function () {
          setStatus('warn', 'مقدرناش نبعت الطلب لوحده — فتحنالك تيليجرام، دوس إرسال.');
          window.open(TG_URL + '?text=' + encodeURIComponent(plain.join('\n')), '_blank', 'noopener,noreferrer');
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
