// วันที่ภาษาไทย/พ.ศ.: ฟังก์ชันจัดรูปแบบ + แปลงช่องวันที่ของเบราว์เซอร์
(function () {
  var TH = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
            'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  var TZ = 'Asia/Bangkok';
  function toD(v) {
    if (v === null || v === undefined || v === '') return null;
    var s = String(v);
    var d = new Date(s.length === 10 ? s + 'T00:00:00+07:00' : v);
    return isNaN(d) ? null : d;
  }
  window.thD = function (v) {
    var d = toD(v); if (!d) return '-';
    return d.toLocaleDateString('th-TH', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
  };
  window.thT = function (v) {
    var d = (v === undefined) ? new Date() : toD(v); if (!d) return '-';
    return d.toLocaleTimeString('th-TH', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }) + ' น.';
  };
  window.thDT = function (v) { var d = toD(v); return d ? thD(d) + ' ' + thT(d) : '-'; };
  window.thM = function (v) {
    var s = String(v || ''); if (s.length < 7) return s || '-';
    return TH[Number(s.slice(5, 7)) - 1] + ' ' + (Number(s.slice(0, 4)) + 543);
  };
  window.thDateText = function (v, withTime) { return withTime ? thDT(v) : thD(v); };

  // ---------- แปลงช่อง type=date / type=month ----------
  var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var descD = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'valueAsDate');
  function pad2(n) { return String(n).padStart(2, '0'); }
  function daysIn(y, m) { return new Date(y, m, 0).getDate(); }
  function hasOpt(sel, v) { return Array.prototype.some.call(sel.options, function (o) { return o.value === v; }); }

  function convert(inp) {
    if (inp.dataset.thai) return;
    var kind = inp.type;
    inp.dataset.thai = kind;

    // ขนาดเท่าช่องเดิมของหน้านั้น
    var cs = getComputedStyle(inp);
    var look = {
      padding: cs.padding, fontSize: cs.fontSize, fontFamily: cs.fontFamily,
      borderRadius: cs.borderRadius, boxSizing: 'border-box'
    };
    if (/px/.test(cs.height) && parseFloat(cs.height) > 20) look.minHeight = cs.height;

    var wrap = document.createElement('span');
    wrap.style.cssText = 'display:inline-flex;gap:6px;max-width:100%;' + (inp.style.width === 'auto' ? '' : 'width:100%;');
    function mk(flex, first) {
      var s = document.createElement('select');
      s.className = inp.className;
      Object.keys(look).forEach(function (k) { s.style[k] = look[k]; });
            s.style.flex = flex; s.style.width = 'auto'; s.style.cursor = 'pointer';
      s.style.minWidth = first === 'ปี' ? '84px' : (first === 'วัน' ? '60px' : '0');
      s.style.paddingLeft = '8px'; s.style.paddingRight = '8px';
      s.disabled = inp.disabled;
      if (inp.required) s.required = true;
      s.add(new Option(first, ''));
      wrap.appendChild(s);
      return s;
    }
    var dS = kind === 'date' ? mk('1', 'วัน') : null;
    var mS = mk('2', 'เดือน');
    var yS = mk('1.3', 'ปี');
    inp.required = false;
    TH.forEach(function (n, i) { mS.add(new Option(n, pad2(i + 1))); });
    var yn = new Date().getFullYear();
    for (var y = yn + 1; y >= yn - 3; y--) yS.add(new Option(String(y + 543), String(y)));

    // สร้างรายการวันใหม่เฉพาะตอนจำนวนวันเปลี่ยน (ไม่ให้รายการที่เปิดอยู่ปิดเอง)
    function fillDays(keep) {
      if (!dS) return;
      var cur = keep || dS.value;
      var n = daysIn(Number(yS.value) || yn, Number(mS.value) || 1);
      if (dS.options.length !== n + 1) {
        dS.length = 1;
        for (var d = 1; d <= n; d++) dS.add(new Option(String(d), pad2(d)));
      }
      if (cur) {
        var want = Number(cur) <= n ? pad2(Number(cur)) : pad2(n);
        if (dS.value !== want) dS.value = want;
      }
    }
    function fromInput() {
      var v = desc.get.call(inp) || '';
      if (v.length < 7) { if (dS) dS.value = ''; mS.value = ''; yS.value = ''; return; }
      var yy = v.slice(0, 4);
      if (!hasOpt(yS, yy)) yS.add(new Option(String(Number(yy) + 543), yy));
      if (yS.value !== yy) yS.value = yy;
      if (mS.value !== v.slice(5, 7)) mS.value = v.slice(5, 7);
      if (dS) fillDays(v.slice(8, 10));
    }
    function toInput() {
      if (dS) fillDays();
      var ok = yS.value && mS.value && (!dS || dS.value);
      if (!ok) {                       // ยังเลือกไม่ครบ: ไม่ล้างช่องที่เลือกไว้
        desc.set.call(inp, '');
        return;
      }
      var v = yS.value + '-' + mS.value + (dS ? '-' + dS.value : '');
      var mx = inp.getAttribute('max') || inp.max, mn = inp.getAttribute('min') || inp.min;
      var fixed = false;
      if (mx && mx.length === v.length && v > mx) { v = mx; fixed = true; if (window.toast) toast('เลือกวันในอนาคตไม่ได้'); }
      if (mn && mn.length === v.length && v < mn) { v = mn; fixed = true; }
      desc.set.call(inp, v);
      if (fixed) fromInput();          // ปรับช่องให้ตรงเฉพาะตอนที่วันถูกเลื่อน
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    Object.defineProperty(inp, 'value', {
      configurable: true,
      get: function () { return desc.get.call(inp); },
      set: function (v) { desc.set.call(inp, v); fromInput(); }
    });
    if (descD) Object.defineProperty(inp, 'valueAsDate', {
      configurable: true,
      get: function () { return descD.get.call(inp); },
      set: function (v) { descD.set.call(inp, v); fromInput(); }
    });
    [dS, mS, yS].forEach(function (s) { if (s) s.addEventListener('change', toInput); });
    inp.style.display = 'none';
    inp.parentNode.insertBefore(wrap, inp.nextSibling);
    if (dS) fillDays();
    fromInput();
  }
  function scan() {
    document.querySelectorAll('input[type=date]:not([data-thai]),input[type=month]:not([data-thai])').forEach(convert);
  }
  function start() {
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();