/* SG STORE — زرار «الطلبات» لصاحب المتجر.
   بيدوس عليه، بيكتب 4 أرقام، ولو صح بيدخل صفحة الطلبات الحقيقية.
   التحقق من الأرقام بيحصل على السيرفر (الوركر) مع حد للمحاولات الغلط.
   بعد أول مرة صح، الجهاز بيفتكر وبيبقى الدخول دوسة واحدة. */
(function () {
  var API = 'https://sg-store-relay.sgstore.workers.dev';
  var STORE = 'sg_orders_key';

  function savedKey() {
    try { return localStorage.getItem(STORE) || ''; } catch (e) { return ''; }
  }
  function go(key) {
    location.href = 'orders.html#key=' + encodeURIComponent(key);
  }

  function buildButton() {
    /* قفل صغير جداً جنب اسمه في الفوتر — مش باين كزرار */
    var credit = null;
    var ps = document.querySelectorAll('footer p, p');
    for (var i = 0; i < ps.length; i++) {
      if (ps[i].textContent.indexOf('Designed') >= 0) { credit = ps[i]; break; }
    }

    var lock = document.createElement('button');
    lock.type = 'button';
    lock.id = 'sgOrdersBtn';
    lock.textContent = '🔒';
    lock.setAttribute('aria-label', 'الطلبات');
    lock.title = '';
    lock.style.cssText = 'background:none;border:0;padding:0;margin-inline-start:6px;font-size:11px;' +
      'line-height:1;opacity:.35;cursor:pointer;vertical-align:middle;color:inherit;font-family:inherit;';

    if (credit) credit.appendChild(lock);
    else {
      var wrap = document.createElement('div');
      wrap.style.cssText = 'text-align:center;padding:0 16px 18px;';
      wrap.appendChild(lock);
      (document.querySelector('footer') || document.body).appendChild(wrap);
    }

    lock.addEventListener('click', function (e) {
      e.preventDefault();
      var k = savedKey();
      if (k) { go(k); return; }
      openPin();
    });
  }

  function openPin() {
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(3,5,10,.78);' +
      'backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px;';

    var card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:320px;background:#0D1117;border:1px solid #1f2937;' +
      'border-radius:20px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.6);' +
      'font-family:Cairo,Tajawal,sans-serif;direction:rtl;';

    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">' +
        '<p style="margin:0;font-size:14px;font-weight:900;color:#fff">الطلبات</p>' +
        '<button type="button" data-close style="background:transparent;border:0;color:#64748b;font-size:18px;cursor:pointer;line-height:1">✕</button>' +
      '</div>' +
      '<p style="margin:0 0 10px;font-size:11px;font-weight:700;color:#94a3b8">اكتب الأربع أرقام</p>' +
      '<input data-pin type="tel" inputmode="numeric" autocomplete="off" maxlength="4" dir="ltr" ' +
        'style="width:100%;box-sizing:border-box;border-radius:12px;background:#090A0F;border:1px solid #334155;' +
        'color:#fff;font-size:22px;font-weight:900;letter-spacing:10px;text-align:center;padding:12px;outline:none" />' +
      '<p data-err style="margin:8px 0 0;font-size:11px;font-weight:900;color:#fb7185;min-height:14px"></p>' +
      '<button type="button" data-ok style="margin-top:10px;width:100%;border:0;border-radius:12px;' +
        'background:#00D4FF;color:#090A0F;font-size:13px;font-weight:900;padding:12px;cursor:pointer;font-family:inherit">دخول</button>';

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    var input = card.querySelector('[data-pin]');
    var errEl = card.querySelector('[data-err]');
    var okBtn = card.querySelector('[data-ok]');

    function close() { overlay.remove(); }
    card.querySelector('[data-close]').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 50);

    function submit() {
      var pin = (input.value || '').replace(/[^0-9]/g, '');
      if (pin.length !== 4) { errEl.textContent = 'لازم 4 أرقام.'; return; }
      okBtn.disabled = true;
      errEl.textContent = '';
      fetch(API + '/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pin }),
      }).then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); })
        .then(function (res) {
          okBtn.disabled = false;
          var j = res.body || {};
          if (j.ok && j.key) {
            try { localStorage.setItem(STORE, j.key); } catch (e) {}
            close();
            go(j.key);
            return;
          }
          if (j.error === 'cooldown') { errEl.textContent = 'محاولات كتير — جرّب بعد ربع ساعة.'; return; }
          if (j.error === 'wrong') { errEl.textContent = 'الرقم غلط.'; input.value = ''; input.focus(); return; }
          errEl.textContent = 'مش قادرين ندخّلك دلوقتي — جرّب تاني.';
        })
        .catch(function () {
          okBtn.disabled = false;
          errEl.textContent = 'مش قادرين ندخّلك دلوقتي — جرّب تاني.';
        });
    }

    okBtn.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    input.addEventListener('input', function () {
      input.value = (input.value || '').replace(/[^0-9]/g, '').slice(0, 4);
      if (input.value.length === 4) submit();
    });
  }

  function init() {
    if (document.getElementById('sgOrdersBtn')) return;
    buildButton();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
