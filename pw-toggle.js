(function () {
  const css = document.createElement('style');
  css.textContent = `
    .pw-wrap{position:relative;display:block;width:100%}
    .pw-wrap>input{display:block;width:100%;margin:0 !important;padding-right:52px !important;box-sizing:border-box}
    .pw-eye{position:absolute;top:0;right:0;bottom:0;width:48px;margin:0;padding:0;min-height:0;
            display:flex;align-items:center;justify-content:center;background:none;border:0;
            font-size:20px;line-height:1;cursor:pointer;opacity:.55;color:inherit}
    .pw-eye.on{opacity:1}`;
  document.head.appendChild(css);

  function add(inp) {
    if (inp.dataset.pwEye) return;
    inp.dataset.pwEye = '1';
    const w = document.createElement('span');
    w.className = 'pw-wrap';
    w.style.margin = getComputedStyle(inp).margin;
    inp.parentNode.insertBefore(w, inp);
    w.appendChild(inp);

    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pw-eye';
    b.tabIndex = -1;
    const set = show => {
      inp.type = show ? 'text' : 'password';
      b.textContent = show ? '🙈' : '👁';
      b.classList.toggle('on', show);
      b.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
    };
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => set(inp.type === 'password'));
    if (inp.form) inp.form.addEventListener('submit', () => set(false));
    w.appendChild(b);
    set(false);
  }

  const scan = root => root.querySelectorAll && root.querySelectorAll('input[type=password]').forEach(add);
  const start = () => {
    scan(document);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      if (n.matches && n.matches('input[type=password]')) add(n); else scan(n);
    }))).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();