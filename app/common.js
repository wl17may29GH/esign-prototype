/* 共用元件：日期、提示、按鈕、下拉選單、對話框 */

const day = t => new Date(t).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' });

const when = t => new Date(t).toLocaleString('zh-TW', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
});

const ago = t => {
  const m = (Date.now() - t) / 6e4;
  return m < 2
    ? '剛剛'
    : m < 60
    ? `${Math.floor(m)} 分鐘`
    : m < 1440
    ? `${Math.floor(m / 60)} 小時`
    : `${Math.floor(m / 1440)} 天`;
};

const toast = (m, back) => {
  $('toast').innerHTML = `<span>${esc(m)}</span>${back ? '<button type="button" data-a="takeback">復原</button>' : ''}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { $('toast').innerHTML = ''; prev = null; }, back ? 9000 : 3500);
};

const opt = (l, v, none) =>
  (none == null ? '' : `<option value="">${esc(none)}</option>`) +
    l.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v ?? '') ? ' selected' : ''}>${esc(n)}</option>`).join('');

const btn = (a, t, d = {}, c = '', x = '') =>
  `<button type="button" class="${c}" data-a="${a}" ${Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${
      x
    }>` +
    `${t}</button>`;

const units = () => db.units.map(u => [u.id, u.name, unit(u.parent)?.name || '']);
const people = l => l.map(u => [u.id, u.name, unit(u.unit)?.name || '']);

const uname = id => user(id)?.name || '已移除的人員';
const unames = l => (l || []).map(x => unit(x)?.name || '已移除的單位').join('、');

/* 對話框：開啟與關閉都走這裡，關閉時一併清空 */
const openDlg = html => {
  const g = $('dlg');
  g.innerHTML = html;
  if (!g.open) g.showModal();
  g.scrollTop = 0;
};

const closeDlg = () => {
  const g = $('dlg');
  if (g.open) g.close();
  g.innerHTML = '';
};
