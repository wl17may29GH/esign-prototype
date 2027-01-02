/* 登入、同意書、整頁重畫與換頁 */

/* 登入與首次簽署：還沒完成時只顯示這兩頁，不顯示選單和公文。正式版改由校內單一登入，這裡不收密碼 */
const gate = () => !ui.on ? 'login' : E.consentOf(db, ui.me, Consent.current.ver) ? '' : 'consent';

/* 標誌只放系統名稱，不含校名（學校另有官方標誌）。淺色與深色各一張，由樣式依目前背景顯示其中一張。
   登入與同意書頁用完整標誌；選單太窄，改用圓形圖案加文字，避免標誌裡的英文太小 */
const logo = (f, w, h, label) => `<span class="logo" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>` +
  ['light', 'dark'].map(k => `<img class="on-${k}" src="img/${f}-${k}.svg" alt="" width="${w}" height="${h}" decoding="sync">`).join('') + '</span>';
const TEST = `<i class="tag">測試版 ${APP_VER}</i>`;
const BANNER = `<div class="brand">${logo('node-logo', 1455, 252, 'node 電子核簽平台 Electronic Approval Platform')}${TEST}</div>`;
const BRAND = `<div class="brand">${logo('node-emblem', 400, 400, '')}<span class="bn"><b>node</b><strong>電子核簽平台</strong><small>Electronic Approval Platform</small>${TEST}</span></div>`;

const GATE = {
  login: () => {
    const g = [...db.units, { id: '', name: '未指定單位' }].map(n => [
      n.name,
      db.users.filter(u => (unit(u.unit)?.id || '') === n.id)
    ]).filter(x => x[1].length);
    const on = ui.lu || ui.me;
    return `<section class="gate lg">${BANNER}` +
      `${ui.bye ? '<p role="status"><b>已登出</b></p>' : ''}<h1>登入</h1><label for="lu">示範帳號</label>` +
      `<select id="lu">` +
      `${g.map(([n, l]) => `<optgroup label="${esc(n)}">${opt(l.map(u => [u.id, u.name]), on)}</optgroup>`).join('')}</select>` +
      `${btn('login', '登入', {}, 'go')}` +
      `<p class="mute">這是測試版，不需要密碼，請勿輸入校內帳號或個資。正式版會改用校內單一登入。</p></section>`;
  },
  consent: () => {
    const u = me(), old = E.consentOf(db, ui.me);
    return `<section class="gate">${BANNER}` +
      `<p>` +
      `${esc(u.name)}，${old ? '同意書已改版，請重新閱讀並簽署。' : '第一次使用前，請先閱讀並簽署同意書。每個帳號只需簽一次。'}` +
      `</p><h1>${esc(Consent.current.title)}</h1><p class="mute">請在下方視窗內上下捲動，閱讀全文。</p>` +
      `<div class="cstx" id="cstx" tabindex="0" role="region" aria-label="${esc(Consent.current.title)}全文">${Consent.html(Consent.current)}</div>\n` +
      `<div class="box sg"><label class="ck"><input type="checkbox" id="ck"${ui.ck ? ' checked' : ''}` +
      `${ui.ckerr ? ' aria-invalid="true" aria-describedby="cke"' : ''}><span>我已閱讀、瞭解並同意以上內容</span></label>` +
      `${ui.ckerr ? '<p class="red" id="cke" role="alert">請先勾選同意，才能簽署。</p>' : ''}` +
      `<p class="mute">簽署人：${esc(u.name)}，${esc(unit(u.unit)?.name || '未指定單位')}。系統會記錄帳號、時間和同意書全文。</p>` +
      `<div class="row">${btn('agree', '同意並簽署', {}, 'go')}${btn('logout', '不同意，登出')}</div>` +
      `<p class="mute" style="margin:0.875rem 0 0">測試版只示範流程，簽署沒有實際效力。資料只存在這個瀏覽器，換裝置會再出現；正式版同一帳號換裝置不必重簽。</p>` +
      `</div></section>`;
  }
};

/* 換人時各自保留自己的草稿，並清掉前一個人的畫面狀態 */
function enter(id, stay) {
  if (id !== ui.me) {
    const f = ui.fills ||= {};
    f[ui.me] = ui.fill;
    ui.fill = f[id] || {};
    delete f[id];
    ui.me = id;
  }
  Object.assign(ui, { prn: 0, fl: {}, act: {}, cs: null, rx: null, ro: null, apply: null, sy: 0, q: '', st: '', td: '', sel: '' });
  for (const k of ['ck', 'ckerr', 'lu', 'bye', 'nc', 'keep', 'next', 'cst', 'rxm']) delete ui[k];
  bad = [];
  err = '';
  undo = [];
  prev = null;
  $('toast').innerHTML = '';
  if (!stay) history.replaceState(null, '', '#todo'); else if (history.state?.cs) history.replaceState(null, '');
}

