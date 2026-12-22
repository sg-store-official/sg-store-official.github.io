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

  function cardHtml(r, preview) {
    var game = [r.game, r.package].filter(Boolean).join(' — ');
    var shot = r.shot
      ? '<img src="' + esc(r.shot) + '" alt="صورة من شات العميل" loading="lazy" class="w-full h-40 object-cover rounded-xl border border-slate-800">'
      : (preview ? '<div class="h-24 rounded-xl border-2 border-dashed border-slate-700 flex items-center justify-center text-xs font-black text-slate-500">صورة الشات</div>' : '');
    var stars = r.stars ? '<div class="text-xs font-black text-ucGoldLight" dir="ltr">' + isoNum(String(r.stars) + ' / 5') + '</div>' : '';
    var name = r.name ? '<div class="text-[11px] font-black text-slate-400">— ' + esc(r.name) + '</div>' : '';
    var badge = preview ? '<span class="self-start text-[10px] font-black text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-lg px-2 py-0.5">معاينة</span>' : '';
    return '<article class="rounded-2xl border border-slate-800 bg-cardDark p-4 flex flex-col gap-3">' +
      badge +
      '<p class="text-sm font-black text-slate-100 leading-relaxed">«' + esc(r.line) + '»</p>' +
      (game ? '<div class="text-xs font-black text-electric">' + esc(game) + '</div>' : '') +
      stars + shot + name +
      '</article>';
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

    if (btn) btn.addEventListener('click', function () {
      var text = (txt && txt.value || '').trim();
      if (!stars) { showErr('اختار عدد النجوم الأول.'); return; }
      if (text.length < 4) { showErr('اكتب سطر قصير عن تجربتك.'); return; }
      showErr('');
      var lines = ['⭐ تقييم جديد — SG STORE', 'التقييم: ' + isoNum(stars + ' / 5')];
      var game = gameEl && gameEl.value ? gameEl.value : '';
      if (game) lines.push('اللعبة: ' + game);
      var nm = (nameEl && nameEl.value || '').trim();
      if (nm) lines.push('الاسم: ' + nm);
      lines.push('الكلام: ' + text);
      var url = TG_URL + '?text=' + encodeURIComponent(lines.join('\n'));
      window.open(url, '_blank', 'noopener,noreferrer');
    });

    paintStars();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { renderPublished(); wireRating(); });
  } else { renderPublished(); wireRating(); }
})();
