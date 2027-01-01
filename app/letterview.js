/* 公函的版面預覽與列印 */

/* ---- 公函版面：填寫時即時預覽，簽核時看稿，核決後可依收文者分頁 ---- */
const phrases = (f, data, k, def) => {
  const l = def?.letter?.phrases?.[E.kindOf(def, data)]?.[f.id];
  return l
    ? `<div class="phr" role="group" aria-label="常用語">` +
        `${l.map(x => btn('phrase', esc(x), { t: `${k}-${f.id}`, v: x })).join('')}</div>`
    : '';
};

const LT = () => (ui.lt ||= { mode: '', grid: true, to: '' });
const KD = { up: 'upward', par: 'parallel_downward', contact: 'contact' };

const letterBox = (src, x = '', id = '') =>
  `<div class="a4fit${x}" data-letter="${src}" data-id="${id}"><div class="a4box"></div></div>`;

const letterOf = (src, id) => {
  const c = src !== 'fill' && by(db.cases, id);
  const t = c && mineT(c);
  const def = c ? E.defOf(db, c) : curDef(ui.apply);
  const data = c ? { ...c.data, ...(t ? ui.act.data : {}) } : ui.fill[ui.apply] || {};
  return { c, def, data, kind: def?.letter && E.kindOf(def, data) };
};

function mount() {
  document.querySelectorAll('[data-letter]').forEach(el => {
    const src = el.dataset.letter;
    const { c, def, data, kind } = letterOf(src, el.dataset.id);
    const box = el.firstElementChild;
    if (!kind) {
      box.innerHTML = '<p class="mute">先選「公函類別」，這裡就會顯示公函版面。</p>';
      return;
    }
    const { live } = E.visible(def, data);
    const full = src === 'full' || ui.big;
    const z = LT();
    const done = c?.status === 'done';
    const mode = !full
      ? (done ? 'B' : 'A')
      : z.mode === 'C' && kind !== 'contact'
      ? 'C'
      : z.mode === 'A'
      ? 'A'
      : done
      ? 'B'
      : 'A';
    const keep = scrollY;
    Letter.draw(box, {
      kind: KD[kind],
      usage: { 只發文: 'send', 只回文: 'reply' }[live.l1] || 'both',
      data: live,
      no: c?.no,
      mode,
      to: z.to,
      grid: !full || z.grid,
      sign: db.sign || '校 長　○ ○ ○'
    });
    box.style.zoom = Math.min(1, el.clientWidth / 796) * (full ? (Number(ui.pz) || 100) / 100 : 1);
    if (scrollY !== keep) scrollTo(0, keep);
  });
}

const remount = () => {
  if (!document.querySelector('[data-letter]')) return;
  clearTimeout(mount.t);
  mount.t = setTimeout(mount, 180);
};

function letterPage(c) {
  const z = LT();
  const done = c?.status === 'done';
  const { def, data, kind } = letterOf(c ? 'full' : 'fill', c?.id);
  const modes = [
    ['A', '稿'],
    ...(done ? [['B', kind === 'contact' ? '正式發文' : '正式發文，依收文者分頁']] : []),
    ...(kind === 'contact' ? [] : [['C', '手動輸入受文者']])
  ];
  const now = z.mode && modes.some(m => m[0] === z.mode) ? z.mode : done ? 'B' : 'A';
  return `<div class="row noprint">${btn(c ? 'unprn' : 'small', c ? '返回公文' : '返回填寫', {}, 'link')}` +
    `${c ? btn('prn', '簽核紀錄', { v: 2 }, 'link') : ''}` +
    `${
      window.top === window
        ? btn('print', '列印', {}, 'go push')
        : '<small class="push">原型頁面不能直接列印，這裡先看版面</small>'
    }` +
    `</div>\n<div class="row noprint" style="margin-top:0.625rem"><div class="seg">` +
    `${modes.map(([k, n]) => btn('ltm', n, { v: k }, '', `aria-pressed="${now === k}"`)).join('')}</div><label class="ck">` +
    `<input type="checkbox" id="ltg" data-lt="grid"${z.grid ? ' checked' : ''}>顯示紅色框線（不會印出）</label></div>` +
    `${done ? '' : '<p class="mute noprint" style="margin:0.5rem 0 0">核決後才能看正式發文的版面。</p>'}\n${
      now === 'C'
        ? `<div class="noprint" style="max-width:26rem;margin-top:0.625rem"><label for="ltt">受文者</label>` +
            `<input id="ltt" data-lt="to" value="${esc(z.to)}"></div>`
        : ''
    }\n` +
    `<div class="row noprint" style="margin:0.625rem 0"><label for="pz">預覽縮放</label>` +
    `<input id="pz" type="range" min="100" max="200" step="5" value="${ui.pz || 100}" style="flex:0 1 12rem"><b id="pzv">` +
    `${ui.pz || 100}%</b></div>${letterBox(c ? 'full' : 'fill', '', c?.id)}`;
}

