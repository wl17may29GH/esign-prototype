/* 個人偏好：字體大小、選單收合、深淺色 */

/* 字體大小以 Word 的字號計，內文預設 14 號；標題和輔助文字依固定比例跟著縮放。並依「放大後還剩多少空間」決定用哪種排版，不只看螢幕寬度 */
const SIZES = [11, 12, 13, 14, 15, 16, 18, 20];
const SKEY = 'esign-pt' + BOX;
const NKEY = 'esign-nav' + BOX;
const TKEY = 'esign-theme' + BOX;
const THEMES = [['', '跟隨', '跟隨裝置的深淺色設定'], ['light', '淺色', '淺色'], ['dark', '深色', '深色']];

/* 外觀：沒有選擇時跟著裝置的深淺色 */
let theme = '';

try {
  const v = localStorage.getItem(TKEY);
  if (v === 'light' || v === 'dark') theme = v;
} catch {}

const setTheme = v => {
  theme = v;
  const r = document.documentElement;
  if (v) r.dataset.theme = v; else delete r.dataset.theme;
  try { if (v) localStorage.setItem(TKEY, v); else localStorage.removeItem(TKEY); } catch {}
};

setTheme(theme);
let pt = 14, navOff = false;

try {
  const n = Number(localStorage.getItem(SKEY));
  if (SIZES.includes(n)) pt = n;
  navOff = localStorage.getItem(NKEY) === '1';
} catch {}

let size = pt * 4 / 3;

function fit() {
  const r = document.documentElement;
  const z = size / 16;
  const w = innerWidth / z;
  const was = r.dataset.w;
  r.style.fontSize = size + 'px';
  r.dataset.w = [w + (navOff ? 236 : 0) <= 1180 && 'm', w <= 760 && 's', w <= 560 && 'xs', innerHeight / z < 620 && 'short'].filter(Boolean).join(' ');
  r.toggleAttribute('data-nav-off', navOff);
  return was !== r.dataset.w;
}

const setSize = n => {
  pt = SIZES.includes(Number(n)) ? Number(n) : 14;
  size = pt * 4 / 3;
  try { localStorage.setItem(SKEY, pt); } catch {}
  fit();
};

fit();

/* 字體大小與外觀的按鈕，選單和登入頁共用 */
const prefs = () =>
  `<div class="fs" role="group" aria-label="字體大小">` +
    `${btn('size', 'A−', { d: -1 }, '', `aria-label="縮小字體"${pt === SIZES[0] ? ' disabled' : ''}`)}` +
    `<select id="fsz" aria-label="字體大小">${opt(SIZES.map(n => [n, n === 14 ? '14 號 預設' : `${n} 號`]), pt)}</select>` +
    `${btn('size', 'A＋', { d: 1 }, '', `aria-label="放大字體"${pt === SIZES.at(-1) ? ' disabled' : ''}`)}</div>` +
    `<div class="thm" role="group" aria-label="外觀">` +
    THEMES.map(([k, n, full]) => btn('theme', n, { t: k }, '', `id="thm-${k || 'auto'}" title="${full}" aria-label="${full}" aria-pressed="${theme === k}"`)).join('') +
    `</div>`;
