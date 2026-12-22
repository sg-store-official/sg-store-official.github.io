/* SG STORE — آراء العملاء + قيّم تجربتك
   الآراء المنشورة بتتقرا من reviews.json (مصفوفة reviews).
   القسم مش بيظهر خالص غير لما يبقى فيه 3 آراء منشورة على الأقل.
   التقييم نفسه بيتبعت عن طريق فتح تيليجرام (@SG_STORE_1) والرسالة مكتوبة جاهزة. */
(function () {
  var TG_URL = 'https://t.me/SG_STORE_1';
  var MIN_PUBLISHED = 3;
  var STAR_WORDS = { 1: 'نجمة واحدة', 2: 'نجمتين', 3: '3 نجوم', 4: '4 نجوم', 5: '5 نجوم' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isoNum(t) { return '\u2066' + t + '\u2069'; }

  function starRow(n, sizeClass) {
    n = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
    return '<span class="' + (sizeClass || 'text-base') + ' leading-none tracking-tight" dir="ltr">' +
      '<span class="text-ucGoldLight">' + new Array(n + 1).join('★') + '</span>' +
      '<span class="text-slate-600">' + new Array(6 - n).join('★') + '</span></span>';
  }

  /* متوسط + توزيع النجوم، كله محسوب من الآراء نفسها */
  function summaryHtml(list) {
    var rated = list.filter(function (r) { return Number(r.stars) >= 1 && Number(r.stars) <= 5; });
    if (!rated.length) return '';
    var total = rated.length;
    var sum = rated.reduce(function (a, r) { return a + Number(r.stars); }, 0);
    var avg = sum / total;
    var counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    rated.forEach(function (r) { counts[Number(r.stars)]++; });
    var pct = Math.round((avg / 5) * 100);

    var bars = [5, 4, 3, 2, 1].map(function (n) {
      var c = counts[n];
      var p = total ? Math.round((c / total) * 100) : 0;
      return '<div class="flex items-center gap-2">' +
        '<span class="text-[11px] font-black text-slate-400 w-3 text-center" dir="ltr">' + n + '</span>' +
        '<div class="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-ucGoldLight" style="width:' + p + '%"></div></div>' +
        '<span class="text-[11px] font-black text-slate-400 w-10 text-left num-tabular" dir="ltr">' + isoNum(c + ' · ' + p + '%') + '</span>' +
        '</div>';
    }).join('');

    return '<div class="rounded-2xl bg-obsidian/60 border border-slate-800 p-4 sm:p-5">' +
      '<div class="flex items-center gap-4 sm:gap-8">' +
        '<div class="text-center shrink-0 space-y-1">' +
          '<div class="text-4xl sm:text-5xl font-black text-white num-tabular leading-none" dir="ltr">' + isoNum(avg.toFixed(1)) + '</div>' +
          '<div class="relative inline-block" dir="ltr" aria-label="متوسط التقييم ' + avg.toFixed(1) + ' من 5">' +
            '<span class="text-base leading-none tracking-tight text-slate-700">★★★★★</span>' +
            '<span class="absolute inset-0 overflow-hidden" style="width:' + pct + '%"><span class="text-base leading-none tracking-tight text-ucGoldLight">★★★★★</span></span>' +
          '</div>' +
          '<div class="text-[11px] font-black text-slate-400">' + isoNum(String(total)) + ' تقييم</div>' +
        '</div>' +
        '<div class="flex-1 space-y-1 min-w-0">' + bars + '</div>' +
      '</div>' +
    '</div>';
  }

  function cardHtml(r, preview) {
    var game = [r.game, r.package].filter(Boolean).join(' — ');
    var shot = r.shot
      ? '<img src="' + esc(r.shot) + '" alt="صورة من شات العميل" loading="lazy" class="w-full h-40 object-cover rounded-xl border border-slate-800">'
      : (preview ? '<div class="h-24 rounded-xl border-2 border-dashed border-slate-700 flex items-center justify-center text-xs font-black text-slate-500">صورة الشات</div>' : '');
    var stars = (r.stars >= 1 && r.stars <= 5) ? '<div class="flex items-center gap-1" dir="ltr">' + starRow(r.stars, 'text-sm') + '</div>' : '';
    var name = r.name ? '<div class="text-[11px] font-black text-slate-400">— ' + esc(r.name) + '</div>' : '';
    var badge = preview ? '<span class="self-start text-[10px] font-black text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-lg px-2 py-0.5">معاينة</span>' : '';
    return '<article class="rounded-2xl border border-slate-800 bg-cardDark p-4 flex flex-col gap-3">' +
      badge +
      '<p class="text-sm font-black text-slate-100 leading-relaxed">«' + esc(r.line) + '»</p>' +
      (game ? '<div class="text-xs font-black text-electric">' + esc(game) + '</div>' : '') +
      stars + shot + name +
      '</article>';
  }

  /* بوت التقييمات المنفصل. لو مش متعرّف، بنرجع للينك تيليجرام. */
  function tgConfig() {
    try {
      if (typeof SG_REVIEWS_TG !== 'undefined' && SG_REVIEWS_TG && SG_REVIEWS_TG.enabled && SG_REVIEWS_TG.token && SG_REVIEWS_TG.chatId) return SG_REVIEWS_TG;
    } catch (e) {}
    return null;
  }

  function escHtml(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* بيبعت التقييم للبوت على طول، نفس طريقة الطلبات. لو فشل، بنرجع للينك تيليجرام. */
  function sendReviewToBot(html) {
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

  function renderPublished() {
    var sec = document.getElementById('sgReviews');
    if (!sec) return;
    var grid = document.getElementById('sgReviewsGrid');
    var previewMode = sec.getAttribute('data-preview') === '1' && Array.isArray(window.SG_REVIEWS_PREVIEW);

    function paint(list, preview) {
      list = (list || []).filter(function (r) { return r && r.line && String(r.line).trim(); });
      if (!preview && list.length < MIN_PUBLISHED) { sec.hidden = true; return; }
      if (!grid) return;
      var sum = document.getElementById('sgReviewsSummary');
      if (sum) sum.innerHTML = summaryHtml(list);
      grid.innerHTML = list.map(function (r) { return cardHtml(r, preview); }).join('');
      sec.hidden = false;
    }

    if (previewMode) { paint(window.SG_REVIEWS_PREVIEW, true); return; }

    fetch('reviews.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { paint(data && Array.isArray(data.reviews) ? data.reviews : [], false); })
      .catch(function () { sec.hidden = true; });
  }

  function wireRating() {
    var wrap = document.getElementById('sgRateStars');
    if (!wrap) return;
    var stars = 0;
    var label = document.getElementById('sgRateStarsLabel');
    var errEl = document.getElementById('sgRateErr');
    var txt = document.getElementById('sgRateText');
    var nameEl = document.getElementById('sgRateName');
    var gameEl = document.getElementById('sgRateGame');
    var btn = document.getElementById('sgRateSubmit');

    wrap.innerHTML = [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" data-stars="' + n + '" aria-label="' + n + ' من 5" ' +
        'class="sg-star text-3xl leading-none px-1 transition cursor-pointer text-slate-600 hover:text-ucGoldLight">★</button>';
    }).join('');

    function paintStars() {
      Array.prototype.forEach.call(wrap.querySelectorAll('button'), function (b) {
        var n = Number(b.getAttribute('data-stars'));
        b.classList.toggle('text-ucGoldLight', n <= stars);
        b.classList.toggle('text-slate-600', n > stars);
        b.setAttribute('aria-pressed', n <= stars ? 'true' : 'false');
      });
      if (label) label.textContent = stars ? STAR_WORDS[stars] : '';
    }
    function showErr(msg) {
      if (!errEl) return;
      if (msg) { errEl.textContent = msg; errEl.classList.remove('hidden'); }
      else { errEl.textContent = ''; errEl.classList.add('hidden'); }
    }

    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-stars]');
      if (!b) return;
      stars = Number(b.getAttribute('data-stars'));
      paintStars(); showErr('');
    });

    var statusEl = document.getElementById('sgRateStatus');

    function setStatus(kind, msg) {
      if (!statusEl) return;
      statusEl.textContent = msg || '';
      statusEl.classList.remove('hidden', 'text-emerald-400', 'text-amber-300');
      if (!msg) { statusEl.classList.add('hidden'); return; }
      statusEl.classList.add(kind === 'ok' ? 'text-emerald-400' : 'text-amber-300');
    }

    function resetFields() {
      stars = 0; paintStars();
      if (txt) txt.value = '';
      if (nameEl) nameEl.value = '';
      if (gameEl) gameEl.value = '';
    }

    if (btn) btn.addEventListener('click', function () {
      var text = (txt && txt.value || '').trim();
      if (!stars) { showErr('اختار عدد النجوم الأول.'); return; }
      if (text.length < 4) { showErr('اكتب سطر قصير عن تجربتك.'); return; }
      showErr('');

      var game = gameEl && gameEl.value ? gameEl.value : '';
      var nm = (nameEl && nameEl.value || '').trim();

      var plain = ['⭐ تقييم جديد — SG STORE', 'التقييم: ' + isoNum(stars + ' / 5')];
      if (game) plain.push('اللعبة: ' + game);
      if (nm) plain.push('الاسم: ' + nm);
      plain.push('الكلام: ' + text);
      var plainText = plain.join('\n');

      var html = ['⭐ <b>تقييم جديد — SG STORE</b>', 'التقييم: ' + isoNum(stars + ' / 5')];
      if (game) html.push('اللعبة: ' + escHtml(game));
      if (nm) html.push('الاسم: ' + escHtml(nm));
      html.push('الكلام: ' + escHtml(text));
      var htmlText = html.join('\n');

      btn.disabled = true;
      btn.classList.add('opacity-60');
      setStatus('', '');

      sendReviewToBot(htmlText)
        .then(function () {
          setStatus('ok', 'شكراً، وصلنا تقييمك ✅');
          resetFields();
        })
        .catch(function () {
          setStatus('warn', 'مقدرناش نبعت التقييم لوحده — فتحنالك تيليجرام، دوس إرسال.');
          window.open(TG_URL + '?text=' + encodeURIComponent(plainText), '_blank', 'noopener,noreferrer');
        })
        .then(function () {
          btn.disabled = false;
          btn.classList.remove('opacity-60');
        });
    });

    paintStars();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { renderPublished(); wireRating(); });
  } else { renderPublished(); wireRating(); }
})();
