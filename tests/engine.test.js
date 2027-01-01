/* 不需要 Node：用本機伺服器開 tests/ 就會執行。只測引擎與示範資料，不讀寫原型的 localStorage。 */
(function () {
  const E = Engine, by = E.by, results = [];
  const test = (name, fn) => { try { fn(); results.push({ name, ok: true }); } catch (e) { results.push({ name, ok: false, error: e.message }); } };
  const assert = (v, m) => { if (!v) throw new Error(m); };
  /* 與 app.js 第一次開啟時相同的示範資料 */
  const demo = () => [demoCo, demoBuy, demoItem, demoSplit, demoLevel, demoLetter, demoOwn, demoGen, demoSecret, demoBiz, demoRoles].reduce((d, f) => f(d), makeSeed());

  /* 依欄位型別補滿必填欄位，直到引擎不再回報缺漏 */
  function fill(db, def, scene) {
    const field = def.scenes?.field, data = {};
    if (field && scene) data[field] = scene;
    const value = f => {
      if (f.type === 'number') return Math.min(f.max ?? 1e9, Math.max(1, (f.over ?? 0) + 1));
      if (f.type === 'date') return '2027-01-15';
      if (f.type === 'select') return f.options[0];
      if (f.type === 'checks') return [f.options[0]];
      if (f.type === 'unit') return 'reg';
      if (f.type === 'units') return ['acc'];
      if (f.type === 'users') return ['u2'];
      if (f.type === 'table') return [f.columns.map(() => '1')];
      if (f.type === 'file') return ['測試.pdf'];
      return '測試';
    };
    for (let i = 0; i < 20; i++) {
      E.derive(def, data); E.preset(db, def, data);
      const miss = E.problems(def, data, 'submit'); if (!miss.length) return data;
      for (const { id } of miss) {
        const f = by(def.fields, id);
        if (f.type === 'file') { data['need:' + id] = Object.fromEntries(E.docsOf(def, data).map(d => [d.name, ['測試.pdf']])); if (f.required) data[id] = ['測試.pdf']; }
        else if (typeof data[id] === 'string' && data[id].includes('○○○')) { data[id] = data[id].replaceAll('○○○', '測試'); data._p[id].mine = true; /* 標記為填寫人改過，範例文字才不會蓋回去 */ }
        else data[id] = value(f);
      }
    }
    throw new Error('無法補滿必填欄位：' + E.check(def, data, 'submit').join('；'));
  }
  const open = (r) => by(r.db.cases, r.id).tasks.find(t => t.status === 'open');
  /* 每一關都同意，走到結案 */
  function approveAll(r) {
    for (let i = 0; i < 60; i++) {
      const c = by(r.db.cases, r.id), t = open(r); if (c.status === 'done') return c;
      assert(t, `狀態為 ${c.status}，但沒有人可以處理`);
      const def = E.defOf(r.db, c), data = {};
      for (const p of E.problems(def, c.data, t.stage)) { const f = by(def.fields, p.id); data[p.id] = f.type === 'select' ? f.options[0] : f.type === 'number' ? 1 : f.type === 'date' ? '2027-01-15' : '測試'; }
      r = E.act(r.db, r.id, t.id, t.user, { type: 'approve', decide: 'keep', data });
    }
    throw new Error('超過 60 步仍未結案');
  }

  let db; test('建立示範資料', () => { db = demo(); });
  if (db) {
    for (const f of db.forms) {
      const def = E.published(f);
      test(`${f.name}：流程設定沒有錯誤`, () => { assert(def, '沒有發布'); const e = E.lint(db, def); assert(!e.length, e.join('；')); });
      if (!def) continue;
      for (const s of def.scenes?.field ? Object.keys(def.scenes.items) : ['']) test(`${f.name}${s ? '（' + s + '）' : ''}：送出後可簽到結案`, () => {
        const c = approveAll(E.submit(db, f.id, 'u1', fill(db, def, s))); assert(c.no, '沒有公文編號');
      });
    }
    const start = () => { const f = by(db.forms, 'fmemo'), def = E.published(f); return E.submit(db, f.id, 'u1', fill(db, def, '')); };
    test('缺必填欄位時不能送出', () => { let e; try { E.submit(db, 'fmemo', 'u1', {}); } catch (x) { e = x; } assert(e, '竟然送出了'); });
    test('不是輪到的人不能簽', () => { const r = start(), t = open(r); let e; try { E.act(r.db, r.id, t.id, 'u5', { type: 'approve' }); } catch (x) { e = x; } assert(e, '竟然可以簽'); });
    test('退回必須寫原因，退回後可重新送出並結案', () => {
      let r = start(), t = open(r), e; try { E.act(r.db, r.id, t.id, t.user, { type: 'back' }); } catch (x) { e = x; } assert(e, '沒寫原因也能退回');
      r = E.act(r.db, r.id, t.id, t.user, { type: 'back', comment: '請補充' }); assert(by(r.db.cases, r.id).status === 'returned', '沒有退回');
      const no = by(r.db.cases, r.id).no; t = open(r); assert(t.user === 'u1', '沒有回到申請人');
      const c = approveAll(E.act(r.db, r.id, t.id, 'u1', { type: 'revise' })); assert(c.no === no, '重送後編號改變');
    });
    test('會簽：單位經辦不能退回，也不能再會簽', () => {
      const def = E.published(by(db.forms, 'f48')); let r = E.submit(db, 'f48', 'u1', { ...fill(db, def, Object.keys(def.scenes.items)[0]), a5: ['acc'] });
      for (const u of ['u2', 'u3']) { const t = open(r); assert(t.user === u, `應輪到 ${u}，實際是 ${t.user}`); r = E.act(r.db, r.id, t.id, u, { type: 'approve' }); }
      const t = open(r), can = E.allowed(r.db, by(r.db.cases, r.id), t); assert(t.user === 'u8', `應輪到主計室窗口，實際是 ${t.user}`); assert(!can.back && !can.counter, '權限過大');
    });
    for (const f of db.forms) {
      const def = E.published(f), id = def.fields.find(E.isSecret)?.id;
      for (const s of def.scenes?.field ? Object.keys(def.scenes.items) : ['']) test(`${f.name}${s ? '（' + s + '）' : ''}：預設機密，可改為非機密`, () => {
        assert(id, '沒有機密程度欄位');
        const data = fill(db, def, s); assert(data[id] === '機密', `預設是 ${data[id]}`);
        data[id] = '非機密'; data._p[id].mine = true; E.preset(db, def, data); assert(data[id] === '非機密', '改過的值被蓋掉');
        const r = E.submit(db, f.id, 'u1', data); assert(by(r.db.cases, r.id).data[id] === '非機密', '送出後不是非機密');
        delete data[id]; const r2 = E.submit(db, f.id, 'u1', data); assert(by(r2.db.cases, r2.id).data[id] === '機密', '空白送出時沒有套用機密');
      });
    }
    /* 走到結案，回傳依序簽核的人 */
    const signers = (id, scene, patch = {}) => { const def = E.published(by(db.forms, id)), d = { ...fill(db, def, scene), ...patch }, c = approveAll(E.submit(db, id, 'u1', d)); return c.log.filter(l => l.type === 'approve').map(l => l.user); };
    for (const [scene, top] of [['增設專用外線或國際電話', 'u14'], ['增設國內或內線電話', 'u7'], ['增設副機', 'u7'], ['遷移副機', 'u7'], ['撤銷副機', 'u7'], ['手機', 'u14']])
      test(`電話申請單（${scene}）：由${by(db.users, top).name}核決`, () => { const s = signers('ftel', scene); assert(s.at(-1) === top, `最後由 ${by(db.users, s.at(-1)).name} 核決`); assert(top === 'u14' || !s.includes('u14'), '不該送到校長'); });
    for (const [pick, top] of [['校長', 'u14'], ['總務長', 'u7']]) test(`電話申請單（其他）：可選${pick}核決`, () => { const s = signers('ftel', '其他', { k20: pick }); assert(s.at(-1) === top, `最後由 ${by(db.users, s.at(-1)).name} 核決`); });
    test('記者入校申請單：主管、秘書室、總務長依序簽核', () => { const s = signers('fpress', ''), i = ['u3', 'u13', 'u7'].map(u => s.indexOf(u)); assert(i.every((x, n) => x >= 0 && (!n || x > i[n - 1])) && s.at(-1) === 'u7' && !s.includes('u14'), s.map(u => by(db.users, u).name).join('→')); });
    test('舊資料升級：只補新公文，不重複', () => { const old = structuredClone(db); old.forms = old.forms.filter(f => !['ftel', 'fpress', 'fcar'].includes(f.id)); const n = demoGen(old, ['ftel', 'fpress']); assert(n.forms.length === old.forms.length + 2 && !by(n.forms, 'fcar'), '補的公文不對'); assert(demoGen(n, ['ftel', 'fpress']).forms.length === n.forms.length, '重複新增'); });
    test('換了申請類別後，不沿用先前自動帶入的核決者', () => {
      const def = E.published(by(db.forms, 'ftel')), d = { e1: '增設副機' }, run = () => E.preset(db, def, E.derive(def, d));
      run(); assert(d.k20 === '總務長', '沒有自動帶入'); d.e1 = '公務群組簡碼'; run(); assert(E.isEmpty(d.k20), `沿用了 ${d.k20}`);
      d.k20 = '校長'; run(); assert(d.k20 === '校長', '自己選的被清掉'); d.e1 = '手機'; run(); assert(d.k20 === '校長', '手機應由校長核決');
    });
    test('通用公文隱藏業管功能，可以再打開', () => { const f = by(db.forms, 'fsign'), d = E.published(f); assert(E.bizHidden(db, f) && !by(d.fields, 'a7') && !d.flow.some(s => s.biz), '簽呈還看得到業管'); const x = E.setBiz(db, 'fsign', 'u18', { off: false }), d2 = E.published(by(x.forms, 'fsign')); assert(by(d2.fields, 'a7') && d2.flow.some(s => s.biz), '打不開'); const r = E.submit(x, 'fsign', 'u1', { ...fill(x, d2, ''), a7: 'hr' }); assert(approveAll(r).tasks.some(t => t.unit === 'hr'), '沒有送業管單位'); const y = E.setBiz(x, 'fsign', 'u18', { stage: 'c4', unit: 'hr' }), d3 = E.published(by(y.forms, 'fsign')); assert(!by(d3.fields, 'a7') && by(d3.flow, 'c4').unit === 'hr' && !by(d3.flow, 'c4').when, '固定單位沒有生效'); });
    test('業管單位：維護單位可以改，別人不行', () => { for (const u of db.users) { let ok = true; try { E.setBiz(db, 'fpow', u.id, { stage: 'c4', unit: 'hr' }); } catch { ok = false; } assert(ok === (['it', 'sec', 'secd'].includes(u.unit)), `${u.name} 的權限不對`); } });
    test('業管單位：只改這一張，進行中的公文不受影響', () => { const r = E.submit(db, 'fpow', 'u1', fill(db, E.published(by(db.forms, 'fpow')), '無增設緊急插座')), x = E.setBiz(r.db, 'fpow', 'u20', { stage: 'c4', unit: 'hr' }), s = id => by(E.published(by(x.forms, id)).flow, 'c4'); assert(s('fpow').unit === 'hr' && s('fpow').name === '人事室審核', '沒有改到或名稱不對'); assert(s('fcarp').unit === 'aff' && s('fcarp').name === '總務處審核', '影響到共用流程的其他表單'); assert(approveAll({ db: x, id: r.id }).tasks.every(t => t.unit !== 'hr'), '進行中的公文被改到'); const n = E.submit(x, 'fpow', 'u1', fill(x, E.published(by(x.forms, 'fpow')), '無增設緊急插座')); assert(approveAll(n).tasks.some(t => t.unit === 'hr'), '新公文沒有送新單位'); assert(x.audit.at(-1).user === 'u20' && E.state(x, by(x.forms, 'fpow')) === 'live', '沒有紀錄或沒有發布'); const y = E.setBiz(x, 'fpow', 'u20', { stage: 'c4', unit: 'aff' }); assert(!Object.keys(by(y.forms, 'fpow').biz.units).length && by(E.published(by(y.forms, 'fpow')).flow, 'c4').name === '總務處審核', '改不回來'); });
    test('業管單位：固定關卡不能隱藏，未發布的修改不會被帶出去', () => { const no = (d, c, m) => { let e; try { E.setBiz(d, 'fpow', 'u18', c); } catch (x) { e = x; } assert(e, m); }; no(db, { off: true }, '固定關卡被隱藏'); no(db, { stage: 'c4', unit: '' }, '可以清空'); no(db, { stage: 'c5', unit: 'hr' }, '改到非業管關卡'); const d = structuredClone(db); by(d.formTpls, 'tfpow').fields[0].label = '未發布'; no(d, { stage: 'c4', unit: 'hr' }, '把未發布的修改發布了'); });
    /* 有會簽、秘書室、副校長關卡的簽呈，先走到核准 */
    const doneDb = () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = ['acc']; let r = E.submit(db, 'fsign', 'u1', d); for (let i = 0; i < 60 && by(r.db.cases, r.id).status !== 'done'; i++) { const t = open(r); r = E.act(r.db, r.id, t.id, t.user, { type: 'approve', decide: 'keep' }); } return r; };
    test('還原：核准後可以回到每一關，並重新簽到核准', () => { const r = doneDb(), c0 = by(r.db.cases, r.id), pts = E.restorePoints(r.db, c0); assert(pts.length >= 5 && pts.some(p => p.counter), '可選的關卡不足'); for (const p of pts) { const x = E.restore(r.db, r.id, 'u20', p.id, '測試原因'), c = by(x.db.cases, x.id), t = open(x); assert(c.no === c0.no && c.log.length > c0.log.length, '編號或紀錄不見了'); assert(p.counter ? t.kind === 'counter' && c.sender !== 'u20' : t.user === p.user, `沒有回到「${p.name}」`); let y = x; if (p.id === 'applicant') y = E.act(x.db, x.id, t.id, 'u1', { type: 'revise', data: {} }); const e = approveAll(y), run = E.lastRun(e).log.filter(l => l.type === 'approve' && !l.ev).map(l => l.name + l.user); assert(e.no === c0.no, '編號變了'); assert(new Set(run).size === run.length, `「${p.name}」：最後一次流程有重複簽核`); } });
    test('還原：只有系統維護單位、只限已核准、一定要有原因', () => { const r = doneDb(), no = (d, id, u, p, w, m) => { let e; try { E.restore(d, id, u, p, w); } catch (x) { e = x; } assert(e, m); }; for (const u of r.db.users) if (u.unit !== 'it') no(r.db, r.id, u.id, 'applicant', '原因', `${u.name} 可以還原`); no(r.db, r.id, 'u20', 'applicant', ' ', '沒有原因也可以'); no(r.db, r.id, 'u20', 'zzz', '原因', '關卡無效也可以'); const s = start(); no(s.db, s.id, 'u20', 'applicant', '原因', '下一位還沒開啟，當事人可以自行撤回，卻能還原'); const w = E.withdraw(s.db, s.id, 'u1'); no(w.db, w.id, 'u20', 'applicant', '原因', '撤案後也可以'); });
    const read = r => { const d = structuredClone(r.db); by(d.cases, r.id).tasks.forEach(t => { if (t.status === 'open') t.read = 1; }); return { db: d, id: r.id }; }, go = (r, a) => { const t = open(r); return E.act(r.db, r.id, t.id, t.user, { decide: 'keep', ...a }); }, sig = d => E.lastRun(d).log.filter(l => l.type === 'approve' && !l.ev).map(l => l.name + l.user);
    const sign = () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = []; return E.submit(db, 'fsign', 'u1', d); };
    test('還原：簽核中的每一步，下一位開啟後都可以還原並簽到核准', () => { let r = sign(), n = 0; for (let i = 0; i < 20 && by(r.db.cases, r.id).status === 'running'; i++) { const x = read(r), pts = E.restorePoints(x.db, by(x.db.cases, x.id)); assert(pts.length >= 1, '開啟後沒有可還原的關卡'); for (const p of pts) { const who = open(x).user; let y = E.restore(x.db, x.id, 'u20', p.id, '誤送'); const c = by(y.db.cases, y.id), o = c.tasks.filter(t => t.status === 'open'); assert(o.length === 1 && o[0].user === p.user, `沒有只回到「${p.name}」`); assert(E.canView(y.db, c, who), '原處理人不能查閱'); if (p.id === 'applicant') y = go(y, { type: 'revise', data: {} }); const e = approveAll(y), s = sig(e); assert(new Set(s).size === s.length, '最後一次流程有重複簽核'); n++; } r = go(r, { type: 'approve' }); } assert(n > 5, '檢查的步驟太少'); });
    test('還原：誤退回可以取消，先前的簽核不用重來', () => { for (const mid of [false, true]) { let r = go(go(sign(), { type: 'approve' }), { type: 'approve' }); const t = open(r), before = sig(by(r.db.cases, r.id)), to = mid ? E.targets(by(r.db.cases, r.id), t).at(-1).id : 'applicant'; r = read(go(r, { type: 'back', to, comment: '誤退' })); const c = by(r.db.cases, r.id), p = E.restorePoints(r.db, c).find(x => x.unback); assert(p && p.user === t.user, '沒有取消退回的選項'); const y = E.restore(r.db, r.id, 'u20', p.id, '誤退'), c2 = by(y.db.cases, y.id); assert(c2.status === 'running' && open(y).user === t.user && open(y).stage === t.stage, '沒有回到退回的人'); assert(sig(c2).join() === before.join(), '先前的簽核不見了'); assert(E.targets(c2, open(y)).length === before.length, '先前簽過的關卡沒有恢復'); const e = approveAll(y), s = sig(e); assert(new Set(s).size === s.length, '重複簽核'); } });
    test('還原：誤送會簽可以取回', () => { let r = sign(); while (open(r).user !== 'u12') r = go(r, { type: 'approve' }); r = read(go(r, { type: 'counter', units: ['acc'] })); const c = by(r.db.cases, r.id), w = c.tasks.find(x => x.status === 'waiting'), p = E.restorePoints(r.db, c).find(x => x.id === w.id); assert(p, '沒有送會簽的那一關'); const y = E.restore(r.db, r.id, 'u20', p.id, '誤送會簽'), c2 = by(y.db.cases, y.id), o = c2.tasks.filter(x => ['open', 'waiting'].includes(x.status)); assert(o.length === 1 && o[0].user === w.user, '會簽沒有收回'); assert(approveAll(y).status === 'done', '不能繼續'); });
    test('還原：後台有紀錄，原因不放進公文紀錄', () => { const r = doneDb(), x = E.restore(r.db, r.id, 'u20', 'applicant', '特殊原因甲'), a = x.db.audit.at(-1), c = by(x.db.cases, x.id); assert(a.kind === 'restore' && a.user === 'u20' && a.reason === '特殊原因甲' && a.no === c.no && a.approvedAt, '後台紀錄不完整'); assert(!JSON.stringify(c).includes('特殊原因甲') && c.log.at(-1).type === 'restore', '公文紀錄不對'); assert(x.db.notes.some(n => n.case === c.id && n.text.includes('還原') && n.user === 'u14'), '沒有通知校長'); });
    test('維護權限：依單位分工', () => { const who = k => db.users.filter(u => E.hasRole(db, u.id, k)).map(u => u.unit); assert(who('sys').every(u => u === 'it') && who('form').every(u => ['sec', 'secd'].includes(u)) && who('win').every(u => ['gen', 'buy', 'aff', 'gdoc'].includes(u)), '權限範圍不對'); const no = (fn, m) => { let e; try { fn(); } catch (x) { e = x; } assert(e, m); }; no(() => E.setRole(db, 'u18', 'sys', ['sec']), '秘書室可以改維護單位'); no(() => E.setRole(db, 'u20', 'sys', []), '系統維護單位可以清空'); assert(E.setRole(db, 'u20', 'win', ['it']).audit.at(-1).kind === 'role', '沒有紀錄'); });
    test('收件窗口：只有總務處可以改，新公文送到新窗口', () => { const no = (fn, m) => { let e; try { fn(); } catch (x) { e = x; } assert(e, m); }; no(() => E.setWindow(db, 'u20', 'acc', 'u9'), '資訊中心可以改窗口'); no(() => E.setWindow(db, 'u7', 'acc', 'u1'), '可以指定別單位的人'); no(() => E.setWindow(db, 'u7', 'gdoc', ''), '沒有主管的單位可以不設窗口'); const x = E.setWindow(db, 'u7', 'acc', 'u9'); assert(x.users.filter(u => u.unit === 'acc' && u.window).map(u => u.id).join() === 'u9' && x.audit.at(-1).kind === 'window', '沒有改到或沒有紀錄'); });
    /* 走到秘書室關卡：簽呈由校長核決時會經過秘書室 */
    const toSec = (patch = {}) => { const def = E.published(by(db.forms, 'fsign')), d = { ...fill(db, def, ''), ...patch }; let r = E.submit(db, 'fsign', 'u1', d); for (let i = 0; i < 20; i++) { const t = open(r); if (by(r.db.users, t.user).unit === 'secd') return r; r = E.act(r.db, r.id, t.id, t.user, { type: 'approve', decide: 'keep', comment: '主管意見' }); } throw new Error('沒有到秘書室'); };
    test('預審包：只有輪到的秘書室人員可以下載', () => { const r = toSec(), c = by(r.db.cases, r.id), now = open(r).user; for (const u of r.db.users) assert(CasePack.canUse(r.db, c, u.id) === (u.id === now), `${u.name} 的權限不對`); let e; try { CasePack.pack(r.db, r.id, 'u1'); } catch (x) { e = x; } assert(e, '申請人竟然可以下載'); });
    test('預審包：內容完整，文字版與欄位一致', () => { const r = toSec({ a1: '測試|主旨', a9: ['甲.pdf', '乙.pdf'] }), p = CasePack.pack(r.db, r.id, open(r).user), m = CasePack.markdown(p); assert(p.round === 1 && p.attachments.length === 2 && p.case.secrecy === '機密', '內容不對'); assert(p.fields.find(f => f.id === 'a1').text === '測試|主旨', '主旨不對'); for (const s of ['測試|主旨', '甲.pdf', '乙.pdf', '主管意見', p.case.no]) assert(m.includes(s), `文字版缺少 ${s}`); });
    test('預審包：退回修改後輪次加一、識別碼改變', () => { let r = toSec({ a9: ['甲.pdf'] }), t = open(r); const a = CasePack.pack(r.db, r.id, t.user); r = E.act(r.db, r.id, t.id, t.user, { type: 'back', comment: '請修正' }); t = open(r); r = E.act(r.db, r.id, t.id, 'u1', { type: 'revise', data: { a1: '新主旨' } }); while (by(r.db.users, (t = open(r)).user).unit !== 'secd') r = E.act(r.db, r.id, t.id, t.user, { type: 'approve', decide: 'keep' }); const b = CasePack.pack(r.db, r.id, t.user); assert(b.round === 2 && a.caseKey === b.caseKey && a.contentId !== b.contentId, '輪次或識別碼不對'); assert(b.changes.some(c => c.fields.includes('主旨')), '沒有修改紀錄'); });
    test('ZIP 校驗碼與同名檔案', () => { assert(Files.crc32(new TextEncoder().encode('123456789')) === 0xcbf43926, 'CRC32 不對'); const n = Files.unique(); assert(n('a/', 'X.pdf') === 'a/X.pdf' && n('a/', 'x.pdf') === 'a/x (2).pdf', '同名檔案會互相覆蓋'); assert(!/[\\/:]/.test(Files.safe('../a:b\\c')), '檔名沒有處理'); });
    test('複製公文只限原填單人，附件與機密程度不帶入', () => {
      const r = start(), c = by(r.db.cases, r.id); c.data.k3 = '非機密'; c.data.a9 = ['x.pdf'];
      for (const u of r.db.users) if (u.id !== 'u1') { let e; try { E.copy(r.db, r.id, u.id); } catch (x) { e = x; } assert(e, `${u.name} 竟然可以複製`); }
      const d = E.copy(r.db, r.id, 'u1'); assert(d.a1 === c.data.a1, '主旨沒有帶入'); assert(!('k3' in d) && !('a9' in d), '不該帶入機密程度或附件');
    });
    test('撤案：停止簽核、離開待辦，紀錄與編號保留', () => { const r = start(), t = open(r), c0 = by(r.db.cases, r.id), x = E.withdraw(r.db, r.id, 'u1', '改辦其他案'), c = by(x.db.cases, x.id); assert(c && c.status === 'withdrawn' && c.no === c0.no, '公文或編號不見了'); assert(c.log.length === c0.log.length + 1 && c.log.at(-1).text === '改辦其他案', '歷程沒有保留'); assert(x.db.users.every(u => !E.taskOf(x.db, c, u.id)), '還在待辦'); assert(E.canView(x.db, c, 'u1') && E.canView(x.db, c, t.user), '不能查閱'); assert(x.db.notes.some(n => n.case === c.id && n.user === t.user), '沒有通知處理中的人'); });
    test('撤案：會簽途中或被退回時也可以，不再催辦', () => { let r = start(), t = open(r); r = E.act(r.db, r.id, t.id, t.user, { type: 'back', comment: '請修正' }); const x = E.withdraw(r.db, r.id, 'u1'), c = by(x.db.cases, x.id); assert(!c.tasks.some(t => ['open', 'waiting'].includes(t.status)), '還有待處理的工作'); const n = c.log.length; x.db.now = Date.now() + 30 * 864e5; E.remind(x.db); assert(c.log.length === n, '撤案後還在催辦'); });
    test('撤案：別人不行，核准或撤案後也不行', () => { const no = (db, id, u) => { try { E.withdraw(db, id, u); } catch { return true; } }; const r = start(), t = open(r); assert(no(r.db, r.id, t.user), '別人可以撤案'); const x = E.withdraw(r.db, r.id, 'u1'); assert(no(x.db, x.id, 'u1'), '可以重複撤案'); let y = null; try { E.act(x.db, x.id, t.id, t.user, { type: 'approve' }); } catch { y = 1; } assert(y, '撤案後還能簽'); const d = r.db.cases.find(c => c.status === 'done'); if (d) assert(no(r.db, d.id, d.by), '核准後還能撤案'); });
  }
  const bad = results.filter(r => !r.ok);
  window.testResults = { total: results.length, failed: bad };
  document.getElementById('sum').textContent = `共 ${results.length} 項，通過 ${results.length - bad.length} 項，失敗 ${bad.length} 項`;
  for (const r of results) { const li = document.createElement('li'); li.textContent = (r.ok ? '✓ ' : '✗ ') + r.name + (r.ok ? '' : '：' + r.error); if (!r.ok) li.className = 'bad'; document.getElementById('out').append(li); }
})();
