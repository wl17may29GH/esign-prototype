{
const E = Engine, KEY = 'esign-proto-1', $ = i => document.getElementById(i), by = E.by;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FT = { text: '短文字', textarea: '長文字', number: '數字', date: '日期', select: '選一項', checks: '可選多項', unit: '單位', units: '多個單位', users: '多位人員', table: '明細表', file: '附件', heading: '段落標題', note: '說明文字', sys: '系統帶入', colog: '會簽意見表' };
const ST = { chain: '主管逐級簽核', unit: '交給單位辦理', counter: '多單位會簽', person: '指定人員簽核', auto: '系統自動' };
const AU = { number: '取得公文編號（送出時已取號，可省略）', grant: '分送其他人查閱', notify: '通知所有簽核人員' }, CS = { running: '進行中', returned: '等你修正', done: '已核決', withdrawn: '已撤案' };
const NAV = { todo: '輪到我', new: '開新公文', track: '追蹤與查閱', forms: '設計表單', flows: '設計流程', publish: '發布公文', biz: '業管單位', mail: '郵件通知', windows: '收件窗口', restore: '公文還原', org: '單位與人員', consent: '個資同意書', audit: '後台紀錄' }, ADMIN = { forms: ['form'], flows: ['form'], publish: ['form'], biz: ['sys', 'form'], mail: ['sys', 'form'], windows: ['win'], restore: ['sys'], org: ['sys'], consent: ['sys'], audit: ['sys'] };
const DS = { live: '使用中', stale: '有修改還沒發布', new: '還沒發布', off: '已停用' };
const SLOT = ['select', 'number', 'text', 'date', 'checks', 'unit', 'units', 'users'];
const freshUi = () => ({ v: 2, me: 'u1', q: '', st: '', fill: {}, act: {}, seen: {}, sel: '', tab: 'edit', cs: null, apply: null, form: null, flow: null, doc: null, paste: '', json: '', ins: null });
let S = null, last = '', err = '', undo = [], bad = [], prev = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!S?.db || S.db.schema !== 1) S = { db: makeSeed(), ui: freshUi() };
/* 舊資料升級：校內便簽加入新版本，原有範本、版本、案件都保留 */
if (S.ui.v !== 2) {
  const d = S.db, had = !!d.formTpls;
  if (!(d.look >= 2)) {
    const n = makeSeed(), f = by(d.forms, 'f48'), g = by(n.forms, 'f48');
    d.formTpls ||= []; d.flowTpls ||= [];
    for (const k of ['units', 'users']) for (const x of n[k]) if (!by(d[k], x.id)) d[k].push(x);
    if (!had) for (const x of d.forms) { Object.assign(x, E.split(d, x.draft || E.published(x), x.name, x.id)); delete x.draft; }
    if (!by(d.flowTpls, 'tweasy')) d.flowTpls.push(by(n.flowTpls, 'tweasy'));
    if (f) {
      for (const [k, p, id] of [['formTpls', 'formTpl', 'tff48'], ['flowTpls', 'flowTpl', 'twf48']]) { const old = by(d[k], f[p]); if (old) old.name += '（前一版）'; d[k].push({ ...by(n[k], id), id: id + 'b' }); f[p] = id + 'b'; }
      Object.assign(f, { map: g.map, fill: g.fill, also: g.also, desc: g.desc }); if (f.name === '示範簽呈') f.name = g.name;
      f.versions.push({ ...g.versions[0], id: (f.versions.at(-1)?.id || 0) + 1, at: Date.now() });
    }
  }
  S.ui = { ...freshUi(), me: S.ui.me || 'u1', fill: S.ui.fill || {} };
}
/* 舊資料升級：加入核決提醒的示範人員與公文 */
if (S.db.look !== 3 && !by(S.db.users, 'u19') && by(S.db.units, 'hr')) { S.db.users.push({ ...by(makeSeed().users, 'u19') }); try { S.db = demoOffUnit(S.db); } catch {} }
if (!S.db.demo2) { try { S.db = demoCo(S.db); } catch {} S.db.demo2 = true; }
if (!S.db.deps) { const n = makeSeed(); S.db.deps = n.deps.filter(d => by(S.db.users, d.user) && by(S.db.users, d.to)); S.db.remind = n.remind; }
if (!S.db.demo3) { try { S.db = demoBuy(S.db); } catch {} S.db.demo3 = true; }
if (!S.db.demo4) { try { S.db = demoItem(S.db); } catch {} S.db.demo4 = true; }
if (!S.db.demo5) { try { S.db = demoSplit(S.db); S.db.demo5 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo6) { try { S.db = demoLevel(S.db); S.db.demo6 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo7) { try { S.db = demoLetter(S.db); S.db.demo7 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo8) { try { S.db = demoOwn(S.db); S.db.demo8 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo9) { try { S.db = demoGen(S.db); S.db.demo9 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo10) { try { S.db = demoSecret(S.db); S.db.demo10 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo11) { try { S.db = demoGen(S.db, ['ftel', 'fpress']); S.db.demo11 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo12) { try { S.db = demoBiz(S.db); S.db.demo12 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo13) { try { S.db = demoRoles(S.db); S.db.demo13 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo14) { try { S.db = demoGen(S.db, ['fhesp']); S.db.demo14 = true; } catch (e) { console.warn(e.message); } }
if (!S.db.demo15) { try { S.db = demoMore(S.db); S.db.demo15 = true; } catch (e) { console.warn(e.message); } }
let db, ui;
const bind = () => { db = S.db; ui = S.ui; db.look = 3; }; bind();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
/* 換成新資料後就不能再「復原」到更早的狀態，避免抹掉後台紀錄 */
const setDb = d => { S.db = d; db = d; prev = null; };
const mk = p => p + (++db.n), user = id => by(db.users, id), unit = id => by(db.units, id), me = () => user(ui.me) || db.users[0];
/* 字體大小以 Word 的字號計，內文預設 14 號；標題和輔助文字依固定比例跟著縮放。並依「放大後還剩多少空間」決定用哪種排版，不只看螢幕寬度 */
const SIZES = [11, 12, 13, 14, 15, 16, 18, 20], SKEY = 'esign-pt', NKEY = 'esign-nav', TKEY = 'esign-theme', THEMES = [['', '跟隨', '跟隨裝置的深淺色設定'], ['light', '淺色', '淺色'], ['dark', '深色', '深色']];
/* 外觀：沒有選擇時跟著裝置的深淺色 */
let theme = ''; try { const v = localStorage.getItem(TKEY); if (v === 'light' || v === 'dark') theme = v; } catch {}
const setTheme = v => { theme = v; const r = document.documentElement; if (v) r.dataset.theme = v; else delete r.dataset.theme; try { if (v) localStorage.setItem(TKEY, v); else localStorage.removeItem(TKEY); } catch {} };
setTheme(theme);
let pt = 14, navOff = false; try { const n = Number(localStorage.getItem(SKEY)); if (SIZES.includes(n)) pt = n; navOff = localStorage.getItem(NKEY) === '1'; } catch {}
let size = pt * 4 / 3;
function fit() {
  const r = document.documentElement, z = size / 16, w = innerWidth / z, was = r.dataset.w;
  r.style.fontSize = size + 'px'; r.dataset.w = [w + (navOff ? 236 : 0) <= 1180 && 'm', w <= 760 && 's', w <= 560 && 'xs', innerHeight / z < 620 && 'short'].filter(Boolean).join(' ');
  r.toggleAttribute('data-nav-off', navOff); return was !== r.dataset.w;
}
const setSize = n => { pt = SIZES.includes(Number(n)) ? Number(n) : 14; size = pt * 4 / 3; try { localStorage.setItem(SKEY, pt); } catch {} fit(); };
fit();
const day = t => new Date(t).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' });
const when = t => new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const ago = t => { const m = (Date.now() - t) / 6e4; return m < 2 ? '剛剛' : m < 60 ? `${Math.floor(m)} 分鐘` : m < 1440 ? `${Math.floor(m / 60)} 小時` : `${Math.floor(m / 1440)} 天`; };
const toast = (m, back) => { $('toast').innerHTML = `<span>${esc(m)}</span>${back ? '<button type="button" data-a="takeback">復原</button>' : ''}`; clearTimeout(toast.t); toast.t = setTimeout(() => { $('toast').innerHTML = ''; prev = null; }, back ? 9000 : 3500); };
const opt = (l, v, none) => (none == null ? '' : `<option value="">${esc(none)}</option>`) + l.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v ?? '') ? ' selected' : ''}>${esc(n)}</option>`).join('');
const btn = (a, t, d = {}, c = '', x = '') => `<button type="button" class="${c}" data-a="${a}" ${Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${x}>${t}</button>`;
const units = () => db.units.map(u => [u.id, u.name, unit(u.parent)?.name || '']);
const people = l => l.map(u => [u.id, u.name, unit(u.unit)?.name || '']);
const uname = id => user(id)?.name || '已移除的人員', unames = l => (l || []).map(x => unit(x)?.name || '已移除的單位').join('、');
/* 管理功能依維護單位分工顯示 */
const adm = () => Object.keys(ADMIN).filter(k => ADMIN[k].some(r => E.hasRole(db, ui.me, r)));
const page = () => { const h = location.hash.slice(1); return NAV[h] && (!ADMIN[h] || adm().includes(h)) ? h : 'todo'; };
const title = c => { const d = E.defOf(db, c); if (d.letter) { const l = E.visible(d, c.data).live; if (l.a1 || l.r1) return (l.a1 || l.r1).replace(/\s*\n\s*/g, ' '); } const f = d.fields.find(f => f.type === 'text' && f.label === '主旨') || d.fields.find(f => f.type === 'text' && f.required) || d.fields.find(f => f.type === 'text'); return (f && c.data[f.id]) || by(db.forms, c.form)?.name || '公文'; };
const mineT = c => E.taskOf(db, c, ui.me), since = t => t.back || t.at;
const nowAt = (c, t) => { const p = E.proxiesOf(db, c, t).map(uname).join('、'); return uname(t.user) + (p ? `（${p}代理中）` : ''); };
/* 剛回到這個人手上的會簽中，退回的單位 */
const coBack = (c, t) => { const e = t && c.co?.at(-1); return e && c.tasks.some(x => x.ev === e.n && (x.parent ? x.parent === t.id : t.kind === 'recheck')) ? e.units.filter(u => c.tasks.some(x => x.ev === e.n && x.unit === u && x.status === 'returned')) : []; };
const RET = '<b class="ret">✕ 會簽退回</b>', URG = '<b class="urg">急件</b>', BACK = '<b class="ret">✕ 被退回</b>', ADV = '<b class="adv">幕僚意見</b>';
const backTag = l => `${BACK} ${esc(uname(l.user))}${l.text ? `：${esc(cut(l.text))}` : ''}${/[。！？…]$/.test(l.text || '') ? '' : '。'}`;
/* 清單每件最多兩個標籤，依序是退回、急件、幕僚意見 */
const advTag = (c, ret) => { const l = E.staffSays(db, c, ui.me).at(-1); return l && !(c.urgent && ret) ? `${ADV} ${esc(uname(l.user))}：${esc(cut(l.text))}` : ''; };
const advBox = c => { const l = E.staffSays(db, c, ui.me); return l.length ? `<section class="advs" aria-labelledby="advh"><h2 id="advh">幕僚意見</h2>${l.map(x => `<p>${esc(x.text)}<small>${esc(lname(x))}，${when(x.at)}</small></p>`).join('')}</section>` : ''; };
/* 輪到我的這一件是不是被退回的；自己收回的不算 */
const isRet = (c, t) => t && (t.ret || (t.kind === 'revise' && !c.pulled)), lastBack = c => c.log.findLast(l => (l.type === 'back' && !l.ev && !l.void) || l.type === 'restore'), backWord = c => lastBack(c)?.type === 'restore' ? '還原' : '退回', cut = s => s.length > 40 ? s.slice(0, 40) + '…' : s;
const lname = l => uname(l.user) + (l.proxy ? `（${uname(l.proxy)}代簽）` : '');
const late = (c, t) => { const d = E.due(db, c, t); return d && Date.now() >= d ? Math.floor((Date.now() - d) / 864e5) : -1; };
const lateSay = (c, t) => late(c, t) < 0 ? '' : `，<b class="tag hot" style="display:inline">逾期${late(c, t) ? ` ${late(c, t)} 天` : ''}${t.reminded ? `，已提醒 ${t.reminded} 次` : ''}</b>`;
/* 急件在最前面，其次是退回的，再依等候時間 */
const rankOf = c => (c.urgent ? 2 : 0) + (isRet(c, mineT(c)) || coBack(c, mineT(c)).length ? 1 : 0);
const mine = () => db.cases.filter(mineT).sort((a, b) => rankOf(b) - rankOf(a) || since(mineT(a)) - since(mineT(b)));
const holding = c => [...new Set(c.tasks.filter(t => t.status === 'open').map(t => nowAt(c, t)))].join('、');
const unread = c => db.notes.some(n => n.user === ui.me && n.case === c.id && !(ui.seen[ui.me + c.id] >= n.at));

/* ---- 選人、選單位：輸入文字就能找 ---- */
function pick(id, items, val, attrs, ph) {
  const v = [].concat(val || []), d = Object.entries(attrs).map(([k, x]) => `data-${k}="${esc(x)}"`).join(' ');
  return `<div class="pick">${v.map(x => `<button type="button" class="chip" data-a="unpick" data-v="${esc(x)}" ${d} aria-label="移除 ${esc(items.find(i => i[0] === x)?.[1] || x)}">${esc(items.find(i => i[0] === x)?.[1] || '已移除')} ×</button>`).join('')}<input id="${id}" data-find autocomplete="off" placeholder="${v.length ? '' : ph}" aria-label="${ph}"><ul>${items.filter(i => !v.includes(i[0])).map(i => `<li><button type="button" data-a="pickv" data-v="${esc(i[0])}" data-i="${id}" ${d}>${esc(i[1])} <small>${esc(i[2])}</small></button></li>`).join('') || '<li><small>沒有其他選項</small></li>'}</ul></div>`;
}

/* ---- 欄位 ---- */
const link = s => esc(s).replace(/https:\/\/[^\s<&]+/g, u => `<a href="${u}" target="_blank" rel="noopener">開啟網頁</a>`);
const val = (f, v) => f.type === 'unit' ? unit(v)?.name || v : f.type === 'units' ? unames(v) : f.type === 'users' ? (v || []).map(uname).join('、') : Array.isArray(v) ? v.join('、') : f.type === 'number' && !E.isEmpty(v) ? Number(v).toLocaleString('zh-TW') : v;
const show = (f, v) => f.type === 'table' ? `<div class="scroll"><table class="stack"><tr>${f.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${(v || []).map(r => `<tr>${f.columns.map((c, i) => `<td data-l="${esc(c)}">${esc(r[i])}</td>`).join('')}</tr>`).join('')}</table></div>` : esc(val(f, v));
const segs = f => { const o = f.options || []; return f.type === 'select' && ((o.length <= 4 && o.every(x => x.length <= 10)) || (o.length <= 6 && o.every(x => x.length <= 6))); };
const drop = (a, v, d) => `${[].concat(v || []).map((n, i) => `<div class="file">${esc(n)}${btn('filedel', '移除', { ...d, i }, 'link', `aria-label="移除 ${esc(n)}"`)}</div>`).join('')}<label class="drop"><input type="file" multiple ${a}>${E.isEmpty(v) ? '選擇檔案或拖到這裡' : '再加檔案'}<br><small>檔案只存在這個瀏覽器，不會上傳</small></label>`;
/* 情境要求的附件各有自己的位置 */
const slotsOf = (def, data, f, k) => E.docField(def) !== f.id ? '' : E.docsOf(def, data).map((d, i) => { const l = data['need:' + f.id]?.[d.name] || []; return `<div class="slot${l.length ? ' got' : ''}"><div><b>${esc(d.name)}</b><span class="tag${d.must && !l.length ? ' hot' : ''}">${l.length ? '已附' : d.must ? '必附' : '視情況'}</span></div>${l.map((n, j) => `<div class="file">${esc(n)}${btn('filedel', '移除', { f: f.id, k, need: d.name, i: j }, 'link', `aria-label="移除 ${esc(n)}"`)}</div>`).join('')}<label class="drop"><input type="file" multiple id="${k}-${f.id}-n${i}" data-f="${f.id}" data-k="${k}" data-need="${esc(d.name)}" aria-label="${esc(d.name)}">${l.length ? '再加檔案' : '選擇檔案'}</label></div>`; }).join('');
/* 範例文字帶入後可以直接改；改過的不會被取代 */
const sceneName = (def, data) => data[def.scenes?.field] || '';
function preHtml(def, data, id) {
  if (!E.sceneOf(def, data)) return ''; const s = E.sample(db, def, data, id);
  if (E.isEmpty(s)) return ''; return E.eq(s, data[id]) ? `${sceneName(def, data) ? `依「${esc(sceneName(def, data))}」` : '依範例'}帶入，可以直接修改` : `${data._p ? '你改過這一欄，不會自動替換。' : ''}${btn('sample', sceneName(def, data) ? `改用「${esc(sceneName(def, data))}」的範例` : '改用範例', { id }, 'link')}`;
}
function control(f, v, k) {
  const id = `${k}-${f.id}`, a = `id="${id}" data-f="${f.id}" data-k="${k}"`, t = { f: f.id, k };
  switch (f.type) {
    case 'textarea': return `<textarea ${a}>${esc(v)}</textarea>`;
    case 'number': return `<input ${a} inputmode="decimal" value="${esc(v)}">`;
    case 'date': return `<input ${a} type="date" value="${esc(v)}">`;
    case 'select': return segs(f) ? `<div class="seg" role="group" aria-label="${esc(f.label)}">${(f.options || []).map((o, i) => `<button type="button" id="${id}-${i}" data-a="seg" data-f="${f.id}" data-k="${k}" data-v="${esc(o)}" aria-pressed="${v === o}">${esc(o)}</button>`).join('')}</div>` : `<select ${a}>${opt((f.options || []).map(o => [o, o]), v, '請選擇')}</select>`;
    case 'unit': return pick(id, units(), v, { ...t, one: 1 }, '輸入單位名稱');
    case 'units': return pick(id, units(), v, t, '輸入單位名稱');
    case 'users': return pick(id, people(db.users), v, t, '輸入姓名、職稱或單位');
    case 'checks': return `<div class="checks" role="group" aria-label="${esc(f.label)}">${(f.options || []).map((o, i) => `<label><input type="checkbox" id="${id}-${i}" data-f="${f.id}" data-k="${k}" data-many value="${esc(o)}"${(v || []).includes(o) ? ' checked' : ''}>${esc(o)}</label>`).join('')}</div>`;
    case 'file': return drop(`${a} aria-label="${esc(f.label)}"`, v, { f: f.id, k });
    case 'table': { const rows = v?.length ? v : [[]]; return `<div class="scroll"><table class="stack"><tr>${(f.columns || []).map(c => `<th>${esc(c)}</th>`).join('')}<th></th></tr>${rows.map((r, i) => `<tr>${(f.columns || []).map((c, j) => `<td data-l="${esc(c)}"><input id="${id}-${i}-${j}" aria-label="${esc(c)} 第 ${i + 1} 列" data-f="${f.id}" data-k="${k}" data-r="${i}" data-c="${j}" value="${esc(r[j])}"></td>`).join('')}<td>${rows.length > 1 ? btn('rowdel', '移除', { f: f.id, k, r: i }, 'link') : ''}</td></tr>`).join('')}</table></div>${btn('rowadd', '再加一列', { f: f.id, k }, 'link')}`; }
    default: return `<input ${a} value="${esc(v)}">`;
  }
}
const bag = k => k === 'act' ? (ui.act.data ||= {}) : (ui.fill[k.slice(5)] ||= {});
function block(f, data, k, shown, def, at) {
  const hide = shown.has(f.id) && !E.locked(f, data) ? '' : ' hidden', cls = f.wide || ['heading', 'note', 'table', 'textarea'].includes(f.type) ? ' wide' : '';
  if (f.type === 'heading') return `<h2 class="wide" data-box="${f.id}"${hide}>${esc(f.label)}</h2>`;
  if (f.type === 'note') return `<div class="wide mute" data-box="${f.id}"${hide}>${esc(f.label)}：${link(f.text)}</div>`;
  const plain = ['text', 'textarea', 'number', 'date', 'unit', 'units', 'users'].includes(f.type) || (f.type === 'select' && !segs(f)), e = bad.find(b => b.id === f.id && k === bad.k);
  return `<div class="f${cls}${e ? ' bad' : ''}" data-box="${f.id}"${hide}><${plain ? `label for="${k}-${f.id}"` : 'div class="l"'}>${esc(f.label)}${f.required || (f.type === 'file' && at === 'submit' && def && E.docsOf(def, data).length) ? '' : ' <span class="o">可不填</span>'}</${plain ? 'label' : 'div'}>${at === 'submit' ? phrases(f, data, k, def) : ''}${f.type === 'file' && at === 'submit' && def?.scenes ? slotsOf(def, data, f, k) : ''}${f.type === 'file' && k === 'act' && at === 'submit' ? '' : control(f, data[f.id], k)}${at === 'submit' && def && E.presetIds(def).includes(f.id) ? `<div class="pre" data-pre="${f.id}">${preHtml(def, data, f.id)}</div>` : ''}${def?.letter ? `<div class="tip" data-tip="${f.id}">${esc(E.tips(def, data)[f.id])}</div>` : ''}${e ? `<div class="e">${esc(e.text)}</div>` : ''}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</div>`;
}
/* 一次只看需要填的；少用的欄位收合，能自動帶入的不再問 */
function sheet(def, data, k, at) {
  const { shown } = E.visible(def, data), l = def.fields.filter(f => E.editable(f, at) || (at === 'submit' && ['heading', 'note'].includes(f.type)));
  const main = l.filter(f => !f.more || f.required), more = l.filter(f => f.more && !f.required), n = more.filter(f => !E.isEmpty(data[f.id])).length;
  return `<div class="form" data-form="${k}">${main.map(f => block(f, data, k, shown, def, at)).join('')}</div>${more.length ? `<details class="more" id="more-${k}"${ui['open' + k] || more.some(f => bad.some(b => b.id === f.id)) ? ' open' : ''}><summary>更多選項${n ? `（已填 ${n} 項）` : ''}</summary><div class="form" data-form="${k}">${more.map(f => block(f, data, k, shown, def, at)).join('')}</div></details>` : ''}`;
}
const autos = (def, data) => { const { shown } = E.visible(def, data), l = def.fields.filter(f => shown.has(f.id) && E.locked(f, data) && !['是', '否'].includes(data[f.id])); return l.length ? `已自動帶入：${l.map(f => `${f.label} ${val(f, data[f.id])}`).join('、')}` : ''; };
/* 必填又只有一個選項時直接選好 */
const prep = (def, data) => { E.ctx.user = ui.me; for (const f of def.fields) if (f.type === 'select' && f.required && f.options?.length === 1 && E.isEmpty(data[f.id])) data[f.id] = f.options[0]; return E.preset(db, def, E.derive(def, data)); };

/* ---- 進度 ---- */
const way = l => { let s = null; return `<ol class="way">${l.map(x => { const h = x.stage && x.stage !== s ? x.stage : ''; s = x.stage; return `<li class="${x.st}"><div>${h ? `<small>${esc(h)}</small>` : ''}<b>${esc(x.who)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div></li>`; }).join('')}</ol>`; };
/* 主管用「核准」，承辦與被請來加簽的人用「送出」 */
const signs = (kind, u) => kind !== 'added' && Number(user(u)?.level) >= 2;
const VERB = { submit: '送出', resubmit: '修正後重送', approve: '核准', assign: '交辦', add: '請人加簽', counter: '送會簽', back: '退回', withdraw: '撤案', pull: '撤回修改' };
const verb = l => verb0(l) + (l.keep ? `（不是${unit(l.keep)?.name || '該單位'}主管，選擇仍自行核決）` : l.pass ? `，改送${uname(l.pass)}核決` : '') + (l.next ? `，指定送${uname(l.next)}` : '') + (l.jump ? `（略過${l.jump.map(uname).join('、')}）` : '');
const verb0 = l => l.type === 'restore' ? `${l.late === false ? '' : '核決後'}還原到「${l.target}」` : l.type === 'urgent' ? (l.on ? '設為急件' : '取消急件') : l.type === 'approve' && !signs(l.kind, l.user) ? (l.kind === 'added' ? '送出意見' : '送出') : l.type === 'assign' ? `交給${uname(l.to)}` : l.type === 'add' ? `請${uname(l.to)}加簽` : l.type === 'counter' ? `送${unames(l.units)}會簽` : l.type === 'back' ? `${l.ev ? '會簽退回，交回' : '退回給'}${uname(l.to)}` : l.type === 'entrust' ? `委託${uname(l.to)}代理${l.scope === 'today' ? '今天的所有公文' : '這件公文'}` : l.type === 'unproxy' ? `退回代理，交還${uname(l.to)}` : l.type === 'recall' ? `收回給${uname(l.to)}的代理` : VERB[l.type];
const ownSay = l => `提案單位就是${unit(l.own)?.name || '這個單位'}，不必再送審`;
function progress(c) {
  const l = c.log.filter(x => !x.void && (x.own || (x.user && !['entrust', 'recall', 'unproxy', 'urgent'].includes(x.type)))).map(x => x.own ? { st: 'past', stage: x.name, who: '自動略過', sub: ownSay(x) } : ({ st: ['back', 'restore'].includes(x.type) ? 'past back' : 'past', stage: x.ev ? `${x.name}（第 ${x.ev} 次會簽）` : x.name || '', who: lname(x), sub: `${verb(x)}，${when(x.at)}` }));
  c.tasks.filter(t => ['waiting', 'open'].includes(t.status)).forEach(t => l.push({ st: t.status === 'open' ? 'now' : 'next', stage: t.ev ? `${t.name}（第 ${t.ev} 次會簽）` : t.name, who: nowAt(c, t), sub: t.status === 'open' ? `${t.read ? '處理中' : '還沒開啟'}，已等 ${ago(since(t))}${late(c, t) >= 0 ? '，已逾期' : ''}` : '等候回覆' }));
  if (['running', 'returned'].includes(c.status)) { try { E.ahead(db, c.id).forEach(t => l.push({ st: 'next', stage: t.name, who: uname(t.user) })); } catch {} l.push({ st: 'next', stage: '', who: '全案核決，通知所有簽核人員' }); }
  if (c.status === 'done') l.push({ st: 'past', stage: '', who: '已核決', sub: '所有簽核人員都可查閱' });
  return way(l);
}
const tester = () => me().unit ? me() : db.users.find(u => u.unit && Number(u.level) === 1) || me();
function route(id, data, def) {
  const d0 = def || E.published(by(db.forms, id)), used = new Set((d0?.flow || []).flatMap(s => [s.when, ...(s.rules || []), s.type === 'person' && s.from === 'field' ? s : null]).map(c => c?.field).filter(Boolean)), seen = d0 && E.visible(d0, data).shown;
  const pre = d0?.fields.find(f => f.type === 'select' && f.required && seen.has(f.id) && E.isEmpty(data[f.id]) && (f.id === d0.scenes?.field || used.has(f.id))); if (pre) return `<p class="mute">先選「${esc(pre.label)}」，這裡就會列出簽核人。</p>`;
  try { const nx = !def && ui.act.nx ? (ui.act.nx === '*' ? ui.act.nxto : ui.act.nx) : ''; const c = E.forecast(db, id, def ? tester().id : ui.me, { ...data, ...(nx ? { _next: nx } : {}) }, def); return way([...c.tasks.map(t => ({ st: 'next', stage: t.name, who: uname(t.user) })), { st: 'next', stage: '', who: '全案核決，通知所有簽核人員' }]) + c.log.filter(l => l.own).map(l => `<p class="mute" style="margin-top:0.75rem">已略過「${esc(l.name)}」關卡：${esc(ownSay(l))}。</p>`).join(''); }
  catch (e) { return `<p class="mute">${esc(e.message)}</p>`; }
}

/* ---- 公函版面：填寫時即時預覽，簽核時看稿，核決後可依收文者分頁 ---- */
const phrases = (f, data, k, def) => { const l = def?.letter?.phrases?.[E.kindOf(def, data)]?.[f.id]; return l ? `<div class="phr" role="group" aria-label="常用語">${l.map(x => btn('phrase', esc(x), { t: `${k}-${f.id}`, v: x })).join('')}</div>` : ''; };
const LT = () => (ui.lt ||= { mode: '', grid: true, to: '' }), KD = { up: 'upward', par: 'parallel_downward', contact: 'contact' };
const letterBox = (src, x = '', id = '') => `<div class="a4fit${x}" data-letter="${src}" data-id="${id}"><div class="a4box"></div></div>`;
const letterOf = (src, id) => { const c = src !== 'fill' && by(db.cases, id), t = c && mineT(c), def = c ? E.defOf(db, c) : curDef(ui.apply), data = c ? { ...c.data, ...(t ? ui.act.data : {}) } : ui.fill[ui.apply] || {}; return { c, def, data, kind: def?.letter && E.kindOf(def, data) }; };
function mount() {
  document.querySelectorAll('[data-letter]').forEach(el => {
    const src = el.dataset.letter, { c, def, data, kind } = letterOf(src, el.dataset.id), box = el.firstElementChild; if (!kind) { box.innerHTML = '<p class="mute">先選「公函類別」，這裡就會顯示公函版面。</p>'; return; }
    const { live } = E.visible(def, data), full = src === 'full' || ui.big, z = LT(), done = c?.status === 'done', mode = !full ? (done ? 'B' : 'A') : z.mode === 'C' && kind !== 'contact' ? 'C' : z.mode === 'A' ? 'A' : done ? 'B' : 'A';
    const keep = scrollY; Letter.draw(box, { kind: KD[kind], usage: { 只發文: 'send', 只回文: 'reply' }[live.l1] || 'both', data: live, no: c?.no, mode, to: z.to, grid: !full || z.grid, sign: db.sign || '校 長　○ ○ ○' });
    box.style.zoom = Math.min(1, el.clientWidth / 796) * (full ? (Number(ui.pz) || 100) / 100 : 1); if (scrollY !== keep) scrollTo(0, keep);
  });
}
const remount = () => { if (!document.querySelector('[data-letter]')) return; clearTimeout(mount.t); mount.t = setTimeout(mount, 180); };
function letterPage(c) {
  const z = LT(), done = c?.status === 'done', { def, data, kind } = letterOf(c ? 'full' : 'fill', c?.id), modes = [['A', '稿'], ...(done ? [['B', kind === 'contact' ? '正式發文' : '正式發文，依收文者分頁']] : []), ...(kind === 'contact' ? [] : [['C', '手動輸入受文者']])], now = z.mode && modes.some(m => m[0] === z.mode) ? z.mode : done ? 'B' : 'A';
  return `<div class="row noprint">${btn(c ? 'unprn' : 'small', c ? '返回公文' : '返回填寫', {}, 'link')}${c ? btn('prn', '簽核紀錄', { v: 2 }, 'link') : ''}${window.top === window ? btn('print', '列印', {}, 'go push') : '<small class="push">原型頁面不能直接列印，這裡先看版面</small>'}</div>
  <div class="row noprint" style="margin-top:0.625rem"><div class="seg">${modes.map(([k, n]) => btn('ltm', n, { v: k }, '', `aria-pressed="${now === k}"`)).join('')}</div><label class="ck"><input type="checkbox" id="ltg" data-lt="grid"${z.grid ? ' checked' : ''}>顯示紅色框線（不會印出）</label></div>${done ? '' : '<p class="mute noprint" style="margin:0.5rem 0 0">核決後才能看正式發文的版面。</p>'}
  ${now === 'C' ? `<div class="noprint" style="max-width:26rem;margin-top:0.625rem"><label for="ltt">受文者</label><input id="ltt" data-lt="to" value="${esc(z.to)}"></div>` : ''}
  <div class="row noprint" style="margin:0.625rem 0"><label for="pz">預覽縮放</label><input id="pz" type="range" min="100" max="200" step="5" value="${ui.pz || 100}" style="flex:0 1 12rem"><b id="pzv">${ui.pz || 100}%</b></div>${letterBox(c ? 'full' : 'fill', '', c?.id)}`;
}

/* 預覽縮放和介面字級分開 */
const pzoom = () => (Number(ui.pz) || 100) / 100 * 16 / size;
/* 列印版面：公文內容、附件、簽核紀錄與每次會簽意見 */
function printable(c) {
  const def = E.defOf(db, c), { shown } = E.visible(def, c.data), f = def.fields.filter(f => E.isInput(f) && f.type !== 'file' && shown.has(f.id) && !E.isEmpty(c.data[f.id])), files = E.filesOf(db, c), all = { log: c.log.filter(l => !l.void && !['pull', 'urgent'].includes(l.type)), co: c.co || [] }, run = ui.full ? all : E.lastRun(c);
  const nb = c.log.filter(l => l.type === 'back' && !l.ev && !l.void).length, nc = c.log.filter(l => l.type === 'back' && l.ev && !l.void).length, hist = [nb && `流程退回 ${nb} 次`, nc && `會簽退回 ${nc} 次`, c.log.some(l => l.type === 'restore') && `系統還原 ${c.log.filter(l => l.type === 'restore').length} 次`].filter(Boolean).join('、');
  const tbl = (h, l) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${l.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const row = l => [lname(l), verb(l), l.text || '', when(l.at)], main = run.log.filter(l => l.user && !l.ev);
  return `<div class="row noprint">${btn('unprn', '返回公文', {}, 'link')}${def.letter ? btn('prn', '公函版面', { v: 1 }, 'link') : ''}${window.top === window ? btn('print', '列印', {}, 'go push') : '<small class="push">原型頁面不能直接列印，這裡先看版面</small>'}</div>${hist ? `<div class="seg noprint" style="margin-top:0.625rem">${btn('full', '最後一次流程', { v: 0 }, '', `aria-pressed="${!ui.full}"`)}${btn('full', '完整歷程', { v: 1 }, '', `aria-pressed="${!!ui.full}"`)}</div>` : ''}<div class="row noprint" style="margin-top:0.625rem"><label for="pz">預覽縮放</label><input id="pz" type="range" min="100" max="200" step="5" value="${ui.pz || 100}" style="flex:0 1 12rem"><b id="pzv">${ui.pz || 100}%</b></div><article class="sheet" style="zoom:${pzoom()}"><h1>${esc(by(db.forms, c.form)?.name)}</h1><p>${esc(c.no || '尚未編號')}，${esc(unit(user(c.by)?.unit)?.name || '')} ${esc(uname(c.by))}，${esc(new Date(c.at).toLocaleDateString('zh-TW'))}，${esc(CS[c.status] === '等你修正' ? '退回修正中' : CS[c.status])}</p>
  <table class="kv"><tbody>${f.map(f => `<tr><th>${esc(f.label)}</th><td>${show(f, c.data[f.id])}</td></tr>`).join('')}</tbody></table>
  ${files.length ? `<h2>附件</h2>${tbl(['單位', '檔名', '上傳者', '時間'], [...new Set(files.map(x => x.unit))].flatMap(u => files.filter(x => x.unit === u)).map(x => [unit(x.unit)?.name || '', x.doc ? `${x.doc}：${x.name}` : x.name, uname(x.by), when(x.at)]))}` : ''}
  <h2>${ui.full && hist ? '完整簽核歷程' : '簽核紀錄'}</h2>${hist && !ui.full ? `<p>本公文曾${hist}。這裡只列最後一次流程，完整紀錄保留在系統。</p>` : ''}${tbl(['關卡', '人員', '結果', '意見', '時間'], main.map(l => [l.name || '申請', ...row(l)]))}
  ${run.co.map(e => `<h2>第 ${e.n} 次會簽意見</h2><p>${esc(uname(e.by))}發動，${when(e.at)}</p>${tbl(['單位', '人員', '結果', '意見', '時間'], run.log.filter(l => l.ev === e.n && l.unit && l.user).map(l => [unit(l.unit)?.name || '', ...row(l)]))}`).join('')}</article>`;
}

/* ---- 看公文與決定 ---- */
function paper(c) {
  if (ui.prn) return E.defOf(db, c).letter && ui.prn !== 2 ? letterPage(c) : printable(c);
  const def = E.defOf(db, c), t = mineT(c), live = ['running', 'returned'].includes(c.status), { shown } = E.visible(def, c.data);
  const body = def.fields.filter(f => E.isInput(f) && f.type !== 'file' && shown.has(f.id) && !E.isEmpty(c.data[f.id]) && !(f.type === 'text' && c.data[f.id] === title(c)) && !f.derive?.field && !(t && !ui.act.mode && E.allowed(db, c, t).edit && E.editable(f, t.stage)));
  const says = c.log.filter(l => l.user && l.text && !l.ev && !l.void), files = E.filesOf(db, c), wait = c.tasks.find(x => x.status === 'open');
  const state = c.status === 'returned' ? (c.pulled ? `已撤回，等${uname(c.by)}修改後重新送出` : `被${lastBack(c) ? uname(lastBack(c).user) : ''}${backWord(c)}，等${uname(c.by)}修正`) : c.status === 'done' ? `已核決（${when(c.log.at(-1).at)}）` : c.status === 'withdrawn' ? `已撤案（${when(c.log.findLast(l => l.type === 'withdraw').at)}），不再送簽，紀錄保留` : t ? (t.user !== ui.me ? `你代理${uname(t.user)}。` : '') + (back2(c, t) ? (coBack(c, t).length ? `✕ 會簽退回：${unames(coBack(c, t))}。所有單位都已處理完，由你決定下一步` : '會簽或加簽已回覆，回到你這裡決定') : isRet(c, t) ? `✕ ${lastBack(c) ? uname(lastBack(c).user) : ''}${backWord(c)}到你這裡：${t.name}` : `輪到你：${t.name}`) : `目前在${holding(c)}，已等 ${ago(wait ? since(wait) : c.at)}`;
  return `<article><h1>${c.urgent ? URG + ' ' : ''}${esc(title(c))}</h1><p class="mute">${esc(uname(c.by))}於 ${when(c.at)} 送出，${esc(by(db.forms, c.form)?.name)}，${esc(c.no || '尚未編號')}</p>
  <div class="state${t ? ' me' : ''}${coBack(c, t).length || isRet(c, t) ? ' warn' : ''} row"><b>${esc(state)}</b><span class="push"></span>${E.canPull(c, ui.me) ? btn('pull', '撤回修改', {}, '', 'title="拿回來修改後再送出；下一位開啟前都可以撤回"') : ''}${c.by === ui.me ? `${live ? btn('urgent', c.urgent ? '取消急件' : '設為急件', {}, 'link') : ''}${btn('again', '複製成新公文', { id: c.id }, 'link')}${E.canWithdraw(c, ui.me) ? btn('wdask', '撤案', {}, 'link red', 'title="整案不再辦理，紀錄保留"') : ''}` : ''}${btn('prn', def.letter ? '放大公函或列印' : '列印版面', {}, 'link')}</div>${c.by === ui.me && c.status === 'running' ? `<p class="mute" style="margin-top:-0.75rem">${E.canPull(c, ui.me) ? '要撤案，請先按「撤回修改」。' : '要修改或撤案，請目前的簽核人先退回。'}</p>` : ''}
  ${advBox(c)}${packBox(c)}<div class="doc"><div>${c.status === 'returned' && t ? '' : `${def.letter ? `${letterBox('case', ' cap', c.id)}<details><summary>欄位明細</summary>` : ''}<dl>${body.map(f => `<div class="${f.wide || ['textarea', 'table'].includes(f.type) ? 'wide' : ''}"><dt>${esc(f.label)}</dt><dd>${show(f, c.data[f.id])}</dd></div>`).join('')}</dl>${def.letter ? '</details>' : ''}`}
  ${files.length ? `<div class="hd"><h2>附件</h2>${files.some(x => x.fid) ? btn('dlall', `全部下載（${files.filter(x => x.fid).length} 個）`) : ''}</div>${[...new Set(files.map(x => x.unit))].map(u => `<section class="files"><h3>${esc(unit(u)?.name || '未指定單位')}</h3><ul>${files.filter(x => x.unit === u).map(x => `<li>${x.fid ? btn('dl', esc(x.name), { fid: x.fid, n: x.name }, 'link', `aria-label="下載 ${esc(x.name)}"`) : esc(x.name)}<small>${x.doc ? esc(x.doc) + '，' : ''}${esc(uname(x.by))}，${when(x.at)}${x.fid ? '' : '，只有檔名，沒有檔案'}</small></li>`).join('')}</ul></section>`).join('')}` : ''}${rounds(c)}
  ${says.length ? `<h2>大家的意見</h2>${says.map(l => `<p class="say">${esc(l.text)}<small>${esc(lname(l))}，${verb(l)}，${when(l.at)}</small></p>`).join('')}` : ''}${t ? decide(c, t, def) : ''}</div>
  <aside><h2>進度</h2>${progress(c)}<details><summary>完整紀錄</summary>${c.log.map(l => `<p class="mute" style="margin:0 0 6px">${when(l.at)} ${esc(l.user ? `${lname(l)}${verb(l)}` : l.type === 'skip' ? `略過「${l.name}」，${l.own ? ownSay(l) : l.same ? `${uname(l.same)}剛簽過` : '不符合啟用條件'}` : l.type === 'done' ? '結案' : `${l.name}：${l.text}`)}${l.changes?.length ? `，修改${esc(l.changes.join('、'))}` : ''}${l.void ? '（已撤回）' : ''}</p>`).join('')}</details></aside></div></article>`;
}
/* 秘書室一次取得公文內容和附件，自行用 AI 預審 */
const packBox = c => CasePack.canUse(db, c, ui.me) ? `<section class="box pk">${btn('pack', '下載公文與附件')}<small>供 AI 預審使用的 ZIP。機密公文交給 AI 前，請先確認符合規定。</small></section>` : '';
const back2 = (c, t) => t.kind === 'recheck' || c.tasks.some(x => x.parent === t.id && ['done', 'returned'].includes(x.status));
/* 每次會簽分開列出：誰發動、每個單位的結果與意見 */
const rounds = c => (c.co || []).length ? `<h2>會簽</h2>${[...c.co].reverse().map(e => `<section class="round"><b>第 ${e.n} 次</b><small>${esc(uname(e.by))}發動，${when(e.at)}</small>${(n => n ? `<p style="margin:6px 0 0"><b class="ret">${n} 個單位退回</b></p>` : '')(e.units.filter(u => c.tasks.some(t => t.ev === e.n && t.unit === u && t.status === 'returned')).length)}${e.units.map(u => { const ts = c.tasks.filter(t => t.ev === e.n && t.unit === u), l = c.log.filter(l => l.ev === e.n && l.unit === u && l.user && l.text && !l.void), open = ts.find(t => ['open', 'waiting'].includes(t.status)), st = !ts.length ? (c.status === 'running' ? '依序等候' : '未送出') : open ? `處理中：${uname(open.user)}` : ts.some(t => t.status === 'returned') ? '✕ 退回' : ts.at(-1).status === 'cancelled' ? '已取消' : '已回覆'; return `<div class="cou"><span>${esc(unit(u)?.name || '已移除的單位')}</span><span class="${st === '✕ 退回' ? 'ret' : 'tag'}">${esc(st)}</span>${l.map(l => `<p>${esc(l.text)}<small>${esc(lname(l))}，${verb(l)}，${when(l.at)}</small></p>`).join('')}</div>`; }).join('')}</section>`).join('')}` : '';
const yes = (c, t, data) => { const p = E.pending(db, { ...c, data }, t, user(t.user)); const n = signs(t.kind, t.user) ? '核准' : '送出'; return p.length ? `${n}，先送${unames(p)}會簽` : n; };
/* 下一位：先選好系統建議的人，需要時再改。同一人有多個身分時只列一次 */
const who1 = o => o.user ? `${esc(uname(o.user))}${(r => r.length ? `<small>${esc(r.join('、'))}</small>` : '')(o.roles.filter(x => x !== uname(o.user)))}` : o.end ? '全案核決，結案' : o.back ? `回到${esc(uname(o.back))}<small>發動會簽的人</small>` : o.wait ? '等其他單位回覆' : `進入下一關<small>${esc(o.stage)}：${esc(o.users.map(uname).join('、'))}</small>`;
function nextBox(o) {
  let l = null; try { l = E.nexts(db, o); } catch { return ''; } if (!l) return '';
  const a = ui.act, v = a.nx === '*' || l.some(x => x.id === a.nx) ? a.nx : '', on = l.find(x => x.id === v), self = o.user || user(E.taskOf(db, by(db.cases, o.caseId), ui.me)?.user)?.id;
  return `<div class="l" id="nxl">下一位</div><div class="seg nx" role="group" aria-labelledby="nxl">${l.map(x => btn('nx', who1(x), { v: x.id }, '', `aria-pressed="${v === x.id}"`)).join('')}${btn('nx', '自選<small>指定其他人</small>', { v: '*' }, '', `aria-pressed="${v === '*'}"`)}</div>${v === '*' ? `${pick('nxwho', people(db.users.filter(u => u.id !== self && u.id !== (o.caseId ? by(db.cases, o.caseId).by : self))), a.nxto, { t: 'nxto', one: 1 }, '輸入姓名、職稱或單位')}<small>指定的人簽完後，仍會接著送應簽的主管</small>` : on?.skip?.length ? `<small class="red">會略過${esc(on.skip.map(uname).join('、'))}，並記入簽核紀錄</small>` : ''}`;
}
const nextOf = () => { const a = ui.act; if (a.nx !== '*') return a.nx || undefined; if (!a.nxto) throw Error('請選擇要指定的下一位'); return a.nxto; };
function decide(c, t, def) {
  const can = E.allowed(db, c, t), a = ui.act, at = can.revise ? 'submit' : t.stage, data = { ...c.data, ...a.data }, m = a.mode;
  const who = user(t.user), peers = db.users.filter(u => who.unit && u.unit === who.unit && u.id !== who.id && u.id !== ui.me), edit = (can.revise || can.edit) && def.fields.some(f => E.editable(f, at));
  const note = (ph, req) => `<textarea id="cm" data-act="comment" aria-label="意見" placeholder="${ph}">${esc(a.comment)}</textarea><div class="phr" role="group" aria-label="常用語">${myPhr().map(x => btn('phrase', esc(x), { t: 'cm', v: x })).join('')}${btn('phadd', '存成常用語', {}, 'link')}${btn('phed', '編輯常用語', {}, 'link')}</div>`, go = (type, label, cls = 'go') => `<div class="row">${btn('do', label, { t: type }, cls, type === 'approve' ? 'id="yes"' : '')}${btn('mode', '取消', { m: '' }, 'link')}</div>`;
  const att = `<div><div class="l">附件，可不加。送出後大家都看得到，不能刪除</div>${drop('id="att" data-attach aria-label="加附件"', a.files, { act: 1 })}</div>`;
  const form = edit && !m ? sheet(def, data, 'act', at) : '';
  if (m === 'back' && E.isCo(t)) return `<section class="act"><h2>退回給${esc(uname(E.initiator(c, t)))}</h2><p class="mute" style="margin:0">這是發動會簽的人。其他單位會繼續會簽，全部回覆後再一起決定。</p>${note('請寫下退回的原因')}${go('back', '退回')}</section>`;
  if (m === 'back') return `<section class="act"><h2>退回給誰修正？</h2><div class="seg">${[['applicant', `${uname(c.by)}（申請人）`], ...E.targets(c, t).map(x => [x.id, `${uname(x.user)}（${x.name}，${when(x.doneAt || x.at)} 簽）`])].map(([k, n]) => `<button type="button" data-a="to" data-v="${k}" aria-pressed="${(a.to || 'applicant') === k}">${esc(n)}</button>`).join('')}</div>${note('請寫下需要修正的地方')}${go('back', '退回')}</section>`;
  if (m === 'assign' || m === 'add') return `<section class="act"><h2>${m === 'assign' ? '交給哪位同事辦理？' : '先請誰表示意見？'}</h2>${pick('who2', people(m === 'assign' ? peers : db.users.filter(u => u.id !== ui.me)), a.to, { t: 'to', one: 1 }, '輸入姓名、職稱或單位')}${note('想交代什麼？可不填')}${go(m, m === 'assign' ? '交給這位同事' : '送出，回覆後再回到我這裡')}</section>`;
  if (m === 'counter') return `<section class="act"><h2>要會簽哪些單位？</h2>${pick('who2', units(), a.units, { t: 'units' }, '輸入單位名稱')}${note('想請對方確認什麼？可不填')}${go('counter', '送出會簽')}</section>`;
  if (m === 'entrust') { const k = mine().filter(x => mineT(x).user === ui.me).length; return `<section class="act"><h2>委託誰代理？</h2>${pick('who2', people(db.users.filter(u => u.id !== ui.me && u.id !== c.by)), a.to, { t: 'to', one: 1 }, '輸入姓名、職稱或單位')}<div class="seg">${[['one', '只有這件'], ['today', `今天的所有公文（目前 ${k} 件）`]].map(([v, n]) => btn('scope', n, { v }, '', `aria-pressed="${(a.scope || 'one') === v}"`)).join('')}</div><p class="mute" style="margin:0">委託後你仍可自己處理，也可以隨時收回。</p>${note('想交代什麼？可不填')}${go('entrust', '委託代理')}</section>`; }
  if (m === 'unproxy') return `<section class="act"><h2>把這件交還${esc(uname(t.user))}？</h2><p class="mute" style="margin:0">交還後你就不再代理這件公文，簽核進度不受影響。</p>${note('想說明什麼？可不填')}${go('unproxy', '退回代理')}</section>`;
  if (can.revise) return `<section style="margin-top:1.25rem">${sheet({ ...def, fields: def.fields.filter(f => f.type !== 'file' || (f.id === E.docField(def) && E.docsOf(def, data).length)) }, E.derive(def, data), 'act', at)}<div style="margin-top:1.25rem">${att}</div><div class="act">${note('想說明改了什麼？可不填')}<div id="nxbox">${nextBox({ caseId: c.id, taskId: t.id, data: a.data })}</div><div class="row">${btn('do', '送出', { t: 'revise' }, 'go')}</div></div></section>`;
  const more = [can.back && ['back', '退回'], can.assign && peers.length && ['assign', '交給同事'], can.add && ['add', '先請人加簽'], can.counter && ['counter', '會簽其他單位']].filter(Boolean);
  return `${form ? `<div class="box" style="margin-top:1.375rem">${form}</div>` : ''}<div style="margin-top:1.375rem">${att}</div><section class="act">${note('你的意見，可不填')}<div id="nxbox">${nextBox({ caseId: c.id, taskId: t.id, data: a.data })}</div><div class="row">${btn('do', esc(yes(c, t, data)), { t: 'approve' }, 'go', 'id="yes"')}${more.map(([k, n]) => btn('mode', n, { m: k })).join('')}<span class="push"></span>${t.user !== ui.me ? btn('mode', '退回代理', { m: 'unproxy' }, 'link') : t.ent ? `<small>已委託${esc(uname(t.ent))}代理</small>${btn('do', '收回委託', { t: 'recall' }, 'link')}` : btn('mode', '委託代理', { m: 'entrust' }, 'link')}</div></section>`;
}
/* 每個人自己的核簽常用語；開頭三句是示範，可以改掉 */
const myPhr = () => db.phr?.[ui.me] || ['同意', '如擬', '請補充說明後再送'];
/* 清單列出判斷要先看哪一件所需的資料；點選後公文使用整個內容區 */
const rowsOf = (l, sub, self) => `<div class="lhd" aria-hidden="true"><span>主旨</span><span>編號與種類</span><span>申請人</span><span>目前在</span><span>${self ? '等你' : '停留'}</span></div><ul class="list">${l.map(c => { const t = (self && mineT(c)) || c.tasks.find(t => t.status === 'open'), x = sub(c); return `<li><button type="button" class="r" data-a="open" data-id="${c.id}"><span class="c1">${c.urgent ? URG + ' ' : ''}<b>${esc(title(c))}</b>${x ? `<small>${x}</small>` : ''}</span><span>${esc(c.no || '尚未編號')}<small>${esc(by(db.forms, c.form)?.name || '')}</small></span><span>${esc(uname(c.by))}<small>${esc(unit(user(c.by)?.unit)?.name || '')}</small></span><span>${t ? `${esc(t.name)}<small>${esc(self ? uname(t.user) : holding(c))}</small>` : CS[c.status]}</span><span>${t ? ago(since(t)) : day(c.log.at(-1).at)}${t && late(c, t) >= 0 ? '<small><b class="tag hot">逾期</b></small>' : ''}</span></button></li>`; }).join('')}</ul>`;
/* 公文上方：回清單，或直接看清單裡的上一件、下一件 */
function view(l, c) {
  const i = l.findIndex(x => x.id === c.id), go = (n, t) => btn('open', t, { id: l[i + n]?.id || '', rep: 1 }, '', i < 0 || !l[i + n] ? 'disabled' : '');
  return `${ui.prn ? '' : `<div class="row dbar noprint">${btn('close', '← 回清單')}<span class="push"></span>${i < 0 ? '' : `<small>第 ${i + 1} 件，共 ${l.length} 件</small>${go(-1, '上一件')}${go(1, '下一件')}`}</div>`}${paper(c)}`;
}

/* ---- 一般人員的頁面 ---- */
const V = {};
V.todo = () => {
  const all = mine(), K = { urgent: ['急件', c => c.urgent], ret: ['退回', c => isRet(c, mineT(c)) || coBack(c, mineT(c)).length], late: ['逾期', c => late(c, mineT(c)) >= 0], adv: ['幕僚意見', c => E.staffSays(db, c, ui.me).length] }, cnt = Object.entries(K).map(([k, [n, f]]) => [k, n, all.filter(f).length]).filter(x => x[2]), td = cnt.some(x => x[0] === ui.td) ? ui.td : '', l = td ? all.filter(K[td][1]) : all; const c = by(db.cases, ui.cs); if (c) return view(l, c);
  const hold = [...new Set(db.cases.flatMap(c => c.tasks.filter(t => t.status === 'open').map(t => uname(t.user))))];
  if (!l.length) return `<h1>都處理完了</h1><div class="empty"><p>目前沒有輪到你的公文。</p><div class="row">${btn('goto', '開新公文', { h: 'new' }, 'go')}${btn('goto', '查看我的公文', { h: 'track' })}</div>${hold.length ? `<p class="mute" style="margin-top:1.125rem">示範提示：待處理的公文在${esc(hold.join('、'))}，切換身分就能繼續。</p>` : ''}</div>`;
  const mineDep = db.deps.find(d => d.manual && d.user === ui.me && E.depOn(d, E.iso(Date.now())));
  return `<h1>輪到我 ${all.length} 件</h1>${cnt.length ? `<div class="seg td">${[['', '全部', all.length], ...cnt].map(([k, n, x]) => btn('td', `${n} ${x}`, { v: k }, '', `aria-pressed="${td === k}"`)).join('')}</div>` : ''}${mineDep ? `<p class="mute">今天由${esc(uname(mineDep.to))}代理你的公文。${btn('depend', '結束代理', {}, 'link')}</p>` : ''}${rowsOf(l, c => { const t = mineT(c), no = t.user === ui.me && (t.declined || []).at(-1); const bk = isRet(c, t) && lastBack(c); const adv = advTag(c, bk || coBack(c, t).length); return `${bk ? backTag(bk) : c.pulled && t.kind === 'revise' ? '你已撤回，待修改。' : ''}${coBack(c, t).length ? `${RET} ` : t.kind === 'recheck' ? '會簽都已同意，' : ''}${no ? `${esc(uname(no))}已退回代理，` : t.ent && t.user === ui.me ? `已委託${esc(uname(t.ent))}，` : ''}${t.user !== ui.me ? `代理${esc(uname(t.user))}。` : ''}${t.reminded ? `已提醒 ${t.reminded} 次` : ''}`.replace(/，$/, '') + (adv ? ` ${adv}` : ''); }, 1)}`;
};
const FL = () => (ui.fl ||= {});
/* 只列出自己有權查閱的公文，再依條件篩選 */
function found() {
  const q = ui.q.trim().toLowerCase(), x = FL();
  return db.cases.filter(c => E.canView(db, c, ui.me)
    && (!ui.st || (ui.st === 'mine' ? c.by === ui.me : ui.st === 'urgent' ? c.urgent : ui.st === 'run' ? c.status === 'running' : c.status === ui.st))
    && (!x.by || c.by === x.by) && (!x.form || c.form === x.form) && (!x.unit || user(c.by)?.unit === x.unit)
    && (!x.from || E.iso(c.at) >= x.from) && (!x.to || E.iso(c.at) <= x.to)
    && (!q || (title(c) + c.no + uname(c.by) + by(db.forms, c.form)?.name).toLowerCase().includes(q))).sort((a, b) => b.log.at(-1).at - a.log.at(-1).at);
}
const hits = l => `<p class="mute" role="status">找到 ${l.length} 件</p>${l.length ? rowsOf(l, c => { const t = c.tasks.find(t => t.status === 'open'); return `${unread(c) ? '<b class="tag hot" style="display:inline">新結果</b> ' : ''}${t && coBack(c, t).length ? `${RET} ` : ''}${c.status === 'returned' && !c.pulled ? (b => b ? backTag(b) : BACK)(lastBack(c)) : ''}${c.pulled && c.status === 'returned' ? '已撤回，待修改' : ''} ${advTag(c, (c.status === 'returned' && !c.pulled) || (t && coBack(c, t).length))}`.trim(); }) : '<p class="mute">沒有符合的公文，請放寬條件。</p>'}`;
V.track = () => {
  const open = by(db.cases, ui.cs); if (open) return view(found(), open);
  const all = db.cases.filter(c => E.canView(db, c, ui.me)), l = found(), x = FL(), n = Object.values(x).filter(Boolean).length, uq = f => [...new Set(all.map(f))].filter(Boolean);
  const F = [['', '全部'], ['mine', '我送出的'], ['run', '進行中'], ['urgent', '急件'], ['returned', '退回修正'], ['done', '已核決'], ['withdrawn', '已撤案']];
  const s1 = (k, lab, items, none) => `<div><label for="fl-${k}">${lab}</label><select id="fl-${k}" data-fl="${k}">${opt(items, x[k], none)}</select></div>`, dt = (k, lab) => `<div><label for="fl-${k}">${lab}</label><input type="date" id="fl-${k}" data-fl="${k}" value="${esc(x[k])}"></div>`;
  return `<h1>追蹤與查閱</h1><input id="q" type="search" style="max-width:32.5rem" data-ui="q" value="${esc(ui.q)}" placeholder="找主旨、編號或申請人" aria-label="搜尋公文"><div class="seg" style="margin:10px 0 0">${F.map(([k, n]) => btn('st', n, { v: k }, '', `aria-pressed="${ui.st === k}"`)).join('')}</div>
  <details id="flt"${ui.flt ? ' open' : ''}><summary>更多條件${n ? `（已用 ${n} 項）` : ''}</summary><div class="flt">${s1('by', '申請人', uq(c => c.by).map(u => [u, uname(u)]), '不限')}${s1('unit', '申請單位', uq(c => user(c.by)?.unit).map(u => [u, unit(u)?.name || '']), '不限')}${s1('form', '公文種類', uq(c => c.form).map(f => [f, by(db.forms, f)?.name || '已刪除']), '不限')}${dt('from', '送出日期從')}${dt('to', '到')}${btn('flclear', '清除條件', {}, 'link')}</div></details><div id="hits">${hits(l)}</div>`;
};
const scenesOf = f => { const d = E.published(f), s = d?.scenes?.field && by(d.fields, d.scenes.field); return s?.options || []; };
/* 開新公文：左側分類、右側單行清單。預設列出草稿與最近使用；搜尋不受分類限制 */
const approver = f => [...new Set([...(f.desc || '').matchAll(/(?:由|呈)([^，；。由呈]+?)核決/g)].map(m => m[1]))].join('或');
const formRow = (f, { draft, cat, scene } = {}) => { const n = scenesOf(f).length, who = approver(f), hint = scene ? '直接帶入這個情境' : draft ? '繼續填寫' : who ? `${who}核決` : n ? '' : f.desc || ''; return `<li>${btn('fill', `<b>${esc(f.name)}${scene ? `：${esc(scene)}` : ''}</b><small>${[cat ? f.cat || '其他' : '', hint, !scene && !draft && n ? `${n} 種情境` : ''].filter(Boolean).map(esc).join('，')}</small>`, scene ? { id: f.id, scene } : { id: f.id })}</li>`; };
const formList = (l, o) => `<ul class="nf-l">${l.map(f => formRow(f, o)).join('')}</ul>`;
function chooser() {
  const all = db.forms.filter(f => E.published(f) && !f.off), cat = f => f.cat || '其他', q = ui.q.trim().toLowerCase(), has = x => (x || '').toLowerCase().includes(q);
  const cats = [...new Set(all.map(cat))].sort((a, b) => (b === E.GENERAL) - (a === E.GENERAL) || (a === '其他') - (b === '其他')), cur = cats.includes(ui.nc) ? ui.nc : '';
  const drafts = all.filter(f => ui.fill[f.id]?._), used = [...new Set(db.cases.filter(c => c.by === ui.me).sort((a, b) => b.at - a.at).map(c => c.form))].map(id => by(all, id)).filter(Boolean).slice(0, 6);
  const tabs = [['', '最近使用', null], ...cats.map(c => [c, c, all.filter(f => cat(f) === c).length])];
  let body;
  if (q) {
    const rows = cats.flatMap(c => all.filter(f => cat(f) === c)).flatMap(f => { const sc = scenesOf(f).filter(has), self = has(f.name) || has(f.code) || has(f.desc) || has(f.cat); return [...(self || sc.length ? [formRow(f, { cat: 1 })] : []), ...sc.map(x => formRow(f, { scene: x }))]; });
    body = `<h2 aria-live="polite">${rows.length ? `找到 ${rows.length} 項` : '找不到符合的公文'}</h2>${rows.length ? `<ul class="nf-l">${rows.join('')}</ul>` : '<p>換個關鍵字，或從分類中找。</p>'}`;
  } else if (cur) body = `<h2>${esc(cur)}</h2>${formList(all.filter(f => cat(f) === cur))}`;
  else body = `${drafts.length ? `<h2>未送出的草稿</h2>${formList(drafts, { draft: 1 })}` : ''}<h2>${used.length ? '最近使用' : '常用公文'}</h2>${formList(used.length ? used : all.filter(f => f.cat === E.GENERAL).slice(0, 3))}`;
  return `<h1>你要辦什麼？</h1><input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="搜尋全部公文，例如 用印、調課" aria-label="搜尋全部公文" class="nf-q">
  <div class="nf"><nav aria-label="公文分類">${tabs.map(([k, n, c], i) => btn('nc', `<span>${esc(n)}</span>${c == null ? '' : `<small>${c}</small>`}`, { v: k }, '', `id="nc-${i}" aria-pressed="${!q && cur === k}"`)).join('')}</nav>
  <div class="nf-s"><label for="ncs">分類</label><select id="ncs" data-ui="nc">${q ? '<option value="" selected disabled>全部（搜尋中）</option>' : ''}${tabs.map(([k, n, c]) => `<option value="${esc(k)}"${!q && cur === k ? ' selected' : ''}>${esc(n)}${c == null ? '' : `（${c}）`}</option>`).join('')}</select></div><div>${body}</div></div>`;
}
V.new = () => {
  const f = ui.apply && by(db.forms, ui.apply), def = f && !f.off && E.published(f);
  if (!def) return chooser();
  const d = prep(def, ui.fill[f.id] ||= {}), lt = def.letter; if (lt && ui.big) return letterPage();
  return `${btn('unfill', '選其他公文', {}, 'link')}<h1>${esc(f.name)}</h1><p class="mute">${esc(me().name)}，${esc(unit(me().unit)?.name || '未指定單位')}。內容會自動存成草稿。</p>${f.desc ? `<p>${esc(f.desc)}。</p>` : ''}${lt ? `<div class="row" style="margin-bottom:1.125rem">${E.kindOf(def, d) ? btn('ltdemo', '載入範例') : ''}<label class="drop fl"><input type="file" accept=".json" id="ltf" data-draft>匯入 eFormalDoc 草稿</label></div>` : ''}
  <div class="doc${lt ? ' lt' : ''}"><div>${sheet(def, d, 'fill-' + f.id, 'submit')}<div class="f" style="margin-top:1.25rem"><div class="l">處理速度</div><div class="seg" role="group" aria-label="處理速度">${[['', '普通件'], ['1', '急件']].map(([k, n]) => btn('urg', n, { v: k }, '', `aria-pressed="${(d._u || '') === k}"`)).join('')}</div><small>急件會排在簽核人待辦的最前面${lt ? '，不會印在公函上' : ''}</small></div><p class="mute" id="autos" style="margin-top:1.125rem">${esc(autos(def, d))}</p><div id="nxbox" style="margin-top:1.25rem">${nextBox({ form: f.id, user: ui.me, data: d })}</div><div class="row" style="margin-top:1.25rem">${btn('submit', '送出', {}, 'go')}${btn('clear', '清空重填', {}, 'link')}</div></div><aside>${lt ? `<div class="row"><h2>公函預覽</h2>${btn('big', '放大', {}, 'link push')}</div>${letterBox('fill', ' cap')}<div style="height:1.5rem"></div>` : ''}<h2>會經過這些人</h2><div id="plan">${route(f.id, d)}</div></aside></div>`;
};

/* ---- 設計：在畫布上點選，在右側修改 ---- */
const isFlow = () => page() === 'flows';
const ed = () => isFlow() ? by(db.flowTpls, ui.flow) : page() === 'forms' ? by(db.formTpls, ui.form) : null;
const dOf = t => t.slots ? { fields: t.slots, flow: t.flow } : { fields: t.fields, flow: [], ...(t.scenes ? { scenes: t.scenes } : {}) };
const list = t => t.slots ? t.flow : t.fields;
const curDoc = () => by(db.forms, ui.doc);
const curDef = id => page() === 'new' ? E.published(by(db.forms, id)) : page() === 'publish' ? E.compile(db, by(db.forms, id)).def : dOf(ed());
const usedBy = t => db.forms.filter(f => f[t.slots ? 'flowTpl' : 'formTpl'] === t.id);
const P = (o, p, label, inner) => `<div><label for="${o.id}-${p}">${label}</label>${inner}</div>`;
const inp = (o, p, l, x = '') => P(o, p, l, `<input id="${o.id}-${p}" data-p="${p}" value="${esc(o[p])}" ${x}>`);
const area = (o, p, l, lines) => P(o, p, l, `<textarea id="${o.id}-${p}" data-p="${p}" ${lines ? 'data-lines' : ''}>${esc(lines ? (o[p] || []).join('\n') : o[p])}</textarea>`);
const sel = (o, p, l, list, none, v = o[p]) => P(o, p, l, `<select id="${o.id}-${p}" data-p="${p}">${opt(list, v, none)}</select>`);
const ck = (o, p, l, on = !!o[p]) => `<label class="ck"><input type="checkbox" id="${o.id}-${p}" data-p="${p}"${on ? ' checked' : ''}>${l}</label>`;
const cond = (c, l, key, i) => { const f = by(l, c?.field), p = `data-c="${key}" data-i="${i ?? ''}"`, id = `${ui.sel}-${key}-${i ?? ''}`, vals = ['unit', 'units'].includes(f?.type) ? units() : ['select', 'checks'].includes(f?.type) ? (f.options || []).map(o => [o, o]) : null;
  return `<select id="${id}f" aria-label="條件項目" ${p} data-p="field">${opt(l.filter(f => E.isInput(f) && f.type !== 'table').map(f => [f.id, f.label]), c?.field, key === 'rules' ? '選擇項目' : i === 'and' ? '沒有其他條件' : '一律')}</select>${c?.field ? `<select id="${id}o" aria-label="比較方式" ${p} data-p="op">${opt(Object.entries(E.OPS), c.op)}</select>${['filled', 'empty'].includes(c.op) ? '' : vals ? `<select id="${id}v" aria-label="條件值" ${p} data-p="value">${opt(vals, c.value, '選擇值')}</select>` : `<input id="${id}v" aria-label="條件值" ${p} data-p="value" value="${esc(c.value)}">`}` : ''}`; };
function deriveBody(f, before) {
  const src = before.filter(x => x.type === 'select'), s = by(src, f.derive?.field), v = o => f.derive.map?.[o];
  return `<div class="wide"><label for="${f.id}-df" class="l">依其他欄位自動帶入（帶入後不再詢問）</label><select id="${f.id}-df" data-df>${opt(src.map(x => [x.id, x.label]), f.derive?.field, '不自動帶入')}</select>${s ? (s.options || []).map((o, i) => `<div class="cond"><span>${esc(o)}</span>${f.type === 'text' ? `<input id="${f.id}-dm${i}" aria-label="${esc(o)} 帶入" data-dm="${esc(o)}" value="${esc(v(o))}">` : `<select id="${f.id}-dm${i}" aria-label="${esc(o)} 帶入" data-dm="${esc(o)}">${opt(f.type === 'unit' ? units() : (f.options || []).map(x => [x, x]), v(o), '由填單人選擇')}</select>`}</div>`).join('') : ''}</div>`;
}
const move = (o, L) => { const i = L.indexOf(o); return `<div class="row">${btn('mv', '往前', { d: -1 }, '', i ? '' : 'disabled')}${btn('mv', '往後', { d: 1 }, '', i < L.length - 1 ? '' : 'disabled')}${btn('dup', '複製')}${btn('del', '刪除', {}, 'red')}</div>`; };
function fieldPanel(f, d) {
  const i = d.fields.indexOf(f), inn = E.isInput(f), types = Object.entries(FT).filter(([k]) => !['sys', 'colog'].includes(k) || k === f.type);
  return `<div class="row"><h2>修改欄位</h2>${btn('unsel', '完成', {}, 'push')}</div>${inp(f, 'label', '名稱')}${sel(f, 'type', '填寫方式', types)}${ed().scenes?.field === f.id ? '<p class="mute" style="margin:0">這個欄位用來切換情境，選項請到「情境」分頁調整。</p>' : ['select', 'checks'].includes(f.type) ? area(f, 'options', '選項，每行一個', 1) : ''}${f.type === 'table' ? area(f, 'columns', '明細有哪些欄，每行一個', 1) : ''}${f.type === 'note' ? area(f, 'text', '說明內容') : ''}
  ${inn ? inp(f, 'hint', '填寫提示') + `<div>${ck(f, 'required', '一定要填')}${ck(f, 'wide', '佔滿整列')}${ck(f, 'more', '少用，收在「更多選項」')}</div>` : ''}
  ${['select', 'unit', 'text'].includes(f.type) ? deriveBody(f, d.fields.slice(0, i)) : ''}<div><div class="l">什麼時候顯示</div><div class="cond">${cond(f.showIf, d.fields.slice(0, i), 'showIf')}${f.showIf?.field ? `<div class="l">而且（可不設）</div>${cond(f.showIf.and, d.fields.slice(0, i), 'showIf', 'and')}` : ''}</div></div>${move(f, d.fields)}`;
}
const asks = s => s.type === 'counter' || !!E.opens(s), coOf = E.coTo;
const coOpts = () => [['match', '和送出會簽的主管同級'], ...db.levels.map((n, i) => [String(i + 1), n]).slice(1), ['unit', '該單位主管'], ['', '不管制，承辦回覆即可']];
const OFF = [['ask', '提醒，由簽核人選擇'], ['send', '一律改送該單位主管'], ['allow', '只看層級，直接核決']];
const coName = v => coOpts().find(o => o[0] === String(v))?.[1] || '';
/* 每種公文可以個別改動會簽層級，也可以再對特定單位另外設定 */
const coBox = (f, wt) => { const flowAsk = asks, pickable = s => ['chain', 'unit'].includes(s.type) && !s.coField, l = wt.flow.filter(s => asks(s) || pickable(s)); if (!l.length) return ''; return `<section class="box"><h2>會簽</h2><p>只影響這種公文，不會改到共用的流程。</p>${l.map(s => { const o = f.co?.[s.id] || {}, us = Object.entries(o.units || {}), yesno = pickable(s) ? `<label for="cp-${s.id}">「${esc(s.name)}」的主管可以會簽其他單位嗎</label><select id="cp-${s.id}" data-coopen="${s.id}">${opt([['flow', `依流程設定：${flowAsk(s) ? '可以' : '不可以'}`], ['1', '可以'], ['0', '不可以']], o.open == null ? 'flow' : o.open ? '1' : '0')}</select>` : ''; if (!(o.open ?? flowAsk(s))) return `<div style="margin-bottom:1.125rem">${yesno}</div>`; return `<div style="margin-bottom:1.125rem">${yesno}<label for="co-${s.id}">「${esc(s.name)}」送出的會簽，對方簽到哪一級</label><select id="co-${s.id}" data-co="${s.id}"><option value="flow">依流程設定：${esc(coName(o.open && s.coTo == null ? 'match' : coOf(s)))}</option>${opt(coOpts(), o.to ?? 'flow')}</select>${us.map(([u, v]) => `<div class="row" style="margin-top:8px"><span style="flex:1 1 6.25rem">${esc(unit(u)?.name || '已移除的單位')}</span><select id="cu-${s.id}-${u}" aria-label="${esc(unit(u)?.name)}簽到哪一級" data-co="${s.id}" data-cu="${u}" style="flex:2 1 10.625rem;width:auto">${opt(coOpts(), v)}</select>${btn('codel', '移除', { s: s.id, u }, 'link')}</div>`).join('')}<div style="margin-top:8px">${pick('ca-' + s.id, units().filter(u => !(u[0] in (o.units || {}))), [], { t: 'co', s: s.id, one: 1 }, '個別單位要不同？輸入單位名稱')}</div></div>`; }).join('')}</section>`; };
const upTo = n => Number(n) === 0 && n !== '' && n != null ? '不管制層級，承辦同意即可' : `簽到${lvName(n)}為止`;
const lvName = n => db.levels[n - 1] || '', slotName = (t, id) => by(t.slots, id)?.label || '（尚未指定）';
const condSay = (c, t) => c?.field ? `「${slotName(t, c.field)}」${E.OPS[c.op]}${['filled', 'empty'].includes(c.op) ? '' : `「${unit(c.value)?.name || c.value || '…'}」`}` : '';
function say(s, t) {
  const from = s.from === 'field' ? `「${slotName(t, s.field)}」` : s.type === 'counter' ? unames(s.units) || '（尚未指定單位）' : unit(s.unit)?.name || '（尚未指定單位）';
  const up = `${upTo(s.level)}${(s.rules || []).filter(r => r.field).map(r => `；${condSay(r, t)}時${Number(r.level) === 0 ? '不管制' : `到${lvName(r.level)}`}`).join('')}`;
  const m = s.type === 'chain' ? `申請人的主管逐級簽核，${up}` : s.type === 'unit' ? `交給${from}的窗口，可自行處理或交給同事，再由主管逐級簽核，${up}` : s.type === 'counter' ? `送${from}${s.mode === 'serial' ? '依序' : '同時'}會簽${s.recheck !== false ? '，完成後回到發動會簽的主管確認' : ''}` : s.type === 'person' ? s.from === 'field' ? `依${from}決定由誰簽核` : `由${user(s.user)?.name || '（尚未指定人員）'}簽核` : AU[s.action];
  return `${s.when?.field ? `${condSay(s.when, t)}時，` : ''}${m}${s.coField ? `。會簽單位由經辦建議，${s.coAt ? lvName(s.coAt) : '核決主管'}決定送出` : ''}${asks(s) ? `。會簽單位簽到：${coName(coOf(s))}` : ''}${s.skipOwn ? '。提案單位就是這個單位時略過' : ''}${s.offUnit === 'send' ? '。非該單位主管一律改送' : s.offUnit === 'allow' ? '。核決只看層級' : ''}`;
}
/* 依公文內容決定簽核人：每個選項對應單位主管（換人不必改）或特定人員 */
function hostPick(s, t) {
  const how = sel(s, 'from', '簽核人怎麼決定', [['fixed', '固定人員'], ['field', '依公文內容']], null, s.from || 'fixed'); if (s.from !== 'field') return how + sel(s, 'user', '由誰簽核', db.users.map(u => [u.id, u.name]), '選擇人員');
  const f = by(t.slots, s.field), boss = id => db.users.find(u => u.unit === id && u.manager), l = [...db.units.filter(u => boss(u.id)).map(u => ['unit:' + u.id, `${u.name}主管（現任：${boss(u.id).name}）`]), ...db.users.map(u => ['user:' + u.id, `${u.name}（個人）`])];
  return how + sel(s, 'field', '依哪一項資料', t.slots.filter(x => ['select', 'users'].includes(x.type)).map(x => [x.id, x.label]), '選擇') + (f?.type === 'users' ? '<small>由申請人在這一項選一位簽核人。</small>' : f ? `<div><div class="l">每個選項由誰簽核</div><small>選單位主管時，換人後會自動改送新主管。</small>${(f.options || []).map((o, i) => `<div class="cond"><span>${esc(o)}</span><select id="${s.id}-ho${i}" aria-label="${esc(o)}由誰簽核" data-ho="${esc(o)}">${opt(l, s.hosts?.[o], '選擇簽核人')}</select></div>`).join('')}</div>` : '');
}
function stagePanel(s, t) {
  const lv = db.levels.map((n, i) => [i + 1, n]).slice(1), lv0 = s.type === 'unit' ? [...lv, [0, '不管制（完全不檢查層級）']] : lv, bt = (...k) => t.slots.filter(f => k.includes(f.type)).map(f => [f.id, f.label]), human = s.type !== 'auto';
  const us = () => `<div><div class="l">哪些單位</div>${pick(s.id + '-units', units(), s.units, { t: 'stage' }, '輸入單位名稱')}</div>`;
  const src = () => sel(s, 'from', '單位怎麼決定', [['fixed', '固定單位'], ['field', '依公文內容']]) + (s.from === 'field' ? sel(s, 'field', '依哪一項資料', bt(s.type === 'counter' ? 'units' : 'unit'), '選擇') : s.type === 'counter' ? us() : sel(s, 'unit', '單位', units(), '選擇單位'));
  return `<div class="row"><h2>修改關卡</h2>${btn('unsel', '完成', {}, 'push')}</div>${inp(s, 'name', '名稱')}${sel(s, 'type', '做什麼', Object.entries(ST))}
  ${s.type === 'auto' ? sel(s, 'action', '自動處理', Object.entries(AU)) + (s.action === 'grant' ? sel(s, 'userField', '分送給哪些人', bt('users'), '不指定') + us() : '') : ''}${s.type === 'person' ? hostPick(s, t) : ''}${['counter', 'unit'].includes(s.type) ? src() : ''}
  ${['chain', 'unit'].includes(s.type) ? `${sel(s, 'level', '通常簽到哪一級', lv0)}<div><div class="l">例外情況，第一條符合的生效</div>${(s.rules || []).map((r, i) => `<div class="cond">${cond(r, t.slots, 'rules', i)}<select id="${s.id}-rl${i}" aria-label="簽到" data-c="rules" data-i="${i}" data-p="level">${opt(lv0.map(([k, n]) => [k, k ? '簽到' + n : '不管制']), r.level)}</select>${btn('ruledel', '移除', { i }, 'link')}</div>`).join('')}${btn('ruleadd', '新增例外', {}, 'link')}</div>` : ''}
  <div><div class="l">什麼時候需要這一關</div><div class="cond">${cond(s.when, t.slots, 'when')}</div></div>
  ${asks(s) ? sel(s, 'coTo', '會簽單位簽到哪一級（各種公文可另外調整）', coOpts(), null, coOf(s)) : ''}
  ${human ? `<details${ui.adv ? ' open' : ''} id="adv"><summary>更多設定</summary><div style="display:grid;gap:14px">${s.type === 'counter' ? sel(s, 'mode', '會簽順序', [['parallel', '同時'], ['serial', '依序']]) + ck(s, 'recheck', '會簽後回到發動會簽的主管', s.recheck !== false) : ''}${['chain', 'unit'].includes(s.type) ? sel(s, 'coField', '經辦可建議會簽單位，記在', bt('units'), '不使用') + (s.coField ? sel(s, 'coAt', '由哪一級決定送出', lv, '核決主管') : '') : ''}${s.type === 'person' && !s.allowCounter ? '' : sel(s, 'offUnit', '層級足夠，但不是該單位主管時', OFF, null, s.offUnit || 'ask')}<div>${s.type === 'unit' ? ck(s, 'biz', '這是業管單位關卡，可在「業管單位」依表單指定單位') + ck(s, 'skipOwn', '提案單位就是這個單位時，略過這一關的審核，需要時直接往上呈') : ''}${ck(s, 'allowReturn', '可以退回', s.allowReturn !== false)}${ck(s, 'allowAdd', '可以先請人加簽')}${ck(s, 'allowCounter', '主管可以臨時會簽其他單位', !!E.opens(s))}</div>${inp(s, 'days', '超過幾天就催辦，空白為沿用共用天數', 'inputmode="numeric"')}</div></details>` : ''}${move(s, t.flow)}`;
}
const head = (t, back) => `<div class="top"><div>${btn('untpl', back, {}, 'link')}<h1>${esc(t.name)}</h1><small>${t.group ? `欄位組，${E.linked(db, t).length ? `「${esc(E.linked(db, t).map(x => x.name).join('」「'))}」正在使用。改好後按「套用到表單」。` : '還沒有表單使用。'}` : usedBy(t).length ? `「${esc(usedBy(t).map(f => f.name).join('」「'))}」正在使用。修改後到「發布公文」發布才會生效。` : '還沒有公文使用。'}</small></div><div class="row" id="dh">${tools()}</div></div><div class="seg" style="margin-bottom:1.125rem">${[['edit', '編輯'], ...(t.slots || t.group ? [] : [['scene', '預設與情境']]), ['try', '試用'], ['more', '名稱與備份']].map(([k, n]) => btn('tab', n, { t: k }, '', `aria-pressed="${ui.tab === k}"`)).join('')}</div>`;
const tools = () => `${btn('undo', '復原', {}, '', undo.length ? '' : 'disabled')}${btn('duptpl', '另存一份')}${ed()?.group && E.linked(db, ed()).length ? btn('sync', `套用到 ${E.linked(db, ed()).length} 張表單`, {}, 'go') : ''}`;
const more = t => `<div style="max-width:38.75rem"><label for="fn">名稱</label><input id="fn" data-meta="name" value="${esc(t.name)}"><details class="more"><summary>備份或搬移設定</summary><p class="mute">複製下列內容保存，或貼上備份後匯入。</p><textarea id="json" data-ui="json" aria-label="設定內容" style="max-height:18.75rem">${esc(ui.json || JSON.stringify(isFlow() ? { slots: t.slots, flow: t.flow } : { fields: t.fields, scenes: t.scenes }, null, 1))}</textarea><div class="row" style="margin-top:0.625rem">${btn('copy', '複製')}${btn('import', '匯入')}</div></details><p style="margin-top:1.375rem">${btn('deltpl', ui.ask === t.id ? '確定永久刪除' : '刪除', {}, 'red')}</p></div>`;
/* 情境：選了哪一項，就顯示哪些欄位、帶入什麼文字、要附什麼文件 */
function sceneTab(t) {
  const x = t.scenes, src = x?.field && by(t.fields, x.field), pickSrc = `<label for="scf">依哪個欄位切換</label><select id="scf" data-scf>${opt(t.fields.filter(f => f.type === 'select').map(f => [f.id, f.label]), x?.field, '不使用情境')}</select>`;
  const os = src ? src.options || [] : ['*'], i = Math.min(ui.sc || 0, os.length - 1), o = os[i], s = x.items?.[o] || {}, fs = t.fields.filter(f => f.id !== src?.id && f.type !== 'heading' && f.type !== 'note'), can = fs.filter(f => ['text', 'textarea', 'select', 'units'].includes(f.type) && !f.derive?.field), has = can.filter(f => f.id in (s.preset || {}));
  const ctl = f => { const a = `id="sp-${f.id}" data-sp="${f.id}"`, v = s.preset[f.id]; return f.type === 'textarea' ? `<textarea ${a}>${esc(v)}</textarea>` : f.type === 'select' ? `<select ${a}>${opt((f.options || []).map(z => [z, z]), v, '不預設')}</select>` : f.type === 'units' ? pick('sp-' + f.id, units(), v, { t: 'scene', p: f.id }, '輸入單位名稱') : `<input ${a} value="${esc(v)}">`; };
  return `<div style="max-width:56.25rem"><p>同一種用途有不同樣態時，才用情境切換，例如請購單的設備和維修。用途不同，請另外設計一張表單。</p>${pickSrc}${!src ? '<div style="height:1.25rem"></div>' : `<div class="row" style="margin:20px 0"><div class="seg">${os.map((n, j) => btn('scene', esc(n), { i: j }, '', `aria-pressed="${i === j}"`)).join('')}</div>${btn('sceneadd', '新增情境', {}, 'link')}</div>`}
  ${o == null ? '' : `${src ? `<section class="box"><label for="scn">情境名稱</label><input id="scn" data-scn="${i}" value="${esc(o)}">${os.length > 1 ? `<div class="row">${btn('scenedup', '以這個情境另建一個', {}, 'link')}${btn('scenedel', '刪除這個情境', {}, 'link red')}</div>` : ''}</section>
  <section class="box"><h2>這個情境用到的欄位</h2><p>取消勾選，選「${esc(o)}」時就不會出現。</p><div class="checks two">${fs.map(f => `<label><input type="checkbox" id="so-${f.id}" data-so="${f.id}"${(f.off || []).includes(o) ? '' : ' checked'}><span>${esc(f.label)}${f.showIf?.field ? ' <small>另有顯示條件</small>' : ''}</span></label>`).join('')}</div></section>` : ''}
  <section class="box"><h2>預設內容</h2><p>申請人可以修改，改過的內容不會被取代。用 {欄位名稱} 帶入填寫的內容，例如 {${esc(fs.find(f => ['text', 'number'].includes(f.type) && !has.includes(f))?.label || fs[0]?.label || '欄位')}}。</p>${has.map(f => `<div style="margin-bottom:1rem"><div class="row"><label for="sp-${f.id}">${esc(f.label)}</label>${btn('spdel', '移除預設', { id: f.id }, 'link push')}</div>${ctl(f)}</div>`).join('')}<label for="spa">為其他欄位加上預設內容</label><select id="spa" data-spa>${opt(can.filter(f => !has.includes(f)).map(f => [f.id, f.label]), '', '選擇欄位')}</select></section>
  <section class="box"><h2>應附文件</h2><p>每行一份，名稱後加 * 表示一定要附。</p><textarea id="sfl" data-sfl aria-label="應附文件">${esc((s.files || []).join('\n'))}</textarea>${E.docField({ fields: t.fields }) ? '' : '<p class="red">表單還沒有「附件」欄位，請先加入。</p>'}</section>`}</div>`;
}
const curScene = t => { if (!t.scenes?.field) return (((t.scenes ||= { field: '' }).items ||= {})['*'] ||= {}); const os = by(t.fields, t.scenes.field).options, o = os[Math.min(ui.sc || 0, os.length - 1)]; return ((t.scenes.items ||= {})[o] ||= {}); };
V.forms = () => {
  const t = ed();
  if (!t) return `<h1>設計表單</h1><p>決定申請人要填什麼。流程另外設計，再到「發布公文」組合。</p><div class="cards">${btn('newtpl', '<b>新增表單</b><small>從空白開始，或貼上紙本欄位</small>')}${db.formTpls.filter(t => !t.group).map(t => btn('tpl', `<b>${esc(t.name)}</b><small>${t.fields.filter(E.isInput).length} 個欄位，${t.scenes?.field ? `${(by(t.fields, t.scenes.field)?.options || []).length} 種情境，` : ''}${usedBy(t).length} 種公文使用</small>`, { id: t.id })).join('')}</div><h2 style="margin-top:2.25rem">欄位組</h2><p>常一起出現的欄位只設計一次，任何表單都能加入。改了欄位組，可以一次更新所有使用它的表單。</p><div class="cards">${btn('newtpl', '<b>新增欄位組</b><small>例如 經費來源、採購明細</small>', { group: 1 })}${db.formTpls.filter(t => t.group).map(t => btn('tpl', `<b>${esc(t.name)}</b><small>${esc(t.fields.map(f => f.label).join('、'))}。${E.linked(db, t).length} 張表單使用</small>`, { id: t.id })).join('')}</div>`;
  if (ui.tab === 'more') return head(t, '所有表單') + more(t);
  if (ui.tab === 'scene' && !t.group) return head(t, '所有表單') + sceneTab(t);
  if (ui.tab === 'try') { const d = prep(dOf(t), ui.fill[t.id] ||= {}); return head(t, '所有表單') + `<div style="max-width:47.5rem">${sheet(dOf(t), d, 'fill-' + t.id, 'submit')}<p class="mute" id="autos" style="margin-top:1rem">${esc(autos(dOf(t), d))}</p></div>`; }
  const f = by(t.fields, ui.sel), all = new Set(t.fields.map(f => f.id));
  return head(t, '所有表單') + `<div class="studio${f ? ' sel' : ''}"><div class="canvas"><div class="paper">${t.fields.map(f => `<div class="blk${f.wide || ['heading', 'note', 'table', 'textarea'].includes(f.type) ? ' wide' : ''}${ui.sel === f.id ? ' on' : ''}" draggable="true" data-drag="${f.id}"><button type="button" class="hit" data-a="sel" data-id="${f.id}" aria-label="修改 ${esc(f.label)}"></button><div inert>${E.isInput(f) ? block({ ...f, derive: null }, {}, 'x', all) : f.type === 'heading' ? `<h2>${esc(f.label)}</h2>` : `<b>${esc(f.label)}</b><small class="r">${esc(f.text || FT[f.type])}</small>`}</div>${f.more || f.derive?.field || f.showIf?.field || f.off?.length || f.src || f.id === t.scenes?.field ? `<small class="r">${[f.more && '收在更多選項', f.derive?.field && '自動帶入', f.showIf?.field && '符合條件才顯示', f.off?.length && t.scenes?.field && '部分情境才顯示', f.id === t.scenes?.field && '用來切換情境', f.src && `來自欄位組「${esc(by(db.formTpls, f.src.split('/')[0])?.name || '已刪除')}」`].filter(Boolean).join('，')}</small>` : ''}</div>`).join('') || '<p class="mute">從右側加入第一個欄位。</p>'}</div></div>
  <aside class="panel">${f ? fieldPanel(f, dOf(t)) : `<h2>加入欄位</h2><div class="pal">${Object.entries(FT).filter(([k]) => !['sys', 'colog'].includes(k)).map(([k, n]) => btn('add', n, { t: k })).join('')}</div>${t.group ? '' : `<h2 style="margin-top:0.625rem">加入欄位組</h2><div class="pal">${db.formTpls.filter(g => g.group).map(g => btn('addgroup', esc(g.name), { id: g.id })).join('')}</div>`}<h2 style="margin-top:0.625rem">從紙本貼上</h2><small>每行一個欄位，名稱後加 * 表示一定要填。也可以指定選項，例如「類別：單選(甲/乙)」。</small><textarea id="paste" data-ui="paste" aria-label="紙本欄位" style="min-height:8.125rem" placeholder="申請事由*&#10;需求日期&#10;類別：單選(新購/汰換)&#10;品項：明細(品名/數量)">${esc(ui.paste)}</textarea>${btn('parse', '加入這些欄位', {}, 'go')}<small>點左側欄位可以修改，拖曳可以調整順序。</small>`}</aside></div>`;
};
V.flows = () => {
  const t = ed();
  if (!t) return `<h1>設計流程</h1><p>決定公文由誰、依什麼順序簽核。同一套流程可以給多張表單使用。</p><div class="cards">${btn('newtpl', '<b>新增流程</b><small>從主管簽核開始</small>')}${db.flowTpls.map(t => btn('tpl', `<b>${esc(t.name)}</b><small>${esc(t.flow.filter(s => s.type !== 'auto').map(s => s.name).join('、'))}，${usedBy(t).length} 種公文使用</small>`, { id: t.id })).join('')}</div>`;
  if (ui.tab === 'more') return head(t, '所有流程') + more(t);
  if (ui.tab === 'try') { const d = ui.fill[t.id] ||= {}; return head(t, '所有流程') + `<div class="doc"><div>${t.slots.length ? sheet(dOf(t), d, 'fill-' + t.id, 'submit') : '<p>這套流程不需要公文資料。</p>'}</div><aside><h2>由${esc(tester().name)}申請時</h2><div id="plan">${route(t.id, d, dOf(t))}</div></aside></div>`; }
  const s = by(t.flow, ui.sel), plus = i => ui.ins === i ? `<div class="plus"></div><div class="menu">${Object.entries(ST).map(([k, n]) => btn('add', n, { t: k, i })).join('')}${btn('ins', '取消', { i: '' }, 'link')}</div><div class="plus"></div>` : `<div class="plus">${btn('ins', '＋', { i }, '', `aria-label="在這裡加入關卡"`)}</div>`;
  return head(t, '所有流程') + `<div class="studio${s ? ' sel' : ''}"><div class="canvas"><div class="node auto"><b>申請人送出</b></div>${plus(0)}${t.flow.map((s, i) => `<button type="button" class="node${s.type === 'auto' ? ' auto' : ''}${ui.sel === s.id ? ' on' : ''}" draggable="true" data-drag="${s.id}" data-a="sel" data-id="${s.id}"><b>${esc(s.name)}</b><small>${esc(say(s, t))}</small></button>${plus(i + 1)}`).join('')}<div class="node auto"><b>結案</b><small>所有簽核人員都可以查閱最終結果</small></div></div>
  <aside class="panel">${s ? stagePanel(s, t) : `<h2>這套流程會用到的資料</h2><small>關卡條件要用到的公文內容先列在這裡，發布時再對應到表單欄位。</small>${t.slots.map(s => `<div class="cond"><input id="sl-${s.id}" aria-label="名稱" data-slot="${s.id}" data-sp="label" value="${esc(s.label)}"><select id="st-${s.id}" aria-label="類型" data-slot="${s.id}" data-sp="type">${opt(SLOT.map(k => [k, FT[k]]), s.type)}</select>${['select', 'checks'].includes(s.type) ? `<textarea id="so-${s.id}" aria-label="選項，每行一個" data-slot="${s.id}" data-sp="options">${esc((s.options || []).join('\n'))}</textarea>` : ''}${btn('slotdel', '移除', { id: s.id }, 'link')}</div>`).join('')}${btn('slotadd', '新增資料')}<small>點左側關卡可以修改，按「＋」可以在中間加入關卡。</small>`}</aside></div>`;
};
const numWarn = () => { const u = E.usage(db); return u.near ? `<div class="state warn" role="status"><b>本月公文編號已用 ${u.n.toLocaleString('zh-TW')} 號。</b>${u.over ? '數字流水號已用完，目前以英文字母接續，總長不變。' : `數字流水號共 ${u.cap.toLocaleString('zh-TW')} 號，用完後會自動改用英文字母接續（例如 A0001），總長不變。`}</div>` : ''; };
const nextNo = () => { try { return E.number({ numbering: db.numbering, seq: { ...db.seq } }, {}); } catch (e) { return e.message; } };
V.publish = () => {
  const f = curDoc();
  if (!f) return `<h1>發布公文</h1><p>把一張表單和一套流程組合起來，發布後各單位就能使用。</p><section class="box" style="max-width:40rem"><h2>催辦提醒</h2><p>所有公文共用。個別關卡要不同時，在流程的「更多設定」調整。</p><div class="form"><div><label for="rd">超過幾天沒處理就提醒，空白為不提醒</label><input id="rd" data-rem="days" inputmode="decimal" value="${esc(db.remind.days)}"></div><div><label for="re">之後每隔幾天再提醒</label><input id="re" data-rem="every" inputmode="decimal" value="${esc(db.remind.every)}"></div></div></section><section class="box" style="max-width:40rem"><h2>公文編號</h2><p>全校共用。送出時取號，每月從 1 重新起算。退回後重送沿用原編號，撤案的編號不再使用。數字用完後，自動從第一碼起逐碼改用英文字母（不含 I、O），總長不變；用到八成時會提醒公文表單維護單位。公函的發文字號也用這個編號。</p><div class="form"><div><label for="nfmt">格式</label><input id="nfmt" data-numb="numbering" value="${esc(db.numbering)}"><small>{roc} 民國年，{mm} 月份，{seq5} 五碼流水號。下一號：<b id="nprev">${esc(nextNo())}</b></small></div><div><label for="nsign">上行文的首長署名</label><input id="nsign" data-numb="sign" value="${esc(db.sign)}" placeholder="校 長　○ ○ ○"></div></div></section><div class="cards">${btn('newdoc', '<b>組合新公文</b><small>選表單、選流程、發布</small>')}${db.forms.map(f => { const st = E.state(db, f); return btn('doc', `<span><b>${esc(f.name)}</b><small>${esc(by(db.formTpls, f.formTpl)?.name || '未選表單')}，${esc(by(db.flowTpls, f.flowTpl)?.name || '未選流程')}</small></span><span class="tag${st === 'live' ? '' : ' hot'}">${DS[st]}</span>`, { id: f.id }); }).join('')}</div>`;
  const { def, errs } = E.compile(db, f), ft = by(db.formTpls, f.formTpl), wt = by(db.flowTpls, f.flowTpl), st = E.state(db, f), human = (wt?.flow || []).filter(s => s.type !== 'auto'), inputs = (ft?.fields || []).filter(E.isInput);
  const slots = ft && wt ? wt.slots : [], open = slots.filter(s => !by(ft.fields, f.map?.[s.id])), row = s => `<div><label for="m-${s.id}">${esc(s.label)}</label><select id="m-${s.id}" data-map="${s.id}">${opt(ft.fields.filter(x => x.type === s.type).map(x => [x.id, x.label]), f.map?.[s.id], ft.fields.some(x => x.type === s.type) ? '選擇表單欄位' : `表單沒有「${FT[s.type]}」欄位`)}</select></div>`;
  const pk = (id, p, l, items, v) => `<div><label for="${id}">${l}</label><select id="${id}" data-doc="${p}">${opt(items, v, '請選擇')}</select></div>`, set = inputs.filter(x => f.fill?.[x.id] || f.also?.[x.id]?.length);
  return `<div class="top"><div>${btn('undoc', '所有公文', {}, 'link')}<h1 id="dt">${esc(f.name)}</h1><small>${DS[st]}${E.published(f) ? `，各單位使用第 ${E.published(f).id} 版` : ''}</small>${f.off && f.offNote ? `<p class="mute" style="margin:0">${esc(f.offNote)}。進行中的公文照原版本走完。</p>` : ''}</div><div class="row">${E.published(f) ? btn('toggle', f.off ? '恢復使用' : '停用') : btn('deldoc', '刪除', {}, 'red')}${btn('publish', st === 'live' ? '已是最新' : '發布', {}, 'go', st === 'live' || errs.length ? 'disabled' : '')}</div></div>
  <div class="doc"><div><section class="box"><h2>表單和流程</h2><div class="form">${pk('df', 'formTpl', '表單', db.formTpls.filter(t => !t.group).map(t => [t.id, t.name]), f.formTpl)}${pk('dw', 'flowTpl', '流程', db.flowTpls.map(t => [t.id, t.name]), f.flowTpl)}</div></section>
  ${ft && wt ? `<section class="box"><h2>流程需要的資料</h2>${open.length ? `<p>還有 ${open.length} 項要指定對應的表單欄位。</p><div class="form">${open.map(row).join('')}</div>` : `<p class="ok">${slots.length ? `${slots.length} 項都已對應到表單欄位。` : '這套流程不需要公文資料。'}</p>`}${slots.length > open.length ? `<details id="mapd"${ui.mapd ? ' open' : ''}><summary>查看已對應的 ${slots.length - open.length} 項</summary><div class="form">${slots.filter(s => !open.includes(s)).map(row).join('')}</div></details>` : ''}${errs.filter(e => !e.includes('還沒有對應')).length ? `<div class="err"><ul>${errs.filter(e => !e.includes('還沒有對應')).map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}</section>
  ${coBox(f, wt)}
  <section class="box"><h2>誰填寫、誰能修改</h2><p>${set.length ? '' : '全部由申請人填寫。'}</p>${set.map(x => `<p style="margin:0 0 6px"><b>${esc(x.label)}</b>：${esc(f.fill?.[x.id] ? `「${by(human, f.fill[x.id])?.name || '已刪除的關卡'}」填寫` : '申請人填寫')}${f.also?.[x.id]?.length ? `，「${esc(f.also[x.id].map(i => by(human, i)?.name || '已刪除的關卡').join('」「'))}」可修改` : ''}</p>`).join('')}<label for="fx">調整欄位</label><select id="fx" data-ui="fx">${opt(inputs.map(x => [x.id, x.label]), ui.fx, '選擇要調整的欄位')}</select>${by(inputs, ui.fx) ? `<div class="cond"><label for="ff">由誰填寫</label><select id="ff" data-fill="${ui.fx}">${opt(human.map(s => [s.id, s.name]), f.fill?.[ui.fx], '申請人')}</select><div class="l">簽核時哪些關卡可以修改</div><div class="checks">${human.filter(s => s.id !== f.fill?.[ui.fx]).map(s => `<label><input type="checkbox" id="al-${s.id}" data-also="${ui.fx}" value="${s.id}"${(f.also?.[ui.fx] || []).includes(s.id) ? ' checked' : ''}>${esc(s.name)}</label>`).join('')}</div></div>` : ''}</section>` : ''}
  <section class="box"><h2>各單位看到的名稱</h2><div class="form"><div><label for="dn">名稱</label><input id="dn" data-doc="name" value="${esc(f.name)}"></div><div><label for="dc">代碼</label><input id="dc" data-doc="code" value="${esc(f.code)}"></div><div><label for="dcat">分類</label><input id="dcat" data-doc="cat" list="cats" value="${esc(f.cat)}" placeholder="例如 人事、採購"><datalist id="cats">${[...new Set(db.forms.map(x => x.cat).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></div><div class="wide"><label for="dd">一句話說明</label><input id="dd" data-doc="desc" value="${esc(f.desc)}"></div></div><details class="more"><summary>另訂編號格式</summary><input id="dnum" data-doc="numbering" aria-label="編號格式" value="${esc(f.numbering)}"><small>空白就用全校共用的格式。要另訂時，可用 {code} {roc} {yyyy} {mm} {dd} {seq5}，5 是流水號的位數</small></details></section>
  ${f.versions.length ? `<details class="more"><summary>發布紀錄</summary>${[...f.versions].reverse().map((v, i) => `<div class="row" style="min-height:3rem"><b>第 ${v.id} 版</b><small>${when(v.at)}，${db.cases.filter(c => c.form === f.id && c.v === v.id).length} 件公文</small>${i ? btn('revert', '改回這一版', { v: v.id }, 'link push') : ''}</div>`).join('')}</details>` : ''}</div>
  <aside><h2>${esc(tester().name)}申請時</h2>${def && !errs.length ? `<div id="plan">${route(f.id, prep(def, ui.fill['p' + f.id] ||= {}), def)}</div><small>依預設內容試算。要試不同條件，請到流程的「試用」。</small>` : '<p class="mute">設定完成後會顯示流程。</p>'}</aside></div>`;
};
const depSay = p => { const d = E.iso(Date.now()); return !p.user || !p.to || !p.from || !p.until ? '尚未設定完成' : p.user === p.to ? '不能代理自己' : p.from > p.until ? '日期前後顛倒' : d < p.from ? '尚未開始' : d > p.until ? '已結束' : '代理中'; };
/* 業管單位：每張表單各自指定，改了直接發布 */
V.biz = () => {
  const l = db.forms.filter(f => E.published(f) && !f.off), need = l.filter(f => E.bizOf(db, f).length && f.cat !== E.GENERAL), gen = l.filter(f => f.cat === E.GENERAL), none = l.filter(f => !E.bizOf(db, f).length && f.cat !== E.GENERAL), names = x => x.map(u => unit(u)?.name).filter(Boolean).join('、');
  const rows = f => E.bizOf(db, f).map(s => { const u = f.biz?.units?.[s.id] || (s.from === 'field' ? '' : s.unit), st = E.state(db, f); return `<tr><td><b>${esc(f.name)}</b><small style="display:block">${esc(f.cat || '其他')}</small></td><td>${esc(by(E.published(f).flow, s.id)?.name || s.name)}</td><td><select id="bz-${f.id}-${s.id}" data-bizf="${f.id}" data-stage="${s.id}" aria-label="${esc(f.name)}，${esc(s.name)}的業管單位"${st === 'live' ? '' : ' disabled'}>${opt(units(), u, s.from === 'field' ? '由申請人選擇' : null)}</select>${st === 'live' ? '' : '<small>有其他尚未發布的修改，請先由公文表單維護單位發布</small>'}</td></tr>`; }).join('');
  const table = x => `<div class="scroll"><table><thead><tr><th>表單</th><th>關卡</th><th>業管單位</th></tr></thead><tbody>${x.map(rows).join('')}</tbody></table></div>`;
  return `<h1>業管單位</h1><p>指定各表單由哪個單位負責審核。修改後立即生效，只影響之後送出的公文；進行中的公文照原設定走完。</p>
  <h2>表單</h2><p>換單位時，關卡名稱會一起改。表單說明和「由誰核決」選項裡的文字不會自動改，需要到「設計表單」調整。</p>${table(need)}
  ${none.length ? `<p class="mute" style="margin-top:0.875rem">流程沒有業管關卡：${esc(none.map(f => f.name).join('、'))}。需要時，請到「設計流程」加入。</p>` : ''}
  <h2 style="margin-top:2.25rem">通用公文</h2><p>通用公文不是依單位規章設計的表單，預設不顯示業管功能。</p>${gen.map(f => { const h = E.bizHidden(db, f); return `<div class="row" style="min-height:3rem"><b>${esc(f.name)}</b>${E.canHide(db, f) ? `<span class="tag">${h ? '已隱藏' : '顯示中'}</span>${btn('bizoff', h ? '顯示業管功能' : '隱藏業管功能', { id: f.id, v: h ? '' : 1 }, 'link')}` : '<small>流程沒有業管關卡</small>'}</div>`; }).join('')}${gen.some(f => E.canHide(db, f) && !E.bizHidden(db, f)) ? table(gen.filter(f => E.canHide(db, f) && !E.bizHidden(db, f))) : ''}
  ${db.audit?.some(x => x.kind === 'biz') ? `<details class="more"><summary>異動紀錄</summary>${db.audit.filter(x => x.kind === 'biz').reverse().slice(0, 50).map(x => `<p style="margin:0 0 6px"><b>${esc(by(db.forms, x.form)?.name || '已刪除')}</b>，${esc(x.text)}<small style="display:block">${esc(uname(x.user))}，${when(x.at)}</small></p>`).join('')}</details>` : ''}`;
};
function askBiz(id, c) {
  const f = by(db.forms, id), s = 'stage' in c && by(E.bizOf(db, f), c.stage), was = s && (f.biz?.units?.[s.id] || (s.from === 'field' ? '' : s.unit)), n = u => unit(u)?.name || '由申請人選擇';
  $('dlg').innerHTML = `<h2 id="dlgh">${s ? '要更換業管單位嗎？' : c.off ? '要隱藏業管功能嗎？' : '要顯示業管功能嗎？'}</h2><p>「${esc(f.name)}」${s ? `的業管單位，由${esc(n(was))}改為${esc(n(c.unit))}` : c.off ? '的申請人將看不到業管單位欄位，流程也不經過業管單位' : '的申請人可以選擇需要審核的業管單位'}。之後送出的公文適用。</p><div class="row">${btn('bizok', '確定', { id, ...(s ? { stage: c.stage, unit: c.unit } : { off: c.off ? 1 : '' }) }, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`;
  if (!$('dlg').open) $('dlg').showModal();
}
/* 郵件通知：原型不寄信，先讓大家確認標題和內文。內容全是示範，不取用實際公文 */
V.mail = () => {
  const o = ui.ml ||= { ev: 'back', urgent: true, secret: true, says: false }, m = { event: o.ev, no: 'CGUOD1160100005', form: '簽呈', title: '擬請同意辦理研討會', secret: o.secret, urgent: o.urgent, back: { name: '文書組組長', text: '請補充經費來源。' }, says: o.says || o.ev === 'staff' ? [{ name: '主任秘書', text: '經費請先與主計室確認後再執行。' }] : [] }, x = Mail.build(m);
  const c = (k, n, off) => `<label class="ck"><input type="checkbox" id="ml-${k}" data-ml="${k}"${o[k] || off ? ' checked' : ''}${off ? ' disabled' : ''}>${n}</label>`;
  return `<h1>郵件通知</h1><p>原型沒有伺服器，不會寄信。這裡用示範內容預覽，先確認標題和內文；正式系統再接上寄信功能。</p>
  <h2>什麼時候寄</h2><div class="scroll" style="margin-bottom:1.75rem"><table><thead><tr><th>時機</th><th>收件人</th><th>標題用語</th></tr></thead><tbody>${Object.values(Mail.EVENTS).map(([s, w, t]) => `<tr><td>${w}</td><td>${t}</td><td>${s}</td></tr>`).join('')}</tbody></table></div>
  <h2>預覽</h2><div class="seg" role="group" aria-label="通知種類">${Object.entries({ turn: '輪到你', back: '退回', staff: '幕僚意見', late: '催辦', done: '已核決' }).map(([k, n]) => btn('mlev', n, { v: k }, '', `aria-pressed="${o.ev === k}"`)).join('')}</div><div class="checks" style="margin:0.5rem 0 1rem">${c('urgent', '急件')}${c('secret', '機密公文')}${c('says', '有幕僚意見', o.ev === 'staff')}</div>
  <section class="mail" aria-label="郵件預覽"><p>${esc(x.subject)}</p>${Mail.html(m)}</section>
  <p class="mute" style="margin-top:1rem">標題最多放兩個標籤，優先順序是退回、急件、幕僚意見。機密公文的郵件不放主旨、人名和意見。</p>`;
};
const roleNames = k => (db.roles?.[k] || []).map(u => unit(u)?.name).filter(Boolean).join('、') || '維護單位';
/* 收件窗口：公文送到單位時由誰收 */
V.windows = () => { const q = ui.q.trim().toLowerCase(); return `<h1>收件窗口</h1><p>公文送到單位時，先由收件窗口收件，再交給承辦人。修改只影響之後送到的公文；已經在原窗口手上的，仍由原窗口處理。</p><input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找單位" aria-label="搜尋單位" style="max-width:26.25rem;margin-bottom:1.5rem">
  <div class="scroll"><table><thead><tr><th>單位</th><th>收件窗口</th><th>狀態</th></tr></thead><tbody>${db.units.filter(u => !q || u.name.toLowerCase().includes(q)).map(u => { const l = db.users.filter(x => x.unit === u.id), w = l.find(x => x.window), m = l.find(x => x.manager); return `<tr><td><b>${esc(u.name)}</b><small style="display:block">${esc(unit(u.parent)?.name || '')}</small></td><td><select id="wn-${u.id}" data-win="${u.id}" aria-label="${esc(u.name)}的收件窗口"${l.length ? '' : ' disabled'}>${opt(l.map(x => [x.id, x.name]), w?.id, m ? `未指定，由${m.name}收件` : '未指定')}</select></td><td>${w || m ? '' : `<b class="ret">無人收件</b>`}</td></tr>`; }).join('')}</tbody></table></div>`; };
/* 公文還原：只列已核決的公文。機密公文不顯示主旨，維護人員用編號核對 */
const hideT = c => { const f = E.defOf(db, c).fields.find(E.isSecret); return f && c.data[f.id] === '機密' ? '（機密公文，不顯示主旨）' : title(c); };
V.restore = () => {
  const run = ui.rs === 'run', q = ui.q.trim().toLowerCase(), at = c => run ? c.log.at(-1).at : c.log.findLast(l => l.type === 'done')?.at || 0, is = (c, r) => r ? ['running', 'returned'].includes(c.status) : c.status === 'done';
  const l = db.cases.filter(c => is(c, run) && (!q || [c.no, by(db.forms, c.form)?.name, uname(c.by), hideT(c)].join(' ').toLowerCase().includes(q))).sort((a, b) => at(b) - at(a));
  return `<h1>公文還原</h1><p>特殊狀況時，把公文還原到前面任一關，從那一關重新處理。適用已核決的公文，以及下一位已經開啟、當事人無法自行撤回的公文。原本的簽核紀錄會保留，每次還原都記在「後台紀錄」。</p>
  <div class="seg" style="margin-bottom:0.875rem">${[['', '已核決'], ['run', '簽核中']].map(([k, n]) => btn('rs', `${n} ${db.cases.filter(c => is(c, k === 'run')).length}`, { v: k }, '', `aria-pressed="${(ui.rs || '') === k}"`)).join('')}</div><input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找公文編號、種類或申請人" aria-label="搜尋公文" style="max-width:26.25rem;margin-bottom:1rem"><p class="mute" role="status">找到 ${l.length} 件${l.length > 50 ? '，只列最近 50 件' : ''}</p>
  ${l.length ? `<div class="scroll"><table><thead><tr><th>公文</th><th>申請人</th><th>${run ? '目前在' : '核決時間'}</th><th></th></tr></thead><tbody>${l.slice(0, 50).map(c => `<tr><td><b>${esc(c.no || '尚未編號')}</b><small style="display:block">${esc(by(db.forms, c.form)?.name || '')}，${esc(hideT(c))}</small></td><td>${esc(uname(c.by))}</td><td${run ? '' : ' style="white-space:nowrap"'}>${run ? esc(holding(c)) : when(at(c))}</td><td>${E.restorePoints(db, c).length ? btn('rsask', '還原', { id: c.id }) : `<small>${c.undo && E.canPull(c, c.undo.user) ? `下一位還沒開啟，${esc(uname(c.undo.user))}可自行撤回` : '沒有更早的關卡'}</small>`}</td></tr>`).join('')}</tbody></table></div>` : '<p>沒有符合的公文。</p>'}`; };
const AUDIT = { restore: '公文還原', biz: '業管單位', window: '收件窗口', role: '維護單位' };
V.audit = () => { const l = [...(db.audit || [])].reverse(); return `<h1>後台紀錄</h1><p>公文還原，以及業管單位、收件窗口、維護單位的異動。只能查閱，不能修改或刪除。</p>${l.length ? `<div class="scroll"><table><thead><tr><th>時間</th><th>人員</th><th>類型</th><th>內容</th></tr></thead><tbody>${l.slice(0, 200).map(x => `<tr><td style="white-space:nowrap">${when(x.at)}</td><td>${esc(uname(x.user))}</td><td style="white-space:nowrap">${AUDIT[x.kind] || ''}</td><td>${x.no || x.form ? `<b>${esc([x.no, by(db.forms, x.form)?.name].filter(Boolean).join(' '))}</b><br>` : ''}${esc(x.text)}${x.reason ? `<br>原因：${esc(x.reason)}` : ''}${x.approvedAt ? `<small style="display:block">原核決時間 ${when(x.approvedAt)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p>目前沒有紀錄。</p>'}`; };
V.org = () => { const q = ui.q.trim().toLowerCase(), a = (u, p) => `id="${p}-${u.id}" data-org="users" data-id="${u.id}" data-p="${p}"`;
  return `<h1>單位與人員</h1><p>簽核人依單位、職級和主管身分自動找出，組織異動時改這裡，流程不必重做。收件窗口由${esc(roleNames('win'))}在「收件窗口」設定。</p>
  <section class="box" style="max-width:40rem"><h2>維護單位</h2><p>單位和所屬下級單位的人員都有權限。</p><div style="display:grid;gap:14px">${Object.entries({ sys: '單位與人員、公文還原、後台紀錄、業管單位', form: '設計表單與流程、發布公文、業管單位', win: '各單位的收件窗口' }).map(([k, x]) => `<div><div class="l">${E.ROLES[k]}<small style="display:block">${x}</small></div>${pick('role-' + k, units(), db.roles[k], { t: 'role', role: k }, '輸入單位名稱')}</div>`).join('')}</div></section><input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找人員或單位" aria-label="搜尋" style="max-width:26.25rem;margin-bottom:1.5rem">
  <div class="row"><h2>人員</h2>${btn('useradd', '新增人員', {}, 'push')}</div><div class="scroll"><table><tr><th>職稱</th><th>單位</th><th>職級</th><th>主管</th><th>收件窗口</th></tr>${db.users.filter(u => !q || (u.name + (unit(u.unit)?.name || '')).toLowerCase().includes(q)).map(u => `<tr><td><input ${a(u, 'name')} aria-label="職稱" value="${esc(u.name)}"></td><td><select ${a(u, 'unit')} aria-label="單位">${opt(units(), u.unit, '未指定')}</select></td><td><select ${a(u, 'level')} aria-label="職級">${opt(db.levels.map((n, i) => [i + 1, n]), u.level)}</select></td>${`<td><input type="checkbox" ${a(u, 'manager')} aria-label="主管"${u.manager ? ' checked' : ''}></td><td>${u.window ? '是' : ''}</td>`}</tr>`).join('')}</table></div>
  <div class="row" style="margin-top:2.25rem"><h2>代理人</h2>${btn('depadd', '新增代理', {}, 'push')}</div><p>期間內，代理人會收到被代理人的公文並可代簽，本人仍可自己處理。代理人不能代簽自己送出的公文。</p><div class="scroll"><table><tr><th>被代理人</th><th>代理人</th><th>從</th><th>到</th><th>狀態</th><th></th></tr>${db.deps.map(p => { const at = k => `id="${k}-${p.id}" data-org="deps" data-id="${p.id}" data-p="${k}"`, us = db.users.map(u => [u.id, u.name]); return `<tr><td><select ${at('user')} aria-label="被代理人">${opt(us, p.user, '選擇')}</select></td><td><select ${at('to')} aria-label="代理人">${opt(us, p.to, '選擇')}</select></td><td><input type="date" ${at('from')} aria-label="開始日" value="${esc(p.from)}"></td><td><input type="date" ${at('until')} aria-label="結束日" value="${esc(p.until)}"></td><td id="ds-${p.id}" style="white-space:nowrap">${depSay(p)}</td><td>${btn('depdel', '移除', { id: p.id }, 'link')}</td></tr>`; }).join('')}</table></div>
  <div class="row" style="margin-top:2.25rem"><h2>單位</h2>${btn('unitadd', '新增單位', {}, 'push')}</div><div class="scroll"><table><tr><th>名稱</th><th>上級單位</th></tr>${db.units.filter(u => !q || u.name.toLowerCase().includes(q)).map(u => `<tr><td><input id="n-${u.id}" aria-label="單位名稱" data-org="units" data-id="${u.id}" data-p="name" value="${esc(u.name)}"></td><td><select id="p-${u.id}" aria-label="上級單位" data-org="units" data-id="${u.id}" data-p="parent">${opt(units().filter(x => x[0] !== u.id), u.parent, '無')}</select></td></tr>`).join('')}</table></div>`; };

/* 個資同意書的簽署紀錄 */
const fullT = t => new Date(t).toLocaleString('zh-TW', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
V.consent = () => {
  const q = ui.q.trim().toLowerCase(), now = Consent.current.ver, all = db.users.map(u => ({ u, r: E.consentOf(db, u.id), ok: !!E.consentOf(db, u.id, now) })), k = ui.cst || '';
  const l = all.filter(x => (!k || (k === 'yes') === x.ok) && (!q || (x.u.name + (unit(x.u.unit)?.name || '')).toLowerCase().includes(q)));
  return `<h1>個資同意書</h1><p>每個帳號第一次登入時簽署「${esc(Consent.current.title)}」，換裝置不必重簽，改版時才重新簽署。目前是 ${esc(now)} 版。只能查閱，不能修改或刪除。</p>
  <div class="seg" style="margin-bottom:0.875rem">${[['', '全部', all.length], ['yes', '已簽署', all.filter(x => x.ok).length], ['no', '尚未簽署', all.filter(x => !x.ok).length]].map(([v, n, c]) => btn('cst', `${n} ${c}`, { v }, '', `aria-pressed="${k === v}"`)).join('')}</div><input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找人員或單位" aria-label="搜尋人員或單位" style="max-width:26.25rem;margin-bottom:1rem">
  ${l.length ? `<div class="scroll"><table><thead><tr><th>人員</th><th>簽署時間</th><th>版本</th><th></th></tr></thead><tbody>${l.map(({ u, r, ok }) => `<tr><td><b>${esc(u.name)}</b><small style="display:block">${esc(unit(u.unit)?.name || '未指定單位')}</small></td><td>${r ? fullT(r.at) : '尚未簽署'}</td><td>${r ? esc(r.ver) + (ok ? '' : '<small style="display:block">改版後尚未重簽</small>') : ''}</td><td>${r ? btn('cview', '查閱', { u: u.id }, '', `aria-label="查閱${esc(u.name)}的同意書"`) : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p>沒有符合的人員。</p>'}`;
};
/* 登入與首次簽署：還沒完成時只顯示這兩頁，不顯示選單和公文。正式版改由校內單一登入，這裡不收密碼 */
const prefs = () => `<div class="fs" role="group" aria-label="字體大小">${btn('size', 'A−', { d: -1 }, '', `aria-label="縮小字體"${pt === SIZES[0] ? ' disabled' : ''}`)}<select id="fsz" aria-label="字體大小">${opt(SIZES.map(n => [n, n === 14 ? '14 號 預設' : `${n} 號`]), pt)}</select>${btn('size', 'A＋', { d: 1 }, '', `aria-label="放大字體"${pt === SIZES.at(-1) ? ' disabled' : ''}`)}</div><div class="thm" role="group" aria-label="外觀">${THEMES.map(([k, n, full]) => btn('theme', n, { t: k }, '', `id="thm-${k || 'auto'}" title="${full}" aria-label="${full}" aria-pressed="${theme === k}"`)).join('')}</div>`;
const gate = () => !ui.on ? 'login' : E.consentOf(db, ui.me, Consent.current.ver) ? '' : 'consent';
const GATE = {
  login: () => { const g = [...db.units, { id: '', name: '未指定單位' }].map(n => [n.name, db.users.filter(u => (unit(u.unit)?.id || '') === n.id)]).filter(x => x[1].length), on = ui.lu || ui.me; return `<section class="gate lg"><div class="brand"><b>CGU AGE <i class="tag">測試版</i></b><small>長庚大學電子簽核系統</small></div>${ui.bye ? '<p role="status"><b>已登出</b></p>' : ''}<h1>登入</h1><label for="lu">示範帳號</label><select id="lu">${g.map(([n, l]) => `<optgroup label="${esc(n)}">${opt(l.map(u => [u.id, u.name]), on)}</optgroup>`).join('')}</select>${btn('login', '登入', {}, 'go')}<p class="mute">這是測試版，不需要密碼，請勿輸入校內帳號或個資。正式版會改用校內單一登入。</p>${prefs()}</section>`; },
  consent: () => { const u = me(), old = E.consentOf(db, ui.me); return `<section class="gate"><div class="brand"><b>CGU AGE <i class="tag">測試版</i></b><small>長庚大學電子簽核系統</small></div><p>${esc(u.name)}，${old ? '同意書已改版，請重新閱讀並簽署。' : '第一次使用前，請先閱讀並簽署同意書。每個帳號只需簽一次。'}</p><div class="sheet"><h1>${esc(Consent.current.title)}</h1>${Consent.html(Consent.current)}</div>
    <div class="box sg"><label class="ck"><input type="checkbox" id="ck"${ui.ck ? ' checked' : ''}${ui.ckerr ? ' aria-invalid="true" aria-describedby="cke"' : ''}><span>我已閱讀、瞭解並同意以上內容</span></label>${ui.ckerr ? '<p class="red" id="cke" role="alert">請先勾選同意，才能簽署。</p>' : ''}<p class="mute">簽署人：${esc(u.name)}，${esc(unit(u.unit)?.name || '未指定單位')}。系統會記錄帳號、時間和同意書全文。</p><div class="row">${btn('agree', '同意並簽署', {}, 'go')}${btn('logout', '不同意，登出')}</div><p class="mute" style="margin:0.875rem 0 0">測試版只示範流程，簽署沒有實際效力。資料只存在這個瀏覽器，換裝置會再出現；正式版同一帳號換裝置不必重簽。</p></div>${prefs()}</section>`; }
};
/* 換人時各自保留自己的草稿，並清掉前一個人的畫面狀態 */
function enter(id, stay) {
  if (id !== ui.me) { const f = ui.fills ||= {}; f[ui.me] = ui.fill; ui.fill = f[id] || {}; delete f[id]; ui.me = id; }
  Object.assign(ui, { prn: 0, fl: {}, act: {}, cs: null, apply: null, sy: 0, q: '', st: '', td: '', sel: '' }); for (const k of ['ck', 'ckerr', 'lu', 'bye', 'nc', 'keep', 'next', 'cst']) delete ui[k];
  bad = []; err = ''; undo = []; prev = null; $('toast').innerHTML = ''; if (!stay) history.replaceState(null, '', '#todo'); else if (history.state?.cs) history.replaceState(null, '');
}

function render() {
  E.remind(db);
  const g = gate(), r = document.documentElement; if (g) r.dataset.gate = g; else delete r.dataset.gate;
  if (g) { const f = document.activeElement?.id; if ($('dlg').open) $('dlg').close(); $('side').innerHTML = $('tabs').innerHTML = ''; $('main').innerHTML = GATE[g](); if (f) $(f)?.focus({ preventScroll: true }); lastPage = page(); save(); return; }
  const f = document.activeElement?.id, at = document.activeElement?.type === 'search' ? document.activeElement.selectionEnd : null, p = page(), n = mine().length, un = db.cases.filter(unread).length;
  const badge = k => k === 'todo' && n ? `<span class="n">${n}</span>` : k === 'track' && un ? `<span class="n">${un}</span>` : '', a = (k, c = '') => `<a href="#${k}" class="${c}"${k === p ? ' aria-current="page"' : ''}>${NAV[k]}${badge(k)}</a>`;
  $('side').innerHTML = `<div class="brand"><b>CGU AGE <i class="tag">測試版</i></b><small>長庚大學電子簽核系統</small></div>${btn('nav', '‹ 收起選單', { v: 1 }, 'link navx', 'id="navoff"')}${a('new', p === 'new' ? '' : 'new')}${a('todo')}${a('track')}${adm().length ? `<p>管理</p>${adm().map(k => a(k)).join('')}` : ''}${prefs()}<div class="who"><div class="acc"><div><b>${esc(me().name)}</b><small>${esc(unit(me().unit)?.name || '未指定單位')}</small></div>${btn('logout', '登出')}</div>${btn('cview', '我的同意書', { u: ui.me }, 'link')}<select id="who" aria-label="切換示範身分">${db.users.map(u => `<option value="${u.id}"${u.id === ui.me ? ' selected' : ''}>${u.id === ui.me ? '切換示範身分' : esc(u.name)}</option>`).join('')}</select></div>`;
  $('tabs').innerHTML = ['todo', 'new', 'track', ...adm()].map(k => `<a href="#${k}"${k === p ? ' aria-current="page"' : ''}>${NAV[k].replace('公文', k === 'new' ? '公文' : '').replace('與查閱', '').replace('單位與', '')}${badge(k)}</a>`).join('');
  $('main').innerHTML = `<div class="navbar noprint">${btn('nav', `☰ 選單${n ? ` <span class="n" aria-label="待辦 ${n} 件">${n}</span>` : ''}`, { v: 0 }, '', 'id="navon" aria-label="展開選單"')}</div>` + (err ? `<div class="err" role="alert"><ul>${err.split('；').map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : '') + (E.hasRole(db, ui.me, 'form') ? numWarn() : '') + V[p]() + `<footer><p><b>CGU Approval &amp; Governance Engine</b><br>Electronic Document &amp; Form Approval System</p><p>這是測試版原型，不是校方正式系統。單位、人員與公文內容都是示範，資料只存在這個瀏覽器，請勿輸入真實公文或個資。${ui.ask === 'reset' ? `會清除所有修改。${btn('reset', '確定還原', {}, 'link red')}${btn('noask', '取消', {}, 'link')}` : btn('ask', '還原示範資料', {}, 'link')}</p></footer>`;
  if (f) { const x = $(f); x?.focus({ preventScroll: true }); if (at != null && x?.type === 'search') x.setSelectionRange(at, at); }
  lastPage = p; mount(); save();
}
const top0 = () => scrollTo(0, 0);
/* 回到清單原本的位置；篩選條件不變 */
function toList() { const y = ui.sy || 0; ui.cs = null; ui.prn = 0; ui.act = {}; if (history.state?.cs) history.replaceState(null, ''); setTimeout(() => scrollTo(0, y)); }
addEventListener('popstate', e => { if (lastPage !== page()) return; ui.cs = e.state?.cs || null; ui.prn = 0; ui.act = {}; render(); if (!ui.cs) scrollTo(0, ui.sy || 0); });
let lastPage = '';
function touch(t = ed()) { undo.push(JSON.stringify(t)); if (undo.length > 60) undo.shift(); ui.json = ''; return t; }
const go = h => { if (location.hash.slice(1) === h) render(); else location.hash = h; };
/* 附件內容另外存放：選檔時先記下代號，送出後再寫進公文的附件清單 */
const stageKey = (scope, doc, name) => [ui.me, scope, doc || '', name].join('|');
function keep(list, scope, doc) { for (const f of list) { const id = Files.newId(); (ui.stage ||= {})[stageKey(scope, doc, f.name)] = id; Files.put(id, f).catch(() => { toast(`「${f.name}」沒有存進瀏覽器，之後無法下載`); }); } }
function linkFiles(r) { const c = by(r.db.cases, r.id), old = by(db.cases, r.id), scope = old ? 'act:' + r.id : 'fill-' + c?.form; (c?.files || []).slice(old?.files?.length || 0).forEach(x => { const id = ui.stage?.[stageKey(scope, x.doc, x.name)]; if (id && !x.fid) x.fid = id; }); }
const caseName = c => c.no || c.id;
/* 依公文附件清單的順序取出檔案；拿不到的 blob 是空的 */
const blobs = c => Promise.all(E.filesOf(db, c).map(async x => ({ ...x, blob: x.fid ? await Files.get(x.fid).catch(() => null) : null })));
const viewing = () => { const c = by(db.cases, ui.cs); if (!c || !E.canView(db, c, ui.me)) throw Error('你沒有查閱這件公文的權限'); return c; };
const done = (r, m) => { linkFiles(r); const old = { db: S.db, me: ui.me, cs: ui.cs, page: page() }; setDb(r.db); prev = old; ui.act = {}; bad = []; toast(m, true); };
const openTpl = id => { ui[isFlow() ? 'flow' : 'form'] = id; ui.sel = ''; ui.tab = 'edit'; ui.sc = 0; ui.json = ''; ui.ins = null; undo = []; top0(); };
function setPick(d, fn) {
  if (d.t === 'role') { setDb(E.setRole(db, ui.me, d.role, fn(db.roles[d.role] || []))); return; }
  if (d.t === 'co') { const f = curDoc(), o = ((f.co ||= {})[d.s] ||= {}); (o.units ||= {})[d.v] = coOf({ coTo: o.to ?? coOf(by(by(db.flowTpls, f.flowTpl).flow, d.s)) }); return; }
  if (d.t === 'stage') { const s = by(touch().flow, ui.sel); s.units = fn(s.units || []); }
  else if (d.t === 'scene') { const s = curScene(touch()); s.preset[d.p] = fn(s.preset[d.p] || []); }
  else if (d.t) { const x = fn([].concat(ui.act[d.t] || [])); ui.act[d.t] = d.one ? x[0] || '' : x; }
  else { if (d.k === 'act') seed(d.f); const b = bag(d.k), x = fn([].concat(E.isEmpty(b[d.f]) ? [] : b[d.f])); b[d.f] = d.one ? x[0] || '' : x; touched(b, d.f); b._ = 1; }
}
const touched = (b, id) => { if (b._p?.[id]) b._p[id].mine = true; };
function fails(def, data, at, k) { bad = E.problems(def, data, at); bad.k = k; if (bad.length) setTimeout(() => { const e = document.querySelector('.f.bad'); e?.scrollIntoView({ block: 'center' }); e?.querySelector('input,textarea,select,button')?.focus({ preventScroll: true }); }); return bad.length; }

/* 層級足夠但不是該單位主管：先提醒，再由簽核人選擇 */
function confirmOff(o) {
  const t = mineT(by(db.cases, ui.cs)), boss = user(t?.user) || me(), px = boss.id !== ui.me, who = px ? uname(boss.id) : '你', n = esc(unit(o.unit)?.name || '該單位'), w = o.co ? '回覆' : '核決';
  $('dlg').innerHTML = `<h2 id="dlgh">${esc(who)}不是${n}的主管，要由你${w}嗎？</h2><p>${esc(who)}的職級是${esc(lvName(boss.level))}，層級足夠，但這份公文通常由${n}的主管${w}。你的選擇會留在簽核紀錄。</p>
  ${o.to.length > 1 ? `<label for="dlgto">改送給</label><select id="dlgto">${opt(o.to.map(u => [u, uname(u)]), o.to[0])}</select>` : o.to.length ? '' : `<p class="mute">組織中找不到可以改送的主管。</p>`}
  <div class="row">${o.to.length ? btn('do', o.to.length > 1 ? '改送' : `改送${esc(uname(o.to[0]))}`, { t: 'approve', dec: 'send', to: o.to[0] }, 'go') : ''}${btn('do', `仍由我${w}`, { t: 'approve', dec: 'keep' })}${btn('nodlg', '取消', {}, 'link')}</div>`;
  if (!$('dlg').open) $('dlg').showModal();
}
const A = {
  mlev: d => { ui.ml.ev = d.v; },
  theme: d => setTheme(d.t),
  login: () => { enter($('lu').value, true); ui.on = 1; top0(); },
  logout: () => { enter(ui.me); ui.on = 0; ui.bye = 1; top0(); },
  agree: () => { if (!$('ck').checked) { ui.ckerr = 1; setTimeout(() => $('ck')?.focus()); return; } setDb(E.signConsent(db, ui.me, Consent.current)); delete ui.ck; delete ui.ckerr; top0(); toast('已簽署，紀錄已保存'); },
  cst: d => { ui.cst = d.v; },
  cview: d => { if (d.u !== ui.me && !E.hasRole(db, ui.me, 'sys')) throw Error('你沒有查閱這份同意書的權限'); const r = E.consentOf(db, d.u), doc = r && db.consentDocs[r.ver]; if (!doc) throw Error('找不到簽署紀錄'); $('dlg').innerHTML = `<h2 id="dlgh">${esc(doc.title)}</h2><p><b>${esc(r.name)}</b>${r.unit ? `，${esc(r.unit)}` : ''}<small style="display:block">${fullT(r.at)} 簽署，${esc(r.ver)} 版</small></p>${Consent.html(doc)}<div class="row">${btn('nodlg', '關閉', {}, 'go')}</div>`; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; },
  size: d => setSize(SIZES[SIZES.indexOf(pt) + Number(d.d)]),
  nav: d => { navOff = d.v === '1'; try { localStorage.setItem(NKEY, navOff ? '1' : ''); } catch {} fit(); setTimeout(() => $(navOff ? 'navon' : 'navoff')?.focus({ preventScroll: true })); },
  goto: d => { ui.cs = null; location.hash = d.h; }, open: d => { if (!ui.cs) ui.sy = scrollY; history[d.rep || ui.cs ? 'replaceState' : 'pushState']({ cs: d.id }, ''); ui.prn = 0; ui.cs = d.id; ui.act = {}; ui.seen[ui.me + d.id] = Date.now(); opened(); top0(); }, td: d => { ui.td = d.v; ui.cs = null; }, close: () => toList(), st: d => { ui.st = d.v; ui.cs = null; }, flclear: () => { ui.fl = {}; ui.cs = null; }, prn: d => { ui.prn = Number(d.v) || 1; ui.full = false; top0(); }, unprn: () => { ui.prn = 0; }, print: () => { const c = by(db.cases, ui.cs), o = document.title; document.title = Letter.fileName(c ? title(c) : (ui.fill[ui.apply] || {}).a1) || o; try { window.print(); } finally { document.title = o; } },
  big: () => { ui.big = 1; top0(); }, small: () => { ui.big = 0; top0(); }, ltm: d => { LT().mode = d.v; },
  phrase: (d, el) => { const x = $(d.t), n = x.selectionStart || x.selectionEnd ? x.selectionStart : x.value.length; x.setRangeText(d.v, n, Math.max(n, x.selectionEnd), 'end'); x.dispatchEvent(new Event('input', { bubbles: true })); const at = x.selectionStart; setTimeout(() => { const y = $(d.t); y?.focus({ preventScroll: true }); y?.setSelectionRange(at, at); }); },
  ltdemo: () => { const def = curDef(ui.apply), b = ui.fill[ui.apply], s = def.letter.demo[E.kindOf(def, b)] || {}; if (E.kindOf(def, b) === 'contact') b.l1 ||= '發文與回文'; for (const k in s) if (E.isEmpty(b[k])) b[k] = s[k]; b._ = 1; toast('已帶入範例，只填了空白的欄位'); },
  fill: d => { if (d.scene) { const b = (ui.fill[d.id] ||= {}); b[E.published(by(db.forms, d.id)).scenes.field] = d.scene; b._ = 1; } ui.apply = d.id; ui.act = {}; ui.big = 0; ui.q = ''; bad = []; top0(); }, nc: d => { ui.nc = d.v; ui.q = ''; }, unfill: () => { ui.apply = null; ui.big = 0; }, clear: () => { delete ui.fill[ui.apply]; bad = []; },
  submit: () => { const f = by(db.forms, ui.apply), def = E.published(f), d = prep(def, ui.fill[f.id] ||= {}); if (fails(def, d, 'submit', 'fill-' + f.id)) return; const { _, _p, _u, ...data } = d, r = E.submit(db, f.id, ui.me, { ...data, ...(_u ? { _urgent: true } : {}), _next: nextOf() }); done(r, '已送出'); prev = null; toast(E.canPull(by(db.cases, r.id), ui.me) ? '已送出。下一位開啟前，可以按「撤回修改」' : '已送出'); delete ui.fill[f.id]; ui.apply = null; ui.next = r.id; ui.st = ''; location.hash = 'track'; top0(); },
  again: d => { const c = by(db.cases, d.id), f = by(db.forms, c.form); if (!f || f.off || !E.published(f)) throw Error((f?.off && f.offNote) || '這種公文目前沒有開放申請'); ui.fill[f.id] = { ...E.copy(db, c.id, ui.me), _: 1 }; ui.apply = f.id; location.hash = 'new'; top0(); toast('已帶入上次內容，附件要重新選，機密程度已回到預設'); },
  nx: d => { ui.act.nx = d.v; if (d.v !== '*') delete ui.act.nxto; else setTimeout(() => $('nxwho')?.focus({ preventScroll: true })); },
  mode: d => { ui.act.mode = d.m; delete ui.act.to; delete ui.act.units; delete ui.act.scope; if (d.m) setTimeout(() => $(['back', 'unproxy'].includes(d.m) ? 'cm' : 'who2')?.focus({ preventScroll: true })); }, to: d => { ui.act.to = d.v; }, scope: d => { ui.act.scope = d.v; }, depend: () => { db.deps = db.deps.filter(d => !(d.manual && d.user === ui.me)); toast('已結束代理'); }, full: d => { ui.full = d.v === '1'; },
  do: d => { const c = by(db.cases, ui.cs), t = c && mineT(c), a = ui.act; if (!t) throw Error('這件公文已經處理過了'); const def = E.defOf(db, c), at = t.kind === 'revise' ? 'submit' : t.stage;
    if ((d.t === 'revise' || (d.t === 'approve' && E.allowed(db, c, t).edit)) && fails(def, E.derive(def, { ...c.data, ...a.data }), at, 'act')) return;
    let r; try { r = E.act(db, c.id, t.id, ui.me, { type: d.t, comment: a.comment, data: a.data, units: a.units, files: a.files, scope: a.scope, to: d.t === 'back' ? a.to || 'applicant' : a.to, next: d.dec || !['approve', 'revise'].includes(d.t) ? undefined : nextOf(), decide: d.dec, sendTo: $('dlgto')?.value || d.to }); } catch (x) { if (!x.off) throw x; return confirmOff(x.off); }
    $('dlg').close(); $('dlg').innerHTML = '';
    done(r, d.dec === 'send' ? { approve: '已改送核決' } : { approve: signs(t.kind, t.user) ? '已核准' : '已送出', revise: '已送出', back: '已退回', assign: '已交給同事', add: '已請人加簽', counter: '已送會簽', entrust: '已委託代理', recall: '已收回委託', unproxy: '已退回代理' }[d.t]);
    if (!['entrust', 'recall'].includes(d.t)) toList(); },
  sample: (d, el) => { const k = el.closest('[data-form]').dataset.form, c = k === 'act' && by(db.cases, ui.cs), def = c ? E.defOf(db, c) : curDef(k.slice(5)), b = bag(k); b[d.id] = E.sample(db, def, c ? { ...c.data, ...b } : b, d.id); if (b._p?.[d.id]) Object.assign(b._p[d.id], { mine: false, at: b[def.scenes.field] || '' }); },
  filedel: d => { if (d.need) { const b = bag(d.k), n = 'need:' + d.f; if (d.k === 'act') seed(n); b[n] = { ...b[n], [d.need]: b[n][d.need].filter((_, i) => i !== Number(d.i)) }; b._ = 1; } else if (d.act) ui.act.files.splice(d.i, 1); else { if (d.k === 'act') seed(d.f); const b = bag(d.k); b[d.f] = [].concat(b[d.f]).filter((_, i) => i !== Number(d.i)); b._ = 1; } },
  nodlg: () => { $('dlg').close(); $('dlg').innerHTML = ''; },
  takeback: () => { if (!prev) return; S.db = prev.db; db = S.db; ui.me = prev.me; ui.cs = prev.cs; const p = prev.page; prev = null; toast('已復原'); location.hash = p; },
  dl: async d => { const c = viewing(), x = E.filesOf(db, c).find(f => f.fid === d.fid), b = x && await Files.get(x.fid); if (!b) throw Error('這個瀏覽器裡已經沒有這個檔案'); Files.save(b, x.name); },
  dlall: async () => {
    const c = viewing(), l = await blobs(c), got = l.filter(x => x.blob), name = Files.unique(); if (!got.length) throw Error('這個瀏覽器裡已經沒有這些檔案');
    const miss = l.filter(x => !x.blob), z = got.map(x => ({ path: name(Files.safe(unit(x.unit)?.name || '未指定單位') + '/', x.doc ? `${x.doc}_${x.name}` : x.name), data: x.blob }));
    if (miss.length) z.push({ path: name('', '沒有包含的附件.txt'), data: '\ufeff以下附件只有檔名，沒有檔案：\r\n' + miss.map(x => `${unit(x.unit)?.name || ''} ${x.name}`).join('\r\n') });
    Files.save(await Files.zip(z), `${caseName(c)}_附件.zip`); toast(miss.length ? `已下載 ${got.length} 個，另有 ${miss.length} 個沒有檔案` : `已下載 ${got.length} 個附件`);
  },
  pack: async () => {
    const c = viewing(), p = CasePack.pack(db, c.id, ui.me), l = await blobs(c), name = Files.unique(), z = [];
    for (const [i, x] of l.entries()) if (x.blob) { const path = name('附件/', `${String(i + 1).padStart(2, '0')}_${x.name}`); Object.assign(p.attachments[i], { path, size: x.blob.size, sha256: await Files.sha256(x.blob) }); z.push({ path, data: x.blob }); }
    Files.save(await Files.zip([{ path: '公文內容.md', data: CasePack.markdown(p) }, { path: 'case.json', data: JSON.stringify(p, null, 2) }, ...z]), `${caseName(c)}_R${p.round}_預審包.zip`);
    toast(z.length < l.length ? `已下載，其中 ${l.length - z.length} 個附件只有檔名，沒有檔案` : '已下載公文與附件');
  },
  rs: d => { ui.rs = d.v; }, rsask: d => { const c = by(db.cases, d.id); $('dlg').innerHTML = `<h2 id="dlgh">還原 ${esc(c.no || '')}</h2><p>${esc(by(db.forms, c.form)?.name || '')}，${esc(uname(c.by))}申請。選定的關卡之後都要重新簽核，相關人員會收到通知。</p>${c.status === 'done' ? '<p><b>已經對外發文、用印或採購的，系統無法收回，請先確認。</b></p>' : `<p>目前在${esc(holding(c))}。還原後，這件會從對方的待辦移除。</p>`}<label for="rspt">還原到哪一關</label><select id="rspt">${opt(E.restorePoints(db, c).map(p => [p.id, p.user ? `${p.name}（${uname(p.user)}${p.unback ? '，取消退回' : ''}）` : `${p.name}（重新送會簽）`]), '', '請選擇')}</select><label for="rswhy" style="margin-top:0.875rem;display:block">還原原因，只記在後台</label><textarea id="rswhy" maxlength="500"></textarea><p class="red" id="rserr" role="alert" style="margin:0.5rem 0 0"></p><div class="row">${btn('rsok', '確定還原', { id: c.id }, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`; if (!$('dlg').open) $('dlg').showModal(); },
  rsok: d => { let r; try { r = E.restore(db, d.id, ui.me, $('rspt').value, $('rswhy').value); } catch (x) { $('rserr').textContent = x.message; return; } $('dlg').close(); $('dlg').innerHTML = ''; setDb(r.db); toast('已還原，並記在後台紀錄'); },
  bizoff: d => askBiz(d.id, { off: !!d.v }),
  bizok: d => { $('dlg').close(); $('dlg').innerHTML = ''; setDb(E.setBiz(db, d.id, ui.me, 'stage' in d ? { stage: d.stage, unit: d.unit } : { off: !!d.off })); toast('已更新，之後送出的公文適用'); },
  wdask: () => { const c = viewing(); $('dlg').innerHTML = `<h2 id="dlgh">確定要撤案，整件不再辦理嗎？</h2><p>只是要修改內容，請取消，改好後再送出。</p><p>「${esc(title(c))}」會停止簽核，並從你的待辦移除。公文、編號和簽核紀錄都會保留，可在「追蹤與查閱」找到。撤案後不能恢復，要再辦請複製成新公文。</p><label for="wdr">撤案原因，可不填。看得到這件公文的人都會看到</label><textarea id="wdr" maxlength="500"></textarea><div class="row">${btn('withdraw', '確定撤案', {}, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`; if (!$('dlg').open) $('dlg').showModal(); },
  withdraw: () => { const why = $('wdr')?.value; $('dlg').close(); $('dlg').innerHTML = ''; done(E.withdraw(db, ui.cs, ui.me, why), '已撤案'); prev = null; toast('已撤案，紀錄保留在「追蹤與查閱」'); if (page() === 'todo') { ui.next = ui.cs; location.hash = 'track'; } top0(); },
  pull: () => { const id = ui.cs, c0 = by(db.cases, id), old = c0.undo?.was && c0.log.slice(c0.undo.n).find(l => l.user)?.text; done(E.pull(db, id, ui.me), '已撤回，可以修改後再送出'); if (old) ui.act.comment = old; if (mineT(by(db.cases, id))) { ui.next = id; if (page() === 'todo') { ui.cs = id; delete ui.next; } else { ui.keep = old || ''; location.hash = 'todo'; } } top0(); },
  urgent: () => { const on = !by(db.cases, ui.cs).urgent; done(E.urgent(db, ui.cs, ui.me, on), on ? '已設為急件' : '已取消急件'); }, urg: d => { const b = ui.fill[ui.apply] ||= {}; b._u = d.v; b._ = 1; },
  phadd: () => { const v = ($('cm')?.value || '').trim(); if (!v) throw Error('請先在意見欄寫下要存的文字'); const l = myPhr(); if (!l.includes(v)) (db.phr ||= {})[ui.me] = [...l, v]; toast('已存成常用語'); },
  phed: () => { $('dlg').innerHTML = `<h2 id="dlgh">我的常用語</h2><p class="mute">一行一句，只有你自己看得到。可以新增、修改、刪除或調整順序。</p><textarea id="phl" aria-label="常用語，一行一句" style="min-height:11rem">${esc(myPhr().join('\n'))}</textarea><div class="row">${btn('phsave', '儲存', {}, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`; if (!$('dlg').open) $('dlg').showModal(); },
  phsave: () => { (db.phr ||= {})[ui.me] = [...new Set($('phl').value.split('\n').map(x => x.replace(/\s+$/, '').trim()).filter(Boolean))]; $('dlg').close(); $('dlg').innerHTML = ''; toast('已儲存常用語'); },
  seg: d => { if (d.k === 'act') seed(d.f); const b = bag(d.k), def = d.k === 'act' ? E.defOf(db, by(db.cases, ui.cs)) : curDef(d.k.slice(5)); b[d.f] = b[d.f] === d.v && !by(def.fields, d.f)?.required ? '' : d.v; touched(b, d.f); b._ = 1; },
  pickv: d => setPick(d, l => d.one ? [d.v] : [...l, d.v]), unpick: d => setPick(d, l => l.filter(x => x !== d.v)),
  tpl: d => openTpl(d.id), untpl: () => { ui[isFlow() ? 'flow' : 'form'] = null; undo = []; }, tab: d => { ui.tab = d.t; ui.sel = ''; }, sel: d => { ui.sel = ui.sel === d.id ? '' : d.id; ui.ins = null; }, unsel: () => { ui.sel = ''; },
  newtpl: d => { const id = mk('t'); if (isFlow()) db.flowTpls.push({ id, name: '未命名流程', slots: [], flow: [{ id: mk('s'), name: '編號', type: 'auto', action: 'number' }, { id: mk('s'), name: '主管簽核', type: 'chain', level: 2, rules: [], allowReturn: true, allowAdd: true }, { id: mk('s'), name: '通知', type: 'auto', action: 'notify' }] }); else db.formTpls.push(d.group ? { id, name: '未命名欄位組', group: true, fields: [] } : { id, name: '未命名表單', fields: [{ id: mk('a'), label: '主旨', type: 'text', required: true, wide: true }, { id: mk('a'), label: '機密程度', type: 'select', options: ['非機密', '機密'], required: true }] }); openTpl(id); ui.tab = 'more'; setTimeout(() => $('fn')?.select()); },
  duptpl: () => { const t = structuredClone(ed()); t.id = mk('t'); t.name += '（複本）'; (isFlow() ? db.flowTpls : db.formTpls).push(t); openTpl(t.id); ui.tab = 'more'; toast('已另存一份，可以改名'); },
  deltpl: () => { const t = ed(), u = usedBy(t); if (u.length) throw Error(`「${u.map(f => f.name).join('」「')}」正在使用，請先到「發布公文」改用其他範本`); if (ui.ask !== t.id) { ui.ask = t.id; return; } const k = isFlow() ? 'flowTpls' : 'formTpls'; db[k] = db[k].filter(x => x !== t); ui.ask = ''; ui[isFlow() ? 'flow' : 'form'] = null; undo = []; },
  ins: d => { ui.ins = d.i === '' ? null : Number(d.i); ui.sel = ''; },
  add: d => { const t = touch(); if (isFlow()) { const o = { id: mk('s'), name: ST[d.t], type: d.t, level: 2, rules: [], from: 'fixed', mode: 'parallel', action: 'notify', allowReturn: true }; t.flow.splice(Number(d.i), 0, o); ui.sel = o.id; ui.ins = null; } else { const o = { id: mk('a'), label: FT[d.t], type: d.t }; if (['select', 'checks'].includes(d.t)) o.options = ['選項一', '選項二']; if (d.t === 'table') o.columns = ['品名', '數量']; if (['textarea', 'table', 'heading', 'note', 'units', 'users', 'file'].includes(d.t)) o.wide = true; t.fields.push(o); ui.sel = o.id; setTimeout(() => { $(o.id + '-label')?.select(); document.querySelector('.blk.on')?.scrollIntoView({ block: 'nearest' }); }); } },
  mv: d => { const l = list(touch()), i = l.findIndex(x => x.id === ui.sel), j = i + Number(d.d); [l[i], l[j]] = [l[j], l[i]]; }, dup: () => { const l = list(touch()), i = l.findIndex(x => x.id === ui.sel), o = structuredClone(l[i]); o.id = mk('d'); if ('label' in o) o.label += '（複本）'; else o.name += '（複本）'; l.splice(i + 1, 0, o); ui.sel = o.id; },
  del: () => { const l = list(touch()); l.splice(l.findIndex(x => x.id === ui.sel), 1); ui.sel = ''; toast('已刪除，按「復原」可以取回'); },
  ruleadd: () => { (by(touch().flow, ui.sel).rules ||= []).push({ field: '', op: 'eq', value: '', level: 3 }); }, ruledel: d => { by(touch().flow, ui.sel).rules.splice(d.i, 1); },
  parse: () => { const l = E.parseFields(ui.paste, () => mk('a')); if (!l.length) throw Error('請先貼上欄位名稱'); touch().fields.push(...l); ui.paste = ''; toast(`已加入 ${l.length} 個欄位`); },
  slotadd: () => { touch().slots.push({ id: mk('x'), label: '新資料', type: 'select', options: ['是', '否'] }); }, slotdel: d => { const t = touch(); t.slots.splice(t.slots.findIndex(s => s.id === d.id), 1); toast('已移除，按「復原」可以取回'); },
  scene: d => { ui.sc = Number(d.i); }, addgroup: d => { const t = touch(), l = E.useGroup(t, by(db.formTpls, d.id), () => mk('a')); toast(`已加入 ${l.length} 個欄位`); },
  sceneadd: () => { const t = touch(), o = (by(t.fields, t.scenes.field).options ||= []); let n = '新情境', i = 2; while (o.includes(n)) n = '新情境 ' + i++; o.push(n); ui.sc = o.length - 1; setTimeout(() => $('scn')?.select()); },
  scenedup: () => { const t = touch(), o = by(t.fields, t.scenes.field).options, from = o[ui.sc || 0]; let n = from + '（複本）', i = 2; while (o.includes(n)) n = `${from}（複本 ${i++}）`; o.push(n); t.scenes.items[n] = structuredClone(t.scenes.items[from] || {}); if (t.letter?.kinds[from]) t.letter.kinds[n] = t.letter.kinds[from]; t.fields.forEach(f => { if (f.off?.includes(from)) f.off.push(n); }); ui.sc = o.length - 1; setTimeout(() => $('scn')?.select()); },
  scenedel: () => { const t = touch(), o = by(t.fields, t.scenes.field).options, n = o.splice(ui.sc || 0, 1)[0]; delete t.scenes.items?.[n]; t.fields.forEach(f => { if (f.off) { f.off = f.off.filter(x => x !== n); if (!f.off.length) delete f.off; } }); ui.sc = 0; toast('已刪除，按「復原」可以取回'); },
  spdel: d => { delete curScene(touch()).preset[d.id]; }, sync: () => { const n = E.syncGroup(db, ed(), () => mk('a')); toast(`已套用到 ${n} 張表單，請到「發布公文」發布`); },
  undo: () => { if (undo.length) { const o = JSON.parse(undo.pop()), t = ed(); for (const k of Object.keys(t)) if (!(k in o)) delete t[k]; Object.assign(t, o); } ui.json = ''; },
  copy: async () => { try { await navigator.clipboard.writeText($('json').value); toast('已複製'); } catch { $('json').select(); toast('無法自動複製，請按 Ctrl+C'); } },
  import: () => { let j; try { j = JSON.parse($('json').value); } catch { throw Error('內容格式不正確，請貼上完整的備份'); } const ok = a => Array.isArray(a) && a.every(o => o && /^[\w-]+$/.test(o.id)) && new Set(a.map(o => o.id)).size === a.length;
    if (isFlow() ? !ok(j.slots) || !ok(j.flow) || !j.slots.every(s => SLOT.includes(s.type)) || !j.flow.every(s => ST[s.type]) : !ok(j.fields) || !j.fields.every(f => FT[f.type])) throw Error('備份內容不完整，或不是這一類設定'); const t = touch(); if (isFlow()) { t.slots = j.slots; t.flow = j.flow; } else { t.fields = j.fields; if (j.scenes && (!j.scenes.field || by(j.fields, j.scenes.field))) t.scenes = j.scenes; else delete t.scenes; } toast('已匯入，按「復原」可以取回'); },
  doc: d => { ui.doc = d.id; ui.fx = ''; top0(); }, undoc: () => { ui.doc = null; }, newdoc: () => { const id = mk('f'); db.forms.push({ id, code: 'DOC-' + db.n, name: '新公文', desc: '', numbering: '', versions: [], formTpl: '', flowTpl: '', map: {}, fill: {}, also: {} }); ui.doc = id; ui.fx = ''; top0(); },
  deldoc: () => { db.forms = db.forms.filter(f => f.id !== ui.doc); ui.doc = null; }, toggle: () => { const f = curDoc(); f.off = !f.off; toast(f.off ? '已停用，進行中的公文不受影響' : '已恢復使用'); },
  publish: () => { setDb(E.publish(db, ui.doc)); toast('已發布，各單位現在可以使用'); }, revert: d => { const f = curDoc(), v = by(f.versions, Number(d.v)); f.versions.push({ ...structuredClone(v), id: E.published(f).id + 1, at: Date.now() }); toast(`已改回第 ${v.id} 版的內容`); },
  codel: d => { delete curDoc().co[d.s].units[d.u]; },
  rowadd: d => { if (d.k === 'act') seed(d.f); const b = bag(d.k); if (!b[d.f]?.length) b[d.f] = [[]]; b[d.f].push([]); }, rowdel: d => { if (d.k === 'act') seed(d.f); bag(d.k)[d.f]?.splice(d.r, 1); },
  depadd: () => { const t = Date.now(); db.deps.unshift({ id: mk('d'), user: '', to: '', from: E.iso(t), until: E.iso(t + 6 * 864e5) }); }, depdel: d => { db.deps = db.deps.filter(x => x.id !== d.id); },
  unitadd: () => { db.units.unshift({ id: mk('n'), name: '新單位', parent: '' }); }, useradd: () => { db.users.unshift({ id: mk('u'), name: '新人員', unit: '', level: 1 }); },
  ask: () => { ui.ask = 'reset'; }, noask: () => { ui.ask = ''; }, reset: () => { S = { db: makeSeed(), ui: freshUi() }; bind(); undo = []; ui.cs = null; Files.clear().catch(() => {}); toast('已還原示範資料'); }
};
document.addEventListener('mousedown', e => { if (e.target.closest('.pick ul')) e.preventDefault(); });
/* 點開公文，或在公文上操作，才算已開啟 */
function opened() { const c = by(db.cases, ui.cs), t = c && mineT(c); if (t && !t.read) { t.read = Date.now(); save(); } }
for (const ev of ['pointerdown', 'focusin', 'input']) document.addEventListener(ev, e => { if (e.target.closest?.('main article') && !e.target.closest('[data-a=pull],[data-a=close]')) opened(); }, true);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; err = ''; last = '';
  if (b.dataset.a !== 'deltpl' && ui.ask !== 'reset') ui.ask = '';
  if (b.dataset.a === 'pickv') { if (b.dataset.one) document.activeElement?.blur(); else $(b.dataset.i)?.focus(); }
  try { await A[b.dataset.a](b.dataset, b); } catch (x) { err = x.message; top0(); }
  render();
});
/* 修改既有公文的欄位前，先帶入原值 */
function seed(id) { const c = by(db.cases, ui.cs), a = bag('act'); if (!(id in a) && c?.data[id] !== undefined) a[id] = structuredClone(c.data[id]); }
function refresh(k, id) {
  const act = k === 'act', c = act && by(db.cases, ui.cs), def = act ? E.defOf(db, c) : curDef(k.slice(5)), data = act ? { ...c.data, ...ui.act.data } : bag(k); if (!def) return;
  E.derive(def, data); if (!act) E.preset(db, def, data); const { shown } = E.visible(def, data);
  if (id === def.scenes?.field) return render();
  const ids = E.presetIds(def);
  if (!act) for (const p of ids) { const x = $(`${k}-${p}`); if (x && p !== id && x.matches('input:not([data-find]),textarea,select') && x.value !== String(data[p] ?? '')) x.value = data[p] ?? ''; }
  document.querySelectorAll(`[data-form="${k}"] [data-pre]`).forEach(x => { const h = preHtml(def, data, x.dataset.pre); if (x.innerHTML !== h) x.innerHTML = h; });
  document.querySelectorAll(`[data-form="${k}"] [data-box]`).forEach(b => { const f = by(def.fields, b.dataset.box); b.hidden = !shown.has(f.id) || E.locked(f, data); });
  if (def.letter) { const tp = E.tips(def, data); document.querySelectorAll(`[data-form="${k}"] [data-tip]`).forEach(x => { x.textContent = tp[x.dataset.tip] || ''; }); remount(); }
  if ($('nxbox')) $('nxbox').innerHTML = act ? nextBox({ caseId: c.id, taskId: mineT(c).id, data: ui.act.data }) : page() === 'new' ? nextBox({ form: k.slice(5), user: ui.me, data }) : '';
  if (!act && $('plan')) $('plan').innerHTML = route(k.slice(5), data, page() === 'new' ? undefined : def);
  if (!act && $('autos')) $('autos').textContent = autos(def, data);
  const n = bad.findIndex(b => b.id === id); if (n >= 0) { bad.splice(n, 1); const x = document.querySelector(`[data-box="${id}"].bad`); x?.classList.remove('bad'); x?.querySelector('.e')?.remove(); }
}
/* 注音等輸入法選字途中不重畫，選定後才更新搜尋結果 */
document.addEventListener('compositionend', e => { if (e.target.dataset?.ui) e.target.dispatchEvent(new Event('input', { bubbles: true })); });
document.addEventListener('input', e => {
  if (e.target.id === 'fsz') return; if (e.target.id === 'pz') { ui.pz = e.target.value; $('pzv').textContent = ui.pz + '%'; const sh = document.querySelector('.sheet'); if (sh) sh.style.zoom = pzoom(); else mount(); return save(); }
  const t = e.target, d = t.dataset, v = t.type === 'checkbox' ? t.checked : t.value, typing = t.matches('input:not([type=checkbox]),textarea'); prev = null;
  if ($('toast').querySelector('button')) $('toast').innerHTML = '';
  if ('find' in d) { const q = v.trim().toLowerCase(); t.parentNode.querySelectorAll('li').forEach(li => li.hidden = !li.textContent.toLowerCase().includes(q)); return; }
  if (t.type === 'file' && !('draft' in d) && t.files.length) keep(t.files, d.k === 'act' || 'attach' in d ? 'act:' + ui.cs : d.k, d.need);
  if ('draft' in d) { const file = t.files[0]; if (file) file.text().then(x => { const r = Letter.fromDraft(JSON.parse(x)), def = curDef(ui.apply), old = ui.fill[ui.apply] || {}, l0 = Object.keys(def.letter.kinds).find(k => def.letter.kinds[k] === r.kind); if (!l0) throw Error('這張表單沒有對應的公函類別'); ui.fill[ui.apply] = { ...(old.k20 ? { k20: old.k20 } : {}), ...(old.l3 ? { l3: old.l3 } : {}), ...r.data, l0, _: 1 }; bad = []; err = ''; toast('已匯入草稿，請檢查內容'); }).catch(x => { err = x instanceof SyntaxError ? '檔案格式不正確，請選擇 eFormalDoc 匯出的 JSON 草稿' : x.message; }).then(render); return; }
  if (d.lt) { LT()[d.lt] = v; mount(); return save(); }
  if (d.numb) { db[d.numb] = v; if ($('nprev')) $('nprev').textContent = nextNo(); return save(); }
  if (d.k && d.f) {
    if (d.k === 'act') seed(d.f); const b = bag(d.k); b._ = 1;
    if ('many' in d) { const s = new Set(b[d.f] || []); v ? s.add(t.value) : s.delete(t.value); b[d.f] = [...s]; }
    else if (d.r != null) { if (!b[d.f]?.length) b[d.f] = [[]]; (b[d.f][d.r] ||= [])[d.c] = v; }
    else if (d.need) { const n = 'need:' + d.f; if (d.k === 'act') seed(n); b[n] = { ...b[n], [d.need]: [...new Set([...(b[n]?.[d.need] || []), ...[...t.files].map(f => f.name)])] }; bad = bad.filter(x => x.id !== d.f); render(); return save(); }
    else if (t.type === 'file') { b[d.f] = [...new Set([].concat(b[d.f] || [], [...t.files].map(f => f.name)))]; render(); } else b[d.f] = v;
    touched(b, d.f); refresh(d.k, d.f);
  } else if ('attach' in d) { ui.act.files = [...new Set([...(ui.act.files || []), ...[...t.files].map(f => f.name)])]; render(); }
  else if (d.ui) { ui[d.ui] = v; if (d.ui === 'nc') ui.q = ''; if (['q', 'fx', 'nc'].includes(d.ui) && !e.isComposing) render(); }
  else if (d.fl) { FL()[d.fl] = v; ui.cs = null; $('hits').innerHTML = hits(found()); }
  else if (d.bizf) askBiz(d.bizf, { stage: d.stage, unit: v });
  else if (d.win) { const w = db.users.find(x => x.unit === d.win && x.window), n = w ? db.cases.flatMap(c => c.tasks).filter(t => t.status === 'open' && t.user === w.id).length : 0; try { setDb(E.setWindow(db, ui.me, d.win, v)); err = ''; toast(n ? `已更新。${w.name}手上還有 ${n} 件，仍由原窗口處理` : '已更新'); } catch (x) { err = x.message; top0(); } render(); }
  else if (d.ml) { ui.ml[d.ml] = v; render(); }
  else if (d.rem) db.remind[d.rem] = v;
  else if (d.act) ui.act[d.act] = v;
  else if (d.meta) { if (last !== t.id) touch(); ed()[d.meta] = v; document.querySelector('.top h1').textContent = v; }
  else if (d.doc) { const f = curDoc(); f[d.doc] = v; if (d.doc === 'name') $('dt').textContent = v; if (d.doc.endsWith('Tpl')) { E.autoMap(db, f); if (d.doc === 'formTpl' && f.name === '新公文') f.name = by(db.formTpls, v)?.name || f.name; render(); } }
  else if (d.map) { const f = curDoc(); if (v) f.map[d.map] = v; else delete f.map[d.map]; render(); }
  else if (d.coopen) { const f = curDoc(), o = ((f.co ||= {})[d.coopen] ||= {}); if (v === 'flow') delete o.open; else o.open = v === '1'; render(); }
  else if (d.co) { const f = curDoc(), o = ((f.co ||= {})[d.co] ||= {}); if (d.cu) o.units[d.cu] = v; else if (v === 'flow') delete o.to; else o.to = v; render(); }
  else if (d.fill) { const f = curDoc(); if (v) { f.fill[d.fill] = v; f.also[d.fill] = (f.also[d.fill] || []).filter(x => x !== v); if (!f.also[d.fill].length) delete f.also[d.fill]; } else delete f.fill[d.fill]; render(); }
  else if (d.also) { const f = curDoc(), s = new Set(f.also[d.also] || []); v ? s.add(t.value) : s.delete(t.value); if (s.size) f.also[d.also] = [...s]; else delete f.also[d.also]; render(); }
  else if (d.slot) { if (last !== t.id) touch(); const s = by(ed().slots, d.slot); s[d.sp] = d.sp === 'options' ? v.split('\n').map(x => x.trim()).filter(Boolean) : v; if (d.sp === 'type') render(); }
  else if (d.org) { const o = by(db[d.org], d.id);
    if (d.p === 'parent') for (let u = unit(v); u; u = unit(u.parent)) if (u.id === o.id) { err = '上級單位不能是自己的下級單位'; return render(); }
    if (d.org === 'users' && d.p === 'unit') { const was = o.unit; o.unit = v; if (!db.users.some(u => E.hasRole(db, u.id, 'sys'))) { o.unit = was; err = '系統維護單位至少要保留一位人員'; return render(); } delete o.window; }
    err = ''; o[d.p] = d.p === 'level' ? Number(v) : v; if (v === true) db.users.forEach(u => { if (u !== o && u.unit === o.unit) u[d.p] = false; }); if (d.org === 'deps' && t.type === 'date') $('ds-' + o.id).textContent = depSay(o); else if (d.p !== 'name') render(); }
  else if (page() === 'forms' && ed() && ['scf', 'scn', 'so', 'sp', 'spa', 'sfl'].some(k => k in d)) {
    const t0 = last === t.id && typing ? ed() : touch(), sc = 'scf' in d ? null : curScene(t0), src = sc && t0.scenes.field ? by(t0.fields, t0.scenes.field) : null, name = src?.options[Math.min(ui.sc || 0, src.options.length - 1)];
    if ('scf' in d) { if (v) t0.scenes = { field: v, items: t0.scenes?.items || {} }; else if (t0.scenes) t0.scenes.field = ''; ui.sc = 0; t0.fields.forEach(f => { delete f.off; }); render(); }
    else if ('so' in d) { const f = by(t0.fields, d.so); f.off = (f.off || []).filter(x => x !== name); if (!v) f.off.push(name); if (!f.off.length) delete f.off; }
    else if ('spa' in d) { const f = by(t0.fields, v); if (f) (sc.preset ||= {})[v] = f.type === 'units' ? [] : ''; render(); }
    else if (d.sp) sc.preset[d.sp] = v;
    else if ('sfl' in d) sc.files = v.split('\n').map(x => x.trim()).filter(Boolean);
    else if (v.trim() && !src.options.includes(v.trim())) { const n = v.trim(); src.options[src.options.indexOf(name)] = n; t0.scenes.items[n] = sc; delete t0.scenes.items[name]; if (t0.letter?.kinds[name]) { t0.letter.kinds[n] = t0.letter.kinds[name]; delete t0.letter.kinds[name]; } t0.fields.forEach(f => { if (f.off) f.off = f.off.map(x => x === name ? n : x); if (f.derive?.field === src.id && name in (f.derive.map || {})) { f.derive.map[n] = f.derive.map[name]; delete f.derive.map[name]; } for (const c of [f.showIf, f.showIf?.and]) if (c?.field === src.id && c.value === name) c.value = n; }); const b = document.querySelector('.seg [data-a=scene][aria-pressed=true]'); if (b) b.textContent = n; }
  }
  else if (ui.sel && (d.p || d.dm != null || d.ho != null || 'df' in d) && ed()) {
    const o = by(list(last === t.id && typing ? ed() : touch()), ui.sel);
    if ('df' in d) { if (v) o.derive = { field: v, map: {} }; else delete o.derive; }
    else if (d.ho != null) { o.hosts ||= {}; if (v) o.hosts[d.ho] = v; else delete o.hosts[d.ho]; }
    else if (d.dm != null) { if (v) o.derive.map[d.dm] = v; else delete o.derive.map[d.dm]; }
    else if (d.c) { const c = d.c === 'rules' ? o.rules[d.i] : d.i === 'and' ? (o[d.c].and ||= { field: '', op: 'eq', value: '' }) : (o[d.c] ||= { field: '', op: 'eq', value: '' }); c[d.p] = v; if (d.p === 'field') c.value = ''; if (d.c !== 'rules' && !c.field) { if (d.i === 'and') delete o[d.c].and; else delete o[d.c]; } }
    else if (d.p === 'label' && !isFlow()) { E.relabel(ed(), o.label, v); o.label = v; }
    else if ('lines' in d) o[d.p] = v.split('\n').map(s => s.trim()).filter(Boolean); else o[d.p] = v;
    if (d.p === 'type' && isFlow()) { o.from ||= 'fixed'; o.action ||= 'notify'; o.mode ||= 'parallel'; o.level ||= 2; o.rules ||= []; o.field = ''; }
    if (d.p === 'from') o.field = '';
    /* 新加的秘書室關卡預設略過自審，可在「更多設定」取消 */
    if (d.p === 'unit' && isFlow() && o.type === 'unit' && o.skipOwn == null) { let u = unit(v), k = 0; while (u && u.id !== 'sec' && k++ < 20) u = unit(u.parent); if (u) o.skipOwn = true; }
    if (!typing) render(); else if (isFlow()) { const n = document.querySelector('.node.on'); if (n) { n.children[0].textContent = o.name; n.children[1].textContent = say(o, ed()); } }
    else if (d.p === 'label') { const l = document.querySelector('.blk.on label,.blk.on .l,.blk.on h2,.blk.on b'); if (l) l.textContent = v; }
  }
  if ($('dh')) $('dh').innerHTML = tools();
  last = t.id; save();
});
/* 按 Esc 關閉對話方塊時，畫面回到目前的設定 */
document.addEventListener('cancel', e => { if (e.target.id === 'dlg') setTimeout(render); }, true);
document.addEventListener('keydown', e => {
  if (e.target.matches?.('[data-find]')) { if (e.key === 'Enter') { e.preventDefault(); e.target.parentNode.querySelector('li:not([hidden]) button')?.click(); } if (e.key === 'Escape') e.target.blur(); if (e.key === 'ArrowDown') { e.preventDefault(); e.target.parentNode.querySelector('li:not([hidden]) button')?.focus(); } }
  else if (e.key === 'Escape' && ui.sel) { ui.sel = ''; render(); }
});
/* 展開狀態在重畫後保留 */
document.addEventListener('toggle', e => { const i = e.target.id; if (i?.startsWith('more-')) ui['open' + i.slice(5)] = e.target.open; else if (['adv', 'mapd', 'flt'].includes(i)) ui[i] = e.target.open; }, true);
/* 拖曳排序；檔案可直接拖進附件區 */
let drag = null;
document.addEventListener('dragstart', e => { const b = e.target.closest?.('[data-drag]'); if (b) { drag = b.dataset.drag; e.dataTransfer.setData('text/plain', drag); } });
document.addEventListener('dragover', e => { const b = e.target.closest?.('[data-drag]'), f = e.target.closest?.('.drop'); if ((drag && b) || f) e.preventDefault(); document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); if (drag && b) b.classList.add('over'); });
document.addEventListener('drop', e => {
  const b = e.target.closest?.('[data-drag]'), f = e.target.closest?.('.drop input') || e.target.closest?.('.drop')?.querySelector('input');
  if (f && e.dataTransfer.files.length) { e.preventDefault(); f.files = e.dataTransfer.files; f.dispatchEvent(new Event('input', { bubbles: true })); }
  else if (drag && b && b.dataset.drag !== drag) { e.preventDefault(); const l = list(touch()), o = l.splice(l.findIndex(x => x.id === drag), 1)[0]; l.splice(l.findIndex(x => x.id === b.dataset.drag), 0, o); render(); }
  drag = null;
});
document.addEventListener('dragend', () => { drag = null; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('change', e => { if (e.target.id === 'fsz') { setSize(e.target.value); return render(); } if (e.target.id === 'lu') { ui.lu = e.target.value; return save(); } if (e.target.id === 'ck') { ui.ck = e.target.checked; if (ui.ck && ui.ckerr) { delete ui.ckerr; render(); } return save(); } if (e.target.id !== 'who') return; enter(e.target.value, true); render(); if (gate()) top0(); });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === '#' + page()) { ui.cs = ui.apply = null; ui[{ forms: 'form', flows: 'flow', publish: 'doc' }[page()] || 'cs'] = null; ui.act = {}; err = ''; render(); } });
/* 開著頁面時也會按時催辦，正在填寫時不重畫 */
setInterval(() => { if (E.remind(db)) { save(); if (!document.activeElement?.matches('input,textarea,select') && !$('dlg').open) render(); } }, 6e4);
addEventListener('hashchange', () => { err = ''; bad = []; ui.cs = ui.next || null; delete ui.next; ui.prn = 0; ui.fl = {}; ui.act = {}; if (ui.keep) ui.act.comment = ui.keep; delete ui.keep; ui.td = ''; ui.sel = ''; ui.tab = 'edit'; ui.q = ''; ui.json = ''; ui.ins = null; undo = []; render(); });
addEventListener('resize', () => { if (fit()) render(); });
ui.stage = Object.fromEntries(Object.entries(ui.stage || {}).filter(([k]) => k.split('|')[1]?.startsWith('fill-') || k.split('|')[1] === 'act:' + ui.cs));
Files.sweep(new Set([...Object.values(ui.stage), ...db.cases.flatMap(c => [...(c.files || []), ...(c.undo?.was?.files || [])]).map(x => x.fid).filter(Boolean)])).catch(() => {});
render();
}
