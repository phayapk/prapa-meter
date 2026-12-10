// กล่องเตือนขนาดใหญ่ ใช้ทั้งแอป
// bigAsk = แทน confirm, bigTell = แทน alert, bigText = แทน prompt, bigPassword = ตั้งรหัสผ่านใหม่
(function () {
  var css =
    '.bdWrap{position:fixed;left:0;right:0;top:0;bottom:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;animation:bdF .15s}' +
    '.bdWrap.kb{align-items:flex-start;padding-top:8px}' +
    '.bdWrap.kb .bdIcon{display:none}' +
    '.bdBox{width:100%;max-width:440px;max-height:100%;overflow:auto;box-sizing:border-box;background:#fff;color:#111827;border-radius:22px;padding:24px 20px 20px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:inherit;animation:bdU .18s}' +
    '.bdIcon{font-size:48px;line-height:1;margin-bottom:10px}' +
    '.bdTitle{font-size:24px;font-weight:800;line-height:1.4;white-space:pre-line}' +
    '.bdSub{font-size:19px;line-height:1.4;color:#4b5563;margin-top:2px}' +
    '.bdMsg{font-size:20px;line-height:1.55;color:#374151;white-space:pre-line;margin-top:8px}' +
    '.bdMsg.left{text-align:left}' +
    '.bdLabel{display:block;text-align:left;font-size:19px;font-weight:700;margin:16px 0 0}' +
    '.bdHint{display:block;font-size:16px;font-weight:400;color:#6b7280}' +
    '.bdInput{display:block;width:100%;box-sizing:border-box;margin-top:8px;padding:14px;font-size:22px;border:2px solid #cbd5e1;border-radius:14px;font-family:inherit;background:#fff;color:#111827}' +
    '.bdInput:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 4px rgba(37,99,235,.2)}' +
    '.bdShow{display:flex;align-items:center;gap:12px;margin-top:16px;font-size:19px;cursor:pointer;text-align:left;user-select:none}' +
    '.bdShow input{width:26px;height:26px;margin:0;flex:none}' +
    '.bdState{min-height:26px;margin-top:10px;font-size:18px;font-weight:600;text-align:left}' +
    '.bdState.ok{color:#15803d}.bdState.bad{color:#dc2626}' +
    '.bdBtn{display:block;width:100%;margin:12px 0 0;padding:18px 12px;font-size:22px;font-weight:700;border-radius:16px;border:0;cursor:pointer;font-family:inherit;line-height:1.2}' +
    '.bdBox .bdBtn.first{margin-top:20px}' +
    '.bdOk{background:#1d4ed8;color:#fff}' +
    '.bdDanger{background:#dc2626;color:#fff}' +
    '.bdNo{background:transparent;color:#374151;border:2px solid #cbd5e1}' +
    '.bdDangerText{background:transparent;color:#dc2626;border:2px solid #fca5a5}' +
    '.bdBtn:active{transform:scale(.98)}' +
    '[data-theme=dark] .bdBox{background:#1f2937;color:#f3f4f6}' +
    '[data-theme=dark] .bdMsg{color:#d1d5db}' +
    '[data-theme=dark] .bdSub,[data-theme=dark] .bdHint{color:#9ca3af}' +
    '[data-theme=dark] .bdNo{color:#e5e7eb;border-color:#4b5563}' +
    '[data-theme=dark] .bdInput{background:#111827;color:#f3f4f6;border-color:#4b5563}' +
    '[data-theme=dark] .bdState.ok{color:#4ade80}[data-theme=dark] .bdState.bad{color:#f87171}' +
    '@keyframes bdF{from{opacity:0}}@keyframes bdU{from{transform:translateY(12px) scale(.97);opacity:0}}';
  var st = document.createElement('style'); st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function mk(tag, cls, txt) { var x = document.createElement(tag); x.className = cls; if (txt != null) x.textContent = txt; return x; }

  // ให้กล่องอยู่เหนือแป้นพิมพ์เสมอ
  var vv = window.visualViewport, maxH = 0;
  function follow(wrap) {
    if (!vv) return function () {};
    function fit() {
      maxH = Math.max(maxH, vv.height);
      wrap.style.top = vv.offsetTop + 'px';
      wrap.style.height = vv.height + 'px';
      wrap.style.bottom = 'auto';
      wrap.classList.toggle('kb', vv.height < maxH - 120);
    }
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
    return function () { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }
  function centerOnFocus(i) {
    i.addEventListener('focus', function () { setTimeout(function () { i.scrollIntoView({ block: 'center' }); }, 350); });
  }

  function open(kind, msg, o) {
    o = o || {};
    return new Promise(function (resolve) {
      var text = String(msg == null ? '' : msg), title = o.title, body = text, sub = '';
      if (title == null) {
        var i = text.indexOf('\n');
        if (i > 0 && i <= 80) { title = text.slice(0, i); body = text.slice(i + 1).replace(/^\n+/, ''); }
        else if (text.length <= 80) { title = text; body = ''; }
        else title = '';
      }
      var mm = title && title.match(/^(.*\S)\s*(\([^()]+\))$/);   // วงเล็บท้ายหัวข้อ ขึ้นบรรทัดใหม่
      if (mm) { title = mm[1]; sub = mm[2]; }
      var danger = o.danger != null ? o.danger : /^(ลบ|ระงับ)/.test(text);
      var icon = o.icon != null ? o.icon : (kind === 'tell' ? '' : (danger ? '⚠️' : '❓'));

      var wrap = mk('div', 'bdWrap'), box = mk('div', 'bdBox');
      box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
      if (icon) box.appendChild(mk('div', 'bdIcon', icon));
      if (title) box.appendChild(mk('div', 'bdTitle', title));
      if (sub) box.appendChild(mk('div', 'bdSub', sub));
      if (body) { var b = mk('div', 'bdMsg', body); if (body.indexOf('\n') >= 0) b.classList.add('left'); box.appendChild(b); }
      var inp = null;
      if (kind === 'text') {
        inp = document.createElement('input'); inp.className = 'bdInput';
        inp.type = o.type || 'text';
        inp.value = o.value || ''; inp.placeholder = o.placeholder || '';
        centerOnFocus(inp);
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
      var stop = follow(wrap);

      function done(v) { stop(); wrap.remove(); document.removeEventListener('keydown', key, true); resolve(v); }
      function yes() { done(kind === 'text' ? inp.value : (kind === 'tell' ? undefined : true)); }
      function no() { done(kind === 'text' ? null : (kind === 'tell' ? undefined : false)); }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); no(); }
        else if (e.key === 'Enter' && kind === 'text' && document.activeElement === inp) { e.preventDefault(); yes(); }
      }
      okB.onclick = yes; if (noB) noB.onclick = no;
      wrap.addEventListener('click', function (e) { if (e.target === wrap && kind !== 'text') no(); });
      document.addEventListener('keydown', key, true);
      if (kind === 'tell') setTimeout(function () { okB.focus(); }, 50);   // ไม่เปิดแป้นพิมพ์
    });
  }

  window.bigAsk  = function (m, o) { return open('ask', m, o); };
  window.bigTell = function (m, o) { return open('tell', m, o); };
  window.bigText = function (m, o) { return open('text', m, o); };
  window.bigConfirm = function (title, msg, okText, stayText) {
    return open('ask', msg, { title: title, ok: okText, cancel: stayText, safeFirst: true, icon: '⚠️' });
  };

  // ตั้งรหัสผ่านใหม่: 2 ช่องในกล่องเดียว + แสดงรหัสได้ + ตรวจให้ทันที
  window.bigPassword = function (o) {
    o = o || {};
    var min = o.min || 6;
    return new Promise(function (resolve) {
      var wrap = mk('div', 'bdWrap'), box = mk('div', 'bdBox');
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      box.appendChild(mk('div', 'bdIcon', '🔑'));
      box.appendChild(mk('div', 'bdTitle', o.title || 'เปลี่ยนรหัสผ่าน'));
      function field(label, hint) {
        var l = mk('label', 'bdLabel', label);
        if (hint) l.appendChild(mk('span', 'bdHint', hint));
        var i = document.createElement('input');
        i.className = 'bdInput'; i.type = 'password'; i.autocomplete = 'new-password';
        i.setAttribute('autocapitalize', 'off'); i.spellcheck = false;
        centerOnFocus(i);
        l.appendChild(i); box.appendChild(l);
        return i;
      }
      var p1 = field('รหัสผ่านใหม่', 'อย่างน้อย ' + min + ' ตัวอักษร');
      var p2 = field('พิมพ์รหัสผ่านใหม่อีกครั้ง');
      var sh = mk('label', 'bdShow'), cb = document.createElement('input'); cb.type = 'checkbox';
      sh.appendChild(cb); sh.appendChild(mk('span', '', '👁 แสดงรหัสที่พิมพ์'));
      box.appendChild(sh);
      var state = mk('div', 'bdState'); box.appendChild(state);
      var okB = mk('button', 'bdBtn bdOk first', o.ok || 'บันทึกรหัสใหม่'); okB.type = 'button';
      var noB = mk('button', 'bdBtn bdNo', 'ยกเลิก'); noB.type = 'button';
      box.appendChild(okB); box.appendChild(noB);
      wrap.appendChild(box); document.body.appendChild(wrap);
      var stop = follow(wrap);

      cb.onchange = function () { p1.type = p2.type = cb.checked ? 'text' : 'password'; };
      function check(final) {
        var a = p1.value, b = p2.value;
        state.className = 'bdState'; state.textContent = '';
        if (a && a.length < min && (final || b)) {
          state.className += ' bad'; state.textContent = '✗ สั้นไป ตอนนี้ ' + a.length + ' ตัว (ต้อง ' + min + ' ตัวขึ้นไป)'; return false;
        }
        if (a && b) {
          if (a === b) { state.className += ' ok'; state.textContent = '✓ รหัส 2 ช่องตรงกัน'; return true; }
          state.className += ' bad'; state.textContent = '✗ รหัส 2 ช่องยังไม่ตรงกัน'; return false;
        }
        if (final) { state.className += ' bad'; state.textContent = !a ? '✗ กรุณากรอกรหัสผ่านใหม่' : '✗ กรุณาพิมพ์รหัสอีกครั้งในช่องที่ 2'; }
        return false;
      }
      p1.oninput = p2.oninput = function () { check(false); };
      function done(v) { stop(); wrap.remove(); document.removeEventListener('keydown', key, true); resolve(v); }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); done(null); } }
      okB.onclick = function () { if (check(true)) done(p1.value); };
      noB.onclick = function () { done(null); };
      p1.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); p2.focus(); } });
      p2.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); okB.click(); } });
      document.addEventListener('keydown', key, true);
    });
  };
})();