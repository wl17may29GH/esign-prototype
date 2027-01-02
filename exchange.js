/* 公文電子交換（模擬）：電子收文、分文、電子發文與地址簿。只處理資料，不碰畫面。
   這裡沒有連到交換系統；正式版由伺服器透過 jAgent 收發，規則沿用這一份。說明見規劃書 8.3。 */
(function (root) {
  'use strict';
  const E = () => root.Engine, by = (l, id) => E().by(l, id), fail = m => { throw new Error(m); };
  const clock = db => db.now || Date.now();

  /* 地址簿節錄：取自政府資料開放平臺「公文電子交換系統地址簿」（2027-01-02），T 為使用中、D 為已停用。正式版由伺服器每天更新 */
  const ORGS = [
    ['A09000000E', '教育部'], ['A09020000E', '教育部青年發展署'], ['A42000000G', '國家科學及技術委員會'], ['A21000000I', '衛生福利部'],
    ['A17000000J', '勞動部'], ['A17020000J', '勞動部勞動力發展署'], ['A01000000A', '內政部'], ['A01050000A', '內政部移民署'],
    ['A03000000B', '外交部'], ['A13000000G', '經濟部'], ['A25000000E', '文化部'], ['A29000000G', '數位發展部'], ['A23000000I', '環境部'],
    ['A43000000A', '大陸委員會'], ['A49000000B', '僑務委員會'], ['A41010000A', '國家發展委員會檔案管理局'],
    ['380000000A', '桃園市政府'], ['380040000E', '桃園市政府教育局'], ['380140000I', '桃園市政府衛生局'], ['380590000A', '桃園市龜山區公所'],
    ['379000000A', '臺北市政府'], ['382000000A', '新北市政府'],
    ['A09510000Q', '國立臺灣大學'], ['A09560000Q', '國立清華大學'], ['A09570000Q', '國立中央大學'], ['A096M0000Q', '國立陽明交通大學'],
    ['A096A0000Q', '國立體育大學'], ['310900400Q', '中原大學'], ['310901000Q', '元智大學'], ['310901600Q', '銘傳大學'],
    ['XC02612809', '長庚學校財團法人長庚科技大學'], ['XC43862061', '長庚醫療財團法人林口長庚紀念醫院'],
    ['XC92019239', '財團法人國家衛生研究院'], ['XC48704443', '財團法人高等教育評鑑中心基金會'],
    ['376532900E', '屏東縣體育發展中心(已停用)', 'D']
  ].map(([code, name, st = 'T']) => ({ code, name, st }));
  const orgOf = name => ORGS.find(o => o.name === String(name || '').trim());

  /* ---- 權限 ---- */
  const isDoc = (db, u) => E().hasRole(db, u, 'doc');
  const mustDoc = (db, u) => isDoc(db, u) || fail(`只有${E().ROLES.doc}可以執行`);
  const get = (db, id) => by(db.ex?.in || [], id) || fail('找不到這件來文');
  /* 承辦本人，或今天的代理人 */
  const mayHandle = (db, x, u) => x.st === 'sent' && !!x.to
    && (x.to === u || (db.deps || []).some(d => d.user === x.to && d.to === u && E().depOn(d, E().iso(clock(db)))));
  const casesOf = (db, x) => (x.cases || []).map(id => by(db.cases, id)).filter(Boolean);
  const canSee = (db, x, u) => isDoc(db, u) || x.to === u || mayHandle(db, x, u) || casesOf(db, x).some(c => E().canView(db, c, u));

  /* ---- 收文 ---- */
  /* 外來公文簽辦單；由誰核決在分文時決定 */
  const FORM = 'fin', LEVELS = ['一級主管', '主任秘書', '校長'], DAYS = 10, LEFT = 3;
  /* 加上工作日，只排除週六、週日；正式版要再排除國定假日與補班 */
  function addWork(db, n) { const d = new Date(clock(db)); while (n) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return E().iso(d.getTime()); }
  const dueOf = (db, x) => x.due || addWork(db, DAYS);
  const okDue = (db, v) => { if (!/^\d{4}-\d\d-\d\d$/.test(v) || v < E().iso(clock(db))) fail('預定完成日不能早於今天'); return v; };
  const note = (db, x, user, text) => x.log.push({ at: clock(db), user, text });
  const dupOf = (db, x) => (db.ex?.in || []).find(o => o !== x && !!x.sendNo && (o.code && x.code ? o.code === x.code : o.from === x.from) && o.sendNo === x.sendNo && o.st !== 'back' && (o.at < x.at || (o.at === x.at && o.id < x.id)));
  /* 收文前要先看過的狀況 */
  const oddOf = (db, x) => [
    dupOf(db, x) && `重複來文：和 ${dupOf(db, x).no || '另一件待分文的來文'} 的來文機關、字號相同`,
    x.miss?.length && `附件不完整，缺少：${x.miss.join('、')}`,
    x.lack?.length && `讀不到：${x.lack.join('、')}，請核對原始檔`,
    x.secret && `密等為「${x.secret}」，不應以電子交換傳送`
  ].filter(Boolean);
  const liveOf = (db, x) => casesOf(db, x).filter(c => c.status !== 'withdrawn');
  /* 辦理狀態由所開的公文推算：撤案的不算，全部核決才等候歸檔；核決為函復但還沒開公函的，回到承辦 */
  function stateOf(db, x) {
    if (!['sent', 'arch'].includes(x.st)) return x.st;
    const l = liveOf(db, x);
    if (!l.length) return 'sent'; if (l.some(c => c.status !== 'done')) return 'doing';
    return x.st === 'arch' ? 'arch' : l.some(c => c.form === FORM && c.data.d1 === '函復') && !l.some(c => c.form === 'fletter') ? 'reply' : 'done';
  }
  const NAMES = { new: '待分文', sent: '待承辦', doing: '辦理中', reply: '待函復', done: '待歸檔', arch: '已歸檔', file: '已存查', back: '已退文' };
  /* 同一件來文只能有一張進行中或已核決的簽辦單 */
  const canSign = (db, x, u) => mayHandle(db, x, u) && !liveOf(db, x).some(c => c.form === FORM);
  const edit = (db0, id) => { const db = structuredClone(db0); return [db, get(db, id)]; };
  const hostOf = (db, unitId) => { const l = db.users.filter(u => u.unit === unitId); return l.find(u => u.window) || l.find(u => u.manager); };

  /* 收文並分文：取檔號，決定由誰核決，交給單位的收件窗口；沒有窗口時給主管。有異常時必須寫明原因 */
  function take(db0, userId, id, { unit, note: why, level, due } = {}) {
    const [db, x] = edit(db0, id); mustDoc(db, userId);
    if (x.st !== 'new') fail('這件來文已經處理過了');
    const u = by(db.units, unit) || fail('請選擇承辦單位'), h = hostOf(db, unit) || fail(`「${u.name}」沒有收件窗口或主管，請先到「收件窗口」設定`);
    if (oddOf(db, x).length && !String(why || '').trim()) fail('這件來文有異常，仍要收文時請寫明原因');
    if (!LEVELS.includes(level)) fail('請選擇由誰核決');
    /* 檔號 10 碼：年度 3、月份 3、流水號 4，沿用公文編號的取號規則 */
    x.no ||= E().number(db, { id: 'in', numbering: '{roc}0{mm}{seq4}' });
    Object.assign(x, { due: due ? okDue(db, due) : dueOf(db, x) }, { st: 'sent', unit, to: h.id, level, by: userId, sentAt: clock(db) });
    note(db, x, userId, `收文並分給${u.name}（${h.name}），由${level}核決，預定 ${x.due} 完成${why ? `：${why}` : ''}`); return db;
  }
  function reject(db0, userId, id, why) {
    const [db, x] = edit(db0, id); mustDoc(db, userId);
    if (x.st !== 'new') fail('這件來文已經處理過了'); if (!String(why || '').trim()) fail('請寫明退文原因');
    x.st = 'back'; note(db, x, userId, `退文：${why}`); return db;
  }
  /* 承辦：交給同單位的同事、退回改分、存查 */
  function hand(db0, userId, id, to, due) {
    const [db, x] = edit(db0, id); if (!mayHandle(db, x, userId)) fail('這件來文不在你手上');
    const p = by(db.users, to) || fail('請選擇要交給誰'); if (p.unit !== x.unit || p.id === x.to) fail('只能交給同單位的其他同事');
    const was = x.due, min = addWork(db, LEFT); x.due = due ? okDue(db, due) : x.due && x.due < min ? min : x.due;
    x.to = to; note(db, x, userId, `交給${p.name}${x.due === was ? '' : `，預定完成日改為 ${x.due}${due ? '' : `（剩不到 ${LEFT} 個工作日，自動補足）`}`}`); return db;
  }
  const idle = (db, x) => stateOf(db, x) === 'sent' || fail('已經開了公文辦理，不能再改分或存查');
  function resend(db0, userId, id, why) {
    const [db, x] = edit(db0, id); if (!mayHandle(db, x, userId)) fail('這件來文不在你手上'); idle(db, x);
    if (!String(why || '').trim()) fail('請寫明退回改分的原因');
    Object.assign(x, { st: 'new', unit: '', to: '' }); note(db, x, userId, `退回改分：${why}`); return db;
  }
  function file(db0, userId, id, why) {
    /* 承辦單位自行存查；或總收發判斷不必簽辦，分文前直接結案，不取檔號 */
    const [db, x] = edit(db0, id); if (!(x.st === 'new' && isDoc(db, userId))) { if (!mayHandle(db, x, userId)) fail('這件來文不在你手上'); idle(db, x); }
    if (!String(why || '').trim()) fail('請寫明存查的理由');
    x.st = 'file'; note(db, x, userId, `存查：${why}`); return db;
  }
  function archive(db0, userId, id, unit) {
    const [db, x] = edit(db0, id); mustDoc(db, userId); if (stateOf(db, x) !== 'done') fail('這件來文還沒辦完，或已經歸檔');
    const u = by(db.units, unit) || fail('請選擇歸檔單位'); Object.assign(x, { st: 'arch', arch: unit }); note(db, x, userId, `歸檔：${u.name}`); return db;
  }
  /* 簽辦單的來文欄位一律以來文為準 */
  function fields(db, x) {
    const v = { level: LEVELS[0], ...x }; return Object.fromEntries(E().published(by(db.forms, FORM)).fields.filter(f => f.inn).map(f => [f.id, v[f.inn] || '']));
  }
  function signData(db, userId, id, data) {
    const x = by(db.ex?.in || [], id) || fail('請從分給你的來文開始簽辦'); if (!canSign(db, x, userId)) fail('這件來文不在你手上，或已經有簽辦單');
    return { ...data, ...fields(db, x) };
  }
  /* 送出公文後記下是為了辦理哪一件來文。來文已經不在手上時不連結，也不影響送出 */
  function link(db0, userId, id, caseId) {
    const x0 = by(db0.ex?.in || [], id); if (!x0 || !mayHandle(db0, x0, userId)) return db0;
    const [db, x] = edit(db0, id), c = by(db.cases, caseId); (x.cases ||= []).push(caseId);
    /* 簽辦單直接帶著來文附件，簽核人、列印和下載都用得到 */
    if (c?.form === FORM) { const u = x.by || userId; c.files = [...(x.files || []).filter(n => !x.miss?.includes(n)).map(name => ({ name, doc: '來文', by: u, unit: by(db.users, u)?.unit, at: x.at, ...(x.fids?.[name] ? { fid: x.fids[name] } : {}) })), ...(c.files || [])]; }
    note(db, x, userId, `開立公文 ${by(db.cases, caseId)?.no || caseId} 辦理`); return db;
  }
  const inbox = (db, u) => (db.ex?.in || []).filter(x => mayHandle(db, x, u) && ['sent', 'reply'].includes(stateOf(db, x))).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.at - b.at);
  const sourceOf = (db, caseId) => (db.ex?.in || []).find(x => x.cases?.includes(caseId));
  const roc = s => { const [y, m, d] = String(s).split('-').map(Number); return `${y - 1911}年${m}月${d}日`; };
  /* 承辦簽辦或回函時帶入的內容 */
  function prefill(db, x, form) {
    if (form === FORM) return fields(db, x);
    const ref = `依據${x.from}${roc(x.date)}${x.sendNo}函辦理。`;
    return { l0: x.from.startsWith('教育部') ? '教育部上行文' : '校外平行文或下行文', l3: '電子', l5: x.from, a2: `一、${ref}\n二、` };
  }

  /* ---- 匯入公文檔（DI） ---- */
  const txt = e => (e?.textContent || '').replace(/\s+/g, ' ').trim(), half = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248));
  const isDi = n => /\.(di|xml)$/i.test(n);
  /* 中文字碼依檔案開頭的宣告，沒有寫就用 UTF-8 */
  function decode(buf) {
    const enc = new TextDecoder('latin1').decode(buf.slice(0, 200)).match(/encoding\s*=\s*["']([\w-]+)["']/i)?.[1] || 'utf-8';
    try { return new TextDecoder(enc).decode(buf); } catch { return new TextDecoder().decode(buf); }
  }
  /* 只取需要的欄位。附件檔名寫在 DOCTYPE 的 ENTITY；取出後先移除 DOCTYPE 再解析，不讀外部檔案，也不展開自訂實體 */
  function parseDi(text) {
    const files = [...text.matchAll(/<!ENTITY\s+(\S+)\s+SYSTEM\s+["']([^"']+)["']/g)].filter(m => m[1] !== '表單' && !/\.(sw|dtd)$/i.test(m[2])).map(m => m[2].split(/[\\/]/).at(-1));
    const doc = new DOMParser().parseFromString(text.replace(/^\uFEFF/, '').replace(/<!DOCTYPE[^\[>]*(\[[\s\S]*?\]\s*)?>/, ''), 'application/xml'), root = doc.documentElement;
    if (doc.querySelector('parsererror') || !root.getElementsByTagName('主旨').length) fail('不是可以辨識的公文檔');
    const one = (n, p = root) => p?.getElementsByTagName(n)[0], org = one('發文機關'), no = one('發文字號');
    const d = half(txt(one('發文日期'))).match(/(\d+)\s*年\s*(\d+)\s*月\s*(\d+)\s*日/), word = txt(one('字', no)).replace(/字$/, ''), num = ['年度', '流水號', '支號'].map(n => txt(one(n, no))).join('');
    const list = (p, deep = 0) => [...p.children].flatMap(e => e.tagName === '條列' ? [`${'　'.repeat(deep)}${e.getAttribute('序號') || ''}${[...e.children].filter(k => k.tagName === '文字').map(txt).join('')}`, ...list(e, deep + 1)] : e.tagName === '文字' && !deep ? [txt(e)] : []).filter(s => s.trim());
    const x = { code: txt(one('機關代碼', org)), from: txt(one('全銜', org)), sendNo: word && num ? `${word}字第${num}號` : '', date: d ? `${Number(d[1]) + 1911}-${d[2].padStart(2, '0')}-${d[3].padStart(2, '0')}` : '', subject: txt(one('主旨')),
      body: [...root.getElementsByTagName('段落')].map(p => list(p).join('\n')).filter(Boolean).join('\n'), speed: one('速別')?.getAttribute('代碼') || txt(one('速別')) || '普通件', files: [...new Set(files)] };
    const s = txt(one('密等及解密條件或保密期限')) || one('密等')?.getAttribute('代碼') || txt(one('密等')); if (s && !/^(普通|無)/.test(s)) x.secret = s;
    x.lack = [['from', '來文機關'], ['sendNo', '字號'], ['date', '日期'], ['subject', '主旨']].filter(([k]) => !x[k]).map(([, n]) => n); if (!x.lack.length) delete x.lack;
    return x;
  }
  /* list：已解析的來文，fids 是各檔案存放的代號。沒有選到的附件列為不完整 */
  function receive(db0, userId, list) {
    const db = structuredClone(db0); mustDoc(db, userId); if (!list.length) fail('請選擇公文檔（.di 或 .xml）');
    for (const o of list) {
      const n = db.ex.n = (db.ex.n || 0) + 1, miss = o.files.filter(f => !o.fids?.[f]);
      const x = { ...structuredClone(o), id: `i${n}`, due: '', ...(miss.length ? { miss } : {}), at: clock(db), st: 'new', no: '', log: [] };
      note(db, x, userId, '匯入公文檔'); db.ex.in.push(x);
    }
    return db;
  }

  /* ---- 發文 ---- */
  const split = s => [...new Set(String(s || '').split(/[、,，;；\n]+/).map(v => v.trim()).filter(Boolean))];
  const inner = (db, n) => n.startsWith('本校') || db.units.some(u => u.name === n);
  /* 受文者怎麼送：in 校內、e 電子交換、p 紙本 */
  function route(db, data) {
    const one = (kind, n) => { const o = orgOf(n), way = inner(db, n) ? 'in' : o?.st === 'T' ? 'e' : 'p'; return { kind, name: n, code: o?.code || '', way, why: way !== 'p' ? '' : o ? '已停用電子交換' : '不在地址簿' }; };
    return [...split(data.l5).map(n => one('正本', n)), ...split(data.l6).map(n => one('副本', n))];
  }
  const isOut = (db, c) => { const k = E().kindOf(E().defOf(db, c), c.data); return ['up', 'par'].includes(k) && c.data.l3 === '電子'; };
  const doneAt = c => c.log.findLast(l => l.type === 'done')?.at || 0;
  const secret = c => !!c.data.l10 && c.data.l10 !== '無';
  const recsOf = (db, caseId) => (db.ex?.out || []).filter(r => r.case === caseId);
  /* 已核決、還沒發文的公函；還原後重新核決的會再出現 */
  const waiting = db => db.cases.filter(c => c.status === 'done' && isOut(db, c) && !recsOf(db, c.id).some(r => r.doneAt === doneAt(c))).sort((a, b) => doneAt(a) - doneAt(b));
  function send(db0, userId, caseId, paper) {
    const db = structuredClone(db0), c = by(db.cases, caseId); mustDoc(db, userId);
    if (!c || !waiting(db).includes(c)) fail('這件公函已經發文，或還沒核決');
    if (secret(c) && !paper) fail('密等以上的公文不得電子交換，請改用紙本發文');
    const to = route(db, c.data).map(r => ({ ...r, ...(paper && r.way === 'e' ? { way: 'p', why: '改用紙本' } : {}) })).map(r => ({ ...r, st: { in: 'ok', e: 'sent', p: 'todo' }[r.way], n: 1 }));
    if (!to.length) fail('這件公函沒有受文者');
    const r = { id: `x${db.ex.n = (db.ex.n || 0) + 1}`, case: c.id, doneAt: doneAt(c), at: clock(db), by: userId, to, log: [] };
    note(db, r, userId, paper ? '改用紙本發文' : '送出電子交換'); db.ex.out.push(r); return db;
  }
  const rec = (db0, userId, id) => { const db = structuredClone(db0); mustDoc(db, userId); return [db, by(db.ex.out, id) || fail('找不到發文紀錄')]; };
  const row = (r, i, st) => { const t = r.to[i]; if (t?.st !== st) fail('狀態已經改變，請重新查看'); return t; };
  /* 失敗的可以重送或改紙本；紙本由總收發登記寄出 */
  function retry(db0, userId, id, i) { const [db, r] = rec(db0, userId, id), t = row(r, i, 'fail'); t.st = 'sent'; t.n++; note(db, r, userId, `重送${t.name}`); return db; }
  function toPaper(db0, userId, id, i) { const [db, r] = rec(db0, userId, id), t = row(r, i, 'fail'); Object.assign(t, { st: 'todo', way: 'p', why: '改用紙本' }); note(db, r, userId, `${t.name}改用紙本`); return db; }
  function mailed(db0, userId, id, i) { const [db, r] = rec(db0, userId, id), t = row(r, i, 'todo'); t.st = 'ok'; note(db, r, userId, `${t.name}的紙本已寄出`); return db; }
  /* 模擬交換系統回覆：同一件有兩個以上電子受文者時，最後一個第一次會失敗，用來試重送 */
  function reply(db0, userId, id) {
    const [db, r] = rec(db0, userId, id), l = r.to.filter(t => t.way === 'e'), wait = l.filter(t => t.st === 'sent'); if (!wait.length) fail('沒有等待回覆的受文者');
    for (const t of wait) { t.st = l.length > 1 && t === l.at(-1) && t.n === 1 ? 'fail' : 'ok'; note(db, r, '', `${t.name}：${t.st === 'ok' ? '對方已收' : '傳送失敗'}（模擬）`); }
    return db;
  }
  const SAY = { sent: '已送出，等候回覆', ok: '對方已收', fail: '傳送失敗', todo: '紙本待寄' };
  const say = t => t.st === 'ok' && t.way === 'p' ? '紙本已寄出' : t.st === 'ok' && t.way === 'in' ? '校內，從系統查閱' : SAY[t.st];
  const finished = r => r.to.every(t => t.st === 'ok');
  /* 公函填寫提醒：選電子發文時，列出不能電子交換的受文者 */
  function tips(db, def, data) {
    const out = {}; if (!['up', 'par'].includes(E().kindOf(def, data)) || data.l3 !== '電子') return out;
    for (const [id, k] of [['l5', '正本'], ['l6', '副本']]) { const l = route(db, data).filter(r => r.kind === k && r.way === 'p'); if (l.length) out[id] = `提醒：${l.map(r => `${r.name}（${r.why}）`).join('、')}，發文時會改用紙本。`; }
    return out;
  }

  /* ---- 示範資料：機關名稱取自公開地址簿，字號、主旨與內容都是虛構 ---- */
  const POOL = [
    { from: '教育部', subject: '（示範）請提報本年度校務資料，請查照。', body: '請於期限前完成填報並函復。', days: 14, files: ['填報說明.pdf'] },
    { from: '教育部', subject: '（示範）檢送教學創新計畫徵件須知，請查照轉知。', body: '欲申請者請備妥計畫書於期限前函送。', days: 30, files: ['徵件須知.pdf', '申請表.odt'], miss: ['申請表.odt'] },
    { from: '桃園市政府', subject: '（示範）邀請參加校園安全聯繫會議，請派員出席。', body: '會議時間與地點詳如議程。', days: 7, speed: '速件', files: ['會議議程.pdf'] },
    { from: '國家科學及技術委員會', subject: '（示範）函轉研究計畫經費結報作業說明，請查照。', body: '請轉知計畫主持人。', days: 0, files: ['作業說明.pdf'] },
    { from: '國立中央大學', subject: '（示範）邀請共同辦理跨校研討會，請惠允見復。', body: '檢附合作構想書。', days: 20, files: ['合作構想書.pdf'] }
  ];
  function put(db, k, o) {
    const ex = db.ex, s = POOL[k % POOL.length], at = o?.at || clock(db), n = ex.n = (ex.n || 0) + 1, org = orgOf(s.from);
    const x = { id: `i${n}`, code: org.code, from: s.from, sendNo: o?.sendNo || `示範字第${1160000000 + n}號`, date: E().iso(at - 864e5), subject: s.subject, body: s.body, speed: s.speed || '普通件', due: s.days ? E().iso(at + s.days * 864e5) : '', files: s.files, ...(s.miss ? { miss: s.miss } : {}), at, st: 'new', no: '', log: [] };
    note({ now: at }, x, '', '由交換系統收到（模擬）'); ex.in.push(x); return x;
  }
  function arrive(db0, userId) { const db = structuredClone(db0); mustDoc(db, userId); put(db, db.ex.next = (db.ex.next || 0) + 1); return db; }
  root.demoExchange = function (db0) {
    let db = structuredClone(db0); if (db.ex) return db; db.ex = { in: [], out: [], seq: {}, n: 0, next: 4 };
    db.roles ||= {}; db.roles.doc ||= by(db.units, 'gdoc') ? ['gdoc'] : [];
    const t = clock(db), a = put(db, 0, { at: t - 2 * 864e5 }); put(db, 2, { at: t - 5 * 36e5 }); put(db, 1, { at: t - 3 * 36e5 }); put(db, 0, { at: t - 36e5, sendNo: a.sendNo });
    const u = db.users.find(x => isDoc(db, x.id)); if (u && hostOf(db, 'reg')) db = take(db, u.id, a.id, { unit: 'reg', level: LEVELS[0] });
    return db;
  };
  root.Exchange = { FORM, LEVELS, addWork, dueOf, canSign, signData, archive, isDi, decode, parseDi, receive, ORGS, orgOf, isDoc, get, canSee, mayHandle, casesOf, oddOf, stateOf, NAMES, take, reject, hand, resend, file, link, inbox, sourceOf, prefill, roc, split, route, waiting, secret, recsOf, send, retry, toPaper, mailed, reply, say, finished, tips, arrive, hostOf };
})(typeof window === 'undefined' ? globalThis : window);