let prefFor = null;

function render() {
  E.remind(db);
  syncAct();
  const g = gate(), r = document.documentElement, who = g ? '' : ui.me;
  if (who !== prefFor) { prefFor = who; applyPrefs(!g); }
  if (g) r.dataset.gate = g; else delete r.dataset.gate;
  if (g) {
    const f = document.activeElement?.id, y = $('cstx')?.scrollTop;
    closeDlg();
    $('side').innerHTML = $('tabs').innerHTML = '';
    $('main').innerHTML = GATE[g]();
    if (y && $('cstx')) $('cstx').scrollTop = y;
    if (f) $(f)?.focus({ preventScroll: true });
    lastPage = page();
    save();
    return;
  }
  const f = document.activeElement?.id;
  const at = document.activeElement?.type === 'search' ? document.activeElement.selectionEnd : null;
  const p = page();
  const n = mine().length + X.inbox(db, ui.me).length;
  const un = db.cases.filter(unread).length;
  const badge = k =>
    k === 'todo' && n
      ? `<span class="n">${n}</span>`
      : k === 'track' && un
      ? `<span class="n">${un}</span>`
      : '';
  const a = (k, c = '') => `<a href="#${k}" class="${c}"${k === p ? ' aria-current="page"' : ''}>${NAV[k]}${badge(k)}</a>`;
  $('side').innerHTML = `${BRAND}` +
    `${btn('nav', '‹ 收起選單', { v: 1 }, 'link navx', 'id="navoff"')}${a('new', p === 'new' ? '' : 'new')}${a('todo')}` +
    `${a('track')}${a('self')}${adm().length ? `<p>管理</p>${adm().map(k => a(k)).join('')}` : ''}<div class="who">` +
    `<div class="acc"><div><b>${esc(me().name)}</b><small>${esc(unit(me().unit)?.name || '未指定單位')}</small></div>` +
    `${btn('logout', '登出')}</div>` +
    `<select id="who" aria-label="切換示範身分">` +
    db.users.map(u =>
      `<option value="${u.id}"${u.id === ui.me ? ' selected' : ''}>${u.id === ui.me ? '切換示範身分' : esc(u.name)}</option>`).join('') +
    `</select></div>`;
  $('tabs').innerHTML = ['todo', 'new', 'track', 'self', ...adm()].map(k =>
    `<a href="#${k}"${k === p ? ' aria-current="page"' : ''}>` +
      `${NAV[k].replace('公文', k === 'new' ? '公文' : '').replace('與查閱', '').replace('單位與', '').replace('個人設定', '設定')}${badge(k)}</a>`).join('');
  $('main').innerHTML = `<div class="navbar noprint">` +
    btn(
      'nav',
      `☰ 選單${n ? ` <span class="n" aria-label="待辦 ${n} 件">${n}</span>` : ''}`,
      { v: 0 },
      '',
      'id="navon" aria-label="展開選單"'
    ) +
    `</div>` +
    (err ? `<div class="err" role="alert"><ul>${err.split('；').map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : '') +
    (E.hasRole(db, ui.me, 'form') ? numWarn() : '') +
    V[p]() +
    `<footer><p><b>node 電子核簽平台</b>　測試版 ${APP_VER}<br>Electronic Approval Platform｜Review, Routing &amp; Management</p>` +
      `<p>這是測試版原型，不是校方正式系統。單位、人員與公文內容都是示範，資料只存在這個瀏覽器，請勿輸入真實公文或個資。${
        ui.ask === 'reset'
          ? `會清除所有修改。${btn('reset', '確定還原', {}, 'link red')}${btn('noask', '取消', {}, 'link')}`
          : btn('ask', '還原示範資料', {}, 'link')
      }` +
      `</p></footer>`;
  if (f) {
    const x = $(f);
    x?.focus({ preventScroll: true });
    if (at != null && x?.type === 'search') x.setSelectionRange(at, at);
  }
  lastPage = p;
  mount();
  save();
}

const top0 = () => scrollTo(0, 0);

/* 回到清單原本的位置；篩選條件不變 */
function toList() {
  const y = ui.sy || 0;
  ui.cs = null;
  ui.prn = 0;
  ui.act = {};
  if (history.state?.cs) history.replaceState(null, '');
  setTimeout(() => scrollTo(0, y));
}

addEventListener('popstate', e => {
  if (lastPage !== page()) return;
  ui.cs = e.state?.cs || null;
  ui.prn = 0;
  ui.act = {};
  render();
  if (!ui.cs) scrollTo(0, ui.sy || 0);
});

let lastPage = '';

function touch(t = ed()) {
  undo.push(JSON.stringify(t));
  if (undo.length > 60) undo.shift();
  ui.json = '';
  return t;
}

const go = h => { if (location.hash.slice(1) === h) render(); else location.hash = h; };