/* 預覽縮放和介面字級分開 */
const pzoom = () => (Number(ui.pz) || 100) / 100 * 16 / size;

/* 列印版面：公文內容、附件、簽核紀錄與每次會簽意見 */
function printable(c) {
  const def = E.defOf(db, c);
  const { shown } = E.visible(def, c.data);
  const f = def.fields.filter(f => E.isInput(f) && f.type !== 'file' && shown.has(f.id) && !E.isEmpty(c.data[f.id]));
  const files = E.filesOf(db, c);
  const all = { log: c.log.filter(l => !l.void && !['pull', 'urgent'].includes(l.type)), co: c.co || [] };
  const run = ui.full ? all : E.lastRun(c);
  const nb = c.log.filter(l => l.type === 'back' && !l.ev && !l.void).length;
  const nc = c.log.filter(l => l.type === 'back' && l.ev && !l.void).length;
  const hist = [
    nb && `流程退回 ${nb} 次`,
    nc && `會簽退回 ${nc} 次`,
    c.log.some(l => l.type === 'restore') && `系統還原 ${c.log.filter(l => l.type === 'restore').length} 次`
  ].filter(Boolean).join('、');
  const tbl = (h, l) =>
    `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>` +
      `${l.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const row = l => [lname(l), verb(l), l.text || '', when(l.at)];
  const main = run.log.filter(l => l.user && !l.ev);
  return `<div class="row noprint">${btn('unprn', '返回公文', {}, 'link')}` +
    `${def.letter ? btn('prn', '公函版面', { v: 1 }, 'link') : ''}` +
    `${
      window.top === window
        ? btn('print', '列印', {}, 'go push')
        : '<small class="push">原型頁面不能直接列印，這裡先看版面</small>'
    }` +
    `</div>` +
    `${
      hist
        ? `<div class="seg noprint" style="margin-top:0.625rem">` +
            `${btn('full', '最後一次流程', { v: 0 }, '', `aria-pressed="${!ui.full}"`)}` +
            `${btn('full', '完整歷程', { v: 1 }, '', `aria-pressed="${!!ui.full}"`)}</div>`
        : ''
    }` +
    `<div class="row noprint" style="margin-top:0.625rem"><label for="pz">預覽縮放</label>` +
    `<input id="pz" type="range" min="100" max="200" step="5" value="${ui.pz || 100}" style="flex:0 1 12rem"><b id="pzv">` +
    `${ui.pz || 100}%</b></div><article class="sheet" style="zoom:${pzoom()}"><h1>${esc(by(db.forms, c.form)?.name)}</h1><p>` +
    `${esc(c.no || '尚未編號')}，${esc(unit(user(c.by)?.unit)?.name || '')} ${esc(uname(c.by))}，${esc(
      new Date(c.at).toLocaleDateString('zh-TW')
    )}，${esc(CS[c.status] === '等你修正' ? '退回修正中' : CS[c.status])}` +
    `</p>\n<table class="kv"><tbody>` +
    `${f.map(f => `<tr><th>${esc(f.label)}</th><td>${show(f, c.data[f.id])}</td></tr>`).join('')}</tbody>` +
    `</table>\n${
      files.length
        ? `<h2>附件</h2>` +
            tbl(['單位', '檔名', '上傳者', '時間'], [...new Set(files.map(x => x.unit))].flatMap(u => files.filter(
              x => x.unit === u
            )).map(x => [unit(x.unit)?.name || '', x.doc ? `${x.doc}：${x.name}` : x.name, uname(x.by), when(x.at)]))
        : ''
    }\n` +
    `<h2>${ui.full && hist ? '完整簽核歷程' : '簽核紀錄'}</h2>` +
    `${hist && !ui.full ? `<p>本公文曾${hist}。這裡只列最後一次流程，完整紀錄保留在系統。</p>` : ''}` +
    `${tbl(['關卡', '人員', '結果', '意見', '時間'], main.map(l => [l.name || '申請', ...row(l)]))}\n${run.co.map(
      e =>
        `<h2>第 ${e.n} 次會簽意見</h2><p>${esc(uname(e.by))}發動，${when(e.at)}</p>` +
          tbl(['單位', '人員', '結果', '意見', '時間'], run.log.filter(l => l.ev === e.n && l.unit && l.user).map(
            l => [unit(l.unit)?.name || '', ...row(l)]
          ))
    ).join('')}` +
    `</article>`;
}
