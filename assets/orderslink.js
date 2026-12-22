/* زرار «الطلبات» — بيظهر بس على الجهاز اللي فتح صفحة الطلبات بمفتاحها قبل كده.
   مفيش أي حاجة بتظهر لجهاز تاني، ومفيش PIN ولا كتابة. */
(function () {
  var KEY_NAME = 'sg_orders_key';
  var key = '';
  try { key = localStorage.getItem(KEY_NAME) || ''; } catch (e) { return; }
  if (!key) return;

  function build() {
    var a = document.createElement('a');
    a.href = 'orders.html#key=' + encodeURIComponent(key);
    a.textContent = '🔒 الطلبات';
    a.setAttribute('aria-label', 'الطلبات');
    a.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:10px;' +
      'border:1px solid rgba(0,212,255,.30);background:rgba(0,212,255,.07);color:#00D4FF;' +
      'font-size:12px;font-weight:900;text-decoration:none;line-height:1;';

    var wrap = document.createElement('div');
    wrap.id = 'sgOrdersEntry';
    wrap.style.cssText = 'text-align:center;padding:0 16px 18px;';
    wrap.appendChild(a);

    var footer = document.querySelector('footer');
    if (footer) footer.appendChild(wrap);
    else document.body.appendChild(wrap);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
