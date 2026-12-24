// ===== ตั้งค่า: ใช้ค่าเดียวกับใน index.html =====
const SB_URL = 'https://pfxygeegbxcdrgtaafyc.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmeHlnZWVnYnhjZHJndGFhZnljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzMjQ5NDcsImV4cCI6MjEwODkwMDk0N30.kK-sZw_MB8DnH4YQUCUcmmLBL0fEGg2F0o9ke2tzkV0';
const sb = supabase.createClient(SB_URL, SB_KEY);

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => { const v = Number(n || 0); return v.toLocaleString('th-TH', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }); };
const TH_M = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const thMonth = d => { const [y, m] = String(d).split('-').map(Number); return TH_M[m - 1] + ' ' + (y + 543); };
const thDateTime = t => t ? (new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }) + ' ' + new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok' }) + ' น.') : '-';
const todayTH = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });

function toast(msg, ok = true) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div'); t.id = 'toast'; t.className = 'no-print';
    t.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);padding:12px 18px;border-radius:10px;color:#fff;z-index:99999;max-width:90%;font-size:15px';
    document.body.appendChild(t);
  }
  t.style.background = ok ? '#16a34a' : '#dc2626';
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(() => (t.style.display = 'none'), 4500);
}

async function requireLogin() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    document.body.innerHTML = '<p style="padding:20px;font-size:18px">กรุณาเข้าสู่ระบบที่ <a href="index.html">หน้าจดมิเตอร์</a> ก่อน</p>';
    throw new Error('no session');
  }
  const { data: role } = await sb.rpc('my_role');
  return { session, role };
}

