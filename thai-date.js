// แปลงช่องวันที่/เดือนของเบราว์เซอร์ เป็น วัน / เดือนไทย / ปี พ.ศ.
(function () {
  var TH = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
            'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function pad2(n) { return String(n).padStart(2, '0'); }
  function daysIn(y, m) { return new Date(y, m, 0).getDate(); }
  function hasOpt(sel, v) { return Array.prototype.some.call(sel.options, function (o) { return o.value === v; }); }

  // ใช้แสดงวันที่เป็นข้อความ เช่น thDateText('2026-12-07') -> 7 ธันวาคม 2569
  window.thDateText = function (v, withTime) {
    if (!v) return '-';
    var d = new Date(String(v).length === 10 ? v + 'T00:00:00+07:00' : v);
    if (isNaN(d)) return String(v);
    var o = { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'long', year: 'numeric' };
    if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return d.toLocaleString('th-TH', o) + (withTime ? ' น.' : '');
  };

  function convert(inp) {
    if (inp.dataset.thai) return;
    var kind = inp.type;
    inp.dataset.thai = kind;

    var wrap = document.createElement('span');
    wrap.style.cssText = 'display:inline-flex;gap:4px;max-width:100%;' + (inp.style.width === 'auto' ? '' : 'width:100%;');
    function mk(flex, first) {
      var s = document.createElement('select');
      s.className = inp.className;
      s.style.flex = flex; s.style.minWidth = '0'; s.style.width = 'auto';
      s.add(new Option(first, ''));
      wrap.appendChild(s);
      return s;
    }
    var dS = kind === 'date' ? mk('1', 'วัน') : null;
    var mS = mk('2', 'เดือน');
    var yS = mk('1.5', 'ปี พ.ศ.');
    TH.forEach(function (n, i) { mS.add(new Option(n, pad2(i + 1))); });
    var yn = new Date().getFullYear();
    for (var y = yn + 1; y >= yn - 2; y--) yS.add(new Option('พ.ศ. ' + (y + 543), String(y)));

    function fillDays(keep) {
      if (!dS) return;
      var cur = keep || dS.value;
      var n = daysIn(Number(yS.value) || yn, Number(mS.value) || 1);
      dS.length = 1;
      for (var d = 1; d <= n; d++) dS.add(new Option(String(d), pad2(d)));
      if (cur) dS.value = Number(cur) <= n ? cur : pad2(n);
    }
    function fromInput() {
      var v = desc.get.call(inp) || '';
      if (v.length < 7) { if (dS) dS.value = ''; mS.value = ''; yS.value = ''; return; }
      var yy = v.slice(0, 4);
      if (!hasOpt(yS, yy)) yS.add(new Option('พ.ศ. ' + (Number(yy) + 543), yy));
      yS.value = yy; mS.value = v.slice(5, 7);
      if (dS) fillDays(v.slice(8, 10));
    }
    function toInput() {
      if (dS) fillDays();
      var ok = yS.value && mS.value && (!dS || dS.value);
      desc.set.call(inp, ok ? yS.value + '-' + mS.value + (dS ? '-' + dS.value : '') : '');
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }

    Object.defineProperty(inp, 'value', {
      configurable: true,
      get: function () { return desc.get.call(inp); },
      set: function (v) { desc.set.call(inp, v); fromInput(); }
    });
    [dS, mS, yS].forEach(function (s) { if (s) s.addEventListener('change', toInput); });

    inp.style.display = 'none';
    inp.parentNode.insertBefore(wrap, inp.nextSibling);
    if (dS) fillDays();
    fromInput();
  }

  function scan() {
    document.querySelectorAll('input[type=date]:not([data-thai]),input[type=month]:not([data-thai])')
      .forEach(convert);
  }
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();