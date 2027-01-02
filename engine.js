/* 簽核引擎：只處理資料，不碰畫面。表單欄位與流程關卡都是資料，改表單不必改程式。 */
(function (root) {
  'use strict';
  const fail = m => { throw new Error(m); };
  const by = (a, id) => a.find(x => x.id === id);
  const OPS = { eq: '等於', ne: '不等於', gt: '大於', gte: '大於或等於', lte: '小於或等於', has: '包含', filled: '有填寫', empty: '未填寫' };
  const isEmpty = v => v == null || v === '' || (Array.isArray(v) && !v.length);

  function test(cond, data) {
    if (!cond || !cond.field) return true;
    if (cond.and?.field && !test(cond.and, data)) return false;
    const v = data[cond.field], w = cond.value;
    switch (cond.op) {
      case 'eq': return String(v ?? '') === String(w ?? '');
      case 'ne': return String(v ?? '') !== String(w ?? '');
      case 'gt': return !isEmpty(v) && Number(v) > Number(w);
      case 'gte': return !isEmpty(v) && Number(v) >= Number(w);
      case 'lte': return !isEmpty(v) && Number(v) <= Number(w);
      case 'has': return Array.isArray(v) ? v.includes(w) : String(v ?? '').includes(String(w ?? ''));
      case 'filled': return !isEmpty(v);
      case 'empty': return isEmpty(v);
    }
    return fail('不支援的條件：' + cond.op);
  }

  /* 欄位隱藏時，它的值不參與條件判斷 */
  function visible(def, data) {
    const live = { ...data }, shown = new Set(), at = def.scenes?.field && data[def.scenes.field];
    for (const f of def.fields) {
      if (test(f.showIf, live) && !(def.scenes?.field && f.off?.length && (isEmpty(at) || f.off.includes(at)))) shown.add(f.id); else delete live[f.id];
    }
    return { shown, live };
  }
  const place = f => f.fillAt || 'submit';
  const STATIC = ['heading', 'note', 'sys', 'colog'];
  const isInput = f => !STATIC.includes(f.type);
  const editable = (f, at) => isInput(f) && (place(f) === at || (f.alsoAt || []).includes(at));

  /* 自動帶入：來源欄位的選項有對應值就帶入並鎖定；沒有對應值時由填單人自行填寫。權責單位設為可以修改（soft）時只帶入、不鎖定 */
  const locked = (f, data) => !f.soft && !!f.derive?.field && !isEmpty(f.derive.map?.[data[f.derive.field]]);
  function derive(def, data) {
    for (const f of def.fields) if (locked(f, data)) data[f.id] = structuredClone(f.derive.map[data[f.derive.field]]);
    return data;
  }
  /* 情境：同一張表單依申請人選的樣態，切換欄位、預設文字和應附文件；沒有情境時用 '*' 一組預設 */
  const sceneOf = (def, data) => def.scenes?.items?.[def.scenes.field ? data[def.scenes.field] : '*'] || null;
  const presetIds = def => [...new Set(Object.values(def.scenes?.items || {}).flatMap(x => Object.keys(x.preset || {})))].filter(id => by(def.fields, id));
  const docsOf = (def, data) => (sceneOf(def, data)?.files || []).map(x => ({ name: x.replace(/[*＊]$/, '').trim(), must: /[*＊]$/.test(x) }));
  /* 應附文件放在表單的第一個附件欄位 */
  const docField = def => def.fields.find(f => f.type === 'file' && !f.fillAt)?.id;
  const ctx = { user: '' }, HOLE = '○○○', CN = '一二三四五六七八九十'.split('');
  const spell = (db, f, v) => f.type === 'unit' ? by(db.units, v)?.name || '' : f.type === 'units' ? v.map(x => by(db.units, x)?.name).join('、') : f.type === 'users' ? v.map(x => by(db.users, x)?.name).join('、')
    : f.type === 'number' && Number.isFinite(Number(v)) ? Number(v).toLocaleString('zh-TW')
    : f.type === 'table' ? v.filter(r => r.some(x => !isEmpty(x))).map((r, i) => `（${i + 1}）` + f.columns.map((c, j) => isEmpty(r[j]) ? '' : `${c} ${r[j]}`).filter(Boolean).join('，')).join('\n') : Array.isArray(v) ? v.join('、') : String(v);
  /* 範例文字用 {欄位名稱} 帶入填寫內容。必填未填留 ○○○；不適用或選填未填的那一行不出現，項次重新編號 */
  function compose(db, def, data, tpl) {
    if (typeof tpl !== 'string') return structuredClone(tpl ?? '');
    const { shown } = visible(def, data); let n = 0;
    return tpl.split('\n').flatMap(line => {
      let drop = false;
      const out = line.replace(/\{([^{}]+)\}/g, (m, name) => {
        const f = def.fields.find(x => isInput(x) && x.label === name); if (!f) { const u = by(db.users, ctx.user); return name === '申請人' ? u?.name || '' : name === '申請單位' ? by(db.units, u?.unit)?.name || '' : m; }
        const v = data[f.id], none = isEmpty(v) || (f.type === 'table' && !v.some(r => r.some(x => !isEmpty(x))));
        if (!shown.has(f.id) || (none && !f.required)) { drop = true; return ''; }
        return none ? HOLE : spell(db, f, v);
      });
      return drop ? [] : [out.replace(/^[一二三四五六七八九十]、/, m => (CN[n++] || m[0]) + '、')];
    }).join('\n');
  }
  /* 公函類表單的填寫提醒：只提醒，不擋送出。規則沿用 eFormalDoc */
  const SP = '[ \\t\\u3000\\u00a0]', TERM = '(?:請|希|查照|鑒核|鑑核|備查|辦理見復|貴|鈞|大)', rxTerm = new RegExp(`${SP}+${TERM}|${TERM}${SP}+`);
  const rxMark = /^[ \t\u3000\u00a0]*(?:[一二三四五六七八九十百]+、|[(（][一二三四五六七八九十百]+[)）]|\d+[、.]|[(（]\d+[)）]|[甲乙丙丁戊己庚辛壬癸]+、|[(（][甲乙丙丁戊己庚辛壬癸]+[)）])[ \t\u3000\u00a0]+/m;
  const kindOf = (def, data) => def.letter?.kinds[data[def.scenes?.field]] || '';
  function tips(def, data) {
    const out = {}; if (!def.letter) return out;
    const { shown } = visible(def, data);
    for (const [id, list] of Object.entries(def.letter.spacing || {})) { const v = String(data[id] || ''), m = [rxTerm.test(v) && '公文的期望、目的及稱謂用語，不需要空格（挪抬）', list && rxMark.test(v) && '項次後面有多餘的空格'].filter(Boolean); if (m.length && shown.has(id)) out[id] = '提醒：' + m.join('；') + '。'; }
    if (kindOf(def, data) === 'par' && String(data.l5 || '').includes('教育部')) out.l5 = '提醒：發函教育部應使用上行文，請改選「教育部上行文」。';
    if (shown.has('l10') && data.l10 && data.l10 !== '無') out.l10 = `提醒：密等以上不得電子交換${data.l3 === '電子' ? '，請把發文方式改為紙本' : ''}。`;
    return out;
  }
  const eq = (a, b) => JSON.stringify(isEmpty(a) ? '' : a) === JSON.stringify(isEmpty(b) ? '' : b);
  /* 公文一律預設機密，填單人可以改成非機密。用選項認欄位，自行設計的表單也適用；公函的法定「密等」不在此列 */
  const SECRET = '機密', OPEN = '非機密';
  const isSecret = f => f.type === 'select' && [SECRET, OPEN].every(x => (f.options || []).includes(x));
  /* 權責單位鎖定的預設內容：照範例帶入，申請人不能修改。機密程度一律由申請人決定，不能鎖定 */
  /* 來文欄位（inn）：由來文帶入，填單人一律不能修改 */
  const fixed = (def, f, data) => { if (f.inn) return true; const s = sceneOf(def, data); return !!s?.lock?.includes(f.id) && !isEmpty(s.preset?.[f.id]) && !isSecret(f); };
  function fix(db, def, data, userId) {
    const was = ctx.user; if (userId) ctx.user = userId;
    for (const f of def.fields) if (!f.inn && fixed(def, f, data)) data[f.id] = sample(db, def, data, f.id);
    ctx.user = was; return data;
  }
  const secretIds = (def, data) => { const { shown } = visible(def, data); return def.fields.filter(f => isSecret(f) && shown.has(f.id) && editable(f, 'submit')).map(f => f.id); };
  const sample = (db, def, data, id) => compose(db, def, data, sceneOf(def, data)?.preset?.[id] ?? (isSecret(by(def.fields, id)) ? SECRET : undefined));
  /* 只更新申請人沒有動過的內容；動過的保留，由申請人決定要不要改用範例 */
  function preset(db, def, data) {
    const ids = [...new Set([...presetIds(def), ...secretIds(def, data)])], auto = def.fields.filter(f => f.derive?.field); if (!ids.length && !auto.length) return data;
    const at = data[def.scenes?.field] || '', memo = (data._p ||= {});
    /* 先前由系統帶入、換了來源後不再帶入的欄位要清空，避免沿用不適用的值 */
    for (const f of auto) {
      const k = '@' + f.id;
      /* 可以修改的自動帶入：填單人改過就保留，沒改過才跟著來源更新 */
      if (f.soft) { const v = f.derive.map?.[data[f.derive.field]] ?? ''; if (!eq(v, memo[k]) && (isEmpty(data[f.id]) || eq(data[f.id], memo[k]))) data[f.id] = structuredClone(v); memo[k] = v; continue; }
      const now = locked(f, data); if (memo[k] && !now) data[f.id] = ''; memo[k] = now;
    }
    for (const id of ids) {
      const m = (memo[id] ||= { mine: !isEmpty(data[id]), at });
      if (fixed(def, by(def.fields, id), data)) { data[id] = sample(db, def, data, id); Object.assign(m, { mine: false, at }); continue; }
      if (m.mine && (!isEmpty(data[id]) || m.at === at)) { m.at = at; continue; }
      data[id] = sample(db, def, data, id); Object.assign(m, { mine: false, at });
    }
    return data;
  }
  function stampSys(db, c, def) {
    const u = by(db.users, c.by);
    for (const f of def.fields) if (f.type === 'sys' && f.source !== 'no') c.data[f.id] = sysValue(db, f, u, c.at);
  }
  const sysValue = (db, f, u, at) => f.source === 'unit' ? by(db.units, u.unit)?.name : f.source === 'date' ? new Date(at).toLocaleDateString('zh-TW') : f.source === 'applicant' ? u.name : '';

  const check = (def, data, at) => problems(def, data, at).map(p => p.text);
  function problems(def, data, at) {
    const { shown } = visible(def, data), miss = [];
    for (const f of def.fields) {
      if (!shown.has(f.id) || !editable(f, at)) continue;
      const v = data[f.id];
      if (f.required && (isEmpty(v) || (f.type === 'table' && !v.some(r => r.some(x => !isEmpty(x)))))) miss.push({ id: f.id, text: `「${f.label}」必填` });
      else if (f.type === 'number' && !isEmpty(v) && !Number.isFinite(Number(v))) miss.push({ id: f.id, text: `「${f.label}」必須是數字` });
      else if (f.type === 'number' && !isEmpty(v) && (Number(v) > (f.max ?? Infinity) || Number(v) <= (f.over ?? -Infinity))) miss.push({ id: f.id, text: `「${f.label}」${f.limit || '超出這張表單的適用範圍'}` });
      else if (!def.easy && f.deny?.includes(v)) miss.push({ id: f.id, text: `「${f.label}」${f.limit || '不適用這張表單'}` });
      else if (!def.easy && at === 'submit' && ['text', 'textarea'].includes(f.type) && sceneOf(def, data)?.preset?.[f.id] && String(v || '').includes(HOLE)) miss.push({ id: f.id, text: `「${f.label}」還有 ${HOLE} 沒有填` });
    }
    const box = at === 'submit' && !def.easy && docField(def);
    if (box && shown.has(box)) { const lack = docsOf(def, data).filter(d => d.must && !data['need:' + box]?.[d.name]?.length).map(d => d.name); if (lack.length) miss.push({ id: box, text: `還缺附件：${lack.join('、')}` }); }
    return miss;
  }

  const manager = (db, unit) => db.users.find(u => u.unit === unit && u.manager);
  const windowOf = (db, unit) => db.users.find(u => u.unit === unit && u.window) || manager(db, unit)
    || fail(`「${by(db.units, unit)?.name || unit}」沒有設定收件窗口或主管`);
  function superior(db, unitId, level) {
    const seen = new Set();
    for (let u = by(db.units, unitId); u && !seen.has(u.id); u = by(db.units, u.parent)) {
      seen.add(u.id);
      const m = manager(db, u.id);
      if (m && m.level > level) return m;
    }
    return null;
  }
  /* 0 為不管制：完全不檢查層級 */
  const lvl = v => v == null || v === '' ? 2 : Number(v);
  /* 核決要看層級，也要看是不是該單位（或其上級單位）的主管 */
  function lineage(db, unitId) {
    const out = [];
    for (let u = by(db.units, unitId); u && !out.includes(u.id); u = by(db.units, u.parent)) out.push(u.id);
    return out;
  }
  const isHead = (db, u, base) => !!u.manager && lineage(db, base).includes(u.unit);
  const heads = (db, base, need) => lineage(db, base).map(x => manager(db, x)).filter(m => m && m.level >= need);
  const baseOf = (db, c, s, task) => task && ['counter', 'opinion'].includes(task.kind) ? task.unit
    : s.type === 'unit' ? (s.from === 'field' ? c.data[s.field] : s.unit) : by(db.users, c.by).unit;
  /* 不是該單位主管的人，職級不算數，除非流程設為只看層級，或本人已選擇仍要核決 */
  const rank = (db, s, u, base, keep) => keep || s.offUnit === 'allow' || isHead(db, u, base) ? u.level : 1;
  /* 層級足夠但不是該單位主管時，回傳需要的層級、單位和可以改送的主管 */
  function mismatch(db, c, s, task, actor) {
    if (task.keep || task.via || s.offUnit === 'allow' || ['added', 'recheck'].includes(task.kind) || (!['chain', 'unit'].includes(s.type) && !['counter', 'opinion'].includes(task.kind))) return null;
    const base = baseOf(db, c, s, task), co = ['counter', 'opinion'].includes(task.kind);
    const need = co ? task.need ?? 0 : authority(s, visible(defOf(db, c), c.data).live);
    if (need === 'unit' || need <= 1 || actor.level < need || isHead(db, actor, base)) return null;
    return { need, unit: base, co, to: heads(db, base, need).filter(m => m.id !== actor.id).map(m => m.id) };
  }
  function authority(stage, data) {
    for (const r of stage.rules || []) if (r.field && test(r, data)) return lvl(r.level);
    return lvl(stage.level);
  }

  /* 代理：期間內代理人可以代簽，規則仍以被代理人的職級和單位判斷；不能代簽自己送出的公文 */
  const iso = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const depOn = (d, day) => !!d.user && !!d.to && d.user !== d.to && !!d.from && !!d.until && d.from <= day && day <= d.until;
  const covers = (db, principal, userId) => (db.deps || []).some(d => d.user === principal && d.to === userId && depOn(d, iso(db.now || Date.now())));
  /* 本人在個人設定指定或結束自己的代理人 */
  function addDep(db0, userId, { to, from, until }) {
    const db = structuredClone(db0), u = by(db.users, to), today = iso(db.now || Date.now());
    if (!by(db.users, userId)) fail('找不到這個帳號'); if (!u) fail('請選擇代理人'); if (to === userId) fail('不能指定自己');
    if (!/^\d{4}-\d\d-\d\d$/.test(from || '') || !/^\d{4}-\d\d-\d\d$/.test(until || '')) fail('請填寫開始日和結束日'); if (until < from) fail('結束日不能早於開始日'); if (until < today) fail('結束日已經過了');
    if ((db.deps ||= []).some(d => d.user === userId && d.to === to && d.from <= until && from <= d.until)) fail(`這段期間已經指定${u.name}代理`);
    db.deps.unshift({ id: uid(db, 'd'), user: userId, to, from, until }); return db;
  }
  function endDep(db0, userId, id) { const db = structuredClone(db0), d = by(db.deps || [], id); if (!d || d.user !== userId) fail('只能結束自己的代理'); db.deps = db.deps.filter(x => x !== d); return db; }
  /* 代理有兩種來源：代理期間，或本人臨時把這一件委託出去；代理人退回後，這一件就不再由他代理 */
  const mayProxy = (db, c, t, userId) => t.kind !== 'revise' && c.by !== userId && userId !== t.user && !(t.declined || []).includes(userId) && (t.ent === userId || covers(db, t.user, userId));
  const proxiesOf = (db, c, t) => db.users.filter(u => mayProxy(db, c, t, u.id)).map(u => u.id);
  const taskOf = (db, c, userId) => c.tasks.find(t => t.status === 'open' && t.user === userId) || c.tasks.find(t => t.status === 'open' && mayProxy(db, c, t, userId));
  /* 催辦：關卡有自己的天數就用自己的，否則用共用天數；交回後重新起算 */
  function due(db, c, t) {
    const s = t.stage && by(defOf(db, c).flow, t.stage), d = Number(s?.days) || Number(db.remind?.days);
    return d > 0 ? (t.back || t.at) + d * 864e5 : null;
  }
  function remind(db) {
    const now = db.now || Date.now(), every = (Number(db.remind?.every) || 1) * 864e5; let n = 0;
    for (const c of db.cases) for (const t of c.tasks) {
      const d = t.status === 'open' && due(db, c, t);
      if (!d || now < d || (t.remindAt && now - t.remindAt < every)) continue;
      t.remindAt = now; t.reminded = (t.reminded || 0) + 1; n++;
      log(db, c, { type: 'remind', name: '催辦', text: `已提醒${by(db.users, t.user)?.name || ''}（第 ${t.reminded} 次）` });
    }
    return n;
  }
  /* 附件集中一份清單，只增不減；舊案件沒有清單時由附件欄位補出 */
  const isCo = t => t.kind === 'counter' || t.kind === 'opinion';
  const closed = t => ['done', 'cancelled', 'returned'].includes(t.status);
  const named = (def, data, fid) => { const need = data['need:' + fid] || {}; return docsOf(def, data).flatMap(d => (need[d.name] || []).map(name => ({ name, doc: d.name }))); };
  const filesOf = (db, c) => c.files || defOf(db, c).fields.filter(f => f.type === 'file').flatMap(f => [...named(defOf(db, c), c.data, f.id), ...[].concat(c.data[f.id] || []).map(name => ({ name }))].map(x => ({ ...x, by: c.by, unit: by(db.users, c.by)?.unit, at: c.at })));
  const attach = (db, c, u, names, doc) => { if (names?.length) c.files = [...filesOf(db, c), ...names.map(name => ({ name: String(name), ...(doc ? { doc } : {}), by: u.id, unit: u.unit, at: db.now || Date.now() }))]; };
  /* 每次會簽是獨立的一次，記下由誰發動、送哪些單位 */
  const round = (db, c, stage, who, units) => { (c.co ||= []).push({ n: c.co.length + 1, by: who, units: [...units], stage: stage.name, at: db.now || Date.now() }); return c.co.length; };
  const defOf = (db, c) => by(by(db.forms, c.form).versions, c.v);
  const uid = (db, p) => p + (++db.n);
  const log = (db, c, o) => c.log.push({ at: db.now || Date.now(), ...o });

  function addTask(db, c, stage, kind, user, extra) {
    const at = db.now || Date.now();
    const t = { id: uid(db, 't'), stage: stage ? stage.id : 'submit', name: stage ? stage.name : '修正後重新送出', kind, user: user.id, status: 'open', at, run: c.run, ...extra };
    c.tasks.push(t);
    return t;
  }

  /* 全校共用一組編號，送出時取號；每月從 1 起算（使用者 2026-12-30 決定）。個別公文可另訂格式，空白就用共用格式。
     撤案的編號保留在原公文，不再給別人用；退回後重送沿用原編號 */
  const NUM = 'CGUOD{roc}{mm}{seq5}';
  /* 流水號：數字用完後，從第一碼起逐碼換成英文字母（排除容易看錯的 I、O），總長不變。
     5 碼時：00001–99999、A0001–Z9999、AA001–ZZ999、AAA01–ZZZ99、AAAA1–ZZZZ9、AAAAA–ZZZZZ */
  const AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  function serial(n, w) {
    let i = n - 1;
    for (let k = 0; k <= w; k++) {
      const per = k === w ? 1 : 10 ** (w - k) - 1, size = AZ.length ** k * per;
      if (i < size) { let p = Math.floor(i / per), head = ''; for (let j = 0; j < k; j++) { head = AZ[p % AZ.length] + head; p = Math.floor(p / AZ.length); } return k === w ? head : head + String(i % per + 1).padStart(w - k, '0'); }
      i -= size;
    }
    return '';
  }
  function number(db, form) {
    const d = new Date(db.now || Date.now()), p = n => String(n).padStart(2, '0'), own = (form.numbering || '').trim();
    const base = (own || db.numbering || NUM).replaceAll('{code}', form.code || '')
      .replaceAll('{roc}', d.getFullYear() - 1911).replaceAll('{yyyy}', d.getFullYear()).replaceAll('{mm}', p(d.getMonth() + 1)).replaceAll('{dd}', p(d.getDate()));
    const key = own ? form.id + '|' + base : '*|' + base, n = (db.seq[key] || 0) + 1, w = Number(base.match(/\{seq(\d)\}/)?.[1]) || 4;
    const s = serial(n, w); if (!s) fail(`這個月的公文編號已用完（${w} 碼流水號），請通知權責單位調整編號格式`);
    db.seq[key] = n;
    return /\{seq\d?\}/.test(base) ? base.replace(/\{seq\d?\}/g, s) : base + '-' + s;
  }

  /* 本月共用編號用了幾號；純數字用到八成時提醒權責單位 */
  function usage(db) {
    const d = new Date(db.now || Date.now()), base = (db.numbering || NUM).replaceAll('{roc}', d.getFullYear() - 1911).replaceAll('{yyyy}', d.getFullYear()).replaceAll('{mm}', String(d.getMonth() + 1).padStart(2, '0')).replaceAll('{dd}', String(d.getDate()).padStart(2, '0')).replaceAll('{code}', '');
    const w = Number(base.match(/\{seq(\d)\}/)?.[1]) || 4, cap = 10 ** w - 1, n = db.seq['*|' + base] || 0;
    return { n, cap, near: n >= Math.ceil(cap * 0.8), over: n > cap };
  }

  /* 同一個一級單位：最上層單位底下的第一層 */
  const office = (db, unitId) => { const l = lineage(db, unitId); return l.length > 1 ? l.at(-2) : l[0]; };
  /* 提案單位就是這一關的單位：自己的主管已逐級簽過，不再送窗口自審，需要更高層級時直接往上呈 */
  function skipOwn(db, c, stage, applicant) {
    log(db, c, { type: 'skip', name: stage.name, own: office(db, applicant.unit) });
    const signed = [applicant, ...c.tasks.filter(t => t.kind === 'review' && t.status === 'done' && !t.parent).map(t => by(db.users, t.user))].filter(u => isHead(db, u, applicant.unit)).sort((a, b) => b.level - a.level)[0] || applicant;
    const n = c.tasks.length; climb(db, c, stage, signed);
    const t = c.tasks[n]; if (t && t.stage === stage.id) t.name = `${db.levels[by(db.users, t.user).level - 1]}核決`;
  }

  /* 指定人員可以固定，也可以依公文內容決定（例如依子計畫找主持人）。對應到單位時找現任主管，換人不必改流程 */
  function signer(db, s, live) {
    if (s.from !== 'field') return by(db.users, s.user);
    /* 由申請人直接選人的欄位，值是人員清單 */
    const v = live[s.field]; if (Array.isArray(v)) return v.length === 1 ? by(db.users, v[0]) : undefined;
    const [k, id] = String(s.hosts?.[v] || '').split(':');
    return k === 'unit' ? manager(db, id) : k === 'user' ? by(db.users, id) : undefined;
  }
  /* 送出前先確認依內容決定的核決者找得到，也不是申請人本人，避免簽到一半才卡住 */
  function checkHosts(db, c) {
    const def = defOf(db, c), { live } = visible(def, c.data); if (def.easy) return;
    for (const s of def.flow) if (s.type === 'person' && s.from === 'field' && test(s.when, live)) hostOf(db, c, s, live);
  }
  function hostOf(db, c, s, live) {
    const u = signer(db, s, live);
    if (!u && s.from === 'field' && Array.isArray(live[s.field]) && live[s.field].length > 1) fail(`「${by(defOf(db, c).fields, s.field)?.label || s.name}」只能選一位`);
    if (!u) fail(s.from === 'field' && isEmpty(live[s.field]) ? `請先選擇「${by(defOf(db, c).fields, s.field)?.label || s.name}」` : `「${s.name}」沒有指定簽核人`);
    if (s.from === 'field' && u.id === c.by) fail(`${u.name}是這件公文的核決者，不能核決自己送出的公文，請改由承辦人送出`);
    return u;
  }

  function enter(db, c, i, next) {
    const def = defOf(db, c), stage = def.flow[i];
    c.i = i; c.run++;
    if (!stage) { c.status = 'done'; delete c.undo; log(db, c, { type: 'done' }); return; }
    const { live } = visible(def, c.data);
    if (!test(stage.when, live)) { log(db, c, { type: 'skip', name: stage.name }); return enter(db, c, i + 1, next); }
    const applicant = by(db.users, c.by);
    if (stage.type === 'auto') {
      if (stage.action === 'number') { if (!c.no) { c.no = number(db, by(db.forms, c.form)); log(db, c, { type: 'auto', name: stage.name, text: c.no }); } }
      else if (stage.action === 'grant') {
        const more = [].concat(live[stage.userField] || []);
        c.view = [...new Set([...c.view, ...(stage.units || [])])];
        c.viewers = [...new Set([...(c.viewers || []), ...more])];
        log(db, c, { type: 'auto', name: stage.name, text: [...(stage.units || []).map(x => by(db.units, x)?.name), ...more.map(x => by(db.users, x)?.name)].join('、') || '沒有另外指定收件者' });
      } else {
        const to = [...new Set([c.by, ...c.tasks.filter(t => ['done', 'returned'].includes(t.status)).flatMap(t => t.proxy ? [t.user, t.proxy] : [t.user]), ...(c.viewers || [])])];
        to.forEach(u => db.notes.push({ user: u, case: c.id, at: db.now || Date.now(), text: stage.name }));
        log(db, c, { type: 'auto', name: stage.name, text: `已通知 ${to.length} 人，都可查閱最終結果` });
      }
      return enter(db, c, i + 1, next);
    }
    if (stage.type === 'chain') return climb(db, c, stage, applicant, false, next);
    if (next) fail('這張公文的第一關不能自選簽核人');
    if (stage.type === 'person') {
      /* 秘書室已直接呈給同一位副校長時，不必再簽一次 */
      const who = hostOf(db, c, stage, live), prior = c.tasks.filter(t => t.status === 'done' && !t.parent && !t.redo && !t.via).at(-1);
      if (prior?.deputy && prior.user === who.id) { log(db, c, { type: 'skip', name: stage.name, same: who.id }); return enter(db, c, i + 1); }
      return void addTask(db, c, stage, 'review', who);
    }
    if (stage.type === 'unit') {
      const u = stage.from === 'field' ? live[stage.field] : stage.unit;
      if (isEmpty(u)) fail(`「${stage.name}」找不到承辦單位，請確認表單欄位或關卡設定`);
      if (stage.skipOwn && office(db, u) === office(db, applicant.unit)) return skipOwn(db, c, stage, applicant);
      return void addTask(db, c, stage, 'window', windowOf(db, u), { unit: u });
    }
    if (stage.type === 'counter') {
      const src = stage.from === 'field' ? live[stage.field] : stage.units;
      const all = [].concat(isEmpty(src) ? [] : src), old = c.reuse ? all.filter(u => answered(c, u)) : [], units = all.filter(u => !old.includes(u));
      if (old.length) { c.reuse.push(...old); if (!units.length) { log(db, c, { type: 'skip', name: stage.name, reuse: old }); return enter(db, c, i + 1); } }
      if (!units.length) { log(db, c, { type: 'skip', name: stage.name }); return enter(db, c, i + 1); }
      const last = c.tasks.filter(t => t.kind === 'review' && t.status === 'done' && !t.parent && !t.redo && !t.via).at(-1);
      c.sender = last ? last.user : c.by;
      c.ev = round(db, c, stage, c.sender, units);
      c.queue = stage.mode === 'serial' ? units.slice(1) : [];
      (stage.mode === 'serial' ? units.slice(0, 1) : units).forEach(u => addTask(db, c, stage, 'counter', windowOf(db, u), { unit: u, ev: c.ev, need: needOf(db, stage, by(db.users, c.sender), u) }));
      return;
    }
    fail('不支援的關卡類型：' + stage.type);
  }

  /* 會簽單位要核到哪一級：match 為對應送出會簽者的層級（不含最高層），unit 為該單位主管 */
  const coTo = s => s.coTo ?? (s.opinionReview ? 'unit' : s.type === 'unit' ? 'match' : '');
  /* 交給單位辦理的關卡預設可以會簽，只有主管能發動；需要時可對個別流程或公文關閉 */
  const opens = s => s.allowCounter ?? (s.type === 'unit' || !!s.coField);
  /* 順序：這種公文對個別單位的設定、這種公文的設定、流程的設定 */
  function needOf(db, stage, sender, unitId) {
    const to = stage.coUnits?.[unitId] ?? coTo(stage);
    return to === 'match' ? Math.min(sender.level, db.levels.length - 1) : to === 'unit' ? 'unit' : Number(to) || 0;
  }
  function spawn(db, c, stage, task, actor, units) {
    task.status = 'waiting';
    const ev = round(db, c, stage, actor.id, units);
    units.forEach(u => addTask(db, c, stage, 'counter', windowOf(db, u), { unit: u, parent: task.id, ev, need: needOf(db, stage, actor, u) }));
  }

  /* 逐級往上找主管，直到簽核人的職級達到核決權限。next 是送件人自選的下一位 */
  function climb(db, c, stage, actor, keep, next) {
    const need = authority(stage, visible(defOf(db, c), c.data).live);
    const base = baseOf(db, c, stage), at = rank(db, stage, actor, base, keep);
    if (next && put(db, c, stage, null, { user: actor, kind: 'review', keep }, next)) return;
    if (at >= need) return enter(db, c, c.i + 1);
    const m = superior(db, base, at)
      || fail(`「${stage.name}」需要${db.levels[need - 1]}核決，但組織設定中找不到更上層的主管`);
    addTask(db, c, stage, 'review', m);
  }

  /* 幕僚單位可直接呈副校長或校長。副校長是最上層單位裡、職級次高而不是主管的人 */
  const top = db => db.units.find(u => !u.parent && manager(db, u.id)?.level === db.levels.length)?.id;
  const deputies = db => db.users.filter(u => u.unit && u.unit === top(db) && !u.manager && u.level === db.levels.length - 1);
  const isStaff = (db, unitId) => lineage(db, unitId).some(u => (db.staff || ['sec']).includes(u));
  /* 指定的人簽完後，接著從送出的人那一級往下走，所以指定不會取代應簽的主管 */
  const from = (db, task, actor) => task.via ? { user: by(db.users, task.resume.user), kind: task.resume.kind, keep: task.resume.keep } : { user: actor, kind: task.kind, keep: task.keep };
  const again = o => ({ unit: o.unit, ret: true, ...(o.via ? { via: true, resume: o.resume } : {}), ...(o.deputy ? { deputy: true, keep: true } : {}) });
  /* 會簽單位內的下一位主管；已簽到需要的層級就是 null */
  function coNext(db, stage, task, f) {
    const need = task.need ?? (stage.opinionReview ? 'unit' : 0), at = rank(db, stage, f.user, task.unit, f.keep);
    if (need === 'unit') { const m = f.kind === 'counter' ? manager(db, task.unit) : null; return m && m.id !== f.user.id ? m : null; }
    return at < need ? superior(db, task.unit, at) || fail(`「${by(db.units, task.unit)?.name}」會簽需要${db.levels[need - 1]}，但組織設定中找不到更上層的主管`) : null;
  }
  /* 目前這一步的位置：單位、已到的層級、往上一級的主管、是否還沒簽到需要的層級 */
  function place2(db, c, stage, task, f) {
    const co = !!task && isCo(task), base = co ? task.unit : baseOf(db, c, stage), at = rank(db, stage, f.user, base, f.keep);
    const m = co ? coNext(db, stage, task, f) : at < authority(stage, visible(defOf(db, c), c.data).live) ? superior(db, base, at) : null;
    return { co, base, at, m, up: m || superior(db, base, at), staff: !co && stage.type === 'unit' && isStaff(db, base) };
  }
  const isTop = (db, u) => u.level >= db.levels.length || deputies(db).some(d => d.id === u.id);
  const between = (db, base, at, lv) => lineage(db, base).map(x => manager(db, x)).filter(m => m && m.level > at && m.level < lv);
  /* 幕僚單位改呈副校長或校長，而且高於原定的核決者：核決層級跟著改，不必退回申請人重送。回傳欄位和前後的核決者，沒有提高就是 null */
  function raiseOf(db, c, stage, base, to, dep) {
    const def = defOf(db, c), name = dep ? '副校長' : '校長', lv = { 副校長: 1, 校長: 2 }, later = def.flow.slice(c.i + 1);
    if (!dep && to.id !== manager(db, top(db))?.id) return null;
    const ids = [...(stage.rules || []).map(r => r.field), ...[stage, ...later].map(s => s.when?.field)], f = def.fields.find(x => x.type === 'select' && ids.includes(x.id) && x.options?.includes(name));
    if (f) { const was = c.data[f.id]; return lv[name] > (lv[was] || 0) ? { f: f.id, from: was, to: name } : null; }
    const { live } = visible(def, c.data), need = authority(stage, live);
    if (need >= db.levels.length || later.some(s => s.type !== 'auto' && (!s.when?.field || test(s.when, live)))) return null;
    return { from: heads(db, base, need)[0]?.name || db.levels[need - 1], to: name };
  }
  /* 送給自選的人。選到系統原本就要送的人時回傳 false，照原流程走。一般單位不能跳過中間主管，只有幕僚單位可以，並留下紀錄 */
  function put(db, c, stage, task, f, next) {
    const to = by(db.users, next) || fail('請選擇下一位簽核人'), p = place2(db, c, stage, task, f), last = c.log.findLast(l => l.user);
    if (to.id === f.user.id || to.id === task?.user) fail('不能指定自己'); if (to.id === c.by) fail('不能指定申請人簽核自己的公文');
    if (p.m?.id === to.id) return false;
    const more = task ? { unit: task.unit, parent: task.parent, ev: task.ev, need: task.need } : {}, kind = p.co ? 'opinion' : 'review', dep = deputies(db).some(d => d.id === to.id), head = isHead(db, to, p.base) && to.level > p.at;
    if (p.staff && (dep || head)) {
      const skip = between(db, p.base, p.at, dep ? to.level + 1 : to.level).filter(m => m.id !== to.id).map(m => m.id);
      const up = raiseOf(db, c, stage, p.base, to, dep);
      if (up) { (c.raised ||= []).push({ ...up, task: task.id }); if (up.f) c.data[up.f] = up.to; }
      if (last) Object.assign(last, { next: to.id, ...(skip.length ? { jump: skip } : {}), ...(up ? { raise: { from: up.from, to: up.to } } : {}) });
      addTask(db, c, stage, kind, to, { ...more, ...(dep ? { deputy: true, keep: true } : {}) }); return true;
    }
    if (isTop(db, to)) fail(`${to.name}由秘書室呈送，不能在這一關指定`);
    if (head && p.up?.id !== to.id) fail(`${to.name}是更上層的主管，請先送${p.up?.name || '上一級主管'}，不能跳過中間主管`);
    if (last) last.next = to.id;
    addTask(db, c, stage, kind, to, head ? more : { ...more, via: true, resume: { user: f.user.id, kind: f.kind, keep: f.keep } }); return true;
  }

  function finish(db, c, task, actor, next) {
    const stage = by(defOf(db, c).flow, task.stage);
    if (task.pass) return void addTask(db, c, stage, ['counter', 'opinion'].includes(task.kind) ? 'opinion' : 'review', by(db.users, task.pass), { unit: task.unit, parent: task.parent, ev: task.ev, need: task.need });
    const f = from(db, task, actor), step = isCo(task) || (!task.parent && ['chain', 'unit'].includes(stage.type) && task.kind !== 'recheck');
    if (next && !step) fail('這一關不能自選下一位');
    if (next && put(db, c, stage, task, f, next)) return;
    if (isCo(task)) {
      const m = coNext(db, stage, task, f);
      if (m) return void addTask(db, c, stage, 'opinion', m, { unit: task.unit, parent: task.parent, ev: task.ev, need: task.need ?? (stage.opinionReview ? 'unit' : 0) });
    }
    settle(db, c, { ...task, keep: f.keep }, f.user, stage);
  }

  /* 下一位可以選誰。用試走的方式找出系統建議，所以和實際送出的結果一致。沒得選時回傳 null */
  function nexts(db0, o) {
    const db = structuredClone(db0), act0 = o.caseId, form = !act0 && by(db.forms, o.form);
    let c, task = null, stage, f, r;
    if (act0) {
      c = by(db.cases, o.caseId); task = by(c.tasks, o.taskId); const def = defOf(db, c); def.fields.forEach(x => { x.required = false; }); def.easy = true;
      if (o.data) c.data = { ...c.data, ...structuredClone(o.data) };
      if (task.kind === 'revise') derive(def, c.data);
      else {
        stage = by(def.flow, task.stage); const actor = by(db.users, task.user);
        if (!isCo(task) && (task.parent || !['chain', 'unit'].includes(stage.type) || task.kind === 'recheck')) return null;
        if (mismatch(db, c, stage, task, actor) || pending(db, c, task, actor).some(u => !(o.again === 'keep' && mayReuse(db, task) && answered(c, u)))) return null;
        f = from(db, task, actor);
      }
      const was = c.tasks.map(t => t.id);
      r = act(db, c.id, task.id, task.user, { type: task.kind === 'revise' ? 'revise' : 'approve', again: o.again }); r.fresh = by(r.db.cases, r.id).tasks.filter(t => !was.includes(t.id));
    } else {
      const def = structuredClone(published(form)); def.fields.forEach(x => { x.required = false; }); def.easy = true;
      r = submit(db, form.id, o.user, o.data, def); r.fresh = by(r.db.cases, r.id).tasks;
    }
    const c2 = by(r.db.cases, r.id), first = r.fresh.filter(t => t.status === 'open'), back = task?.parent ? by(c.tasks, task.parent) : null;
    if (!f) { /* 申請人：第一關是逐級簽核時才能選 */
      stage = by(defOf(r.db, c2).flow, first[0]?.stage); if (stage?.type !== 'chain') return null;
      f = { user: by(db.users, o.user || c.by), kind: 'review' }; c = c2;
    }
    const p = place2(act0 && task.kind !== 'revise' ? db : r.db, c, stage, task?.kind === 'revise' ? null : task, f), role = new Map(), add = (u, n) => { if (u && u.id !== f.user.id && u.id !== task?.user && u.id !== c.by) role.set(u.id, [...(role.get(u.id) || []), n]); };
    if (p.up && (p.staff || p.m || !isTop(db, p.up))) add(p.up, '上一級主管');
    const lv = db.levels.length - 1, one = lineage(db, p.base).map(x => manager(db, x)).find(m => m?.level === lv);
    if (one && one.level > p.at && (p.staff || role.has(one.id))) add(one, db.levels[lv - 1]);
    if (p.staff && p.at < db.levels.length) { if (f.user.level < lv || !deputies(db).some(d => d.id === f.user.id)) deputies(db).forEach(d => add(d, '副校長')); add(manager(db, top(db)), '校長'); }
    const users = [...new Set(first.map(t => t.user))], same = !!p.m, t0 = first[0];
    const main = same ? { id: '', user: p.m.id, roles: role.get(p.m.id) || ['單位主管'] } : { id: '', users, end: c2.status === 'done', back: back ? back.user : '', wait: !back && !users.length && c2.status !== 'done', stage: t0 && !back ? t0.name : '', roles: users.length === 1 ? role.get(users[0]) || [] : [] };
    const rest = [...role].filter(([id]) => id !== main.user && !(users.length === 1 && users[0] === id)).map(([id, roles]) => { const u = by(db.users, id), dep = deputies(db).some(d => d.id === id); return { id, user: id, roles, raise: p.staff ? raiseOf(db, c, stage, p.base, u, dep) : null, skip: p.staff ? between(db, p.base, p.at, dep ? u.level + 1 : u.level).filter(m => m.id !== id).map(m => m.id) : [] }; });
    return [main, ...rest];
  }
  /* 這一件處理完之後往下走；會簽與加簽都回到發動的人 */
  function settle(db, c, task, actor, stage) {
    if (task.parent) {
      if (!c.tasks.some(t => t.parent === task.parent && !closed(t))) Object.assign(by(c.tasks, task.parent), { status: 'open', back: db.now || Date.now(), remindAt: 0, reminded: 0, read: 0 });
      return;
    }
    if (stage.type === 'chain' || stage.type === 'unit') return climb(db, c, stage, actor, task.keep);
    if (stage.type === 'person' || task.kind === 'recheck') return enter(db, c, c.i + 1);
    if (stage.type === 'counter') {
      if (c.tasks.some(t => t.run === c.run && !t.parent && !closed(t))) return;
      if (c.queue && c.queue.length) { const u = c.queue.shift(); return void addTask(db, c, stage, 'counter', windowOf(db, u), { unit: u, ev: c.ev, need: c.sender ? needOf(db, stage, by(db.users, c.sender), u) : c.need }); }
      if (stage.recheck !== false || c.tasks.some(t => t.run === c.run && t.status === 'returned')) return void addTask(db, c, stage, 'recheck', by(db.users, c.sender || c.by));
      return enter(db, c, c.i + 1);
    }
  }

  /* 修正後重送：上次會簽都已回覆、沒有退回的單位，主管可以沿用上次的意見，不必重新會簽 */
  const lastCo = (c, u) => (c.co || []).findLast(r => r.units.includes(u));
  function answered(c, u) { const r = lastCo(c, u), l = r ? c.tasks.filter(t => t.ev === r.n && t.unit === u) : []; return l.length > 0 && l.every(t => t.redo && t.status === 'done'); }
  const mayReuse = (db, task) => task.kind !== 'revise' && !isCo(task) && !task.parent && by(db.users, task.user).level >= 2;
  /* 這次核准會再送會簽的單位中，哪些可以沿用，以及上次會簽後改過什麼。沒有可以沿用的就是 null */
  function recount(db0, { caseId, taskId, data }) {
    const c0 = by(db0.cases, caseId), t0 = by(c0.tasks, taskId); if (!t0 || !mayReuse(db0, t0) || !c0.tasks.some(t => t.ev && t.redo)) return null;
    const db = structuredClone(db0), def = defOf(db, c0); def.fields.forEach(f => { f.required = false; }); def.easy = true;
    const c = by(act(db, caseId, taskId, t0.user, { type: 'approve', decide: 'keep', data }).db.cases, caseId), units = [...new Set(c.co.slice(c0.co.length).flatMap(r => r.units))].filter(u => answered(c0, u)); if (!units.length) return null;
    const from = Math.min(...units.map(u => c0.log.findLastIndex(l => l.ev === lastCo(c0, u).n)));
    return { units, changes: [...new Set(c0.log.slice(from + 1).filter(l => !l.void).flatMap(l => [...(l.changes || []), ...(l.files?.length ? ['附件'] : [])]))] };
  }

  const published = f => f.versions.at(-1);
  const cancelOpen = c => c.tasks.forEach(t => { if (t.status === 'open' || t.status === 'waiting') t.status = 'cancelled'; });

  function submit(db0, formId, userId, data, vdef) {
    const db = structuredClone(db0), form = by(db.forms, formId);
    if (vdef) form.versions.push({ ...structuredClone(vdef), id: 'preview' });
    const def = published(form) || fail('這張表單還沒有發布');
    const { _urgent, _next, ...rest } = structuredClone(data); data = fix(db, def, derive(def, rest), userId);
    for (const id of secretIds(def, data)) if (isEmpty(data[id])) data[id] = SECRET;
    const miss = check(def, data, 'submit');
    if (miss.length) fail(miss.join('；'));
    const c = { id: uid(db, 'c'), form: formId, v: def.id, by: userId, no: '', data: structuredClone(data), status: 'running', i: 0, run: 0, tasks: [], log: [], view: [], at: db.now || Date.now(), ...(_urgent ? { urgent: true } : {}) };
    db.cases.push(c); stampSys(db, c, def); c.files = filesOf(db, c);
    log(db, c, { type: 'submit', user: userId });
    c.no = number(db, form); log(db, c, { type: 'auto', name: '公文編號', text: c.no });
    c.undo = { user: userId, open: [] }; checkHosts(db, c); enter(db, c, 0, _next);
    return { db, id: c.id };
  }

  /* 經辦建議的會簽單位，到了有權決定的層級（或核決者）同意時才送出；已送過的不重送 */
  function pending(db, c, task, actor) {
    const s = by(defOf(db, c).flow, task.stage);
    if (task.parent || task.via || !s.coField || !['window', 'handler', 'review'].includes(task.kind)) return [];
    const { live } = visible(defOf(db, c), c.data), need = authority(s, live);
    if (rank(db, s, actor, baseOf(db, c, s, task), task.keep) < Math.min(Number(s.coAt) || need, need)) return [];
    return (live[s.coField] || []).filter(u => !(c.sent?.[s.id] || []).includes(u));
  }
  const canView = (db, c, userId) => c.by === userId || c.tasks.some(t => t.status !== 'cancelled' && (t.user === userId || t.proxy === userId)) || !!taskOf(db, c, userId)
    || c.view.includes(by(db.users, userId)?.unit) || (c.viewers || []).includes(userId);

  /* 最後一次完整流程：退回申請人就從重送算起，退回先前關卡就從那一關重簽算起；同單位重新會簽後，只留最後的結果 */
  function lastRun(c) {
    let keep = [];
    for (const l of c.log) {
      if (l.void || ['entrust', 'recall', 'unproxy', 'remind', 'urgent', 'pull'].includes(l.type)) continue;
      if ((l.type === 'back' && !l.ev) || l.type === 'restore') {
        const i = l.cut ? keep.findIndex(x => x.ev === l.cut) : l.applicant || (l.type === 'back' && l.to === c.by) ? 0 : keep.findLastIndex(x => x.user === l.to && (l.type === 'back' || x.name === l.target) && !x.ev && x.type !== 'add' && x.kind !== 'recheck' && x.type !== 'submit');
        if (i >= 0) keep = keep.slice(0, i);
      } else keep.push(l);
    }
    const last = (u, n) => c.tasks.filter(t => t.ev === n && t.unit === u && t.status !== 'cancelled').at(-1)?.status;
    const again = l => l.ev && last(l.unit, l.ev) === 'returned' && (c.co || []).some(e => e.n > l.ev && keep.some(k => k.ev === e.n && k.unit === l.unit) && last(l.unit, e.n) === 'done');
    keep = keep.filter(l => !again(l));
    return { log: keep, co: (c.co || []).filter(e => keep.some(l => l.ev === e.n) || c.tasks.some(t => t.ev === e.n && t.status === 'open')) };
  }
  /* 幕僚單位組長以上的人填寫的意見，要特別提示。只寫「同意」這類用語的不算；幕僚單位自己提案時，主管意見屬於提案意見，也不算。
     只看目前這一輪仍有效的簽核。有指定 viewer 時，只給申請人和之後的簽核人看，不提示給寫的人自己 */
  const PLAIN = ['同意', '擬同意', '如擬', '擬如擬', '核可', '可', '准', '照辦', '閱', '已閱', '知悉', '無意見', '呈核', 'ok'];
  const plain = s => PLAIN.includes(String(s || '').replace(/[\s，。、！!.,]/g, '').toLowerCase());
  function staffSays(db, c, viewer) {
    if (isStaff(db, by(db.users, c.by)?.unit)) return [];
    const { log: l } = lastRun(c), now = viewer && (c.by === viewer || !!taskOf(db, c, viewer));
    return l.filter((x, i) => { const u = by(db.users, x.user); return x.type === 'approve' && u && u.level >= 2 && isStaff(db, u.unit) && !E0(x.text) && (!viewer || (viewer !== x.user && viewer !== x.proxy && (now || l.some((y, j) => j > i && (y.user === viewer || y.proxy === viewer))))); });
  }
  const E0 = s => isEmpty(String(s || '').trim()) || plain(s);
  const initiator = (c, task) => task.parent ? by(c.tasks, task.parent).user : c.sender || c.by;
  /* 可退回的對象：申請人，以及這一輪先前已簽的每一個主線關卡。同一人簽過不同關卡時分開列；退回後要重簽的關卡不算已簽 */
  function targets(c, task) {
    const seen = new Set(), key = t => t.stage + '|' + t.user;
    return c.tasks.filter(t => t.status === 'done' && !t.redo && !t.parent && ['review', 'window', 'handler'].includes(t.kind)).reverse()
      .filter(t => t.user !== task.user && t.user !== c.by && !seen.has(key(t)) && seen.add(key(t)));
  }
  /* 維護權限依單位分工，所屬的下級單位也算：sys 系統維護、form 公文表單維護、win 收件窗口維護 */
  const ROLES = { sys: '系統維護單位', form: '公文表單維護單位', win: '收件窗口維護單位', doc: '文書收發單位' };
  const hasRole = (db, userId, role) => { const u = by(db.users, userId), l = db.roles?.[role] || []; return !!u?.unit && lineage(db, u.unit).some(x => l.includes(x)); };
  const mustRole = (db, userId, role) => hasRole(db, userId, role) || fail(`只有${ROLES[role]}可以執行`);
  /* 後台紀錄：只增不減，畫面上沒有修改或刪除的功能 */
  const audit = (db, userId, kind, o) => { (db.audit ||= []).push({ at: db.now || Date.now(), user: userId, kind, ...o }); };
  /* 個資同意書：紀錄跟著帳號，不看裝置。同一人同一版只簽一次；簽署當時的姓名、單位和同意書全文一併保存，只增不減 */
  const consentOf = (db, userId, ver) => (db.consents || []).findLast(x => x.user === userId && (!ver || x.ver === ver));
  function signConsent(db0, userId, doc) {
    const u = by(db0.users, userId) || fail('找不到這個帳號'); if (!doc?.ver || !doc.lines?.length) fail('缺少同意書內容');
    const old = db0.consentDocs?.[doc.ver]; if (old && JSON.stringify(old.lines) !== JSON.stringify(doc.lines)) fail('同意書內容已修改，請改用新的版本編號');
    if (consentOf(db0, userId, doc.ver)) return db0;
    const db = structuredClone(db0); (db.consentDocs ||= {})[doc.ver] ||= structuredClone(doc);
    (db.consents ||= []).push({ user: userId, name: u.name, unit: by(db.units, u.unit)?.name || '', ver: doc.ver, at: db.now || Date.now() }); return db;
  }
  function setRole(db0, userId, role, units) {
    const db = structuredClone(db0), name = l => l.map(x => by(db.units, x)?.name).join('、') || '無'; mustRole(db, userId, 'sys'); if (!ROLES[role]) fail('沒有這種維護權限');
    const was = db.roles[role] || []; db.roles[role] = [...new Set(units)].filter(x => by(db.units, x));
    if (!db.users.some(u => hasRole(db, u.id, role))) fail(`${ROLES[role]}至少要有一個單位，而且單位內要有人員`);
    audit(db, userId, 'role', { text: `${ROLES[role]}：${name(was)} 改為 ${name(db.roles[role])}` }); return db;
  }
  /* 收件窗口：只影響之後送到的公文；已經在原窗口手上的，仍由原窗口處理 */
  function setWindow(db0, userId, unitId, personId) {
    const db = structuredClone(db0), u = by(db.units, unitId) || fail('找不到這個單位'), p = by(db.users, personId), old = db.users.find(x => x.unit === unitId && x.window); mustRole(db, userId, 'win');
    if (personId && p?.unit !== unitId) fail('收件窗口必須是這個單位的人員');
    db.users.forEach(x => { if (x.unit === unitId) x.window = x === p; });
    if (!p && !manager(db, unitId)) fail(`「${u.name}」沒有主管，必須指定收件窗口`);
    audit(db, userId, 'window', { text: `${u.name}的收件窗口：${old?.name || '未指定'} 改為 ${p?.name || '未指定，由主管收件'}` }); return db;
  }
  /* 可以還原到哪裡：申請人、每一個簽過或正等會簽回覆的主線關卡、會簽，以及剛退回別人的那一關（取消退回）。
     簽核中的公文，當事人還能自行撤回的那一步不列入 */
  const RESTORE = ['done', 'running', 'returned'], MAIN = ['review', 'window', 'handler'];
  function restorePoints(db, c) {
    if (!RESTORE.includes(c.status)) return [];
    const out = new Map(), put = (k, v) => { out.delete(k); out.set(k, v); };
    c.tasks.forEach((t, i) => {
      if (t.parent) return;
      if (t.status === 'returned' && t.undid && !c.tasks.slice(i + 1).some(x => !x.parent && ['done', 'returned', 'waiting'].includes(x.status))) return put('back', { id: t.id, name: t.name, user: t.user, unback: true });
      if (!['done', 'waiting'].includes(t.status) || t.redo) return;
      if (MAIN.includes(t.kind)) put(t.stage + '|' + t.user, { id: t.id, name: t.name, user: t.user });
      else if (t.kind === 'counter' && t.status === 'done' && !out.has(t.stage)) out.set(t.stage, { id: t.id, name: t.name, counter: true, ev: t.ev });
    });
    const l = [...(c.status === 'returned' ? [] : [{ id: 'applicant', name: '申請人修改', user: c.by }]), ...out.values()];
    if (c.undo && canPull(c, c.undo.user)) { const i = c.undo.was ? l.findLastIndex(p => p.user === c.undo.user && p.id !== 'applicant') : l.findIndex(p => p.id === 'applicant'); if (i >= 0) l.splice(i, 1); }
    return l;
  }
  /* 還原：特殊狀況時，系統維護單位把已核決，或已被下一位開啟而無法自行撤回的公文，退到前面任一關重新處理。原本的簽核紀錄都保留，原因記在後台 */
  function restore(db0, caseId, userId, point, reason) {
    const db = structuredClone(db0), c = by(db.cases, caseId); mustRole(db, userId, 'sys');
    if (!RESTORE.includes(c?.status)) fail('只有已核決或簽核中的公文可以還原'); const why = String(reason || '').trim(); if (!why) fail('請填寫還原原因');
    const p = restorePoints(db, c).find(x => x.id === point) || fail('請選擇要還原到哪一關'), old = by(c.tasks, p.id), def = defOf(db, c), at = db.now || Date.now(), from = old ? c.tasks.indexOf(old) : 0, late = c.status === 'done', word = late ? '已核決' : '簽核中';
    const open = c.tasks.filter(t => t.status === 'open'), held = [...new Set(open.flatMap(t => [t.user, t.ent, t.proxy]))].filter(Boolean);
    const told = [...new Set([c.by, ...c.tasks.filter(t => ['done', 'returned'].includes(t.status)).flatMap(t => [t.user, t.proxy]), ...held, ...(c.viewers || [])])].filter(Boolean), approvedAt = late ? c.log.findLast(l => l.type === 'done')?.at : undefined;
    audit(db, userId, 'restore', { case: c.id, no: c.no, form: c.form, ...(late ? { approvedAt } : {}), text: `${word}的公文還原到「${p.name}」${p.user ? `（${by(db.users, p.user)?.name}）` : ''}${p.unback ? '，取消退回' : ''}${late ? '' : `。還原前在：${open.map(t => `${t.name}（${by(db.users, t.user)?.name}）`).join('、')}`}`, reason: why });
    c.viewers = [...new Set([...(c.viewers || []), ...held])]; cancelOpen(c);
    /* 還原到改呈之前，核決層級也改回原本的 */
    while (c.raised?.length && c.tasks.findIndex(t => t.id === c.raised.at(-1).task) >= from) { const u = c.raised.pop(); if (u.f && c.data[u.f] === u.to) c.data[u.f] = u.from; }
    /* 取消退回：退回時標成要重簽的關卡恢復為已簽 */
    if (p.unback) { c.tasks.forEach((t, i) => { if (i < from && old.undid.includes(t.id)) delete t.redo; }); c.sent = structuredClone(old.sentWas || {}); const b = c.log.findLast(l => l.type === 'back' && !l.ev && !l.void && l.user === (old.proxy || old.user)) || c.log.findLast(l => l.type === 'back' && !l.ev && !l.void); if (b) b.void = true; }
    log(db, c, { type: 'restore', user: userId, target: p.name, late, ...(p.counter ? { cut: p.ev } : { to: p.user }), ...(old ? {} : { applicant: true }) });
    c.status = 'running'; c.queue = []; c.run++; delete c.pulled; delete c.undo; c.tasks.forEach((t, i) => { if (i >= from) t.redo = true; });
    if (!old) { c.status = 'returned'; c.sent = {}; addTask(db, c, null, 'revise', by(db.users, c.by)); }
    else { const i = def.flow.findIndex(s => s.id === old.stage); if (p.counter) enter(db, c, i); else { c.i = i; addTask(db, c, def.flow[i], old.kind, by(db.users, old.user), again(old)); } }
    told.forEach(u => db.notes.push({ user: u, case: c.id, at, text: `${word}的公文由系統維護單位還原，重新簽核` }));
    return { db, id: c.id };
  }
  /* 收回修改：剛處理完的人，在下一位開啟之前可以收回自己的決定。保留處理前的內容，收回時還原；紀錄不刪除，只標示已收回 */
  const canPull = (c, userId) => !!c.undo && c.undo.user === userId && ['running', 'returned'].includes(c.status) && !c.tasks.some(t => t.status === 'open' && !c.undo.open.includes(t.id) && t.read);
  const KEEP = ['remind', 'urgent', 'entrust', 'recall', 'unproxy'];
  function pull(db0, caseId, userId) {
    const db = structuredClone(db0), c = by(db.cases, caseId), u = c.undo;
    if (!canPull(c, userId)) fail('下一位已經開啟或處理這件公文，不能收回');
    if (!u.was) { cancelOpen(c); c.status = 'returned'; c.pulled = true; c.queue = []; c.run++; c.sent = {}; c.tasks.forEach(t => { t.redo = true; }); addTask(db, c, null, 'revise', by(db.users, c.by)); }
    else { const { log: l, urgent } = c; for (const k of Object.keys(c)) delete c[k]; Object.assign(c, structuredClone(u.was), { log: l }); if (urgent) c.urgent = true; else delete c.urgent; l.slice(u.n).forEach(x => { if (!KEEP.includes(x.type)) x.void = true; }); }
    delete c.undo; log(db, c, { type: 'pull', user: userId });
    return { db, id: c.id };
  }
  function urgent(db0, caseId, userId, on) {
    const db = structuredClone(db0), c = by(db.cases, caseId);
    if (c.by !== userId || !['running', 'returned'].includes(c.status)) fail('只有申請人可以調整未結案公文的急件設定');
    if (on) c.urgent = true; else delete c.urgent; log(db, c, { type: 'urgent', user: userId, on: !!on });
    return { db, id: c.id };
  }

  /* 會簽由有權決定的主管發動，經辦只能建議 */
  function maySend(db, c, s, task, u) {
    if (task.kind === 'recheck' || !['chain', 'unit'].includes(s.type)) return true;
    const need = authority(s, visible(defOf(db, c), c.data).live);
    return isHead(db, u, baseOf(db, c, s, task)) && u.level >= Math.min(Number(s.coAt) || 2, Math.max(need, 2));
  }
  function allowed(db, c, task) {
    if (task.kind === 'revise') return { revise: true };
    const s = by(defOf(db, c).flow, task.stage), main = !task.parent, u = by(db.users, task.user), co = isCo(task);
    /* 被會簽的單位只能表達意見：主管可以退回，任何人都不能再會簽別的單位 */
    if (co) return { approve: true, back: s.allowReturn !== false && isHead(db, u, task.unit), assign: task.kind === 'counter', add: !!s.allowAdd, counter: false, edit: false };
    return { approve: true, back: main && s.allowReturn !== false, assign: task.kind === 'window',
      add: main && !!s.allowAdd, counter: main && !task.via && !!opens(s) && maySend(db, c, s, task, u), edit: main && !task.via };
  }

  function act(db0, caseId, taskId, userId, a) {
    const db = structuredClone(db0), c = by(db.cases, caseId), task = by(c.tasks, taskId);
    const proxy = task && task.user !== userId && mayProxy(db, c, task, userId) ? userId : '';
    if (!task || (task.user !== userId && !proxy) || task.status !== 'open') fail('這件待辦已處理，或不屬於目前的身分');
    const can = allowed(db, c, task), def = defOf(db, c), actor = by(db.users, task.user), signer = { id: userId, unit: actor.unit }, stage = by(def.flow, task.stage);
    const at = db.now || Date.now();
    /* 臨時委託、收回委託、退回代理：只改由誰處理，不影響簽核進度 */
    if (['entrust', 'recall', 'unproxy'].includes(a.type)) {
      const note = o => { log(db, c, { type: a.type, name: task.name, text: a.comment || '', ...o }); return { db, id: c.id }; };
      if (a.type === 'unproxy') {
        if (!proxy) fail('只有代理人可以退回代理');
        (task.declined ||= []).push(userId); if (task.ent === userId) delete task.ent;
        return note({ user: userId, to: task.user });
      }
      if (proxy) fail('代理人不能再委託或收回代理');
      if (a.type === 'recall') { const to = task.ent || fail('這件公文沒有委託代理'); delete task.ent; return note({ user: userId, to }); }
      const to = by(db.users, a.to);
      if (!to || to.id === userId) fail('請選擇代理人');
      if (task.kind === 'revise') fail('退回修正的公文要由申請人自己處理');
      if (to.id === c.by) fail('不能委託申請人代理自己的公文');
      task.declined = (task.declined || []).filter(x => x !== to.id);
      if (a.scope === 'today') { const day = iso(at); db.deps = [{ id: uid(db, 'd'), user: userId, to: to.id, from: day, until: day, manual: true }, ...(db.deps || []).filter(d => !(d.manual && d.user === userId))]; }
      else task.ent = to.id;
      return note({ user: userId, to: to.id, scope: a.scope || 'one' });
    }
    if (!can[a.type]) fail('這一關不允許這個動作');
    { const { undo, log: l, ...was } = c; c.undo = { user: userId, open: c.tasks.filter(t => t.status === 'open').map(t => t.id), n: l.length, was: structuredClone(was) }; }
    const changes = [];
    if (a.data && (can.edit || can.revise)) {
      const where = can.revise ? 'submit' : task.stage;
      for (const f of def.fields) if (editable(f, where) && !locked(f, { ...c.data, ...a.data }) && !(can.revise && fixed(def, f, { ...c.data, ...a.data })) && f.id in a.data && JSON.stringify(a.data[f.id]) !== JSON.stringify(c.data[f.id])) {
        if (f.type === 'file') attach(db, c, signer, [].concat(a.data[f.id] || []).filter(x => !(c.data[f.id] || []).includes(x)));
        changes.push(f.label); c.data[f.id] = structuredClone(a.data[f.id]);
      }
    }
    /* 自動帶出的核決者重算後，仍保留幕僚單位改過的層級 */
    if (can.revise) { fix(db, def, derive(def, c.data), c.by); for (const u of c.raised || []) if (u.f && locked(by(def.fields, u.f), c.data) && c.data[u.f] === u.from) c.data[u.f] = u.to; }
    const box = can.revise && 'need:' + docField(def);
    if (box && a.data?.[box]) {
      for (const d of docsOf(def, c.data)) { const old = c.data[box]?.[d.name] || [], add = (a.data[box][d.name] || []).filter(x => !old.includes(x)); if (add.length) { attach(db, c, signer, add, d.name); changes.push(d.name); } }
      c.data[box] = structuredClone(a.data[box]);
    }
    if (proxy) task.proxy = proxy;
    const entry = { user: actor.id, ...(proxy ? { proxy } : {}), name: task.name, kind: task.kind, text: a.comment || '', changes, ...(task.ev ? { ev: task.ev, unit: task.unit } : {}), ...(a.files?.length ? { files: [...a.files] } : {}) };
    attach(db, c, signer, a.files);
    const close = () => { task.status = 'done'; task.doneAt = at; };
    if (a.type === 'revise') {
      const miss = check(def, c.data, 'submit'); if (miss.length) fail(miss.join('；'));
      close(); c.status = 'running'; delete c.pulled; log(db, c, { type: 'resubmit', ...entry }); checkHosts(db, c); enter(db, c, 0, a.next);
    } else if (a.type === 'approve') {
      if (can.edit) { const miss = check(def, c.data, task.stage); if (miss.length) fail(miss.join('；')); }
      const off = mismatch(db, c, stage, task, actor);
      if (off) {
        const pick = stage.offUnit === 'send' ? 'send' : a.decide, unitName = by(db.units, off.unit)?.name || '';
        if (pick === 'keep') { task.keep = true; entry.keep = off.unit; }
        else if (pick === 'send') {
          task.pass = a.sendTo && off.to.includes(a.sendTo) ? a.sendTo : off.to[0] || fail(`找不到「${unitName}」可以核決的主管，請到「單位與人員」確認`);
          entry.pass = task.pass;
        } else throw Object.assign(new Error(`層級足夠，但不是「${unitName}」的主管，請選擇要自行核決或改送`), { off });
      }
      if (a.again === 'keep' && mayReuse(db, task)) c.reuse = [];
      const ask = task.pass ? [] : pending(db, c, task, actor), old = c.reuse ? ask.filter(u => answered(c, u)) : [], send = ask.filter(u => !old.includes(u)); let mine;
      if (old.length) { ((c.sent ||= {})[stage.id] ||= []).push(...old); c.reuse.push(...old); }
      if (send.length) {
        ((c.sent ||= {})[stage.id] ||= []).push(...send);
        log(db, c, { type: 'counter', units: send, ...entry }); mine = c.log.at(-1); spawn(db, c, stage, task, actor, send);
      } else { close(); log(db, c, { type: 'approve', ...entry }); mine = c.log.at(-1); finish(db, c, task, actor, a.next); }
      if (c.reuse?.length) mine.reuse = [...new Set(c.reuse)]; delete c.reuse;
    } else if (a.type === 'assign') {
      const to = by(db.users, a.to);
      if (!to || to.unit !== actor.unit || to.id === actor.id) fail('請選擇同單位的承辦人');
      close(); log(db, c, { type: 'assign', to: to.id, ...entry });
      addTask(db, c, stage, task.kind === 'window' ? 'handler' : 'counter', to, { unit: task.unit, parent: task.parent, ev: task.ev, need: task.need });
    } else if (a.type === 'add') {
      const to = by(db.users, a.to); if (!to || to.id === actor.id) fail('請選擇加簽對象');
      task.status = 'waiting'; log(db, c, { type: 'add', to: to.id, ...entry }); addTask(db, c, stage, 'added', to, { parent: task.id });
    } else if (a.type === 'counter') {
      if (!a.units || !a.units.length) fail('請至少選擇一個會簽單位');
      log(db, c, { type: 'counter', units: a.units, ...entry }); spawn(db, c, stage, task, actor, a.units);
    } else if (a.type === 'back') {
      if (!(a.comment || '').trim()) fail('退回時必須填寫原因');
      if (isCo(task)) {
        log(db, c, { type: 'back', to: initiator(c, task), ...entry });
        task.status = 'returned'; task.doneAt = at;
        settle(db, c, task, actor, stage);
        return { db, id: c.id };
      }
      const old = a.to && a.to !== 'applicant' && targets(c, task).find(t => t.id === a.to);
      if (a.to && a.to !== 'applicant' && !old) fail('退回對象無效');
      log(db, c, { type: 'back', to: old ? old.user : c.by, ...entry });
      cancelOpen(c); task.status = 'returned'; task.doneAt = at; c.queue = []; c.run++;
      const hit = (t, i) => !old || i >= c.tasks.indexOf(old); task.undid = c.tasks.filter((t, i) => t !== task && !t.redo && hit(t, i)).map(t => t.id); task.sentWas = structuredClone(c.sent || {});
      delete c.pulled; c.tasks.forEach((t, i) => { if (!old || i >= c.tasks.indexOf(old)) t.redo = true; });
      if (old) { c.i = def.flow.findIndex(s => s.id === old.stage); addTask(db, c, def.flow[c.i], old.kind, by(db.users, old.user), again(old)); }
      else { c.status = 'returned'; c.sent = {}; addTask(db, c, null, 'revise', by(db.users, c.by)); }
    }
    return { db, id: c.id };
  }

  /* 複製成新公文：只限原填單人。附件要重新選，機密程度回到預設 */
  function copy(db, caseId, userId) {
    const c = by(db.cases, caseId); if (!c || c.by !== userId) fail('只有原填單人可以複製這份公文');
    const def = published(by(db.forms, c.form)) || fail('這張表單還沒有發布'), data = {};
    for (const f of def.fields) if (editable(f, 'submit') && f.type !== 'file' && !isSecret(f) && f.id in c.data) data[f.id] = structuredClone(c.data[f.id]);
    return data;
  }
  /* 撤案：只有公文回到申請人手上（被退回、自行撤回或系統還原）才能撤。公文、編號和歷程都留著，先前簽過的人會收到通知 */
  const canWithdraw = (c, userId) => c.by === userId && c.status === 'returned';
  function withdraw(db0, caseId, userId, reason) {
    const db = structuredClone(db0), c = by(db.cases, caseId);
    if (!canWithdraw(c, userId)) fail('公文回到申請人手上時才能撤案，請先撤回修改，或請目前的簽核人退回');
    const at = db.now || Date.now(), told = [...new Set(c.tasks.filter(t => ['done', 'returned'].includes(t.status)).flatMap(t => [t.user, t.proxy]))].filter(u => u && u !== userId);
    told.forEach(u => db.notes.push({ user: u, case: c.id, at, text: '申請人已撤案' }));
    cancelOpen(c); c.queue = []; c.status = 'withdrawn'; delete c.undo; log(db, c, { type: 'withdraw', user: userId, text: String(reason || '').trim() });
    return { db, id: c.id };
  }

  /* 試算：假設每一關都同意，列出會經過哪些關卡與簽核人 */
  function forecast(db, formId, userId, data, vdef) {
    const base = structuredClone(db);
    if (!by(base.forms, formId)) base.forms.push({ id: formId, code: '編號', name: '', versions: [] });
    const src = vdef || published(by(base.forms, formId));
    const loose = structuredClone(src); loose.fields.forEach(f => { f.required = false; }); loose.easy = true;
    let r = submit(base, formId, userId, data, loose);
    for (let k = 0; k < 200; k++) {
      const c = by(r.db.cases, r.id), t = c.tasks.find(x => x.status === 'open');
      if (!t) return c;
      r = act(r.db, r.id, t.id, t.user, { type: 'approve', decide: 'send' });
    }
    return fail('流程超過 200 關，請檢查設定');
  }

  /* 進行中的案件：假設接下來都同意，還會經過哪些人 */
  function ahead(db0, caseId) {
    let r = { db: structuredClone(db0), id: caseId };
    const c0 = by(r.db.cases, caseId), n = c0.tasks.length;
    defOf(r.db, c0).fields.forEach(f => { f.required = false; }); defOf(r.db, c0).easy = true;
    for (let k = 0; k < 200; k++) {
      const c = by(r.db.cases, caseId), t = c.tasks.find(x => x.status === 'open');
      if (!t) return c.tasks.slice(n);
      r = act(r.db, caseId, t.id, t.user, { type: t.kind === 'revise' ? 'revise' : 'approve', decide: 'send' });
    }
    return fail('流程超過 200 關，請檢查設定');
  }

  function lint(db, d) {
    const out = [], ids = new Set(d.fields.map(f => f.id)), stages = new Set(d.flow.map(s => s.id));
    const ref = (c, where) => { if (c && c.field && !ids.has(c.field)) out.push(`${where}用到已刪除的欄位`); };
    if (!d.fields.some(isInput)) out.push('至少需要一個欄位');
    if (!d.flow.some(s => s.type !== 'auto')) out.push('至少需要一個人工簽核關卡');
    d.fields.forEach((f, i) => {
      const n = `欄位「${f.label || '未命名'}」`;
      if (!(f.label || '').trim()) out.push(`第 ${i + 1} 個欄位沒有名稱`);
      if (['select', 'checks'].includes(f.type) && !(f.options || []).length) out.push(n + '沒有選項');
      if (f.type === 'table' && !(f.columns || []).length) out.push(n + '沒有設定明細欄');
      ref(f.showIf, n + '的顯示條件'); ref(f.showIf?.and, n + '的顯示條件');
      if (f.derive?.field) { const k = d.fields.findIndex(x => x.id === f.derive.field); if (k < 0) out.push(n + '的自動帶入用到已刪除的欄位'); else if (k >= i) out.push(n + '的自動帶入來源必須排在它前面'); }
      if ((f.alsoAt || []).some(x => !stages.has(x))) out.push(n + '的可修改關卡已刪除');
      if (f.showIf && ids.has(f.showIf.field) && d.fields.findIndex(x => x.id === f.showIf.field) >= i) out.push(n + '的顯示條件必須使用排在它前面的欄位');
      if (place(f) !== 'submit' && !stages.has(f.fillAt)) out.push(n + '的填寫關卡已刪除');
    });
    if (d.scenes) {
      const src = by(d.fields, d.scenes.field), names = new Set(d.fields.filter(isInput).map(f => f.label));
      if (d.scenes.field && src?.type !== 'select') out.push('切換情境的欄位已刪除，或不是「選一項」');
      else for (const [k, x] of Object.entries(d.scenes.items || {})) if (d.scenes.field ? (src.options || []).includes(k) : k === '*') for (const [id, v] of Object.entries(x.preset || {})) if (typeof v === 'string' && by(d.fields, id)) for (const m of v.matchAll(/\{([^{}]+)\}/g)) if (!names.has(m[1]) && !['申請人', '申請單位'].includes(m[1])) out.push(`${k === '*' ? '預設內容' : `情境「${k}」`}的${by(d.fields, id).label}用到不存在的欄位「${m[1]}」`);
    }
    d.flow.forEach(s => {
      const n = `關卡「${s.name || '未命名'}」`;
      ref(s.when, n + '的啟用條件'); (s.rules || []).forEach(r => ref(r, n + '的核決規則'));
      for (const p of ['coField', 'userField']) if (s[p] && !ids.has(s[p])) out.push(n + '用到已刪除的欄位');
      if (s.from === 'field' && !ids.has(s.field)) out.push(n + (s.type === 'person' ? '沒有指定依哪一項資料決定簽核人' : '沒有指定單位來源欄位'));
      if (s.type === 'unit' && s.from !== 'field' && !by(db.units, s.unit)) out.push(n + '沒有指定單位');
      if (s.type === 'counter' && s.from !== 'field' && !(s.units || []).length) out.push(n + '沒有指定會簽單位');
      for (const [u, lv] of Object.entries(s.coUnits || {})) {
        const x = by(db.units, u), top = Number(lv) || 0; if (!x) { out.push(n + '的個別會簽設定用到已移除的單位'); continue; }
        if (top && !db.users.some(m => m.unit === u && m.level >= top) && !superior(db, u, top - 1)) out.push(`${n}要「${x.name}」簽到${db.levels[top - 1]}，但組織中找不到這一級的主管`);
      }
      if (s.type === 'chain' && [s.level, ...(s.rules || []).map(r => r.level)].some(v => lvl(v) < 2)) out.push(n + '由主管逐級簽核，不能設為不管制');
      if (s.type === 'person' && s.from !== 'field' && !by(db.users, s.user)) out.push(n + '沒有指定簽核人');
      if (s.type === 'person' && s.from === 'field' && ids.has(s.field) && by(d.fields, s.field).type !== 'users') { const lack = (by(d.fields, s.field).options || []).filter(o => !signer(db, s, { [s.field]: o })); if (lack.length) out.push(`${n}的「${lack.join('」「')}」沒有指定簽核人，或單位沒有主管`); }
    });
    return out;
  }

  /* 表單範本與流程範本各自獨立。流程只認得自己列出的「所需資料」，由組合設定決定對應到表單的哪個欄位。 */
  const each = (s, fn) => { if (s.when?.field) fn(s.when, 'field'); (s.rules || []).forEach(r => r.field && fn(r, 'field')); if (s.from === 'field' && s.field) fn(s, 'field'); for (const p of ['coField', 'userField']) if (s[p]) fn(s, p); };
  const OPTIONAL = ['coField', 'userField'];
  function split(db, def, name, key) {
    const used = new Set(), d = structuredClone(def), fill = {}, also = {}, map = {};
    d.flow.forEach(s => each(s, (o, p) => { used.add(o[p]); map['x' + o[p]] = o[p]; o[p] = 'x' + o[p]; }));
    const slots = d.fields.filter(f => used.has(f.id)).map(f => ({ id: 'x' + f.id, label: f.label, type: f.type, ...(f.options ? { options: [...f.options] } : {}) }));
    d.fields.forEach(f => { if (f.fillAt) fill[f.id] = f.fillAt; if (f.alsoAt?.length) also[f.id] = f.alsoAt; delete f.fillAt; delete f.alsoAt; });
    db.formTpls.push({ id: 'tf' + key, name, fields: d.fields, ...(d.scenes ? { scenes: d.scenes } : {}) }); db.flowTpls.push({ id: 'tw' + key, name: name + '流程', slots, flow: d.flow });
    return { formTpl: 'tf' + key, flowTpl: 'tw' + key, map, fill, also };
  }
  /* 業管單位：流程只標示哪幾關是業管關卡（biz），由哪個單位審核記在各張公文（doc.biz.units），所以共用流程的表單互不影響。
     通用公文（分類為一般公文）預設隱藏「由申請人選業管單位」；固定要審核的業管關卡不能隱藏 */
  const GENERAL = '一般公文', isBiz = s => s.type === 'unit' && !!s.biz;
  const bizOf = (db, doc) => (by(db.flowTpls, doc.flowTpl)?.flow || []).filter(isBiz);
  const canHide = (db, doc) => { const l = bizOf(db, doc); return l.length > 0 && l.every(s => s.from === 'field'); };
  const bizHidden = (db, doc) => canHide(db, doc) && (doc.biz?.off ?? doc.cat === GENERAL);
  const canBiz = (db, userId) => hasRole(db, userId, 'sys') || hasRole(db, userId, 'form');
  /* 關卡名稱含原單位時跟著改，例如「總務處審核」改成「人事室審核」 */
  function bizName(db, s, to) {
    if (s.from === 'field') return s.name;
    for (const id of lineage(db, s.unit)) { const n = by(db.units, id)?.name; if (n && s.name.startsWith(n)) return by(db.units, id === s.unit ? to : office(db, to)).name + s.name.slice(n.length); }
    return s.name;
  }
  /* 核到哪一級也可以依公文設定；流程已依條件決定層級的關卡不適用 */
  const bizLevel = s => !(s.rules || []).length;
  function applyBiz(db, doc, fields, flow) {
    const off = bizHidden(db, doc), gone = new Set(), cut = new Set();
    for (const s of flow.filter(isBiz)) {
      const u = by(db.units, doc.biz?.units?.[s.id])?.id, lv = Number(doc.biz?.levels?.[s.id]); if (!off && lv && bizLevel(s)) s.level = lv; if (!off && !u) continue;
      if (s.from === 'field') { gone.add(doc.map?.[s.field]); if (s.when?.field === s.field) delete s.when; }
      if (off) { cut.add(s.id); continue; }
      s.name = bizName(db, s, u); Object.assign(s, { from: 'fixed', unit: u }); delete s.field;
    }
    fields = fields.filter(f => !gone.has(f.id) && !cut.has(f.fillAt));
    fields.forEach(f => { if (f.alsoAt) { f.alsoAt = f.alsoAt.filter(x => !cut.has(x)); if (!f.alsoAt.length) delete f.alsoAt; } });
    return { fields, flow: flow.filter(s => !cut.has(s.id)) };
  }
  /* 調整業管單位並直接發布；只影響之後送出的公文。change：{ stage, unit } 或 { off } */
  function setBiz(db0, docId, userId, change) {
    const db = structuredClone(db0), doc = by(db.forms, docId) || fail('找不到這張表單');
    if (!canBiz(db, userId)) fail('只有系統維護單位和公文表單維護單位可以調整業管單位');
    if (state(db, doc) !== 'live') fail(`「${doc.name}」停用中，或有其他尚未發布的修改，請先由公文表單維護單位處理`);
    const b = structuredClone(doc.biz || {}), name = id => by(db.units, id)?.name || '由申請人選擇'; let text;
    if ('off' in change) {
      if (!canHide(db, doc)) fail('這張表單的業管審核是固定關卡，不能隱藏');
      b.off = !!change.off; text = change.off ? '隱藏業管功能' : '顯示業管功能';
    } else if ('level' in change) {
      const s = by(bizOf(db, doc), change.stage) || fail('找不到這個業管關卡'), to = Number(change.level), was = Number(b.levels?.[s.id] || s.level), u = b.units?.[s.id] || (s.from === 'field' ? '' : s.unit);
      if (!bizLevel(s)) fail('這一關依條件決定核到哪一級，請到「設計流程」調整'); if (!(to >= 2 && to < db.levels.length)) fail('請選擇核到哪一級');
      if (u && !superior(db, u, to - 1)) fail(`「${name(u)}」找不到${db.levels[to - 1]}，不能完成這一關的審核`);
      b.levels = { ...b.levels }; if (to !== Number(s.level)) b.levels[s.id] = to; else delete b.levels[s.id];
      text = `${s.name}：核到${db.levels[was - 1] || '不限'} 改為 ${db.levels[to - 1]}`;
    } else {
      const s = by(bizOf(db, doc), change.stage) || fail('找不到這個業管關卡'), was = b.units?.[s.id] || (s.from === 'field' ? '' : s.unit), to = change.unit || '';
      if (to ? !by(db.units, to) : s.from !== 'field') fail('請選擇業管單位');
      if (to) { windowOf(db, to); const need = Math.max(...[bizLevel(s) && b.levels?.[s.id] || s.level, ...(s.rules || []).map(r => r.level)].map(Number)); if (need && !superior(db, to, need - 1)) fail(`「${name(to)}」找不到${db.levels[need - 1]}，不能完成這一關的審核`); }
      b.units = { ...b.units }; if (to && !(s.from !== 'field' && to === s.unit)) b.units[s.id] = to; else delete b.units[s.id];
      text = `${s.name}：${name(was)} 改為 ${name(to)}`;
    }
    doc.biz = b; audit(db, userId, 'biz', { form: docId, text });
    return publish(db, docId);
  }
  function compile(db, doc) {
    const ft = by(db.formTpls, doc.formTpl), wt = by(db.flowTpls, doc.flowTpl), errs = [];
    if (!ft || !wt) return { def: null, errs: [!ft && '請選擇表單', !wt && '請選擇流程'].filter(Boolean) };
    let fields = structuredClone(ft.fields), flow = structuredClone(wt.flow);
    fields.forEach(f => { if (!isInput(f)) return; if (doc.fill?.[f.id]) f.fillAt = doc.fill[f.id]; if (doc.also?.[f.id]?.length) f.alsoAt = doc.also[f.id]; });
    ({ fields, flow } = applyBiz(db, doc, fields, flow));
    const missing = new Set();
    flow.forEach(s => each(s, (o, p) => {
      const slot = by(wt.slots, o[p]), f = by(fields, doc.map?.[o[p]]);
      if (!slot) { missing.add(`關卡「${s.name}」用到流程中已刪除的資料`); o[p] = ''; return; }
      if (!f) { if (!OPTIONAL.includes(p) || doc.map?.[slot.id]) missing.add(`流程需要的「${slot.label}」還沒有對應到表單欄位`); o[p] = ''; return; }
      if (f.type !== slot.type) missing.add(`「${slot.label}」與表單欄位「${f.label}」的類型不同`);
      if (['select', 'checks'].includes(f.type) && p === 'field' && o !== s && ['eq', 'ne'].includes(o.op) && !(f.options || []).includes(o.value)) missing.add(`關卡「${s.name}」的條件值「${o.value || '空白'}」不在表單欄位「${f.label}」的選項中`);
      o[p] = f.id;
    }));
    flow.forEach(s => { const o = doc.co?.[s.id]; if (!o) return; if (o.open != null) { s.allowCounter = o.open; if (o.open && s.coTo == null) s.coTo = 'match'; } if (o.to != null) s.coTo = o.to; if (Object.keys(o.units || {}).length) s.coUnits = { ...o.units }; });
    const def = { fields, flow, ...(ft.scenes?.field || ft.scenes?.items?.['*'] ? { scenes: structuredClone(ft.scenes) } : {}), ...(ft.letter ? { letter: structuredClone(ft.letter) } : {}) };
    return { def, errs: [...missing, ...(missing.size ? [] : lint(db, def))] };
  }
  /* 組合時先依類型與名稱自動對應，其餘由權責單位指定 */
  function autoMap(db, doc) {
    const ft = by(db.formTpls, doc.formTpl), wt = by(db.flowTpls, doc.flowTpl), map = {};
    if (ft && wt) for (const s of wt.slots) {
      const keep = by(ft.fields, doc.map?.[s.id]), f = keep?.type === s.type ? keep : ft.fields.find(f => f.type === s.type && f.label === s.label);
      if (f) map[s.id] = f.id;
    }
    doc.map = map;
    for (const o of [doc.biz?.units, doc.biz?.levels]) for (const k of Object.keys(o || {})) if (!by(wt?.flow || [], k)) delete o[k];
    for (const k of Object.keys(doc.co || {})) if (!by(wt?.flow || [], k)) delete doc.co[k];
    for (const k of Object.keys(doc.fill || {})) if (!by(ft?.fields || [], k) || !by(wt?.flow || [], doc.fill[k])) delete doc.fill[k];
    for (const k of Object.keys(doc.also || {})) { doc.also[k] = by(ft?.fields || [], k) ? doc.also[k].filter(x => by(wt?.flow || [], x)) : []; if (!doc.also[k].length) delete doc.also[k]; }
  }
  const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined && (v[k] !== '' || k === 'coTo') && (v[k] !== false || ['allowCounter', 'recheck'].includes(k))).map(k => [k, canon(v[k])])) : v;
  const same = (a, b) => JSON.stringify(canon({ fields: a.fields, flow: a.flow, scenes: a.scenes, letter: a.letter })) === JSON.stringify(canon({ fields: b.fields, flow: b.flow, scenes: b.scenes, letter: b.letter }));
  function state(db, doc) {
    const v = published(doc); if (!v) return 'new'; if (doc.off) return 'off';
    const { def } = compile(db, doc); return def && same(def, v) ? 'live' : 'stale';
  }
  function publish(db0, docId) {
    const db = structuredClone(db0), doc = by(db.forms, docId), { def, errs } = compile(db, doc);
    if (!(doc.name || '').trim() || !(doc.code || '').trim()) errs.push('公文名稱與代碼必填');
    if (db.forms.some(f => f !== doc && f.code === doc.code)) errs.push(`代碼 ${doc.code} 已被其他公文使用`);
    if (errs.length) fail(errs.join('；'));
    doc.versions.push({ id: (doc.versions.at(-1)?.id || 0) + 1, at: db.now || Date.now(), ...def }); doc.off = false;
    return db;
  }

  /* 欄位組：可重複使用的欄位。放進表單後記得來源，欄位組修改後可一次套用到所有使用的表單 */
  const linked = (db, g) => db.formTpls.filter(t => !t.group && t.fields.some(f => f.src?.startsWith(g.id + '/')));
  function useGroup(t, g, mk) {
    const ids = {}, l = g.fields.map(f => { const o = structuredClone(f); ids[f.id] = o.id = mk(); o.src = g.id + '/' + f.id; delete o.off; return o; });
    l.forEach(o => rewire(o, ids)); t.fields.push(...l); return l;
  }
  const rewire = (o, ids) => { for (const c of [o.derive, o.showIf, o.showIf?.and]) if (c?.field && ids[c.field]) c.field = ids[c.field]; };
  /* 改名時，範例文字裡的 {欄位名稱} 一起改 */
  function relabel(t, a, b) { for (const x of Object.values(t.scenes?.items || {})) for (const k of Object.keys(x.preset || {})) if (typeof x.preset[k] === 'string') x.preset[k] = x.preset[k].replaceAll(`{${a}}`, `{${b}}`); }
  function syncGroup(db, g, mk) {
    const l = linked(db, g);
    for (const t of l) {
      let last = -1;
      for (const f of g.fields) {
        const i = t.fields.findIndex(x => x.src === g.id + '/' + f.id);
        if (i >= 0) { const o = t.fields[i], opts = t.scenes?.field === o.id && o.options; if (o.label !== f.label) relabel(t, o.label, f.label); for (const k of ['label', 'type', 'options', 'columns', 'hint', 'text', 'required', 'wide', 'more']) if (f[k] === undefined) delete o[k]; else o[k] = structuredClone(f[k]); if (opts) o.options = opts; last = i; }
        else { const o = structuredClone(f); o.id = mk(); o.src = g.id + '/' + f.id; delete o.off; t.fields.splice(++last || t.fields.length, 0, o); rewire(o, Object.fromEntries(t.fields.filter(x => x.src?.startsWith(g.id + '/')).map(x => [x.src.split('/')[1], x.id]))); }
      }
    }
    return l.length;
  }

  /* 紙本欄位清單轉欄位，例：「事由*：多行」「類別：單選(甲/乙)」 */
  const WORDS = { 文字: 'text', 多行: 'textarea', 數字: 'number', 金額: 'number', 日期: 'date', 單選: 'select', 複選: 'checks', 單位: 'unit', 多單位: 'units', 明細: 'table', 附件: 'file', 標題: 'heading' };
  function parseFields(text, mk) {
    return text.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(line => {
      const m = line.match(/^(.+?)(?:[：:]\s*(文字|多行|數字|金額|日期|單選|複選|單位|多單位|明細|附件|標題)\s*(?:[（(](.*)[）)])?)?$/);
      let label = m[1].trim(), required = false;
      if (/[*＊]$/.test(label)) { required = true; label = label.slice(0, -1).trim(); }
      const guess = /日期|期間|時間$/.test(label) ? 'date' : /金額|數量|人數|預算/.test(label) ? 'number' : /說明|事由|原因|備註|意見/.test(label) ? 'textarea' : /附件/.test(label) ? 'file' : 'text';
      const f = { id: mk(), label, type: m[2] ? WORDS[m[2]] : guess, required }, list = (m[3] || '').split(/[\/、,，]/).map(s => s.trim()).filter(Boolean);
      if (['select', 'checks'].includes(f.type)) f.options = list;
      if (f.type === 'table') f.columns = list;
      if (['textarea', 'table', 'heading'].includes(f.type)) f.wide = true;
      return f;
    });
  }

  root.Engine = { ctx, NUM, number, serial, usage, tips, kindOf, sceneOf, docsOf, docField, presetIds, compose, sample, preset, eq, linked, useGroup, syncGroup, relabel, OPS, by, test, visible, place, problems, ahead, isInput, editable, locked, derive, fixed, fix, answered, recount, bizLevel, sysValue, pending, canView, check, submit, act, copy, isSecret, withdraw, pull, canPull, canWithdraw, nexts, urgent, targets, initiator, lastRun, staffSays, opens, proxiesOf, coTo, iso, depOn, addDep, endDep, covers, taskOf, due, remind, filesOf, isCo, allowed, forecast, lint, split, compile, GENERAL, bizOf, bizHidden, canHide, canBiz, setBiz, ROLES, hasRole, consentOf, signConsent, setRole, setWindow, restorePoints, restore, autoMap, state, publish, parseFields, defOf, published, isEmpty };
})(typeof window === 'undefined' ? globalThis : window);
