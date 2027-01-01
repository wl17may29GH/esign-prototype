/* 不需要 Node：用本機伺服器開 tests/ 就會執行。只測引擎與示範資料，不讀寫原型的 localStorage。 */
(function () {
  const E = Engine, by = E.by, results = [];
  const test = (name, fn) => { try { fn(); results.push({ name, ok: true }); } catch (e) { results.push({ name, ok: false, error: e.message }); } };
  const assert = (v, m) => { if (!v) throw new Error(m); };
  /* 與 app.js 第一次開啟時相同的示範資料 */
  const demo = () => [demoCo, demoBuy, demoItem, demoSplit, demoLevel, demoLetter, demoOwn, demoGen, demoSecret, demoBiz, demoRoles, demoMore].reduce((d, f) => f(d), makeSeed());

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
    /* 37 張獨立表單：由機械系承辦（u22）送出，走到結案，確認最後核決者與必經、不該經過的人 */
    const walk = (id, scene, patch = {}, who = 'u22') => { const def = E.published(by(db.forms, id)), d0 = fill(db, def, scene), d = { ...d0, ...patch }, c = approveAll(E.submit(db, id, who, d)); return c.log.filter(l => l.type === 'approve').map(l => l.user); };
    const line = l => l.map(u => by(db.users, u).name).join('→');
    const MORE = [
      ['fweb', '新聞', {}, 'u45', ['u21', 'u12'], ['u14']], ['fweb', '連結', {}, 'u21', [], ['u45', 'u12']], ['fip', '', {}, 'u35', ['u23'], ['u21', 'u24']], ['fwifi', '', {}, 'u35', [], ['u21']],
      ['fswap', '單次', {}, 'u3'], ['fswap', '全學期：時間異動', {}, 'u3'], ['fswap', '全學期：課程負責人異動', {}, 'u3'], ['fcour', '', {}, 'u3'], ['fextr', '', {}, 'u3'], ['fpart2', '', {}, 'u3', ['u17']], ['fgrade', '', {}, 'u3'], ['finst', '', {}, 'u14', ['u3', 'u46']], ['fhalf', '', {}, 'u23', [], ['u24']], ['flab', '', {}, 'u12', ['u23'], ['u24', 'u14']],
      ['fplan', '研究計畫', { k20: '研發長' }, 'u37', [], ['u14', 'u9']], ['fplan', '研究計畫', { k20: '校長', p4: '涉及' }, 'u14', ['u9', 'u37']], ['fplan', '校務研究計畫', {}, 'u14', ['u43'], ['u37']], ['fplan', '高教深耕計畫', { d2: '2 萬元以下', d3: '子計畫二' }, 'u30', ['u12'], ['u13', 'u14']], ['fplan', '高教深耕計畫', { d2: '超過 2 萬元至 10 萬元', d3: '' }, 'u13', [], ['u25', 'u14']], ['fplan', '高教深耕計畫', { d2: '超過 10 萬元至 20 萬元', d3: '' }, 'u25', ['u13'], ['u14']], ['fplan', '高教深耕計畫', { d2: '超過 20 萬元', d3: '' }, 'u14', ['u13'], ['u25']],
      ['fbudg', '', { d1: '不需要' }, 'u13', [], ['u14']], ['fbudg', '', { d1: '需要' }, 'u14'], ['fnstc', '', { p4: '涉及' }, 'u37', ['u9']], ['fnstc', '', { p4: '不涉及' }, 'u37', [], ['u9']],
      ['fbmrp', '主持人研究交流（2 萬元以下）', {}, 'u37', [], ['u14']], ['fbmrp', '主持人研究交流（超過 2 萬元，或同時申請公假）', {}, 'u14', ['u37', 'u17']], ['fbmrp', '研究生、助理或博士後研究員參加會議發表論文', {}, 'u14', ['u17']], ['fbmrp', '邀請專家指導研究', {}, 'u14', [], ['u17']], ['ffrig', '', {}, 'u37', ['u7', 'u48']],
      ['fcoop', '', { q6: 100000 }, 'u39', [], ['u14']], ['fcoop', '', { q6: 100001 }, 'u14', ['u39']], ['freac', '', { k20: '技合長' }, 'u39', [], ['u14']], ['freac', '', { k20: '校長' }, 'u14'], ['fclos', '有', {}, 'u39'], ['fclos', '無', {}, 'u39'], ['fqcrp', '', { q6: 20000 }, 'u39', [], ['u14']], ['fqcrp', '', { q6: 20001 }, 'u14'], ['fpilo', '', { q6: 20000 }, 'u39', [], ['u14']], ['fpilo', '', { q6: 20001 }, 'u14'], ['fback', '', {}, 'u14', ['u39']], ['favoi', '', {}, 'u14', ['u39']],
      ['fabro', '', {}, 'u14', ['u39']], ['finsu', '', {}, 'u39', [], ['u14']], ['fmou', '外國', { k20: '國際長' }, 'u30', [], ['u14']], ['fmou', '外國', { k20: '校長' }, 'u14', ['u30']], ['fmou', '大陸地區', {}, 'u14', ['u30']], ['fmou', '港澳地區', {}, 'u30', [], ['u14']], ['fvisi', '', {}, 'u14', ['u30']], ['fexch', '', {}, 'u30', [], ['u14']],
      ['fshow', '', {}, 'u41'], ['fbook', '', {}, 'u41'], ['fseal', '蓋用印信', {}, 'u14', ['u13'], ['u39']], ['fseal', '實習合約用印', {}, 'u24', [], ['u14']], ['fdisp', '', {}, 'u24'], ['fprop', '行政會議', {}, 'u13', [], ['u14']], ['fprop', '校務會議', {}, 'u13'], ['faudi', '校務資料庫', {}, 'u13'], ['faudi', '教育部獎補助', {}, 'u13'], ['fctrl', '', {}, 'u24'], ['fself', '', {}, 'u24'], ['fdesi', '一般部門', {}, 'u23', [], ['u24']], ['fdesi', '國科會計畫案號', { d2: ['u24'] }, 'u24', [], ['u23']]];
    for (const [id, scene, patch, top, via = [], not = []] of MORE) test(`${by(db.forms, id)?.name || id}${scene ? `（${scene}）` : ''}${Object.keys(patch).length ? ' ' + Object.values(patch).join('／') : ''}：由${by(db.users, top).name}核決`, () => {
      const s = walk(id, scene, patch), last = s.at(-1); assert(via.every(u => s.includes(u)), `少了必經的人：${line(s)}`); assert(!not.some(u => s.includes(u)), `多了不該經過的人：${line(s)}`);
      assert(last === top || id === 'fseal' && scene === '實習合約用印' && s.includes(top), `簽核順序是 ${line(s)}`); });
    test('37 張獨立表單都已發布，也都測過', () => { assert(MORE_FORMS.length === 37, `有 ${MORE_FORMS.length} 張`); const lack = MORE_FORMS.filter(id => E.state(db, by(db.forms, id)) !== 'live' || !MORE.some(m => m[0] === id)); assert(!lack.length, lack.join('、')); });
    test('範例要求機密陳核的表單：預設機密並有提示，仍可自行更改', () => { for (const id of ['fgrade', 'fhalf', 'fseal', 'fctrl', 'fdesi']) { const def = E.published(by(db.forms, id)), d = fill(db, def, def.scenes.field ? Object.keys(def.scenes.items)[0] : ''); assert(d.k3 === '機密' && by(def.fields, 'k3').hint?.includes('機密陳核'), `${id} 沒有預設或提示`); d.k3 = '非機密'; assert(!E.check(def, d, 'submit').length, `${id} 不能更改`); } });
    test('BMRP：研究交流超過 2 萬元不能選 2 萬元以下的事由', () => { const def = E.published(by(db.forms, 'fbmrp')), d = fill(db, def, '主持人研究交流（2 萬元以下）'); d.d5 = 20001; assert(E.check(def, d, 'submit').length === 1, '沒有擋下'); });
    test('設計中心委託單：主持人只能選一位，也不能是申請人', () => { const throws = fn => { try { fn(); } catch { return true; } return false; }; assert(throws(() => walk('fdesi', '國科會計畫案號', { d2: ['u23', 'u24'] })), '可以選兩位'); assert(throws(() => walk('fdesi', '國科會計畫案號', { d2: ['u22'] })), '可以選自己'); });
    test('37 張獨立表單：舊資料升級可補上，不重複', () => { const old = structuredClone(db); old.forms = old.forms.filter(f => !MORE_FORMS.includes(f.id)); const n = demoMore(old); assert(n.forms.length === old.forms.length + 37 && demoMore(n).forms.length === n.forms.length, '張數不對'); });
    test('舊資料升級：只補新公文，不重複', () => { const old = structuredClone(db); old.forms = old.forms.filter(f => !['ftel', 'fpress', 'fcar'].includes(f.id)); const n = demoGen(old, ['ftel', 'fpress']); assert(n.forms.length === old.forms.length + 2 && !by(n.forms, 'fcar'), '補的公文不對'); assert(demoGen(n, ['ftel', 'fpress']).forms.length === n.forms.length, '重複新增'); });
    test('換了申請類別後，不沿用先前自動帶入的核決者', () => {
      const def = E.published(by(db.forms, 'ftel')), d = { e1: '增設副機' }, run = () => E.preset(db, def, E.derive(def, d));
      run(); assert(d.k20 === '總務長', '沒有自動帶入'); d.e1 = '公務群組簡碼'; run(); assert(E.isEmpty(d.k20), `沿用了 ${d.k20}`);
      d.k20 = '校長'; run(); assert(d.k20 === '校長', '自己選的被清掉'); d.e1 = '手機'; run(); assert(d.k20 === '校長', '手機應由校長核決');
    });
    test('通用公文隱藏業管功能，可以再打開', () => { const f = by(db.forms, 'fsign'), d = E.published(f); assert(E.bizHidden(db, f) && !by(d.fields, 'a7') && !d.flow.some(s => s.biz), '簽呈還看得到業管'); const x = E.setBiz(db, 'fsign', 'u18', { off: false }), d2 = E.published(by(x.forms, 'fsign')); assert(by(d2.fields, 'a7') && d2.flow.some(s => s.biz), '打不開'); const r = E.submit(x, 'fsign', 'u1', { ...fill(x, d2, ''), a7: 'hr' }); assert(approveAll(r).tasks.some(t => t.unit === 'hr'), '沒有送業管單位'); const y = E.setBiz(x, 'fsign', 'u18', { stage: 'c4', unit: 'hr' }), d3 = E.published(by(y.forms, 'fsign')); assert(!by(d3.fields, 'a7') && by(d3.flow, 'c4').unit === 'hr' && !by(d3.flow, 'c4').when, '固定單位沒有生效'); });
    test('業管單位：維護單位可以改，別人不行', () => { for (const u of db.users) { let ok = true; try { E.setBiz(db, 'fpow', u.id, { stage: 'c4', unit: 'hr' }); } catch { ok = false; } assert(ok === (['it', 'itnet', 'sec', 'secd'].includes(u.unit)), `${u.name} 的權限不對`); } });
    test('業管單位：只改這一張，進行中的公文不受影響', () => { const r = E.submit(db, 'fpow', 'u1', fill(db, E.published(by(db.forms, 'fpow')), '無增設緊急插座')), x = E.setBiz(r.db, 'fpow', 'u20', { stage: 'c4', unit: 'hr' }), s = id => by(E.published(by(x.forms, id)).flow, 'c4'); assert(s('fpow').unit === 'hr' && s('fpow').name === '人事室審核', '沒有改到或名稱不對'); assert(s('fcarp').unit === 'aff' && s('fcarp').name === '總務處審核', '影響到共用流程的其他表單'); assert(approveAll({ db: x, id: r.id }).tasks.every(t => t.unit !== 'hr'), '進行中的公文被改到'); const n = E.submit(x, 'fpow', 'u1', fill(x, E.published(by(x.forms, 'fpow')), '無增設緊急插座')); assert(approveAll(n).tasks.some(t => t.unit === 'hr'), '新公文沒有送新單位'); assert(x.audit.at(-1).user === 'u20' && E.state(x, by(x.forms, 'fpow')) === 'live', '沒有紀錄或沒有發布'); const y = E.setBiz(x, 'fpow', 'u20', { stage: 'c4', unit: 'aff' }); assert(!Object.keys(by(y.forms, 'fpow').biz.units).length && by(E.published(by(y.forms, 'fpow')).flow, 'c4').name === '總務處審核', '改不回來'); });
    test('業管單位：固定關卡不能隱藏，未發布的修改不會被帶出去', () => { const no = (d, c, m) => { let e; try { E.setBiz(d, 'fpow', 'u18', c); } catch (x) { e = x; } assert(e, m); }; no(db, { off: true }, '固定關卡被隱藏'); no(db, { stage: 'c4', unit: '' }, '可以清空'); no(db, { stage: 'c5', unit: 'hr' }, '改到非業管關卡'); const d = structuredClone(db); by(d.formTpls, 'tfpow').fields[0].label = '未發布'; no(d, { stage: 'c4', unit: 'hr' }, '把未發布的修改發布了'); });
    /* 有會簽、秘書室、副校長關卡的簽呈，先走到核准 */
    const doneDb = () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = ['acc']; let r = E.submit(db, 'fsign', 'u1', d); for (let i = 0; i < 60 && by(r.db.cases, r.id).status !== 'done'; i++) { const t = open(r); r = E.act(r.db, r.id, t.id, t.user, { type: 'approve', decide: 'keep' }); } return r; };
    test('還原：核准後可以回到每一關，並重新簽到核准', () => { const r = doneDb(), c0 = by(r.db.cases, r.id), pts = E.restorePoints(r.db, c0); assert(pts.length >= 5 && pts.some(p => p.counter), '可選的關卡不足'); for (const p of pts) { const x = E.restore(r.db, r.id, 'u20', p.id, '測試原因'), c = by(x.db.cases, x.id), t = open(x); assert(c.no === c0.no && c.log.length > c0.log.length, '編號或紀錄不見了'); assert(p.counter ? t.kind === 'counter' && c.sender !== 'u20' : t.user === p.user, `沒有回到「${p.name}」`); let y = x; if (p.id === 'applicant') y = E.act(x.db, x.id, t.id, 'u1', { type: 'revise', data: {} }); const e = approveAll(y), run = E.lastRun(e).log.filter(l => l.type === 'approve' && !l.ev).map(l => l.name + l.user); assert(e.no === c0.no, '編號變了'); assert(new Set(run).size === run.length, `「${p.name}」：最後一次流程有重複簽核`); } });
    test('還原：只有系統維護單位、只限已核准、一定要有原因', () => { const r = doneDb(), no = (d, id, u, p, w, m) => { let e; try { E.restore(d, id, u, p, w); } catch (x) { e = x; } assert(e, m); }; for (const u of r.db.users) if (!['it', 'itnet'].includes(u.unit)) no(r.db, r.id, u.id, 'applicant', '原因', `${u.name} 可以還原`); no(r.db, r.id, 'u20', 'applicant', ' ', '沒有原因也可以'); no(r.db, r.id, 'u20', 'zzz', '原因', '關卡無效也可以'); const s = start(); no(s.db, s.id, 'u20', 'applicant', '原因', '下一位還沒開啟，當事人可以自行撤回，卻能還原'); const pl = E.pull(s.db, s.id, 'u1'), w = E.withdraw(pl.db, pl.id, 'u1'); no(w.db, w.id, 'u20', 'applicant', '原因', '撤案後也可以'); });
    const read = r => { const d = structuredClone(r.db); by(d.cases, r.id).tasks.forEach(t => { if (t.status === 'open') t.read = 1; }); return { db: d, id: r.id }; }, go = (r, a) => { const t = open(r); return E.act(r.db, r.id, t.id, t.user, { decide: 'keep', ...a }); }, sig = d => E.lastRun(d).log.filter(l => l.type === 'approve' && !l.ev).map(l => l.name + l.user);
    const sign = () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = []; return E.submit(db, 'fsign', 'u1', d); };
    test('還原：簽核中的每一步，下一位開啟後都可以還原並簽到核准', () => { let r = sign(), n = 0; for (let i = 0; i < 20 && by(r.db.cases, r.id).status === 'running'; i++) { const x = read(r), pts = E.restorePoints(x.db, by(x.db.cases, x.id)); assert(pts.length >= 1, '開啟後沒有可還原的關卡'); for (const p of pts) { const who = open(x).user; let y = E.restore(x.db, x.id, 'u20', p.id, '誤送'); const c = by(y.db.cases, y.id), o = c.tasks.filter(t => t.status === 'open'); assert(o.length === 1 && o[0].user === p.user, `沒有只回到「${p.name}」`); assert(E.canView(y.db, c, who), '原處理人不能查閱'); if (p.id === 'applicant') y = go(y, { type: 'revise', data: {} }); const e = approveAll(y), s = sig(e); assert(new Set(s).size === s.length, '最後一次流程有重複簽核'); n++; } r = go(r, { type: 'approve' }); } assert(n > 5, '檢查的步驟太少'); });
    test('還原：誤退回可以取消，先前的簽核不用重來', () => { for (const mid of [false, true]) { let r = go(go(sign(), { type: 'approve' }), { type: 'approve' }); const t = open(r), before = sig(by(r.db.cases, r.id)), to = mid ? E.targets(by(r.db.cases, r.id), t).at(-1).id : 'applicant'; r = read(go(r, { type: 'back', to, comment: '誤退' })); const c = by(r.db.cases, r.id), p = E.restorePoints(r.db, c).find(x => x.unback); assert(p && p.user === t.user, '沒有取消退回的選項'); const y = E.restore(r.db, r.id, 'u20', p.id, '誤退'), c2 = by(y.db.cases, y.id); assert(c2.status === 'running' && open(y).user === t.user && open(y).stage === t.stage, '沒有回到退回的人'); assert(sig(c2).join() === before.join(), '先前的簽核不見了'); assert(E.targets(c2, open(y)).length === before.length, '先前簽過的關卡沒有恢復'); const e = approveAll(y), s = sig(e); assert(new Set(s).size === s.length, '重複簽核'); } });
    test('還原：誤送會簽可以取回', () => { let r = sign(); while (open(r).user !== 'u12') r = go(r, { type: 'approve' }); r = read(go(r, { type: 'counter', units: ['acc'] })); const c = by(r.db.cases, r.id), w = c.tasks.find(x => x.status === 'waiting'), p = E.restorePoints(r.db, c).find(x => x.id === w.id); assert(p, '沒有送會簽的那一關'); const y = E.restore(r.db, r.id, 'u20', p.id, '誤送會簽'), c2 = by(y.db.cases, y.id), o = c2.tasks.filter(x => ['open', 'waiting'].includes(x.status)); assert(o.length === 1 && o[0].user === w.user, '會簽沒有收回'); assert(approveAll(y).status === 'done', '不能繼續'); });
    test('還原：後台有紀錄，原因不放進公文紀錄', () => { const r = doneDb(), x = E.restore(r.db, r.id, 'u20', 'applicant', '特殊原因甲'), a = x.db.audit.at(-1), c = by(x.db.cases, x.id); assert(a.kind === 'restore' && a.user === 'u20' && a.reason === '特殊原因甲' && a.no === c.no && a.approvedAt, '後台紀錄不完整'); assert(!JSON.stringify(c).includes('特殊原因甲') && c.log.at(-1).type === 'restore', '公文紀錄不對'); assert(x.db.notes.some(n => n.case === c.id && n.text.includes('還原') && n.user === 'u14'), '沒有通知校長'); });
    test('維護權限：依單位分工', () => { const who = k => db.users.filter(u => E.hasRole(db, u.id, k)).map(u => u.unit); assert(who('sys').every(u => ['it', 'itnet'].includes(u)) && who('form').every(u => ['sec', 'secd'].includes(u)) && who('win').every(u => ['gen', 'buy', 'aff', 'gdoc'].includes(u)), '權限範圍不對'); const no = (fn, m) => { let e; try { fn(); } catch (x) { e = x; } assert(e, m); }; no(() => E.setRole(db, 'u18', 'sys', ['sec']), '秘書室可以改維護單位'); no(() => E.setRole(db, 'u20', 'sys', []), '系統維護單位可以清空'); assert(E.setRole(db, 'u20', 'win', ['it']).audit.at(-1).kind === 'role', '沒有紀錄'); });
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
    test('撤案：停止簽核、離開待辦，紀錄與編號保留', () => { const s0 = start(), t = open(s0), r = E.act(s0.db, s0.id, t.id, t.user, { type: 'back', comment: '請修正' }), c0 = by(r.db.cases, r.id), x = E.withdraw(r.db, r.id, 'u1', '改辦其他案'), c = by(x.db.cases, x.id); assert(c && c.status === 'withdrawn' && c.no === c0.no, '公文或編號不見了'); assert(c.log.length === c0.log.length + 1 && c.log.at(-1).text === '改辦其他案', '歷程沒有保留'); assert(x.db.users.every(u => !E.taskOf(x.db, c, u.id)), '還在待辦'); assert(E.canView(x.db, c, 'u1') && E.canView(x.db, c, t.user), '不能查閱'); assert(x.db.notes.some(n => n.case === c.id && n.user === t.user), '沒有通知先前處理的人'); });
    test('撤案：被退回後可以，不再催辦', () => { let r = start(), t = open(r); r = E.act(r.db, r.id, t.id, t.user, { type: 'back', comment: '請修正' }); const x = E.withdraw(r.db, r.id, 'u1'), c = by(x.db.cases, x.id); assert(!c.tasks.some(t => ['open', 'waiting'].includes(t.status)), '還有待處理的工作'); const n = c.log.length; x.db.now = Date.now() + 30 * 864e5; E.remind(x.db); assert(c.log.length === n, '撤案後還在催辦'); });
    test('撤案：別人不行，核准或撤案後也不行', () => { const no = (db, id, u) => { try { E.withdraw(db, id, u); } catch { return true; } }; const r = start(), t = open(r); assert(no(r.db, r.id, 'u1'), '簽核中可以撤案'); const q = E.pull(r.db, r.id, 'u1'); assert(no(q.db, q.id, t.user), '別人可以撤案'); const x = E.withdraw(q.db, q.id, 'u1'); assert(no(x.db, x.id, 'u1'), '可以重複撤案'); let y = null; try { E.act(x.db, x.id, t.id, t.user, { type: 'approve' }); } catch { y = 1; } assert(y, '撤案後還能簽'); const d = r.db.cases.find(c => c.status === 'done'); if (d) assert(no(r.db, d.id, d.by), '核准後還能撤案'); });
    /* 自選下一位 */
    const throws = (fn, m) => { let e; try { fn(); } catch (x) { e = x; } assert(e, m); return e.message; };
    const opts = (r, data) => { const t = open(r); return E.nexts(r.db, { caseId: r.id, taskId: t.id, data }); }, users = l => l.slice(1).map(x => x.user), nx = (r, next) => go(r, { type: 'approve', next });
    const signAs = (who, k20) => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = []; if (k20) d.k20 = k20; let r = E.submit(db, 'fsign', 'u1', d); while (open(r).user !== who) r = go(r, { type: 'approve' }); return r; };
    test('自選：選項和實際送出的下一位一致', () => { for (const f of db.forms) { const def = E.published(f), d = fill(db, def, Object.keys(def.scenes?.items || {})[0]); let r = E.submit(db, f.id, 'u1', d); const p0 = E.nexts(db, { form: f.id, user: 'u1', data: d }); if (p0?.[0].user) assert(p0[0].user === open(r).user, `${f.name}：送出的建議不對`); for (let i = 0; i < 40 && by(r.db.cases, r.id).status === 'running'; i++) { const l = opts(r), c = by(r.db.cases, r.id), n = c.tasks.length, data = {}; for (const p of E.problems(E.defOf(r.db, c), c.data, open(r).stage)) { const x = by(E.defOf(r.db, c).fields, p.id); data[p.id] = x.type === 'select' ? x.options[0] : x.type === 'number' ? 1 : x.type === 'date' ? '2027-01-15' : '測試'; } r = go(r, { type: 'approve', data }); if (!l) continue; const a = by(r.db.cases, r.id).tasks.slice(n).filter(t => t.status === 'open').map(t => t.user); if (l[0].user) assert(a.join() === l[0].user, `${f.name}：建議 ${l[0].user}，實際 ${a}`); assert(new Set(l.map(x => x.user).filter(Boolean)).size === l.filter(x => x.user).length, '同一人重複列出'); } } });
    test('自選：一般單位不能跳過中間主管，也不能直送校長或副校長', () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = []; const l = E.nexts(db, { form: 'fsign', user: 'u1', data: d }); assert(l[0].user === 'u2' && l.length === 1, '選項不對'); for (const u of ['u3', 'u14', 'u25', 'u1']) throws(() => E.submit(db, 'fsign', 'u1', { ...d, _next: u }), `可以直接送 ${u}`); const r = E.submit(db, 'fsign', 'u1', d); throws(() => nx(r, 'u14'), '組長可以直送校長'); assert(nx(r, 'u3') && open(nx(r, 'u3')).user === 'u3' && !open(nx(r, 'u3')).via, '選到原本的主管應照原流程'); });
    test('自選：指定的人簽完後，仍送應簽的主管並核決', () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = []; const base = E.submit(db, 'fsign', 'u1', d), want = sig(approveAll(base)); for (const first of ['submit', 'u2', 'u3']) { let r = first === 'submit' ? E.submit(db, 'fsign', 'u1', { ...d, _next: 'u17' }) : base; if (first !== 'submit') { while (open(r).user !== first) r = go(r, { type: 'approve' }); r = nx(r, 'u17'); } assert(open(r).user === 'u17' && open(r).via, '沒有送給指定的人'); const e = approveAll(r), s = sig(e).filter(x => !x.endsWith('u17')); assert(s.join() === want.join(), `${first}：${s} 與原本 ${want} 不同`); } });
    test('自選：別單位的一級主管簽了，不算這個單位核決', () => { const f = by(db.forms, 'fmemo'), d = fill(db, E.published(f), ''); d.k20 = '一級主管'; d.a5 = []; let r = nx(E.submit(db, 'fmemo', 'u1', d), 'u17'); r = go(r, { type: 'approve' }); const c = by(r.db.cases, r.id); assert(c.status === 'running' && open(r).user === 'u3', '別單位主管簽了就結案'); assert(approveAll(r).log.filter(l => l.type === 'approve').at(-1).user === 'u3', '不是由本單位主管核決'); });
    test('自選：秘書室承辦可選主任秘書、副校長、校長，略過的主管有紀錄', () => { const r = signAs('u10', '校長'), l = opts(r); assert(l[0].user === 'u12' && users(l).join() === 'u13,u25,u14', `選項是 ${l.map(x => x.user)}`); assert(l[3].skip.join() === 'u12,u13' && l[1].skip.join() === 'u12', '略過的人不對'); const x = nx(r, 'u14'), g = by(x.db.cases, x.id).log.at(-1); assert(open(x).user === 'u14' && g.jump.join() === 'u12,u13', '沒有直送校長或沒有紀錄'); assert(approveAll(x).log.filter(l => l.type === 'approve').at(-1).user === 'u14', '校長簽完沒有結案'); });
    test('自選：需要校長核決時，先送副校長仍要經校長', () => { const x = nx(signAs('u13', '校長'), 'u25'); assert(open(x).user === 'u25', '沒有送副校長'); const y = go(x, { type: 'approve' }); assert(by(y.db.cases, y.id).status === 'running' && open(y).user === 'u14', '副校長簽完就結束'); });
    test('自選：副校長核決的公文，已直送副校長就不重複簽', () => { const x = nx(signAs('u12', '副校長'), 'u25'), c = approveAll(x); assert(c.log.filter(l => l.type === 'approve' && l.user === 'u25').length === 1 && c.status === 'done', '副校長簽了兩次'); });
    test('自選：秘書室主管同時是上一級與一級主管時只列一次', () => { const l = opts(signAs('u12', '校長')); assert(l[0].user === 'u13' && l[0].roles.join() === '上一級主管,一級主管', `角色是 ${l[0].roles}`); });
    test('自選：會簽單位內可指定同仁，簽完回到發動的人', () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = ['buy']; let r = E.submit(db, 'fsign', 'u1', d); while (open(r).user !== 'u4') r = go(r, { type: 'approve' }); assert(opts(r)[0].user === 'u6', '建議不對'); r = nx(r, 'u5'); assert(open(r).user === 'u5' && open(r).unit === 'buy' && open(r).kind === 'opinion', '沒有送指定同仁'); r = go(r, { type: 'approve' }); assert(open(r).user === 'u6', '沒有接著送主管'); while (by(r.db.cases, r.id).tasks.find(t => t.status === 'open').kind === 'opinion') r = go(r, { type: 'approve' }); assert(open(r).user === 'u3', '沒有回到發動會簽的人'); });
    test('自選：會簽前最後由指定的人簽，會簽仍回到主管', () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = ['acc']; let r = E.submit(db, 'fsign', 'u1', d); while (open(r).user !== 'u3') r = go(r, { type: 'approve' }); r = go(nx(r, 'u17'), { type: 'approve' }); assert(by(r.db.cases, r.id).sender === 'u3', '會簽發動者變成指定的人'); });
    test('自選：退回、撤回與還原指定的人後，流程仍正確', () => { let r = nx(signAs('u2'), 'u17'); const pulled = E.pull(r.db, r.id, 'u2'); assert(open(pulled).user === 'u2', '不能撤回'); r = go(r, { type: 'approve' }); assert(open(r).user === 'u3', '沒有接著送主管'); const t = E.targets(by(r.db.cases, r.id), open(r)).find(x => x.user === 'u17'); let b = go(r, { type: 'back', to: t.id, comment: '再看' }); assert(open(b).user === 'u17' && open(b).via, '退回後身分遺失'); b = go(b, { type: 'approve' }); assert(open(b).user === 'u3', '重簽後沒有回到主管'); const x = read(r), p = E.restorePoints(x.db, by(x.db.cases, x.id)).find(p => p.user === 'u17'), y = go(E.restore(x.db, x.id, 'u20', p.id, '測試'), { type: 'approve' }); assert(open(y).user === 'u3', '還原後沒有接著送主管'); });
    test('自選：加簽與最後核決關卡不能自選，重新送出可以', () => { let r = signAs('u2'); const a = go(r, { type: 'add', to: 'u9' }); assert(opts(a) === null, '加簽可以自選'); throws(() => nx(a, 'u8'), '加簽可以指定'); r = go(r, { type: 'back', comment: '請修正' }); assert(opts(r)[0].user === 'u2', '重新送出沒有建議'); r = go(r, { type: 'revise', next: 'u17' }); assert(open(r).user === 'u17' && approveAll(r).status === 'done', '重新送出不能指定'); });
    /* 高教深耕：依子計畫送主持人核決 */
    const he = (o = {}, who = 'u1', d0 = db) => { const d = fill(d0, E.published(by(d0.forms, 'fhesp')), ''); return E.submit(d0, 'fhesp', who, { ...d, a5: [], k15: [], d4: '不包含', ...o }); }, who2 = c => c.log.filter(l => l.type === 'approve').map(l => l.user).join();
    test('高教深耕：經辦、組長審完才送各子計畫主持人核決', () => { for (const [s, u] of [['子計畫一', 'u3'], ['子計畫二', 'u30'], ['子計畫三', 'u31'], ['子計畫四', 'u32'], ['子計畫五', 'u33']]) { const c = approveAll(he({ d1: s })); assert(who2(c) === `u2,u3,u10,u12,${u}`, `${s}的順序是 ${who2(c)}`); } });
    test('高教深耕：只收 2 萬元以下、不含差旅費與國外講者鐘點費', () => { he({ q6: 20000 }); for (const o of [{ q6: 20001 }, { q6: 0 }, { d4: '包含' }]) assert(throws(() => he(o), '超出授權範圍還能送出'), ''); assert(throws(() => he({ d4: '包含' }), '').includes('簽呈'), '沒有說明改用簽呈'); });
    test('高教深耕：主持人不能核決自己送出的公文，退回後改選子計畫也一樣', () => { throws(() => he({ d1: '子計畫二' }, 'u30'), '主持人可以核決自己的公文'); assert(approveAll(he({ d1: '子計畫一' }, 'u30')).status === 'done', '選別的子計畫也不能送'); let r = he({ d1: '子計畫一' }, 'u30'); const t = open(r); r = E.act(r.db, r.id, t.id, t.user, { type: 'back', comment: '請修正' }); throws(() => go(r, { type: 'revise', data: { d1: '子計畫二' } }), '重新送出沒有檢查'); });
    test('高教深耕：主管換人後送現任主管', () => { const r = he({ d1: '子計畫二' }); by(r.db.users, 'u30').manager = false; r.db.users.push({ id: 'n1', unit: 'intl', name: '新國際長', level: 3, manager: true }); assert(who2(approveAll(r)).endsWith(',n1'), '沒有送新主管'); });
    test('高教深耕：秘書室自己提案時不重複自審，仍由主持人核決', () => { const c = approveAll(he({ d1: '子計畫二' }, 'u11')); assert(who2(c) === 'u12,u13,u30', `順序是 ${who2(c)}`); });
    test('高教深耕：少指定一位主持人就不能發布', () => { const d = structuredClone(db); delete by(by(d.flowTpls, 'twhesp').flow, 'c8').hosts['子計畫三']; assert(throws(() => E.publish(d, 'fhesp'), '可以發布').includes('子計畫三'), '沒有指出缺哪一個'); });
    test('高教深耕：舊資料升級可補上', () => { const old = structuredClone(db); old.forms = old.forms.filter(f => f.id !== 'fhesp'); old.formTpls = old.formTpls.filter(f => f.id !== 'tfhesp'); old.flowTpls = old.flowTpls.filter(f => f.id !== 'twhesp'); old.units = old.units.filter(u => u.id !== 'intl'); old.users = old.users.filter(u => !['u29', 'u30', 'u31', 'u32', 'u33'].includes(u.id)); const n = demoGen(old, ['fhesp']); assert(n.forms.length === old.forms.length + 1 && approveAll(he({ d1: '子計畫二' }, 'u1', n)).status === 'done', '升級後不能用'); });
    /* 幕僚意見提示與郵件範本 */
    const say = (who, text, k20 = '校長') => { const r = signAs(who, k20); return go(r, { type: 'approve', comment: text }); }, sc = (r, v) => E.staffSays(r.db, by(r.db.cases, r.id), v).map(l => l.user).join();
    test('幕僚意見：只有秘書室組長以上、且有實質意見才提示', () => { assert(sc(say('u12', '請補充經費來源')) === 'u12' && sc(say('u13', '請先會主計室')) === 'u13', '主管意見沒有提示'); assert(sc(say('u10', '請補充經費來源')) === '', '承辦意見被提示'); assert(sc(say('u3', '請補充經費來源')) === '', '其他單位主管被提示'); for (const x of ['', '同意', '如擬。', ' 擬同意 ']) assert(sc(say('u12', x)) === '', `「${x}」被提示`); });
    test('幕僚意見：給申請人和之後的簽核人，不給寫的人和先前的人', () => { const r = say('u12', '請補充經費來源'); assert(sc(r, 'u1') === 'u12' && sc(r, 'u13') === 'u12', '該看到的人沒有提示'); for (const u of ['u12', 'u2', 'u3', 'u10', 'u8']) assert(sc(r, u) === '', `${u} 不該提示`); const x = go(r, { type: 'approve' }); assert(sc(x, 'u13') === 'u12' && sc(x, 'u14') === 'u12', '簽完或下一位沒有提示'); });
    test('幕僚意見：退回重送後，前一輪的意見不再提示', () => { let r = say('u12', '請補充經費來源'); r = go(r, { type: 'back', comment: '請修正' }); r = go(r, { type: 'revise' }); assert(sc(r) === '', '還在提示舊意見'); });
    test('幕僚意見：秘書室自己提案時不提示', () => { const d = fill(db, E.published(by(db.forms, 'fsign')), ''); d.a5 = []; d.k20 = '校長'; let r = E.submit(db, 'fsign', 'u11', d); assert(open(r).user === 'u12', '第一關不對'); r = go(r, { type: 'approve', comment: '請補充經費來源' }); assert(sc(r) === '', '提案單位主管被當成幕僚'); });
    const ml = o => ({ event: 'turn', no: 'N1', form: '簽呈', title: '主旨甲', back: { name: '某主管', text: '原因乙' }, says: [], ...o }), sy = [{ name: '主任秘書', text: '意見丙' }];
    test('郵件：標籤最多兩個，急件排最前面', () => { assert(Mail.build(ml({ event: 'back', urgent: true, says: sy })).subject === '【急件】【退回】N1 簽呈，某主管退回，請修正後重新送出', '標題沒有註明退回者'); assert(Mail.build(ml({ says: sy })).subject === '【幕僚意見】N1 簽呈，輪到你簽核', '幕僚意見標題不對'); assert(Mail.build(ml({})).subject === 'N1 簽呈，輪到你簽核', '不該有標籤'); });
    test('郵件：機密公文不含主旨、人名與意見', () => { for (const event of Object.keys(Mail.EVENTS)) for (const urgent of [true, false]) { const m = ml({ event, urgent, says: sy, secret: true }), t = Mail.build(m).subject + Mail.html(m); for (const s of ['主旨甲', '某主管', '原因乙', '主任秘書', '意見丙']) assert(!t.includes(s), `${event} 洩漏「${s}」`); } const o = Mail.html(ml({ event: 'back', says: sy })); for (const s of ['主旨甲', '原因乙', '意見丙']) assert(o.includes(s), `非機密缺少「${s}」`); });
    test('郵件：內容中的符號不會變成網頁標籤', () => { assert(!Mail.html(ml({ title: '<img src=x>' })).includes('<img'), '沒有處理符號'); });
    /* 個資同意書 */
    const doc = Consent.current, d2 = { ...doc, ver: 'x2', lines: [[0, '', '新版']] };
    test('同意書：簽署後保存帳號、單位、時間與全文，不改到原資料', () => { const d = E.signConsent(db, 'u1', doc), r = E.consentOf(d, 'u1', doc.ver); assert(r.name === by(db.users, 'u1').name && r.unit && r.ver === doc.ver && r.at > 0, '紀錄不完整'); assert(JSON.stringify(d.consentDocs[doc.ver].lines) === JSON.stringify(doc.lines), '沒有保存全文'); assert(!E.consentOf(db, 'u1') && !E.consentOf(d, 'u2'), '影響到其他資料'); });
    test('同意書：跟著帳號，不記裝置，同一版不會重複簽', () => { const d = E.signConsent(db, 'u1', doc), e = E.signConsent(JSON.parse(JSON.stringify(d)), 'u1', doc); assert(e.consents.length === 1, '重複簽署'); assert(Object.keys(e.consents[0]).sort().join() === 'at,name,unit,user,ver', '記了其他資料'); });
    test('同意書：改版要重簽，舊紀錄保留；同版號不能改內容', () => { const d = E.signConsent(db, 'u1', doc); assert(!E.consentOf(d, 'u1', 'x2'), '新版不必簽'); const e = E.signConsent(d, 'u1', d2); assert(e.consents.length === 2 && e.consentDocs[doc.ver] && e.consentDocs.x2, '舊紀錄不見'); throws(() => E.signConsent(d, 'u2', { ...doc, lines: d2.lines }), '同版號可以改內容'); throws(() => E.signConsent(db, 'nobody', doc), '不存在的帳號可以簽'); });
  }
  const bad = results.filter(r => !r.ok);
  window.testResults = { total: results.length, failed: bad };
  document.getElementById('sum').textContent = `共 ${results.length} 項，通過 ${results.length - bad.length} 項，失敗 ${bad.length} 項`;
  for (const r of results) { const li = document.createElement('li'); li.textContent = (r.ok ? '✓ ' : '✗ ') + r.name + (r.ok ? '' : '：' + r.error); if (!r.ok) li.className = 'bad'; document.getElementById('out').append(li); }
})();
