/* SG STORE — إيماءة سرية لصاحب المتجر: 5 دوسات سريعة على لوجو SG في الهيدر
   تفتح صفحة الطلبات. مفيش زرار ومفيش أي حاجة ظاهرة للعميل. */
(function () {
  var P = 'N0llSGhXTHdSbFZTRDN2RkJqYld5Zmh6VW04WTRYcG8=';
  var NEED = 5;
  var WINDOW_MS = 3000;
  var NAV_DELAY = 350;

  function ordersKey() {
    try { return atob(P).split('').reverse().join(''); } catch (e) { return ''; }
  }

  function attach() {
    var logo = document.querySelector('header a');
    if (!logo) return;
    var taps = [];
    var timer = null;

    logo.addEventListener('click', function (e) {
      var now = Date.now();
      taps = taps.filter(function (t) { return now - t < WINDOW_MS; });
      taps.push(now);

      if (taps.length >= NEED) {
        e.preventDefault();
        clearTimeout(timer);
        taps = [];
        var k = ordersKey();
        if (k) location.href = 'orders.html#key=' + encodeURIComponent(k);
        return;
      }

      /* دوسة عادية = نفس سلوك اللوجو زي الأول، بتأخير بسيط عشان نعرف نعدّ */
      e.preventDefault();
      clearTimeout(timer);
      timer = setTimeout(function () {
        taps = [];
        var href = logo.getAttribute('href') || 'index.html';
        if (href.charAt(0) === '#') {
          var target = document.querySelector(href);
          if (target) { target.scrollIntoView({ behavior: 'smooth' }); return; }
        }
        location.href = href;
      }, NAV_DELAY);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach);
  else attach();
})();
