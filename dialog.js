// กล่องเตือนขนาดใหญ่ ใช้ทั้งแอป
// bigAsk = แทน confirm, bigTell = แทน alert, bigText = แทน prompt
(function () {
  var css =
    '.bdWrap{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;animation:bdF .15s}' +
    '.bdBox{width:100%;max-width:440px;max-height:calc(100dvh - 40px);overflow:auto;box-sizing:border-box;background:#fff;color:#111827;border-radius:22px;padding:26px 20px 20px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:inherit;animation:bdU .18s}' +
    '.bdIcon{font-size:48px;line-height:1;margin-bottom:10px}' +
    '.bdTitle{font-size:24px;font-weight:800;line-height:1.4;margin-bottom:8px;white-space:pre-line}' +
    '.bdMsg{font-size:20px;line-height:1.55;color:#374151;white-space:pre-line;margin-bottom:4px}' +
    '.bdMsg.left{text-align:left}' +
    '.bdInput{width:100%;box-sizing:border-box;margin-top:12px;padding:14px;font-size:20px;border:2px solid #cbd5e1;border-radius:14px;font-family:inherit}' +
    '.bdBtn{display:block;width:100%;margin:12px 0 0;padding:18px 12px;font-size:22px;font-weight:700;border-radius:16px;border:0;cursor:pointer;font-family:inherit;line-height:1.2}' +
    '.bdBox .bdBtn.first{margin-top:20px}' +
    '.bdOk{background:#1d4ed8;color:#fff}' +
    '.bdDanger{background:#dc2626;color:#fff}' +
    '.bdNo{background:transparent;color:#374151;border:2px solid #cbd5e1}' +
    '.bdDangerText{background:transparent;color:#dc2626;border:2px solid #fca5a5}' +
    '.bdBtn:active{transform:scale(.98)}' +
    '[data-theme=dark] .bdBox{background:#1f2937;color:#f3f4f6}' +
    '[data-theme=dark] .bdMsg{color:#d1d5db}' +
    '[data-theme=dark] .bdNo{color:#e5e7eb;border-color:#4b5563}' +
    '[data-theme=dark] .bdInput{background:#111827;color:#f3f4f6;border-color:#4b5563}' +
    '@keyframes bdF{from{opacity:0}}@keyframes bdU{from{transform:translateY(12px) scale(.97);opacity:0}}';
  var st = document.createElement('style'); st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function mk(tag, cls, txt) { var x = document.createElement(tag); x.className = cls; if (txt != null) x.textContent = txt; return x; }

  function open(kind, msg, o) {
    o = o || {};
    return new Promise(function (resolve) {
      var text = String(msg == null ? '' : msg), title = o.title, body = text;
      if (title == null) {
        var i = text.indexOf('\n');
        if (i > 0 && i <= 80) { title = text.slice(0, i); body = text.slice(i + 1).replace(/^\n+/, ''); }
        else if (text.length <= 80) { title = text; body = ''; }
        else title = '';
      }
      var danger = o.danger != null ? o.danger : /^(ลบ|ระงับ)/.test(text);
      var icon = o.icon != null ? o.icon : (kind === 'tell' ? '' : (danger ? '⚠️' : '❓'));

      var wrap = mk('div', 'bdWrap'), box = mk('div', 'bdBox');
      box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
      if (icon) box.appendChild(mk('div', 'bdIcon', icon));
      if (title) box.appendChild(mk('div', 'bdTitle', title));
      if (body) { var b = mk('div', 'bdMsg', body); if (body.indexOf('\n') >= 0) b.classList.add('left'); box.appendChild(b); }
      var inp = null;
      if (kind === 'text') {
        inp = document.createElement('input'); inp.className = 'bdInput';
        inp.value = o.value || ''; inp.placeholder = o.placeholder || '';
                if (o.type) inp.type = o.type;
        box.appendChild(inp);
      }
      var okB = mk('button', 'bdBtn ' + (danger ? 'bdDanger' : 'bdOk'), o.ok || 'ตกลง'); okB.type = 'button';
      var noB = kind === 'tell' ? null : mk('button', 'bdBtn bdNo', o.cancel || 'ยกเลิก');
      if (noB) noB.type = 'button';
      if (o.safeFirst && noB) {
        noB.className = 'bdBtn bdOk first'; okB.className = 'bdBtn bdDangerText';
        box.appendChild(noB); box.appendChild(okB);
      } else {
        okB.classList.add('first'); box.appendChild(okB); if (noB) box.appendChild(noB);
      }
      wrap.appendChild(box); document.body.appendChild(wrap);

      function done(v) { wrap.remove(); document.removeEventListener('keydown', key, true); resolve(v); }
      function yes() { done(kind === 'text' ? inp.value : (kind === 'tell' ? undefined : true)); }
      function no() { done(kind === 'text' ? null : (kind === 'tell' ? undefined : false)); }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); no(); }
        else if (e.key === 'Enter' && kind === 'text') { e.preventDefault(); yes(); }
      }
      okB.onclick = yes; if (noB) noB.onclick = no;
      wrap.addEventListener('click', function (e) { if (e.target === wrap && kind !== 'text') no(); });
      document.addEventListener('keydown', key, true);
      setTimeout(function () { if (inp) inp.focus(); else if (kind === 'tell') okB.focus(); }, 50);
    });
  }

  window.bigAsk  = function (m, o) { return open('ask', m, o); };
  window.bigTell = function (m, o) { return open('tell', m, o); };
  window.bigText = function (m, o) { return open('text', m, o); };
  // ใช้กับปุ่มกลับในหน้าจด: ปุ่ม "อยู่หน้านี้ต่อ" อยู่บน
  window.bigConfirm = function (title, msg, okText, stayText) {
    return open('ask', msg, { title: title, ok: okText, cancel: stayText, safeFirst: true, icon: '⚠️' });
  };
})();