// ===== พร้อมเพย์ (มาตรฐาน EMVCo / Thai QR) =====
const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
function crc16(s) {
  let c = 0xFFFF;
  for (let i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
const digitsOnly = s => String(s || '').replace(/\D/g, '');
const validPhone = s => /^0\d{9}$/.test(digitsOnly(s));
function validTaxId(s) {
  const t = digitsOnly(s); if (!/^\d{13}$/.test(t)) return false;
  let sum = 0; for (let i = 0; i < 12; i++) sum += +t[i] * (13 - i);
  return (11 - (sum % 11)) % 10 === +t[12];
}
function promptpayPayload(id, amount) {
  const t = digitsOnly(id);
  let acc = null;
  if (t.length === 13) acc = tlv('02', t);                       // เลขบัตรประชาชน / ผู้เสียภาษี
  else if (t.length === 10) acc = tlv('01', '0066' + t.slice(1)); // เบอร์มือถือ
  if (!acc) return null;
  const amt = Number(amount) > 0;
  const p = tlv('00', '01') + tlv('01', amt ? '12' : '11')
    + tlv('29', tlv('00', 'A000000677010111') + acc)
    + tlv('53', '764') + (amt ? tlv('54', Number(amount).toFixed(2)) : '')
    + tlv('58', 'TH') + '6304';
  return p + crc16(p);
}
function qrImg(text, cls = 'qr') {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return `<img class="${cls}" src="${q.createDataURL(6, 0)}" alt="QR">`;
}
const fmtPhone = s => digitsOnly(s).replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
const maskTax = s => { const t = digitsOnly(s); return t.length === 13 ? t[0] + '-xxxx-xxxxx-' + t.slice(10, 12) + '-' + t[12] : t; };

// ===== จำนวนเงินเป็นตัวอักษร =====
function bahtText(n) {
  const D = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const P = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
  const say = s => {
    s = String(s).replace(/^0+/, ''); if (!s) return '';
    let out = '';
    if (s.length > 6) { out = say(s.slice(0, -6)) + 'ล้าน'; s = s.slice(-6); }
    const L = s.length;
    for (let i = 0; i < L; i++) {
      const k = +s[i], pos = L - i - 1; if (!k) continue;
      if (pos === 0 && k === 1 && L > 1) out += 'เอ็ด';
      else if (pos === 1 && k === 2) out += 'ยี่';
      else if (!(pos === 1 && k === 1)) out += D[k];
      out += P[pos];
    }
    return out;
  };
  const [b, s] = Number(n || 0).toFixed(2).split('.');
  return (say(b) || 'ศูนย์') + 'บาท' + (+s ? say(s) + 'สตางค์' : 'ถ้วน');
}
// ===== ตัวเลือกเดือน/ปี พ.ศ. =====
function fillMonthPicker(mSel, ySel, ym) {
  const [y, m] = (ym || todayTH().slice(0, 7)).split('-').map(Number);
  mSel.innerHTML = TH_M.map((t, i) => `<option value="${String(i + 1).padStart(2, '0')}">${t}</option>`).join('');
  const be = y + 543, now = Number(todayTH().slice(0, 4)) + 543, ys = [];
  for (let k = Math.min(be, now) - 2; k <= Math.max(be, now) + 1; k++) ys.push(k);
  ySel.innerHTML = ys.map(k => `<option value="${k}">พ.ศ. ${k}</option>`).join('');
  mSel.value = String(m).padStart(2, '0'); ySel.value = String(be);
}
const pickerValue = (mSel, ySel) => (Number(ySel.value) - 543) + '-' + mSel.value;
const homeHref = role => role === 'admin' ? 'admin.html' : 'index.html';
// ===== ธนาคาร (รหัส 3 หลัก) =====
const BANKS = [
  ['034', 'ธ.ก.ส.'], ['030', 'ออมสิน'], ['006', 'กรุงไทย'], ['004', 'กสิกรไทย'],
  ['014', 'ไทยพาณิชย์'], ['002', 'กรุงเทพ'], ['025', 'กรุงศรีอยุธยา'], ['011', 'ทหารไทยธนชาต (ttb)'],
  ['033', 'อาคารสงเคราะห์'], ['024', 'ยูโอบี'], ['022', 'ซีไอเอ็มบี ไทย'], ['069', 'เกียรตินาคินภัทร'],
  ['073', 'แลนด์ แอนด์ เฮ้าส์'], ['067', 'ทิสโก้'], ['066', 'อิสลามแห่งประเทศไทย'],
];
const bankLabel = c => (BANKS.find(b => b[0] === c) || ['', ''])[1];

// QR โอนเข้าเลขบัญชีธนาคาร (Thai QR: รหัสธนาคาร + เลขบัญชี)
function bankPayload(code, acc, amount) {
  const c = digitsOnly(code), a = digitsOnly(acc);
  if (c.length !== 3 || a.length < 10 || a.length > 15) return null;
  const amt = Number(amount) > 0;
  const p = tlv('00', '01') + tlv('01', amt ? '12' : '11')
    + tlv('29', tlv('00', 'A000000677010111') + tlv('04', c + a))
    + tlv('53', '764') + (amt ? tlv('54', Number(amount).toFixed(2)) : '')
    + tlv('58', 'TH') + '6304';
  return p + crc16(p);
}
// ===== QR รับเงินจากแอปธนาคาร: ตรวจ แล้วใส่ยอดเงิน =====
function parseTLV(s) {
  const out = []; let i = 0; s = String(s || '');
  while (i < s.length) {
    const id = s.substr(i, 2), n = Number(s.substr(i + 2, 2));
    if (!/^\d{2}$/.test(id) || !Number.isInteger(n) || i + 4 + n > s.length) return null;
    out.push([id, s.substr(i + 4, n)]); i += 4 + n;
  }
  return out;
}
function isThaiQR(s) {
  s = String(s || ''); const t = parseTLV(s); if (!t) return false;
  const crc = t.find(x => x[0] === '63');
  return !!crc && crc16(s.slice(0, -4)) === crc[1].toUpperCase() && t.some(x => x[0] === '58' && x[1] === 'TH');
}
function qrWithAmount(s, amount) {
  const t = parseTLV(s); if (!t) return null;
  const m = new Map(t.filter(x => x[0] !== '63'));
  if (Number(amount) > 0) { m.set('01', '12'); m.set('54', Number(amount).toFixed(2)); }
  const p = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => tlv(k, v)).join('') + '6304';
  return p + crc16(p);
}
const qrName = s => ((parseTLV(s) || []).find(x => x[0] === '59') || [])[1] || '';
const thDate = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' });

// ===== แจ้งเมื่อมีเวอร์ชันใหม่ (ตอนสลับกลับมาที่แอป) =====
(() => {
  if (window.__updChk) return; window.__updChk = true;
  const files = [location.pathname, new URL('common.js', location.href).pathname];
  const sig = async () => {
    try {
      const rs = await Promise.all(files.map(p => fetch(p, { method: 'HEAD', cache: 'no-store' })));
      if (rs.some(r => !r.ok)) return null;
      return rs.map(r => r.headers.get('etag') || r.headers.get('last-modified') || '').join('|');
    } catch (e) { return null; }
  };
  let base = null, hiddenAt = 0, shown = false;
  sig().then(s => { base = s; });
  const check = async () => {
    if (shown) return;
    const s = await sig();
    if (!s) return;
    if (!base) { base = s; return; }
    if (s !== base) show();
  };
  function show() {
    shown = true;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'no-print';
    b.textContent = '🔄 มีเวอร์ชันใหม่ แตะเพื่อโหลด';
    b.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;'
      + 'padding:12px 22px;border:none;border-radius:999px;font:inherit;font-size:16px;font-weight:700;'
      + 'background:var(--pri,#1e88e5);color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer';
    b.onclick = () => location.reload();
    document.body.appendChild(b);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (Date.now() - hiddenAt > 30000) check();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) check(); });
})(); // test update 1
