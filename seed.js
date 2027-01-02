/* CDORAF0048 的資料項目依使用者提供的畫面整理，名稱與排列重新設計，關卡順序取自流程圖，會簽與查閱規則依使用者說明。組織、人員與案件內容是示範資料。 */
(function (root) {
  const unit = (id, name, parent) => ({ id, name, parent });
  const user = (id, unit, name, level, o) => ({ id, unit, name, level, ...o });
  const YN = ['是', '否'], KIND = '00-22 公文（人事類，呈校長專用）';
  /* 要辦的事項與範例文字依秘書室範例頁（公文 00-22 的兩種申請，2026-12-30 讀取）整理 */
  const ITEMS = ['專任教師校外兼課', '教師兼任行政工作'], O = '○○○', PDF = ['其他相關資料（PDF）'];
  const K0 = { id: 'k0', label: '要辦的事項', type: 'select', options: ITEMS, required: true, wide: true }, SCENES = { field: 'k0', items: {
    [ITEMS[0]]: { files: PDF, preset: { a1: '【表單呈報】專任教師校外兼課申請單', a2: `一、兼課說明：\n（一）教師所屬單位：${O}\n（二）教師姓名：${O}\n（三）學校名稱：${O}\n（四）課程名稱：${O}\n（五）上課時數：每學期 ${O} 小時\n（六）兼課期間：${O}\n二、評估項目：\n（一）到職日期：${O}\n（二）前學年每週教學時數：${O} 小時\n（三）最近教學評量學院排名：${O}\n三、兼課理由說明：${O}\n四、呈核。` } },
    [ITEMS[1]]: { files: PDF, preset: { a1: '【表單呈報】教師兼任行政工作申請表', a2: `一、兼任行政工作說明：\n（一）教師所屬單位：${O}\n（二）教師姓名：${O}\n（三）兼任部門：${O}\n（四）平均每月工作時數：${O} 小時\n（五）預定完成期限：${O}\n二、兼任工作內容：${O}\n三、兼任工作成效評估：${O}\n四、呈核。` } } } };
  /* 選了事項，公文類別和業務類別就自動決定，不再詢問 */
  const byItem = (t) => { const g = i => t.fields.find(f => f.id === i); if (!g('k7') || !g('k8') || g('k0')) return false; t.fields.unshift(structuredClone(K0)); g('k7').derive = { field: 'k0', map: Object.fromEntries(ITEMS.map(x => [x, KIND])) }; g('k8').derive = { field: 'k0', map: Object.fromEntries(ITEMS.map(x => [x, '人事'])) }; t.scenes = structuredClone(SCENES); const n = g('k12'); if (n?.text.endsWith('nodeId=2925')) n.text = 'https://www.cgu.edu.tw/secretariat/Contents?nodeId=19915'; return true; };
  root.demoItem = function (db0) {
    const E = root.Engine, db = structuredClone(db0), f = E.by(db.forms, 'f48'), t = f && E.by(db.formTpls, f.formTpl); if (!t || !(t.fields.find(x => x.id === 'k7')?.options || []).includes(KIND)) return db;
    const live = E.state(db, f) === 'live'; return byItem(t) && live ? E.publish(db, 'f48') : db;
  };
  root.makeSeed = function () {
    const E = root.Engine;
    const t1 = Date.now();
    let db = {
      remind: { days: 3, every: 1 }, deps: [{ id: 'dep1', user: 'u3', to: 'u7', from: E.iso(t1), until: E.iso(t1 + 7 * 864e5) }],
      schema: 1, n: 100, seq: {}, numbering: E.NUM, formTpls: [], flowTpls: [], notes: [], cases: [],
      levels: ['承辦', '二級主管', '一級主管', '校長'],
      units: [unit('pres', '校長室', ''), unit('acad', '教務處', 'pres'), unit('reg', '註冊組', 'acad'), unit('gen', '總務處', 'pres'), unit('buy', '採購組', 'gen'), unit('acc', '主計室', 'pres'), unit('sec', '秘書室', 'pres'), unit('secd', '文書組', 'sec'), unit('hr', '人事室', 'pres')],
      users: [
        user('u1', 'reg', '註冊組承辦', 1, { window: true }), user('u2', 'reg', '註冊組組長', 2, { manager: true }), user('u3', 'acad', '教務長', 3, { manager: true }),
        user('u4', 'buy', '採購組窗口', 1, { window: true }), user('u5', 'buy', '採購組承辦', 1), user('u6', 'buy', '採購組組長', 2, { manager: true }), user('u7', 'gen', '總務長', 3, { manager: true }),
        user('u8', 'acc', '主計室窗口', 1, { window: true }), user('u9', 'acc', '主計室主任', 3, { manager: true }),
        user('u10', 'secd', '文書組窗口', 1, { window: true }), user('u11', 'secd', '文書組承辦', 1), user('u12', 'secd', '文書組組長', 2, { manager: true }), user('u13', 'sec', '主任秘書', 3, { manager: true }),
        user('u14', 'pres', '校長', 4, { manager: true }),
        user('u15', 'hr', '人事室窗口', 1, { window: true }), user('u16', 'hr', '人事室承辦', 1), user('u17', 'hr', '人事室主任', 3, { manager: true }), user('u19', 'hr', '人事室專門委員', 3),
        user('u18', '', '權責單位人員（示範）', 1, { admin: true })],
      forms: [
        { id: 'f48', code: 'CDORAF0048', name: '校內便簽', desc: '人事類公文，呈校長核定', numbering: '', versions: [], draft: {
          fields: [
            { id: 'k7', label: '公文類別', type: 'select', options: [KIND], required: true, wide: true },
            { id: 'k8', label: '業務類別', type: 'select', options: ['人事'], required: true },
            { id: 'k3', label: '機密程度', type: 'select', options: ['非機密', '機密'] },
            { id: 'a7', label: '業管單位', type: 'unit', required: true, derive: { field: 'k8', map: { 人事: 'hr' } } },
            { id: 'a1', label: '主旨', type: 'text', required: true, wide: true, hint: '一句話說明要辦什麼' },
            { id: 'a2', label: '說明', type: 'textarea', required: true, wide: true, hint: '適用：專任教師校外兼課申請單、教師兼任行政工作申請表' },
            { id: 'k12', label: '填寫範例', type: 'note', wide: true, text: 'https://www.cgu.edu.tw/president/Contents?nodeId=2925' },
            { id: 'a9', label: '附件', type: 'file', wide: true },
            { id: 'a5', label: '建議會簽單位', type: 'units', wide: true, alsoAt: ['s2'], hint: '主管簽核時可以調整' },
            { id: 'k11', label: '核准後也通知', type: 'users', wide: true, more: true },
            { id: 'k1', label: '優先權', type: 'select', options: ['一般'], more: true },
            { id: 'k9', label: '來源文號', type: 'text', more: true },
            { id: 'k10', label: '聯絡電話', type: 'text', more: true },
            { id: 'a6', label: '會辦業管單位', type: 'select', options: YN, required: true, derive: { field: 'k7', map: { [KIND]: '是' } } },
            { id: 'a10', label: '業管單位意見', type: 'textarea', wide: true, fillAt: 's4' },
            { id: 'a8', label: '送秘書室', type: 'select', options: YN, required: true, derive: { field: 'k7', map: { [KIND]: '是' } } },
            { id: 'k14', label: '秘書室意見', type: 'textarea', wide: true, fillAt: 's5' },
            { id: 'k15', label: '秘書室建議會簽單位', type: 'units', wide: true, fillAt: 's5' }],
          flow: [
            { id: 's1', name: '文件編號', type: 'auto', action: 'number' },
            { id: 's2', name: '主管審核', type: 'chain', level: 3, rules: [{ field: 'k7', op: 'eq', value: KIND, level: 3 }], allowReturn: true, allowAdd: true },
            { id: 's3', name: '會簽', type: 'counter', from: 'field', field: 'a5', mode: 'parallel', coTo: 'match', recheck: true, allowReturn: true, allowCounter: true, allowAdd: true, when: { field: 'a5', op: 'filled' } },
            { id: 's4', name: '業管單位', type: 'unit', from: 'field', field: 'a7', level: 3, rules: [{ field: 'k7', op: 'eq', value: KIND, level: 3 }], allowReturn: true, allowAdd: true, when: { field: 'a6', op: 'eq', value: '是' } },
            { id: 's5', name: '秘書室', type: 'unit', from: 'fixed', unit: 'secd', level: 3, rules: [{ field: 'k7', op: 'eq', value: KIND, level: 4 }], coField: 'k15', coAt: 2, coTo: 'match', allowReturn: true, allowAdd: true, when: { field: 'a8', op: 'eq', value: '是' } },
            { id: 's6', name: '分送收件者', type: 'auto', action: 'grant', userField: 'k11' },
            { id: 's7', name: '結案通知', type: 'auto', action: 'notify' }] } },
        { id: 'froom', code: 'DEMO-ROOM', name: '教室借用申請', desc: '借用教室與設備', numbering: '', versions: [], draft: {
          fields: [
            { id: 'b1', label: '活動名稱', type: 'text', required: true, wide: true }, { id: 'b2', label: '借用日期', type: 'date', required: true }, { id: 'b3', label: '人數', type: 'number', required: true },
            { id: 'b4', label: '所需設備', type: 'checks', options: ['投影機', '麥克風', '延長線'], wide: true },
            { id: 'b5', label: '借用時段', type: 'table', columns: ['教室', '起', '迄'], wide: true, required: true }],
          flow: [
            { id: 'r1', name: '編號', type: 'auto', action: 'number' }, { id: 'r2', name: '單位主管同意', type: 'chain', level: 2, rules: [], allowReturn: true },
            { id: 'r3', name: '採購組確認設備', type: 'person', user: 'u6', allowReturn: true, when: { field: 'b4', op: 'filled' } }, { id: 'r4', name: '通知申請人', type: 'auto', action: 'notify' }] } }]
    };
    byItem(db.forms[0].draft);
    for (const f of db.forms) { Object.assign(f, E.split(db, f.draft, f.name, f.id)); delete f.draft; }
    db.flowTpls.push({ id: 'tweasy', name: '單位主管核准流程', slots: [], flow: [{ id: 'e1', name: '編號', type: 'auto', action: 'number' }, { id: 'e2', name: '主管核准', type: 'chain', level: 2, rules: [], allowReturn: true, allowAdd: true }, { id: 'e3', name: '結案通知', type: 'auto', action: 'notify' }] });
    db = root.demoBuy(E.publish(E.publish(db, 'f48'), 'froom'));
    const H = 36e5, t0 = Date.now() - 50 * H;
    const step = (r, user, a) => { const c = E.by(r.db.cases, r.id), t = c.tasks.find(x => x.status === 'open' && x.user === user); r.db.now += 3 * H; return E.act(r.db, r.id, t.id, user, a); };
    db.now = t0;
    const base = { k0: ITEMS[0], k1: '一般', k3: '非機密', k7: KIND, k8: '人事', a5: [] }, ok = { type: 'approve' };
    let r = E.submit(db, 'f48', 'u1', { ...base, a1: '【校外兼課】專任教師一一六年度校外兼課申請', a2: '檢陳校外兼課申請單，請核示。' });
    r = step(r, 'u2', { ...ok, comment: '擬同意' }); r = step(r, 'u3', ok);
    r = step(r, 'u15', { type: 'assign', to: 'u16' }); r = step(r, 'u16', { ...ok, data: { a10: '時數符合規定。' } }); r = step(r, 'u17', ok);
    r = step(r, 'u10', { type: 'assign', to: 'u11' }); r = step(r, 'u11', { ...ok, comment: '建議加會主計室', data: { k14: '擬請核示。', k15: ['acc'] } });
    r.db.now = t0 - 60 * H;
    r = E.submit(r.db, 'f48', 'u1', { ...base, k0: ITEMS[1], a1: '【兼任行政】教師兼任行政工作申請', a2: '檢陳申請表，請核示。', a5: ['acc'] });
    r = step(r, 'u2', { ...ok, comment: '請加會採購組', data: { a5: ['acc', 'buy'] } });
    r.db.now = t0 + 30 * H;
    r = E.submit(r.db, 'froom', 'u1', { b1: '新生說明會彩排', b2: '', b3: '60', b4: ['投影機'], b5: [['A101', '13:00', '17:00']], ...{ b2: '2027-01-08' } });
    r.db.now = t0 + 40 * H;
    r.db = root.demoOffUnit(r.db); r.db.now = t0 + 42 * H; r.db = root.demoCo(r.db); r.db.demo2 = r.db.demo3 = r.db.demo4 = true;
    r.db = root.demoLevel(root.demoSplit(r.db)); r.db.demo5 = r.db.demo6 = true; r.db = root.demoLetter(r.db); r.db.demo7 = true; r.db = root.demoOwn(r.db); r.db.demo8 = true; r.db = root.demoGen(r.db); r.db.demo9 = true; r.db = root.demoSecret(r.db); r.db.demo10 = r.db.demo11 = true; r.db = root.demoBiz(r.db); r.db.demo12 = true; r.db = root.demoRoles(r.db); r.db.demo13 = r.db.demo14 = true; r.db = root.demoMore(r.db); r.db.demo15 = true; r.db = root.demoIn(r.db); r.db.demo17 = true; if (root.demoExchange) { r.db = root.demoExchange(r.db); r.db.demo16 = true; }
    return r.db;
  };
  /* 請購單：種類、主旨格式、說明重點、應附文件、經費別與核決層級依秘書室「公文」網頁和請購單範例頁（2026-12-30 讀取）整理，文字經過改寫。
     資訊中心的人員、欄位拆法、採購明細的欄，以及哪些附件設為必附，是示範設定。 */
  root.demoBuy = function (db0) {
    const E = root.Engine, db = structuredClone(db0); if (E.by(db.forms, 'fbuy')) return db;
    if (!E.by(db.units, 'it')) { db.units.push(unit('it', '資訊中心', 'pres')); db.users.push(user('u20', 'it', '資訊中心窗口', 1, { window: true }), user('u21', 'it', '資訊中心主任', 3, { manager: true })); }
    const FUND = ['部門預算', '校務發展計畫', '技術加值計畫'], EQ = '設備', PC = '電腦設備', RE = '試劑藥品', OT = '其他', FX = '維修', big = and => ({ field: 'q6', op: 'gt', value: '500000', and });
    const G = [
      { id: 'gbase', name: '基本欄位', fields: [
        { id: 'a1', label: '主旨', type: 'text', required: true, wide: true }, { id: 'a2', label: '說明', type: 'textarea', required: true, wide: true },
        { id: 'a9', label: '附件', type: 'file', wide: true }, { id: 'k3', label: '機密程度', type: 'select', options: ['非機密', '機密'], required: true },
        { id: 'k11', label: '核准後也通知', type: 'users', wide: true, more: true }] },
      { id: 'gfund', name: '經費來源', fields: [
        { id: 'q2', label: '經費來源', type: 'select', options: FUND, required: true, wide: true }, { id: 'q8', label: '計畫或預算代號', type: 'text', required: true }, { id: 'q6', label: '預算總額', type: 'number', required: true, hint: '單位為元' }] },
      { id: 'gitem', name: '採購明細', fields: [
        { id: 'q4', label: '採購品項', type: 'text', required: true, wide: true, hint: '會帶入主旨，例如 實驗用試劑藥品一批' },
        { id: 'q5', label: '採購明細', type: 'table', columns: ['請購單號', '品名', '數量', '單位', '預算金額'], required: true, wide: true }] }];
    for (const g of G) if (!E.by(db.formTpls, g.id)) db.formTpls.push({ ...structuredClone(g), group: true });
    const use = (g, f, o) => ({ ...structuredClone(E.by(E.by(G, g).fields, f)), src: g + '/' + f, ...o });
    const S = (o, files, mid, tail = [], pre = {}) => ({ preset: { a1: `【表單呈報】請購單－${o}－{採購品項}`, a2: ['一、檢附請購單及相關文件，如附件。', ...mid, '三、經費來源：{經費來源}（{計畫或預算代號}），預算合計 {預算總額} 元。', ...tail, '五、呈核。'].join('\n'), k3: '機密', ...pre }, files: ['請購單（PDF）*', '請購規格確認表（PDF，沒有可免附）', ...files] });
    const list = ['二、請購內容：', '{採購明細}'], why = ['四、用途：{用途}'];
    const d = {
      fields: [
        { id: 'q1', label: '要請購什麼', type: 'select', options: [EQ, PC, RE, OT, FX], required: true, wide: true },
        { id: 'q9', label: '故障設備名稱', type: 'text', required: true, wide: true, off: [EQ, PC, RE, OT] },
        use('gitem', 'q4'), use('gitem', 'q5'), use('gfund', 'q2'), use('gfund', 'q8'), use('gfund', 'q6'),
        { id: 'q7', label: '這筆預算是否已事先呈准', type: 'select', options: ['是', '否'], required: true, showIf: big({ field: 'q2', op: 'eq', value: FUND[0] }), hint: '部門預算超過 50 萬元才需要回答' },
        { id: 'q13', label: '核定設備案號', type: 'text', off: [RE, OT, FX] },
        { id: 'q10', label: '用途', type: 'text', wide: true, off: [FX] },
        { id: 'q11', label: '設備取得價值', type: 'number', required: true, off: [EQ, PC, RE, OT], showIf: { field: 'q6', op: 'gte', value: '100000' }, hint: '維修 10 萬元以上要填' },
        { id: 'q12', label: '歷年維修累計', type: 'number', required: true, off: [EQ, PC, RE, OT], showIf: { field: 'q6', op: 'gte', value: '100000' } },
        use('gbase', 'a1'), use('gbase', 'a2'), use('gbase', 'a9'), { id: 'a5', label: '建議會簽單位', type: 'units', wide: true, alsoAt: ['b2'], hint: '主管簽核時可以調整' }, use('gbase', 'k3'), use('gbase', 'k11')],
      scenes: { field: 'q1', items: {
        [EQ]: S(EQ, ['核准簽呈（PDF，視個案）'], [...list, '核定設備案號：{核定設備案號}'], why),
        [PC]: S(EQ, ['MIS 輸出說明表單（如有）', '需要性審查文件（全校整體項目要附核准依據）', '電腦軟硬體增設需求說明表（如適用）'], [...list, '核定設備案號：{核定設備案號}'], why, { a5: ['it'] }),
        [RE]: S(RE, ['核定清單（視個案）', '請購紀錄明細（視個案）', '研究經費收支明細表（視個案）'], list, why),
        [OT]: S(OT, ['核定清單（視個案）'], list, why),
        [FX]: S(FX, ['修復單（PDF）*', '報價單（PDF）*', '預算明細表（PDF）', '固定資產價值佐證（PDF）'], ['二、{故障設備名稱}故障，需要維修，內容如下：', '{採購明細}'], ['四、設備取得價值 {設備取得價值} 元，歷年維修累計 {歷年維修累計} 元。']) } },
      flow: [
        { id: 'b1', name: '文件編號', type: 'auto', action: 'number' },
        { id: 'b2', name: '主管審核', type: 'chain', level: 2, rules: [{ field: 'q2', op: 'eq', value: FUND[0], level: 3 }], allowReturn: true, allowAdd: true },
        { id: 'b3', name: '會簽', type: 'counter', from: 'field', field: 'a5', mode: 'parallel', coTo: 'match', recheck: true, allowReturn: true, allowAdd: true, when: { field: 'a5', op: 'filled' } },
        { id: 'b4', name: '秘書室', type: 'unit', from: 'fixed', unit: 'secd', level: 3, rules: [{ field: 'q7', op: 'eq', value: '否', level: 4 }], coTo: 'match', allowReturn: true, allowAdd: true, when: { field: 'q2', op: 'ne', value: FUND[2] } },
        { id: 'b5', name: '分送總務處與收件者', type: 'auto', action: 'grant', units: ['gen'], userField: 'k11' },
        { id: 'b6', name: '結案通知', type: 'auto', action: 'notify' }] };
    db.forms.push({ id: 'fbuy', code: 'DEMO-BUY', name: '請購單', desc: '設備、電腦、試劑藥品、維修等請購（示範）', numbering: '', versions: [], ...E.split(db, d, '請購單', 'fbuy') });
    return E.publish(db, 'fbuy');
  };
  /* 校內便簽拆分（使用者 2026-12-30 指示）：簽呈由校長核決、便簽由一級主管核決，用途不同的申請各自獨立。
     兼課、兼任行政的欄位依秘書室範例頁的說明項目拆出，簽呈、便簽的主旨開頭與說明結構依範例頁；填寫方式、必填與示範單位人員是示範設定。 */
  root.demoSplit = function (db0) {
    const E = root.Engine; let db = structuredClone(db0); const has = (k, id) => !!E.by(db[k], id);
    if (!has('units', 'eng')) { db.units.push(unit('eng', '工學院', 'pres'), unit('mech', '機械工程學系', 'eng')); db.users.push(user('u22', 'mech', '機械系承辦', 1, { window: true }), user('u23', 'mech', '機械系主任', 2, { manager: true }), user('u24', 'eng', '工學院院長', 3, { manager: true })); }
    if (!has('formTpls', 'gteach')) db.formTpls.push({ id: 'gteach', name: '教師資料', group: true, fields: [{ id: 't1', label: '教師所屬單位', type: 'unit', required: true }, { id: 't2', label: '教師姓名', type: 'text', required: true }] });
    const use = (g, f, o) => { const x = E.by(db.formTpls, g)?.fields.find(x => x.id === f); return { ...structuredClone(x || {}), id: f, src: g + '/' + f, ...o }; };
    const O = '○○○', base = { a1: o => use('gbase', 'a1', o), a2: o => use('gbase', 'a2', o), a9: () => use('gbase', 'a9'), k3: () => use('gbase', 'k3', { more: false }), k11: () => use('gbase', 'k11') };
    const co = { id: 'a5', label: '建議會簽單位', type: 'units', wide: true, hint: '主管簽核時可以調整' }, sec = { id: 'k15', label: '秘書室建議會簽單位', type: 'units', wide: true };
    const all = (preset, files) => ({ field: '', items: { '*': { preset: { k3: '機密', ...preset }, files } } });
    const forms = [
      { id: 'tfsign', name: '簽呈', fields: [base.a1(), base.a2({ hint: '核准後需要用印時，請寫明印信名稱、位置和數量' }), base.a9(), co, { id: 'a7', label: '需要審核的業管單位', type: 'unit', more: true, hint: '需要業管單位審核時才選' }, base.k3(), base.k11(), sec],
        scenes: all({ a1: `【簽呈】擬請同意${O}，呈核`, a2: `一、緣由與依據：${O}\n二、擬請同意事項：${O}\n三、呈核。` }, []) },
      { id: 'tfmemo', name: '便簽', fields: [base.a1(), base.a2(), base.a9(), co, base.k3(), base.k11()],
        scenes: all({ a1: `【便簽】${O}`, a2: `一、背景與事實：${O}\n二、擬請辦理事項：${O}\n三、呈核。` }, []) },
      { id: 'tfout', name: '專任教師校外兼課申請單', fields: [{ id: 'n1', label: '提出時間', type: 'note', wide: true, text: '請在學期開始前一個月提出。' }, use('gteach', 't1'), use('gteach', 't2'),
        { id: 'h1', label: '兼課內容', type: 'heading' }, { id: 'o1', label: '兼課學校', type: 'text', required: true }, { id: 'o2', label: '課程名稱', type: 'text', required: true }, { id: 'o3', label: '每學期上課時數', type: 'number', required: true }, { id: 'o4', label: '兼課開始日', type: 'date', required: true }, { id: 'o5', label: '兼課結束日', type: 'date', required: true },
        { id: 'h2', label: '評估項目', type: 'heading' }, { id: 'o6', label: '到職日期', type: 'date', required: true }, { id: 'o7', label: '前學年每週教學時數', type: 'number', required: true }, { id: 'o8', label: '最近教學評量學院排名', type: 'text', required: true }, { id: 'o9', label: '兼課理由', type: 'textarea', required: true, wide: true },
        base.a1(), base.a9(), co, base.k3(), base.k11(), sec], scenes: all({ a1: '【表單呈報】專任教師校外兼課申請單', a5: ['acad'] }, ['其他相關資料（PDF）']) },
      { id: 'tfjob', name: '教師兼任行政工作申請表', fields: [{ id: 'n1', label: '提出單位', type: 'note', wide: true, text: '由兼任行政工作的部門主管提出，以一學年一聘辦理。' }, use('gteach', 't1'), use('gteach', 't2'),
        { id: 'h1', label: '兼任內容', type: 'heading' }, { id: 'j1', label: '兼任部門', type: 'unit', required: true }, { id: 'j2', label: '平均每月工作時數', type: 'number', required: true }, { id: 'j3', label: '預定開始日', type: 'date', required: true }, { id: 'j4', label: '預定完成日', type: 'date', required: true }, { id: 'j5', label: '兼任工作內容', type: 'textarea', required: true, wide: true }, { id: 'j6', label: '兼任工作成效評估', type: 'textarea', required: true, wide: true },
        base.a1(), base.a9(), co, base.k3(), base.k11(), sec], scenes: all({ a1: '【表單呈報】教師兼任行政工作申請表' }, ['其他相關資料（PDF）']) }];
    const slot = (id, label, type) => ({ id, label, type }), S5 = slot('xa5', '建議會簽單位', 'units'), S11 = slot('xk11', '核准後也通知', 'users'), S15 = slot('xk15', '秘書室建議會簽單位', 'units');
    const st = (biz, top) => [
      { id: 'c1', name: '文件編號', type: 'auto', action: 'number' }, { id: 'c2', name: top ? '主管審核' : '主管核決', type: 'chain', level: 3, rules: [], allowReturn: true, allowAdd: true },
      { id: 'c3', name: '會簽', type: 'counter', from: 'field', field: 'xa5', mode: 'parallel', coTo: 'match', recheck: true, allowReturn: true, allowAdd: true, when: { field: 'xa5', op: 'filled' } }, ...biz,
      ...(top ? [{ id: 'c5', name: '秘書室', type: 'unit', from: 'fixed', unit: 'secd', level: 4, rules: [], coField: 'xk15', coAt: 2, coTo: 'match', allowReturn: true, allowAdd: true }] : []),
      { id: 'c6', name: '分送收件者', type: 'auto', action: 'grant', userField: 'xk11' }, { id: 'c7', name: '結案通知', type: 'auto', action: 'notify' }];
    const unitStage = o => ({ id: 'c4', name: '業管單位', type: 'unit', level: 3, rules: [], allowReturn: true, allowAdd: true, ...o });
    const flows = [
      { id: 'twpres', name: '呈校長核決流程', slots: [S5, slot('xa7', '需要審核的業管單位', 'unit'), S15, S11], flow: st([unitStage({ from: 'field', field: 'xa7', when: { field: 'xa7', op: 'filled' } })], true) },
      { id: 'twhr', name: '人事類申請流程（呈校長核決）', slots: [S5, S15, S11], flow: st([unitStage({ name: '人事室審核', from: 'fixed', unit: 'hr' })], true) },
      { id: 'twhead', name: '一級主管核決流程', slots: [S5, S11], flow: st([], false) }];
    for (const t of forms) if (!has('formTpls', t.id)) db.formTpls.push(t);
    for (const t of flows) if (!has('flowTpls', t.id)) db.flowTpls.push(t);
    const docs = [['fsign', 'SIGN', '簽呈', '呈校長核決的公文', 'tfsign', 'twpres', '一般公文'], ['fmemo', 'MEMO', '便簽', '不必呈校長，由一級主管核決', 'tfmemo', 'twhead', '一般公文'], ['fout', 'HR-OUT', '專任教師校外兼課申請單', '專任教師到校外兼課，呈校長核決', 'tfout', 'twhr', '人事'], ['fjob', 'HR-JOB', '教師兼任行政工作申請表', '教師兼任行政工作，呈校長核決', 'tfjob', 'twhr', '人事']];
    for (const [id, code, name, desc, formTpl, flowTpl, cat] of docs) if (!has('forms', id)) {
      const doc = { id, code: 'DEMO-' + code, name, desc, cat, numbering: '', versions: [], formTpl, flowTpl, map: {}, fill: flowTpl === 'twhead' ? {} : { k15: 'c5' }, also: { a5: ['c2'] } };
      db.forms.push(doc); E.autoMap(db, doc); db = E.publish(db, id);
    }
    const cat = (id, c) => { const f = E.by(db.forms, id); if (f) f.cat ||= c; }; cat('fbuy', '採購'); cat('froom', '場地'); cat('f48', '一般公文');
    const old = E.by(db.forms, 'f48'); if (old) { old.off = true; old.offNote = '「校內便簽」已拆成獨立表單，請到「開新公文」選擇簽呈、便簽或其他申請'; }
    return db;
  };
  /* 使用者 2026-12-30 修正：一級或二級主管核決的用便簽，其他用簽呈。簽呈的三種核決者依秘書室網頁 00-01、00-02、00-03。
     副校長是示範人員；呈副校長時先經主任秘書，是示範設定。 */
  root.demoLevel = function (db0) {
    const E = root.Engine; let db = structuredClone(db0); const get = (k, id) => E.by(db[k], id);
    if (!get('users', 'u25')) db.users.push(user('u25', 'pres', '副校長', 3));
    const plan = [
      { doc: 'fsign', form: 'tfsign', flow: 'twpres', label: '由誰核決', options: ['校長', '副校長', '主任秘書'], hint: '一級或二級主管核決的，請改用便簽', name: '呈校長、副校長或主任秘書流程', desc: '由校長、副校長或主任秘書核決',
        edit: w => { const s = w.flow.find(x => x.id === 'c5'); if (!s) return; Object.assign(s, { level: 3, skipOwn: true, rules: [{ field: 'xk20', op: 'eq', value: '校長', level: 4 }] }); w.flow.splice(w.flow.indexOf(s) + 1, 0, { id: 'c8', name: '副校長核決', type: 'person', user: 'u25', allowReturn: true, allowAdd: true, when: { field: 'xk20', op: 'eq', value: '副校長' } }); } },
      { doc: 'fmemo', form: 'tfmemo', flow: 'twhead', label: '由誰核決', options: ['一級主管', '二級主管'], hint: '要呈校長、副校長或主任秘書的，請改用簽呈', name: '一級或二級主管核決流程', desc: '由一級或二級主管核決',
        edit: w => { const s = w.flow.find(x => x.id === 'c2'); if (s) Object.assign(s, { level: 3, rules: [{ field: 'xk20', op: 'eq', value: '二級主管', level: 2 }] }); } }];
    for (const p of plan) {
      const d = get('forms', p.doc), t = get('formTpls', p.form), w = get('flowTpls', p.flow); if (!d || !t || !w || t.fields.some(f => f.id === 'k20')) continue;
      const live = d.formTpl === p.form && d.flowTpl === p.flow && E.state(db, d) === 'live';
      t.fields.unshift({ id: 'k20', label: p.label, type: 'select', options: p.options, required: true, wide: true, hint: p.hint });
      w.slots.unshift({ id: 'xk20', label: p.label, type: 'select', options: [...p.options] }); w.name = p.name; p.edit(w); d.desc = p.desc;
      if (live) { d.map.xk20 = 'k20'; db = E.publish(db, p.doc); }
    }
    return db;
  };
  /* 公函：欄位、選項、常用語與防呆取自使用者的 eFormalDoc 專案（公函製作模組）。
     核決者依秘書室網頁：公函稿、業洽函稿在 00-01（校長核決）；研發、技合的公函稿在 00-05（一級主管核決）；學院部分發函由院長核決（A0-01 等）。
     核准後由總收發發文，依總務處文書收發網頁的發文流程（以上 2026-12-30 讀取）。欄位拆法、必填與總收發人員是示範設定。 */
  root.demoLetter = function (db0) {
    const E = root.Engine; let db = structuredClone(db0); const has = (k, id) => !!E.by(db[k], id);
    /* 全校共用編號；已送出的公文保留原編號 */
    db.numbering ||= E.NUM; db.forms.forEach(f => { f.numbering = ''; });
    if (!has('units', 'gdoc')) { db.units.push(unit('gdoc', '文書收發', 'gen')); db.users.push(user('u26', 'gdoc', '總收發承辦人', 1, { window: true })); }
    const UP = '教育部上行文', PD = '校外平行文或下行文', CL = '校內業務接洽便函', SEND = '只發文', REPLY = '只回文', BOTH = '發文與回文', FM = [UP, PD], C1 = [CL];
    const use = (f, o) => ({ ...structuredClone(E.by(E.by(db.formTpls, 'gbase')?.fields || [], f) || {}), id: f, src: 'gbase/' + f, ...o });
    const T = (id, label, type, o) => ({ id, label, type, ...o }), one = (id, label, options, o) => T(id, label, 'select', { options, ...o });
    const on = { field: 'l0', op: 'filled', value: '' }, l1 = (...no) => no.reduceRight((and, v) => ({ field: 'l1', op: 'ne', value: v, ...(and ? { and } : {}) }), null);
    const body = { ...on, and: l1(REPLY) }, snd = { field: 'l1', op: 'filled', value: '', and: l1(REPLY) }, rep = { field: 'l1', op: 'filled', value: '', and: l1(SEND) }, both = { field: 'l1', op: 'eq', value: BOTH }, M = { more: true }, sec = v => ({ field: 'l10', op: 'ne', value: '無', and: { field: 'l10', op: 'filled', value: '', ...(v ? { and: { field: 'l11', op: 'eq', value: v } } : {}) } });
    const fields = [
      one('l0', '公函類別', [UP, PD, CL], { required: true, wide: true }),
      one('k20', '由誰核決', ['校長', '一級主管或院長'], { required: true, wide: true, hint: '公函稿通常由校長核決。研發、技合的公函稿由一級主管核決，學院的實習或課程類發函由院長核決' }),
      one('l3', '發文方式', ['紙本', '電子'], { required: true, wide: true, off: C1 }),
      one('l1', '用途', [SEND, REPLY, BOTH], { required: true, wide: true, off: FM, hint: '「發文與回文」會把原便函和回覆印在同一張' }),
      T('h1', '發文內容', 'heading', { off: FM, showIf: both }),
      T('c7', '原便函發文日期', 'date', { off: FM, showIf: both }), T('c8', '原便函字號', 'text', { off: FM, showIf: both }),
      T('c3', '受文者', 'text', { required: true, wide: true, off: FM, showIf: snd }),
      T('a1', '主旨', 'textarea', { required: true, wide: true, showIf: body }),
      T('a2', '說明', 'textarea', { wide: true, showIf: body, hint: '可用 一、（一）1、（1）甲、（甲）六層項次，版面會自動縮排。單獨一行輸入 [分頁] 可以強制換頁' }),
      T('l5', '正本', 'textarea', { required: true, off: C1, hint: '多個對象用頓號、逗號或換行分開' }), T('l6', '副本', 'textarea', { off: C1, hint: '多個對象用頓號、逗號或換行分開' }),
      one('c5', '覆文狀態', ['待覆', '免覆'], { required: true, off: FM, showIf: snd }), T('c6', '待覆日期', 'date', { required: true, off: FM, showIf: { field: 'c5', op: 'eq', value: '待覆' } }),
      T('h2', '回文內容', 'heading', { off: FM, showIf: rep }),
      T('r3', '收文日期', 'date', { off: FM, showIf: rep }), T('r4', '收文時間', 'text', { off: FM, showIf: rep, hint: '例如 09:30' }),
      T('r7', '覆文受文者', 'text', { required: true, wide: true, off: FM, showIf: rep }),
      T('r1', '覆文主旨', 'textarea', { required: true, wide: true, off: FM, showIf: rep }), T('r2', '覆文說明', 'textarea', { wide: true, off: FM, showIf: rep }),
      T('r8', '覆文經辦部門', 'text', { off: FM, showIf: rep }), T('r9', '覆文經辦人', 'text', { off: FM, showIf: rep }), T('r10', '覆文電話', 'text', { off: FM, showIf: rep }), T('r11', '覆文附件欄文字', 'text', { off: FM, showIf: rep }),
      one('r12', '銷案狀態', ['銷案', '待覆'], { required: true, off: FM, showIf: rep }), T('r13', '覆文待覆日期', 'date', { required: true, off: FM, showIf: { field: 'r12', op: 'eq', value: '待覆' } }),
      use('a9'), T('a5', '建議會簽單位', 'units', { wide: true, hint: '主管簽核時可以調整' }), use('k3', { label: '簽核機密程度', src: undefined, more: false }),
      T('h3', '公函上的其他資訊', 'heading', M),
      one('l9', '速別', ['普通件', '速件', '最速件'], { ...M, wide: true, off: C1 }), one('l10', '密等', ['無', '密', '機密', '極機密', '絕對機密'], { ...M, wide: true, off: C1 }),
      one('l11', '解密條件', ['本件至某年某月某日解密', '本件於公布時解密', '其他'], { ...M, wide: true, off: C1, showIf: sec() }), T('l12', '解密日期', 'date', { ...M, off: C1, showIf: sec('本件至某年某月某日解密') }), T('l13', '其他解密條件', 'text', { ...M, wide: true, off: C1, showIf: sec('其他') }),
      T('l14', '附件欄文字', 'text', { ...M, wide: true, showIf: body, hint: '印在公函上的文字，例如 如主旨、計畫書乙份。空白時公函會印「無」' }),
      T('l15', '地址', 'text', { ...M, wide: true, off: C1 }), T('c4', '發文經辦部門', 'text', { ...M, off: FM, showIf: snd }),
      T('l16', '承辦人', 'text', { ...M, showIf: body }), T('l17', '電話（分機）', 'text', { ...M, showIf: body }), T('l18', '傳真', 'text', { ...M, off: C1 }), T('l19', '電子信箱', 'text', { ...M, off: C1 }),
      one('m1', '便函類別', ['A', 'B', 'C'], { ...M, off: FM }), one('m2', '便函機密別', ['非機密', '機密'], { ...M, off: FM }), T('m3', '處理日數', 'number', { ...M, off: FM }), T('m4', '預定保存期限', 'text', { ...M, off: FM, hint: '例如 5年' }), T('m5', '檔號', 'text', { ...M, off: FM }), T('m6', '銷案日期', 'date', { ...M, off: FM }),
      T('l20', '用印需求', 'textarea', { ...M, wide: true, hint: '核准後需要用印時，請寫明文件、印信名稱、位置（頁碼）和數量' }), use('k11'),
      T('k15', '秘書室建議會簽單位', 'units', { wide: true }),
      T('l7', '發文日期', 'date', { required: true, showIf: { ...on, and: l1(REPLY, BOTH) }, hint: '會印在公函上' }), T('r5', '覆文日期', 'date', { required: true, off: FM, showIf: rep, hint: '會印在便函上' })];
    fields.forEach(f => { if (f.src === undefined) delete f.src; });
    const f0 = ['來函（PDF，如有）'], formal = { k3: '機密', l9: '普通件', l10: '無', l15: '桃園市龜山區文化一路259號', l16: '{申請人}' };
    const O = '○○○', letter = {
      kinds: { [UP]: 'up', [PD]: 'par', [CL]: 'contact' }, spacing: { a1: false, a2: true, r1: false, r2: true },
      phrases: { up: { a1: ['檢陳', '請鑒核。'] }, par: { a1: ['檢送', '請查照。'] }, contact: { a1: ['洽請協助進行', '檢送', '請查照。', '請惠予協助辦理。'], a2: ['一、依據', '二、隨文檢附', '三、如有疑義，請洽經辦人員。'], r1: ['已完成', '復貴單位', '，請查照。'], r2: ['一、依貴單位', '二、相關資料已'] } },
      demo: {
        up: { a1: `檢陳本校${O}計畫書乙份，請鑒核。`, a2: `一、依據教育部${O}年${O}月${O}日${O}字第${O}號函辦理。\n二、本校為提升教學品質，深化數位學習成效，特研擬本計畫。\n三、隨函檢附計畫書及經費明細表各乙份。`, l5: '教育部', l6: '本校秘書室、研發處', l14: '如主旨' },
        par: { a1: '檢送本校與貴校合作計畫合約書草案，請查照。', a2: '一、依據雙方合作籌備會議決議辦理。\n二、請貴校審閱確認後回復。\n三、如有疑義，請洽本校經辦人員。', l5: '○○大學', l6: '本校研發處、總務處', l14: '合約書草案乙份' },
        contact: { c3: '○○處○○組', a1: '洽請協助進行新進教師公文系統權限設定開通事宜。', a2: '一、本校預計新增教師3名，需提早開通系統權限。\n二、檢附新進教師名單與處室對照表各乙份。', r7: '○○處○○組', r1: '已完成新進教師公文系統權限設定開通，請查照。', r2: '一、依貴單位便函辦理。\n二、系統帳號已寄送予各新進教師，即可登入使用。' } } };
    if (!has('formTpls', 'tfletter')) db.formTpls.push({ id: 'tfletter', name: '公函', fields, letter, scenes: { field: 'l0', items: { [UP]: { preset: { ...formal }, files: f0 }, [PD]: { preset: { ...formal }, files: f0 }, [CL]: { preset: { k3: '機密', c4: '{申請單位}', l16: '{申請人}' }, files: f0 } } } });
    const slot = (id, label, type, o) => ({ id, label, type, ...o }), ret = { allowReturn: true, allowAdd: true };
    if (!has('flowTpls', 'twletter')) db.flowTpls.push({ id: 'twletter', name: '公函發文流程', slots: [slot('xk20', '由誰核決', 'select', { options: ['校長', '一級主管或院長'] }), slot('xa5', '建議會簽單位', 'units'), slot('xk15', '秘書室建議會簽單位', 'units'), slot('xk11', '核准後也通知', 'users')], flow: [
      { id: 'g2', name: '主管審核', type: 'chain', level: 3, rules: [], ...ret },
      { id: 'g3', name: '會簽', type: 'counter', from: 'field', field: 'xa5', mode: 'parallel', coTo: 'match', recheck: true, ...ret, when: { field: 'xa5', op: 'filled' } },
      { id: 'g5', name: '秘書室', type: 'unit', from: 'fixed', unit: 'secd', level: 4, rules: [], coField: 'xk15', coAt: 2, coTo: 'match', ...ret, when: { field: 'xk20', op: 'eq', value: '校長' } },
      { id: 'g9', name: '總收發發文', type: 'unit', from: 'fixed', unit: 'gdoc', level: 0, rules: [], allowReturn: true, allowCounter: false },
      { id: 'g6', name: '分送收件者', type: 'auto', action: 'grant', userField: 'xk11' }, { id: 'g7', name: '結案通知', type: 'auto', action: 'notify' }] });
    if (!has('forms', 'fletter')) {
      const doc = { id: 'fletter', code: 'DEMO-LETTER', name: '公函', desc: '教育部上行文、校外行文、校內業務接洽便函', cat: '一般公文', numbering: '', versions: [], formTpl: 'tfletter', flowTpl: 'twletter', map: {}, fill: { k15: 'g5', l7: 'g9', r5: 'g9' }, also: { a5: ['g2'] } };
      db.forms.splice(db.forms.findIndex(f => f.id === 'fmemo') + 1 || db.forms.length, 0, doc); E.autoMap(db, doc); db = E.publish(db, 'fletter');
    }
    return db;
  };
  /* 使用者 2026-12-30 決定：秘書室自辦的公文都不必再送秘書室自審。已停用的公文不動 */
  root.demoOwn = function (db0) {
    const E = root.Engine; let db = structuredClone(db0); const inSec = id => { for (let u = E.by(db.units, id), n = 0; u && n < 20; u = E.by(db.units, u.parent), n++) if (u.id === 'sec') return true; return false; };
    const live = db.forms.filter(f => E.state(db, f) === 'live').map(f => f.id), hit = [];
    for (const w of db.flowTpls) { const us = db.forms.filter(f => f.flowTpl === w.id); if (us.length && us.every(f => f.off)) continue; for (const s of w.flow) if (s.type === 'unit' && s.from !== 'field' && inSec(s.unit) && s.skipOwn == null) { s.skipOwn = true; hit.push(w.id); } }
    for (const id of live) if (hit.includes(E.by(db.forms, id).flowTpl)) db = E.publish(db, id);
    return db;
  };
  /* 獨立表單第一批：人事、採購、總務（使用者 2027-01-01 決定獨立）。主旨、填寫項目、附件與核決者依秘書室網頁及各範例頁（2027-01-01 讀取）整理。
     示範設定：欄位的填寫方式與必填、申請單位核到哪一級、總務處由哪一組承辦、事務組人員。
     電話申請單依秘書室範例頁與總務處空白表單，記者入校申請單依總務處空白表單（2027-01-01 讀取）。
     only：只補指定的公文，供舊資料升級用。 */
  root.demoGen = function (db0, only) {
    const E = root.Engine; let db = structuredClone(db0); const has = (k, id) => !!E.by(db[k], id);
    if (!has('units', 'aff')) { db.units.push(unit('aff', '事務組', 'gen')); db.users.push(user('u27', 'aff', '事務組窗口', 1, { window: true }), user('u28', 'aff', '事務組組長', 2, { manager: true })); }
    /* 高教深耕子計畫主持人：教務長、國際長由使用者指定，其餘三位與子計畫名稱待提供，先用示範人員 */
    if ((!only || only.includes('fhesp')) && !has('units', 'intl')) db.units.push(unit('intl', '國際處', 'pres'));
    if (!only || only.includes('fhesp')) for (const u of [user('u29', 'intl', '國際處承辦', 1, { window: true }), user('u30', 'intl', '國際長', 3, { manager: true }), user('u31', '', '子計畫三主持人（待指定）', 3), user('u32', '', '子計畫四主持人（待指定）', 3), user('u33', '', '子計畫五主持人（待指定）', 3)]) if (!has('users', u.id)) db.users.push(u);
    const SUB = ['子計畫一', '子計畫二', '子計畫三', '子計畫四', '子計畫五'];
    const base = f => ({ ...structuredClone(E.by(E.by(db.formTpls, 'gbase')?.fields || [], f) || {}), id: f, src: 'gbase/' + f }), R = { required: true }, W = { wide: true }, RW = { ...R, ...W };
    const T = (id, label, type = 'text', o = R) => ({ id, label, type, ...o }), one = (id, label, options, o = R) => T(id, label, 'select', { options, ...o }), H = (id, label) => T(id, label, 'heading', {}), N = (id, label, text) => T(id, label, 'note', { text, ...W });
    const is = (field, value) => ({ field, op: 'eq', value });
    const TOP = ['總務長', '主任秘書', '校長'], top = (src, map) => one('k20', '由誰核決', TOP, { ...RW, derive: { field: src, map } });
    const why = ['無合約品項', '合約最小訂購量大於需求', '合約交貨天數過長', '合約品項不符需求'];
    const V8 = ['對本職工作有不良影響', '有損學校或教師形象', '洩漏公務機密', '營私舞弊', '職務上不當利益輸送', '支用公款或不當利用學校公物', '違反教育中立', '危害教師安全或健康'];
    const NL = '增設專用外線或國際電話', NI = '增設國內或內線電話', XL = '撤銷線路', AE = '增設副機', ME = '遷移副機', XE = '撤銷副機', SC = '公務群組簡碼', MB = '手機', OE = '其他', TEL = [NL, NI, XL, AE, ME, XE, SC, MB, OE], off = (...on) => TEL.filter(x => !on.includes(x));
    const forms = [
      { id: 'fpart', cat: '人事', code: 'HR-PART', name: '專任教師校外兼職評估表', desc: '檢討教師校外兼職情形，由人事室主管核決', flow: 'twhrc', files: ['其他相關資料（PDF）'], fields: [
        N('n1', '提出時間', '依專任教師兼職辦法，系所應於每學年度終了時檢討教師校外兼職情形。'), { ...T('t1', '教師所屬單位', 'unit'), src: 'gteach/t1' }, { ...T('t2', '教師姓名'), src: 'gteach/t2' },
        H('h1', '兼職說明'), T('p1', '兼職機關（構）名稱'), T('p2', '兼任職務名稱'), T('p3', '每週兼職時數', 'number'), T('p4', '已核准兼職開始日', 'date'), T('p5', '已核准兼職結束日', 'date'), T('p6', '兼職酬勞或學術回饋金', 'number', { ...R, hint: '單位為元' }),
        H('h2', '評估項目'), T('p7', '每週授課時數', 'number'), one('p8', '符合基本授課時數二分之一及工作要求', YN), T('p9', '有下列哪些疑慮', 'checks', { options: V8, ...W, hint: '都沒有就不用勾選' }), one('p10', '是否同意繼續兼職', ['同意', '不同意'])] },
      { id: 'furg', cat: '採購', code: 'BUY-URG', name: '急用自購申請檢查表', desc: '部門經費 3 萬元以下的急用自購；超過 3 萬元請用簽呈', flow: 'twurg', a1: '【表單呈報】急用自購申請檢查表－{自購品項}', files: ['預算來源佐證*', '合約查詢畫面', '材料圖片'], fields: [
        T('u1', '需求單位', 'unit'), T('u2', '自購品項'), T('u3', '數量'), T('q6', '預算金額', 'number', { ...R, hint: '單位為元。2 萬元以下由總務長核決，超過 2 萬到 3 萬元由主任秘書核決', max: 30000, over: 0, limit: '必須大於 0 且不超過 3 萬元；超過 3 萬元請改用簽呈' }), T('u4', '急用需求說明', 'textarea', RW), one('u5', '無法用合約採購的原因', why, RW), T('u6', '不符需求的原因', 'text', { ...RW, showIf: is('u5', why[3]) })] },
      /* 使用者 2027-01-01 指定：2 萬元以下、不含差旅費與國外講者鐘點費，由子計畫主持人核決。填寫項目是示範設定 */
      { id: 'fhesp', cat: '計畫經費', code: 'HESP-EXP', name: '高教深耕業務費申請執行單', desc: '2 萬元以下的業務費，由子計畫主持人核決；不含差旅費、國外講者鐘點費', flow: 'twhesp', a1: '【表單呈報】高教深耕業務費申請執行－{業務費項目}', files: ['經費明細或報價單'], fields: [
        one('d1', '子計畫', SUB, { ...RW, hint: '會送這個子計畫的主持人核決' }), T('d2', '計畫或預算代號'), T('d3', '業務費項目'), T('q6', '申請金額', 'number', { ...R, hint: '單位為元，上限 2 萬元', max: 20000, over: 0, limit: '必須大於 0 且不超過 2 萬元；超過 2 萬元請改用簽呈' }),
        one('d4', '是否包含差旅費或國外講者鐘點費', ['不包含', '包含'], { ...R, deny: ['包含'], limit: '：這兩項不在授權範圍，請改用簽呈' }), T('d5', '用途說明', 'textarea', RW)] },
      { id: 'fsci', cat: '採購', code: 'BUY-SCI', name: '小額科研採購申請單', desc: '科研採購超過 15 萬元、未滿 100 萬元', flow: 'twsci', a1: '【表單呈報】小額科研採購申請單－{擬購項目}', files: ['核定清單（PDF）*', '報價單（PDF）*', '合約查詢畫面（資材類）', '材料圖片（資材類）'], fields: [
        T('u1', '需求單位', 'unit'), T('s1', '計畫主持人'), T('s2', '計畫案號'), T('s3', '擬購項目'), T('q6', '預算金額', 'number', { ...R, hint: '單價乘以數量的總價，單位為元。50 萬元以下由總務長核決，超過 50 萬元由校長核決', max: 999999, over: 150000, limit: '必須超過 15 萬元、未滿 100 萬元' }), T('s4', '自購需求說明', 'textarea', { ...RW, hint: '說明無法以請購辦理的原因' }),
        one('s5', '是否屬於資材類', YN), one('u5', '無法用合約採購的原因', why, { ...RW, showIf: is('s5', '是') }), T('u6', '不符需求的原因', 'text', { ...RW, showIf: { ...is('s5', '是'), and: is('u5', why[3]) } }),
        N('n1', '訂約提醒', '需要和廠商訂約時，請另以業洽函把合約送法務室，再用用印申請單辦理用印。')] },
      { id: 'fneed', cat: '採購', code: 'BUY-NEED', name: '請購需要分析表', desc: '校務發展計畫、高教深耕計畫的設備需求分析', flow: 'twneed', scene: 'd1', items: { 校務發展計畫: '【表單呈報】校務發展計畫請購需要分析表－{核定案號}', 高教深耕計畫: '【表單呈報】高教深耕計畫請購需要分析表－{核定案號}' },
        files: ['MIS 請購規範（PDF）*', '廠商報價單（PDF）*', '獨家供應規格分析比較彙整表（獨家必附）', '獨家供應檢討表（政府補助款達門檻時）', '用電申請單（耗電量 500W 以下免附）', '固定資產佐證資料（擴充或汰舊時）', '研究用冰箱購置申請表（購置冰箱時）'], fields: [
        one('d1', '計畫別', ['校務發展計畫', '高教深耕計畫'], RW), T('d2', '核定案號'), T('d3', '項目名稱'), T('q6', '預算金額', 'number', { ...R, hint: '單價乘以數量，單位為元。50 萬元以下由主任秘書核決，超過 50 萬元由校長核決' }), one('d4', '項目類型', ['新購', '擴充', '汰舊']), T('d5', '預計減損年月', 'text', { ...R, showIf: is('d4', '汰舊'), hint: '例如 116 年 6 月' }),
        H('h1', '應用在教學課程'), T('d6', '課程名稱', 'text', {}), T('d7', '修課人數', 'number', {}), T('d8', '教學動用率', 'text', {}), H('h2', '應用在研究'), T('d9', '研究主題', 'text', {}), T('d10', '研究人數', 'number', {}), T('d11', '研究動用率', 'text', {}),
        H('h3', '其他'), T('d12', '其他用途', 'textarea', W), T('d13', '類似設備比較', 'textarea', W), one('d14', '是否為獨家規格或報價', YN, { ...RW, hint: '指定單一廠牌型號就屬於獨家。非獨家要附至少 3 家合格廠商資料' }), T('d15', '選擇獨家設備的原因', 'textarea', { ...RW, showIf: is('d14', '是') })] },
      { id: 'fsole', cat: '採購', code: 'BUY-SOLE', name: '獨家供應檢討表', desc: '三校政府補助款案件，150 萬元以上，呈校長核決', flow: 'twsole', files: ['3 家不同廠牌的報價單及型錄*', '廠商勾選蓋印回傳的請購規範*'], a1: '【表單呈報】三校政府補助款案件獨家供應檢討表－{擬購設備品名}', fields: [
        T('e1', '擬購設備品名'), T('e2', '指定獨家供應廠商'), T('e3', '預算來源'), T('q6', '預算金額', 'number', { ...R, hint: '單位為元', over: 1499999, limit: '必須是 150 萬元以上' }), T('e4', '獨家原因', 'textarea', { ...RW, hint: '說明詢問過哪些廠牌、為何只有一家符合' }), T('e5', '其他廠牌不符的原因', 'textarea', RW), T('e6', '使用相同設備的學術或研究單位', 'textarea', W), T('e7', '設備用途與規格特點', 'textarea', RW)] },
      { id: 'fpow', cat: '總務', code: 'GA-POW', name: '用電申請表', desc: '設備用電與插座需求', flow: 'twga', scene: 'w1', items: { 有增設緊急插座: '【表單呈報】用電申請表（含增設緊急插座）', 無增設緊急插座: '【表單呈報】用電申請表（無增設緊急插座）' }, files: ['設備用電規格型錄*', '插座配置空間規劃圖（視個案）'], fields: [
        one('w1', '是否增設緊急插座', ['有增設緊急插座', '無增設緊急插座'], RW), top('w1', { 有增設緊急插座: '校長', 無增設緊急插座: '總務長' }), T('w2', '使用人'), T('w3', '聯絡分機'), T('w4', '設備名稱'), T('w5', '設置地點'), T('w6', '電壓（V）', 'number'), T('w7', '電流（A）', 'number'), T('w8', '功率（W）', 'number'),
        T('w9', '需要性說明', 'textarea', { ...RW, hint: '增設緊急插座時，請詳述必要性' }), T('w10', '緊急插座數量', 'number', { ...R, off: ['無增設緊急插座'] }), one('w11', '插座需求', ['使用現有插座', '增設普通插座', '其他'], { ...R, off: ['有增設緊急插座'] }), T('w12', '普通插座數量', 'number', { ...R, off: ['有增設緊急插座'], showIf: is('w11', '增設普通插座') }), T('w13', '其他插座需求', 'text', { ...R, off: ['有增設緊急插座'], showIf: is('w11', '其他') })] },
      { id: 'fair', cat: '總務', code: 'GA-AIR', name: '室內獨立空調裝設申請單', desc: '中央空調無法滿足需求時申請，呈校長核決', flow: 'twgap', fields: [
        T('v1', '使用人'), T('v2', '聯絡分機'), T('v3', '設置地點', 'text', { ...RW, hint: '大樓、樓層與研究室名稱' }), T('v4', '使用坪數', 'number'), T('v5', '環境人數', 'number'), T('v6', '大型設備台數', 'number'), T('v7', '每週使用天數', 'number'), T('v8', '每日使用時數', 'number'),
        T('v9', '符合哪些裝設要件', 'checks', { ...RW, options: ['獨立或專業空間，中央空調無法有效供應', '需維持恆溫或設備需 24 小時運轉', '非供應時段仍有研究實驗需求，且獨立空調較經濟', '多項儀器為主要熱源，改善後室溫仍達 27℃ 以上'], hint: '至少要符合一項' }), T('v10', '申請理由', 'textarea', RW)] },
      { id: 'fcarp', cat: '總務', code: 'GA-VIP', name: '貴賓入校停車申請單', desc: '貴賓來訪停車，可申請保留車位', flow: 'twga', files: ['簽呈（視個案）'], fields: [
        one('x1', '是否需要保留車位', ['需要', '不需要'], RW), top('x1', { 需要: '主任秘書', 不需要: '總務長' }), T('x2', '申請單位聯絡人'), T('x3', '聯絡電話或分機'), T('x4', '來訪單位'), T('x5', '來訪目的'), T('x6', '來訪日期', 'date'), T('x7', '貴賓與車號', 'table', { ...RW, columns: ['貴賓姓名', '車號'] }), T('x8', '停車地點', 'text', { ...W, hint: '依貴賓來訪地點選相近車位' }), T('x9', '預留車位與導引事項', 'textarea', { ...RW, showIf: is('x1', '需要') }), T('x10', '備註', 'text', W)] },
      { id: 'ftick', cat: '總務', code: 'GA-TICK', name: '汽機車停車計時票領用申請單', desc: '供訪客來賓使用的停車計時票', flow: 'twtick', files: ['簽呈（視個案）'], fields: [
        T('y1', '申請單位窗口'), T('y2', '用途說明', 'text', RW), T('y3', '領用數量', 'number', { ...R, hint: '單位為本', over: 0, limit: '必須大於 0' }), one('y4', '一個月內是否領用過', YN, { ...R, hint: '一個月內領用過，或這次領用 2 本以上，要呈一級主管' }), T('y5', '備註', 'text', W)] },
      { id: 'fhost', cat: '總務', code: 'GA-HOST', name: '學人招待所訂宿申請單', desc: '邀請的貴賓學者住宿，由總務長核決', flow: 'twgad', fields: [
        N('n1', '適用對象', '各單位邀請的貴賓學者，包括訪問、演講、講座、客座教授或授課。'), T('z1', '申請部門', 'unit'), T('z2', '部門代號'), T('z3', '住宿人員姓名', 'text', RW), T('z4', '入住日期', 'date'), T('z5', '退房日期', 'date'), T('z6', '住宿天數', 'number'), T('z7', '客房間數', 'number')] },
      { id: 'fdorm', cat: '總務', code: 'GA-DORM', name: '教職員工單身宿舍申請單', desc: '申請住宿或退宿', flow: 'twdorm', scene: 'm1', items: { 申請: '【表單呈報】長庚大學教職員工單身宿舍申請單', 退宿: '【表單呈報】長庚大學教職員工單身宿舍退宿申請單' }, itemFiles: { 申請: ['申請人照片*'] }, fields: [
        one('m1', '要辦理', ['申請', '退宿'], RW), T('m2', '申請人姓名'), T('m3', '申請人單位', 'unit'), T('m4', '分機', 'text', { ...R, off: ['退宿'] }), T('m5', '手機', 'text', { ...R, off: ['退宿'] }), T('m6', '常用電子郵件', 'text', { ...RW, off: ['退宿'] }), one('m7', '已閱讀並同意住宿須知', ['是'], { ...R, off: ['退宿'] }),
        one('m8', '私人物品已清空', ['是'], { ...R, off: ['申請'], hint: '房間清空後才能送出' }), T('m9', '預計歸還鑰匙日期', 'date', { ...R, off: ['申請'] }), T('m10', '預計歸還鑰匙時間', 'text', { ...R, off: ['申請'], hint: '例如 14:00' })] },
      { id: 'fcar', cat: '總務', code: 'GA-CAR', name: '派車單', desc: '派車需求，由一級主管核決', flow: 'twcar', a1: '【表單呈報】長庚大學派車單', fields: [
        N('n1', '送出前', '請先洽總務處專人確認派車需求。'), T('r1', '使用人'), T('r2', '使用目的'), T('r3', '開始日期', 'date'), T('r4', '結束日期', 'date'), T('r5', '起點'), T('r6', '目的地'), T('r7', '候車地點')] },
      { id: 'ftel', cat: '總務', code: 'GA-TEL', name: '電話申請單', desc: '線路、副機、公務群組簡碼與手機申請', flow: 'twga', scene: 'e1', items: Object.fromEntries(TEL.map(x => [x, '【表單呈報】電話申請單'])), files: ['電話配置圖（視個案）'], fill: { e20: 'c4', e21: 'c4', e22: 'c4' }, fields: [
        one('e1', '申請類別', TEL, RW), one('k20', '由誰核決', ['總務長', '校長'], { ...RW, derive: { field: 'e1', map: { [NL]: '校長', [NI]: '總務長', [AE]: '總務長', [ME]: '總務長', [XE]: '總務長', [MB]: '校長' } }, hint: '專用外線、國際電話和手機由校長核決；內線和國內電話由總務長核決' }),
        T('e2', '使用人'), T('e3', '分機'), T('e4', '職稱'), T('e5', '部門代號'),
        one('e6', '申請線路等級', ['專用外線', '甲級（國際長途）'], { ...R, off: off(NL) }), one('e7', '申請線路等級', ['乙級（國內長途）', '丙級（市區電話）', '丁級（內部專用）'], { ...R, off: off(NI) }), T('e8', '線數', 'number', { ...R, over: 0, limit: '必須大於 0', off: off(NL, NI, XL) }),
        T('e9', '撤銷的電話號碼', 'text', { ...R, off: off(XL) }), T('e10', '副機號碼', 'text', { ...R, off: off(AE, ME, XE) }), one('e11', '簡碼要辦理', ['申請', '撤銷'], { ...R, off: off(SC) }), T('e12', '要撤銷的簡碼', 'text', { ...R, off: off(SC), showIf: is('e11', '撤銷') }), T('e13', '申請內容', 'text', { ...RW, off: off(MB, OE) }),
        T('e14', '原設置地點', 'text', { ...RW, off: off(ME), hint: '大樓、樓層與室名' }), T('e15', '設置地點', 'text', { ...RW, off: [SC, MB], hint: '大樓、樓層與室名；遷移副機請填新地點' }), T('e16', '希望裝設或拆遷日期', 'date', {}), T('e17', '申請理由', 'textarea', { ...RW, hint: '請詳述需求' }),
        T('e20', '擬分配號碼', 'text', {}), T('e21', '分配後尚餘線路數', 'number', {}), T('e22', '預定施工完成日期', 'date', {})] },
      { id: 'fpress', cat: '總務', code: 'GA-PRESS', name: '新聞媒體記者入校採訪照相申請單', desc: '媒體入校採訪或拍照，經秘書室審核後由總務長核決', flow: 'twpress', fields: [
        N('n1', '送出時間', '請在採訪前三日完成簽核並送達總務處。'), T('g1', '申請單位聯絡人'), T('g2', '分機'), T('g3', '手機'), T('g4', '受訪單位'), T('g5', '媒體公司名稱'), T('g6', '車號', 'text', {}), T('g7', '來訪目的', 'textarea', RW), T('g8', '入校日期', 'date'), T('g9', '入校時間', 'text', { ...R, hint: '例如 14:00' }),
        one('g10', '是否預留車位', ['不用', '要預留'], R), T('g11', '預留車位數', 'number', { ...R, over: 0, limit: '必須大於 0', showIf: is('g10', '要預留') }), T('g12', '車位地點', 'text', { ...R, showIf: is('g10', '要預留') }), one('g13', '引導方式', ['自行派員引導', '警衛室協助引導'], { showIf: is('g10', '要預留') }),
        one('g14', '是否需要通報', ['不需要', '需要'], R), T('g15', '通報聯絡人', 'text', { ...R, showIf: is('g14', '需要') }), T('g16', '通報聯絡人手機', 'text', { ...R, showIf: is('g14', '需要') }), T('g17', '備註', 'text', W)] }];
    const slot = (id, label, type, o) => ({ id, label, type, ...o }), S20 = slot('xk20', '由誰核決', 'select', { options: TOP }), S5 = slot('xa5', '建議會簽單位', 'units'), S11 = slot('xk11', '核准後也通知', 'users'), S15 = slot('xk15', '秘書室建議會簽單位', 'units'), SQ = slot('xq6', '預算金額', 'number');
    const ret = { allowReturn: true, allowAdd: true }, big = value => ({ field: 'xq6', op: 'gt', value });
    const un = (id, name, u, level = 3, o) => ({ id, name, type: 'unit', from: 'fixed', unit: u, level, rules: [], ...ret, ...o }), sec = (level, o) => un('c5', '秘書室', 'secd', level, { coField: 'xk15', coAt: 2, coTo: 'match', skipOwn: true, ...o });
    const st = (mid, o = {}) => [{ id: 'c1', name: '文件編號', type: 'auto', action: 'number' }, { id: 'c2', name: '主管審核', type: 'chain', level: 3, rules: [], ...ret, ...o.head },
      { id: 'c3', name: '會簽', type: 'counter', from: 'field', field: 'xa5', mode: 'parallel', coTo: 'match', recheck: true, ...ret, when: { field: 'xa5', op: 'filled' } }, ...mid,
      { id: 'c6', name: '分送收件者', type: 'auto', action: 'grant', userField: 'xk11', ...(o.units ? { units: o.units } : {}) }, { id: 'c7', name: '結案通知', type: 'auto', action: 'notify' }];
    const flows = [
      { id: 'twhrc', name: '人事室核決流程', slots: [S5, S11], flow: st([un('c4', '人事室核決', 'hr')]) },
      { id: 'twga', name: '總務處審核流程（總務長、主任秘書或校長核決）', slots: [S20, S5, S15, S11], flow: st([un('c4', '總務處審核', 'aff'), sec(3, { rules: [{ field: 'xk20', op: 'eq', value: '校長', level: 4 }], when: { field: 'xk20', op: 'ne', value: '總務長' } })]) },
      { id: 'twgap', name: '總務處審核後呈校長核決流程', slots: [S5, S15, S11], flow: st([un('c4', '總務處審核', 'aff'), sec(4)]) },
      { id: 'twgad', name: '總務長核決流程', slots: [S5, S11], flow: st([un('c4', '總務處核決', 'aff')]) },
      { id: 'twurg', name: '急用自購流程', slots: [SQ, S5, S15, S11], flow: st([un('c4', '總務處審核', 'buy'), sec(3, { when: big('20000') })]) },
      { id: 'twhesp', name: '高教深耕子計畫主持人核決流程', slots: [slot('xd1', '子計畫', 'select', { options: SUB }), S5, S15, S11], flow: st([sec(2, { name: '秘書室審核' }), { id: 'c8', name: '子計畫主持人核決', type: 'person', from: 'field', field: 'xd1', hosts: { [SUB[0]]: 'unit:acad', [SUB[1]]: 'unit:intl', [SUB[2]]: 'user:u31', [SUB[3]]: 'user:u32', [SUB[4]]: 'user:u33' }, ...ret }]) },
      { id: 'twsci', name: '小額科研採購流程', slots: [SQ, S5, S15, S11], flow: st([un('c4', '總務處審核', 'buy'), sec(4, { when: big('500000') })]) },
      { id: 'twneed', name: '依金額呈主任秘書或校長流程', slots: [SQ, S5, S15, S11], flow: st([sec(3, { rules: [{ ...big('500000'), level: 4 }] })]) },
      { id: 'twsole', name: '主管審核後呈校長核決流程', slots: [S5, S15, S11], flow: st([sec(4)]) },
      { id: 'twtick', name: '計時票領用流程', slots: [slot('xy3', '領用數量', 'number'), slot('xy4', '一個月內是否領用過', 'select', { options: [...YN] }), S5, S11], flow: st([un('c4', '總務處核決', 'aff')], { head: { level: 2, rules: [{ field: 'xy3', op: 'gte', value: '2', level: 3 }, { field: 'xy4', op: 'eq', value: '是', level: 3 }] } }) },
      { id: 'twdorm', name: '單身宿舍流程', slots: [slot('xm1', '要辦理', 'select', { options: ['申請', '退宿'] }), S5, S11], flow: st([un('c8', '事務組初審', 'aff', 2, { when: { field: 'xm1', op: 'eq', value: '申請' } }), un('c9', '人事室審核', 'hr', 2, { when: { field: 'xm1', op: 'eq', value: '申請' } }), un('c4', '事務組核決', 'aff', 2)], { head: { level: 2 } }) },
      { id: 'twcar', name: '一級主管核決並通知總務處流程', slots: [S5, S11], flow: st([], { units: ['gen', 'aff'], head: { name: '主管核決' } }) },
      { id: 'twpress', name: '秘書室審核後由總務長核決流程', slots: [S5, S11], flow: st([un('c8', '秘書室審核', 'secd', 3, { skipOwn: true }), un('c4', '總務處核決', 'aff')]) }];
    if (only) { const keep = forms.filter(f => only.includes(f.id)), need = keep.map(f => f.flow); forms.splice(0, forms.length, ...keep); flows.splice(0, flows.length, ...flows.filter(w => need.includes(w.id))); }
    return root.addDocs(db, forms, flows);
  };
  /* 把表單與流程的簡寫展開成範本並發布；已經有的不動。co 是預先帶入的會簽單位，always 表示範例要求以機密陳核（只提示，仍可改） */
  root.addDocs = function (db0, forms, flows) {
    const E = root.Engine; let db = db0; const has = (k, id) => !!E.by(db[k], id), W = { wide: true }, T = (id, label, type, o) => ({ id, label, type, ...o });
    const base = f => ({ ...structuredClone(E.by(E.by(db.formTpls, 'gbase')?.fields || [], f) || {}), id: f, src: 'gbase/' + f });
    for (const w of flows) if (!has('flowTpls', w.id)) db.flowTpls.push(w);
    for (const f of forms) {
      if (has('forms', f.id)) continue;
      const w = E.by(db.flowTpls, f.flow), viaSec = w.slots.some(s => s.id === 'xk15'), one1 = k => ({ preset: { a1: f.items?.[k] || f.a1 || `【表單呈報】${f.name}`, k3: '機密', ...(f.co ? { a5: Array.isArray(f.co) ? f.co : f.co[k] || [] } : {}) }, files: [...(f.itemFiles?.[k] || []), ...(f.files || [])] });
      if (!has('formTpls', 't' + f.id)) db.formTpls.push({ id: 't' + f.id, name: f.name, fields: [...structuredClone(f.fields), base('a1'), base('a9'), T('a5', '建議會簽單位', 'units', { ...W, hint: '主管簽核時可以調整' }), { ...base('k3'), more: false, ...(f.always ? { hint: '秘書室的範例要求這張表單以機密陳核' } : {}) }, base('k11'), ...(viaSec ? [T('k15', '秘書室建議會簽單位', 'units', W)] : [])],
        scenes: { field: f.scene || '', items: f.scene ? Object.fromEntries(Object.keys(f.items).map(k => [k, one1(k)])) : { '*': one1() } } });
      const doc = { id: f.id, code: 'DEMO-' + f.code, name: f.name, desc: f.desc, cat: f.cat, numbering: '', versions: [], formTpl: 't' + f.id, flowTpl: f.flow, map: Object.fromEntries(w.slots.map(s => [s.id, s.id.slice(1)]).filter(([, id]) => f.fields.some(x => x.id === id))), fill: { ...(viaSec ? { k15: 'c5' } : {}), ...f.fill }, also: { a5: ['c2'] } };
      db.forms.push(doc); E.autoMap(db, doc); db = E.publish(db, f.id);
    }
    return db;
  };
  /* 每張公文都要有機密程度；沒有的補上，使用中的公文一併發布新版 */
  root.demoSecret = function (db0) {
    const E = root.Engine; let db = structuredClone(db0);
    for (const { id } of db0.forms) {
      const doc = E.by(db.forms, id), t = E.by(db.formTpls, doc.formTpl); if (!t || t.fields.some(E.isSecret)) continue;
      const live = E.state(db, doc) === 'live';
      t.fields.push({ id: E.by(t.fields, 'k3') ? 'k3s' : 'k3', label: '機密程度', type: 'select', options: ['非機密', '機密'], required: true });
      if (live) db = E.publish(db, id);
    }
    return db;
  };
  /* 使用者 2027-01-01 決定：業管審核用在表單，通用公文先隱藏；各表單的業管單位由系統維護單位調整。
     哪幾關算業管關卡依現有流程標示 */
  root.demoBiz = function (db0) {
    const E = root.Engine; let db = structuredClone(db0); const live = db.forms.filter(f => E.state(db, f) === 'live').map(f => f.id), hit = [];
    const mark = { twpres: ['c4'], twhr: ['c4'], twhrc: ['c4'], twga: ['c4'], twgap: ['c4'], twgad: ['c4'], twurg: ['c4'], twsci: ['c4'], twtick: ['c4'], twdorm: ['c8', 'c9', 'c4'], twpress: ['c4'] };
    for (const [w, ids] of Object.entries(mark)) for (const s of E.by(db.flowTpls, w)?.flow || []) if (ids.includes(s.id) && s.type === 'unit' && s.biz == null) { s.biz = true; hit.push(w); }
    for (const id of live) if (hit.includes(E.by(db.forms, id).flowTpl)) db = E.publish(db, id);
    return db;
  };
  /* 使用者 2027-01-01 指定：資訊中心維護系統、秘書室維護公文表單、總務處維護收件窗口。原本個人的「可設計與發布」改由單位決定 */
  root.demoRoles = function (db0) {
    const E = root.Engine, db = structuredClone(db0), has = id => !!E.by(db.units, id), x = E.by(db.users, 'u18');
    db.roles ||= { sys: ['it'].filter(has), form: ['sec'].filter(has), win: ['gen'].filter(has) };
    if (x?.admin && !x.unit && has('sec')) Object.assign(x, { unit: 'sec', name: '秘書室表單維護人員（示範）' });
    db.users.forEach(u => { delete u.admin; }); delete db.bizUnits;
    db.audit ||= (db.bizLog || []).map(l => ({ ...l, kind: 'biz' })); delete db.bizLog;
    return db;
  };
  /* 示範：會簽單位附檔並由主管退回，回到發動會簽的主管 */
  root.demoCo = function (db) {
    const E = root.Engine, ok = { type: 'approve' }; let r = E.submit(db, 'f48', 'u1', { k0: ITEMS[0], k1: '一般', k3: '非機密', k7: KIND, k8: '人事', a5: ['acc'], a9: ['兼課申請單.pdf'], a1: '【會簽示範】專任教師校外兼課申請', a2: '檢陳申請單，請核示。' });
    for (const [u, a] of [['u2', ok], ['u3', ok], ['u8', { ...ok, comment: '鐘點費計算請再確認。', files: ['鐘點費試算表.xlsx'] }], ['u9', { type: 'back', comment: '請補充鐘點費來源後再送會簽。' }]]) {
      const t = E.by(r.db.cases, r.id).tasks.find(x => x.status === 'open' && x.user === u); if (r.db.now) r.db.now += 36e5; r = E.act(r.db, r.id, t.id, u, a);
    }
    delete r.db.now;
    return r.db;
  };
  /* 示範：層級足夠但不是該單位主管的人正要核決 */
  root.demoOffUnit = function (db) {
    const E = root.Engine; let r = E.submit(db, 'f48', 'u1', { k0: ITEMS[0], k1: '一般', k3: '非機密', k7: KIND, k8: '人事', a5: [], a1: '【核決提醒示範】專任教師校外兼課申請', a2: '檢陳申請單，請核示。' });
    for (const [u, a] of [['u2', { type: 'approve' }], ['u3', { type: 'approve' }], ['u15', { type: 'assign', to: 'u19' }]]) {
      const t = E.by(r.db.cases, r.id).tasks.find(x => x.status === 'open' && x.user === u); if (r.db.now) r.db.now += 36e5; r = E.act(r.db, r.id, t.id, u, a);
    }
    delete r.db.now;
    return r.db;
  };
})(typeof window === 'undefined' ? globalThis : window);
