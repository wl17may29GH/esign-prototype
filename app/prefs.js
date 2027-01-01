/* 個人偏好：字體大小、選單收合、深淺色 */

/* 字體大小以 Word 的字號計，內文預設 14 號；標題和輔助文字依固定比例跟著縮放。並依「放大後還剩多少空間」決定用哪種排版，不只看螢幕寬度 */
const SIZES = [11, 12, 13, 14, 15, 16, 18, 20];
const SKEY = 'esign-pt' + BOX;
const NKEY = 'esign-nav' + BOX;
const TKEY = 'esign-theme' + BOX;
const THEMES = [['', '跟隨裝置', '跟隨裝置的深淺色設定'], ['light', '淺色', '淺色'], ['dark', '深色', '深色']];

/* 外觀沒有選擇時跟著裝置的深淺色。字體和外觀跟著帳號；還沒設定過的帳號，沿用這個瀏覽器上次的選擇 */
let pt = 14, theme = '', navOff = false, size = pt * 4 / 3;

try { navOff = localStorage.getItem(NKEY) === '1'; } catch {}

function lastPrefs() {
  const p = { pt: 14, theme: '' };
  try {
    const n = Number(localStorage.getItem(SKEY)), v = localStorage.getItem(TKEY);
    if (SIZES.includes(n)) p.pt = n;
    if (v === 'light' || v === 'dark') p.theme = v;
  } catch {}
  return p;
}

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

/* 登入前（on 為 false）一律用預設的字體大小和外觀 */
function applyPrefs(on) {
  const p = on ? { ...lastPrefs(), ...ui.prefs?.[ui.me] } : { pt: 14, theme: '' };
  const r = document.documentElement;
  pt = p.pt;
  theme = p.theme;
  size = pt * 4 / 3;
  if (theme) r.dataset.theme = theme; else delete r.dataset.theme;
  fit();
}

function setPref(o) {
  (ui.prefs ||= {})[ui.me] = { ...ui.prefs[ui.me], ...o };
  try {
    if (o.pt) localStorage.setItem(SKEY, o.pt);
    if (o.theme) localStorage.setItem(TKEY, o.theme); else if (o.theme === '') localStorage.removeItem(TKEY);
  } catch {}
  applyPrefs(true);
}

const setTheme = v => setPref({ theme: v });
const setSize = n => setPref({ pt: SIZES.includes(Number(n)) ? Number(n) : 14 });

applyPrefs(!!ui.on);

/* 個人設定頁的字體大小與背景顏色 */
const prefs = () =>
  `<div class="l" id="fsl">字體大小</div><div class="fs" role="group" aria-labelledby="fsl">` +
    `${btn('size', 'A−', { d: -1 }, '', `aria-label="縮小字體"${pt === SIZES[0] ? ' disabled' : ''}`)}` +
    `<select id="fsz" aria-label="字體大小">${opt(SIZES.map(n => [n, n === 14 ? '14 號 預設' : `${n} 號`]), pt)}</select>` +
    `${btn('size', 'A＋', { d: 1 }, '', `aria-label="放大字體"${pt === SIZES.at(-1) ? ' disabled' : ''}`)}</div>` +
    `<div class="l" id="thl">背景顏色</div><div class="thm" role="group" aria-labelledby="thl">` +
    THEMES.map(([k, n, full]) => btn('theme', n, { t: k }, '', `id="thm-${k || 'auto'}" title="${full}" aria-label="${full}" aria-pressed="${theme === k}"`)).join('') +
    `</div>`;
