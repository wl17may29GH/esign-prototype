/* 不需要 Node：用本機伺服器開 tests/ 就會執行。只測引擎與示範資料，不讀寫原型的 localStorage。 */
(function () {
  const E = Engine, by = E.by, results = [];
  const test = (name, fn) => { try { fn(); results.push({ name, ok: true }); } catch (e) { results.push({ name, ok: false, error: e.message }); } };
  const assert = (v, m) => { if (!v) throw new Error(m); };
  /* 與 app.js 第一次開啟時相同的示範資料 */
  const demo = () => [demoCo, demoBuy, demoItem, demoSplit, demoLevel, demoLetter, demoOwn, demoGen].reduce((d, f) => f(d), makeSeed());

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
    test('申請人可以撤回', () => { const r = start(), x = E.withdraw(r.db, r.id, 'u1'); assert(by(x.db.cases, x.id).status === 'withdrawn', '沒有撤回'); });
  }
  const bad = results.filter(r => !r.ok);
  window.testResults = { total: results.length, failed: bad };
  document.getElementById('sum').textContent = `共 ${results.length} 項，通過 ${results.length - bad.length} 項，失敗 ${bad.length} 項`;
  for (const r of results) { const li = document.createElement('li'); li.textContent = (r.ok ? '✓ ' : '✗ ') + r.name + (r.ok ? '' : '：' + r.error); if (!r.ok) li.className = 'bad'; document.getElementById('out').append(li); }
})();
