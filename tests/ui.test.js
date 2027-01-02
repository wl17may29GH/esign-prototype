/* 畫面測試：在 iframe 開啟原型並實際點選、輸入。網址帶 ?uitest，使用獨立的資料，不影響平常使用的內容。 */
(async function () {
  const KEY = 'esign-proto-1-test', results = [];
  for (const k of [KEY, 'esign-pt-test', 'esign-nav-test', 'esign-theme-test']) localStorage.removeItem(k);
  const frame = document.createElement('iframe'); document.body.append(frame);
  const assert = (v, m) => { if (!v) throw new Error(m); };
  const wait = (ms = 30) => new Promise(r => setTimeout(r, ms));
  let n = 0, base, errors = [];
  const win = () => frame.contentWindow, doc = () => win().document;
  const $ = s => doc().querySelector(s), $$ = s => [...doc().querySelectorAll(s)];
  const state = () => JSON.parse(localStorage.getItem(KEY)), db = () => state().db, by = (l, id) => l.find(x => x.id === id);
  async function load(s, hash = 'todo') {
    if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY);
    await new Promise(r => { frame.onload = r; frame.src = `../index.html?uitest&n=${++n}#${hash}`; });
    win().addEventListener('error', e => errors.push(e.message)); win().addEventListener('unhandledrejection', e => errors.push(String(e.reason))); await wait();
  }
  async function click(s) { const e = typeof s === 'string' ? $(s) : s; if (!e) throw new Error(`找不到 ${s}`); e.click(); await wait(); }
  /* 每次重畫後都重新找輸入框，逐字輸入，和真人打字一樣 */
  async function type(s, text) { for (const ch of text) { const e = $(s); if (!e) throw new Error(`找不到 ${s}`); e.focus(); e.setRangeText(ch, e.selectionStart, e.selectionEnd, 'end'); e.dispatchEvent(new (win().Event)('input', { bubbles: true })); await wait(5); } }
  async function choose(s, v) { const e = $(s); if (!e) throw new Error(`找不到 ${s}`); e.value = v; e.dispatchEvent(new (win().Event)('input', { bubbles: true })); e.dispatchEvent(new (win().Event)('change', { bubbles: true })); await wait(); }
  const set = async (e, v) => { e.value = v; e.dispatchEvent(new (win().Event)('input', { bubbles: true })); await wait(5); };
  const go = async h => { win().location.hash = h; await wait(60); };
  const h1 = () => $('h1')?.textContent || '', main = () => $('#main').textContent, as = id => choose('#who', id);
  /* 已登入、全部帳號都簽過同意書 */
  const ready = (me = 'u1', edit) => { const s = structuredClone(base); Object.assign(s.ui, { me, on: 1 }); s.db.consentDocs = { '2025-04-08': { ver: '2025-04-08', title: '同意書', lines: [[0, '', '測試']] } }; s.db.consents = s.db.users.map(u => ({ user: u.id, name: u.name, unit: '', ver: '2025-04-08', at: 1 })); edit?.(s); return s; };
  /* 依畫面標出的錯誤補滿必填欄位，直到送得出去；回傳新公文 */
  async function submit(form, title) {
    const had = new Set(db().cases.map(c => c.id)); await go('new'); await pickForm(form);
    for (let i = 0; i < 12 && $('[data-a=submit]'); i++) { await click('[data-a=submit]'); for (const f of $$('.f.bad')) { const e = f.querySelector('textarea,input:not([type=checkbox]):not([type=file])'); if (e) await set(e, e.type === 'number' ? '1' : e.type === 'date' ? '2027-01-15' : title); else f.querySelector('.seg button,.checks input')?.click(); await wait(5); } }
    await wait(60); const c = db().cases.find(x => !had.has(x.id)); assert(c, `沒有送出：${$('.err')?.textContent || $$('.f.bad').map(f => f.dataset.box)}`); return c.id;
  }
  const pickForm = async id => { const s = `[data-a=fill][data-id=${id}]`; if (!$(s)) await click('[data-a=nc][data-v=一般公文]'); await click(s); };
  const kase = id => by(db().cases, id), open = id => kase(id).tasks.find(t => t.status === 'open');
  const view = async id => { await go('todo'); if ($('#main [data-a=close]')) await click('#main [data-a=close]'); await click(`[data-a=open][data-id="${id}"]`); };
  const ok = id => $(`[data-a=do][data-t=${id}]`);
  async function test(name, fn) { errors = []; try { await fn(); assert(!errors.length, `頁面錯誤：${errors[0]}`); results.push({ name, ok: true }); } catch (e) { results.push({ name, ok: false, error: e.message }); } document.getElementById('sum').textContent = `執行中…${results.length}`; }

  await load(null); base = state();

  await test('登入：未登入只看得到登入頁', async () => { await load(base, 'org'); assert(h1() === '登入' && !$('#side a') && !$('#tabs a'), '看得到其他內容'); });
  await test('同意書：首次登入要簽，沒勾選不能簽，簽完才進入', async () => {
    await load(base); await choose('#lu', 'u2'); await click('[data-a=login]'); assert(h1() === '個人資料提供同意書' && !$('#side a'), '沒有要求簽署');
    await click('[data-a=agree]'); assert($('#cke') && !db().consents, '沒勾選也能簽'); await click('#ck'); await click('[data-a=agree]');
    assert(h1().startsWith('輪到我') && db().consents.length === 1 && db().consents[0].user === 'u2' && db().consentDocs['2025-04-08'].lines.length > 20, '紀錄不完整');
    await click('[data-a=logout]'); assert(h1() === '登入', '沒有登出'); await click('[data-a=login]'); assert(h1().startsWith('輪到我'), '重複要求簽署'); });
  await test('同意書：不同意就登出，沒有留下紀錄', async () => { await load(base); await click('[data-a=login]'); await click('[data-a=logout]'); assert(h1() === '登入' && !db().consents, '仍可使用'); });
  await test('同意書：只有系統維護單位看得到全部紀錄', async () => { await load(ready('u1'), 'consent'); assert(h1() !== '個資同意書', '一般人員可以進入'); await as('u21'); await go('consent'); assert(h1() === '個資同意書' && $$('#main tbody tr').length === db().users.length, '清單不完整'); await click('[data-a=cview][data-u=u2]'); assert($('#dlg').open && $('#dlg').textContent.includes(by(db().users, 'u2').name), '沒有開啟'); await click('[data-a=nodlg]'); assert(!$('#dlg').open && !$('#dlg').innerHTML, '沒有關閉'); });
  await test('搜尋：逐字輸入不會顛倒，游標留在原處', async () => { await load(ready(), 'new'); await type('input[type=search]', '調課'); const e = $('input[type=search]'); assert(e.value === '調課' && doc().activeElement === e, `變成「${e.value}」`); assert(main().includes('調課申請單'), '找不到結果'); });
  await test('搜尋：選字途中不重畫，選定後才更新', async () => { await load(ready(), 'new'); const e = $('input[type=search]'), I = win().InputEvent; e.focus(); e.value = 'ㄉ'; e.dispatchEvent(new I('input', { bubbles: true, isComposing: true })); await wait(); assert($('input[type=search]') === e, '選字途中重畫了'); e.value = '調課'; e.dispatchEvent(new (win().CompositionEvent)('compositionend', { bubbles: true })); await wait(); assert(main().includes('調課申請單'), '沒有更新'); });
  await test('開新公文：草稿自動保存，換人看不到，本人還在', async () => { await load(ready(), 'new'); await pickForm('fsign'); await set($('#fill-fsign-a1'), '草稿甲'); await as('u2'); assert(!state().ui.fill.fsign, '換人還看得到'); await as('u1'); assert(state().ui.fill.fsign.a1 === '草稿甲', '草稿不見'); });
  await test('開新公文：必填沒填不能送出', async () => { await load(ready(), 'new'); const k = db().cases.length; await pickForm('fsign'); await set($('#fill-fsign-a1'), ''); await click('[data-a=submit]'); assert($$('.f.bad').length && db().cases.length === k, '可以送出'); });
  await test('送出：出現在追蹤，可撤回，不顯示「復原」', async () => { await load(ready()); const id = await submit('fsign', '測試甲'); assert(h1() && win().location.hash === '#track', '沒有到追蹤'); assert($('#toast').textContent.includes('撤回修改') && !$('[data-a=takeback]'), '提示不對'); assert(!state().ui.fill.fsign, '草稿沒有清掉'); await click('[data-a=pull]'); assert(open(id).user === 'u1', '沒有撤回'); });
  await test('簽核：核准後可復原，復原後回到待辦', async () => { await load(ready()); const id = await submit('fsign', '測試乙'); assert(open(id).user === 'u2', '第一關不對'); await as('u2'); await view(id); await click(ok('approve')); assert(open(id).user !== 'u2' && $('[data-a=takeback]'), '沒有核准或不能復原'); await click('[data-a=takeback]'); await wait(60); assert(open(id).user === 'u2', '沒有復原'); });
  await test('簽核：核准後開始輸入，就不能再復原', async () => { await load(ready()); const id = await submit('fsign', '測試丙'); await as('u2'); await view(id); await click(ok('approve')); await go('track'); await type('input[type=search]', '甲'); assert(!$('[data-a=takeback]'), '還能復原'); });
  await test('退回與撤案：取消不影響，確定後移出待辦且不能復原', async () => {
    await load(ready()); const id = await submit('fsign', '測試丁'); await as('u2'); await view(id); await click('[data-a=mode][data-m=back]'); await set($('#cm'), '請修正'); await click(ok('back')); assert(kase(id).status === 'returned', '沒有退回');
    await as('u1'); await view(id); await click('[data-a=wdask]'); assert($('#dlg').open, '沒有確認'); await click('[data-a=nodlg]'); assert(kase(id).status === 'returned' && !$('#dlg').open, '取消仍撤案');
    await click('[data-a=wdask]'); await set($('#wdr'), '不辦了'); await click('[data-a=withdraw]'); await wait(60); const c = kase(id); assert(c.status === 'withdrawn' && JSON.stringify(c.log).includes('不辦了'), '沒有撤案'); assert(!$('[data-a=takeback]') && $('#toast').textContent.includes('已撤案'), '提示不對'); assert(!$('#dlg').innerHTML, '對話框沒有清空'); });
  await test('常用語：儲存後保留', async () => { await load(ready()); const id = await submit('fsign', '測試戊'); await as('u2'); await view(id); await click('[data-a=phed]'); await set($('#phl'), '敬請核示\n\n如擬'); await click('[data-a=phsave]'); assert(db().phr.u2.join() === '敬請核示,如擬' && !$('#dlg').open, '沒有儲存'); });
  await test('簽核意見：切到別頁、重新整理後再回來都還在', async () => {
    await load(ready()); const id = await submit('fsign', '測試草稿'); await as('u2'); await view(id); await set($('#cm'), '寫到一半'); assert($('.sv').textContent.startsWith('已自動儲存'), '沒有顯示儲存時間');
    await go('track'); await view(id); assert($('#cm').value === '寫到一半', '切頁後不見'); await load(state(), 'todo'); await view(id); assert($('#cm').value === '寫到一半', '重新整理後不見'); });
  await test('簽核意見：每件公文、每個帳號分開，送出後清掉，復原後帶回', async () => {
    await load(ready()); const a = await submit('fsign', '測試草稿甲'), b = await submit('fsign', '測試草稿乙'); await as('u2'); await view(a); await set($('#cm'), '甲的意見'); await view(b); assert(!$('#cm').value, '帶到別件公文'); await set($('#cm'), '乙的意見');
    await as('u1'); await view(a).catch(() => {}); await as('u2'); await load(state()); await view(a); assert($('#cm').value === '甲的意見', '換人或重新整理後不見'); await click(ok('approve')); assert(kase(a).log.some(l => l.text === '甲的意見') && Object.keys(state().ui.acts).every(k => !k.includes(`|${a}|`)), '沒有清掉');
    await click('[data-a=takeback]'); await wait(60); await view(a); assert($('#cm').value === '甲的意見', '復原後不見'); await view(b); assert($('#cm').value === '乙的意見', '另一件不見'); });
  await test('兩個分頁：草稿不互相覆蓋，各自保留目前畫面', async () => {
    await load(ready(), 'new'); await pickForm('fsign'); await set($('#fill-fsign-a1'), '第一頁'); const f2 = document.createElement('iframe'); document.body.append(f2);
    try {
      await new Promise(r => { f2.onload = r; f2.src = `../index.html?uitest&n=b${++n}#new`; }); await wait(60); const d2 = f2.contentDocument, E2 = f2.contentWindow.Event; if (!d2.querySelector('#fill-fsign-a1')) d2.querySelector('[data-a=fill][data-id=fsign]').click(); await wait(60);
      const put = async v => { const e = d2.querySelector('#fill-fsign-a1'); e.value = v; e.dispatchEvent(new E2('input', { bubbles: true })); await wait(150); };
      await put('第二頁改的'); assert($('#fill-fsign-a1').value === '第二頁改的' && $('.sv').textContent.includes('另一個分頁'), '沒有載入最新內容');
      d2.querySelector('[data-a=unfill]').click(); await wait(150); assert($('#fill-fsign-a1'), '畫面被另一個分頁帶走'); await click('[data-a=urg][data-v="1"]'); await wait(150); assert(state().ui.fill.fsign.a1 === '第二頁改的' && state().ui.fill.fsign._u === '1', '內容被蓋掉');
      const raw = localStorage.getItem(KEY); await wait(400); assert(localStorage.getItem(KEY) === raw, '兩個分頁不停互相更新');
      d2.querySelector('[data-a=logout]').click(); await wait(150); assert(h1() === '登入', '另一頁登出後仍可使用');
    } finally { f2.remove(); } });
  await test('畫面逾期：停留過久仍可送出，內容完整且只成立一件', async () => {
    await load(ready()); await go('new'); await pickForm('fsign'); await click('[data-a=stale]'); assert(main().includes('驗證碼已失效'), '沒有模擬'); const k = db().cases.length; await click('[data-a=unfill]'); await submit('fsign', '放到隔天');
    assert(db().cases.length === k + 1 && db().cases.filter(c => JSON.stringify(c.data).includes('放到隔天')).length === 1, '內容不完整'); assert($('#toast').textContent.includes('自動換新'), '沒有說明'); });
  await test('閒置過久：三天後不重新整理，所有選單、公文與附件都能用', async () => {
    await load(ready('u26')); const W = win(), P = W.IDBDatabase.prototype, was = P.transaction, now = W.Date.now; let d; P.transaction = function (...a) { d = this; return was.apply(this, a); };
    await W.Files.put('idle-1', new W.Blob(['內容'])); W.Date.now = () => now() + 3 * 864e5; d.close();
    assert(await (await W.Files.get('idle-1')).text() === '內容', '附件讀不到'); d.close(); await W.Files.put('idle-2', new W.Blob(['新'])); assert(await W.Files.get('idle-2'), '附件存不進去');
    for (const u of ['u26', 'u1']) { await as(u); const l = [...new Set($$('#side a[href^="#"]').map(a => a.getAttribute('href')))]; assert(l.length > 2, '沒有選單'); for (const h of l) { await click(`#side a[href="${h}"]`); await wait(40); assert(W.location.hash === h && h1(), `${h} 打不開`); } }
    await go('track'); await click('#main [data-a=open]'); assert($('#main [data-a=close]'), '公文打不開'); assert(win() === W && W.Date.now() > now() + 2 * 864e5, '重新整理過'); });
  await test('電子收文：一般人員看不到，總收發可收文分文', async () => {
    await load(ready('u1'), 'rxin'); assert(h1() !== '電子收文', '一般人員可以進入'); await as('u26'); await go('rxin'); assert(h1() === '電子收文' && main().includes('模擬'), '總收發進不去'); await click('[data-a=rxopen]'); await click('[data-a=rxtake]'); assert($('.err'), '沒選單位也能收文');
    await click('[data-a=pickv][data-v=acc]'); await click('[data-a=rxtake]'); assert($('.err').textContent.includes('由誰核決'), '沒選核決者也能收文'); await click('[data-a=rxlv][data-v=主任秘書]'); await click('[data-a=rxtake]'); assert(db().ex.in.some(x => x.unit === 'acc' && x.to === 'u8'), '沒有分文'); await as('u8'); await go('todo'); assert($('[data-a=rxopen]'), '承辦沒有收到'); });
  await test('電子收文：承辦可開公函或簽辦，帶入來文並鎖定，送出後連結', async () => {
    await load(ready('u1')); await click('[data-a=rxopen]'); await click('[data-a=rxreply][data-f=fletter]'); await wait(60); assert($('#fill-fletter-l5')?.value === '教育部' && $('#fill-fletter-a2').value.includes('示範字第'), '沒有帶入'); assert(main().includes('正在辦理來文'), '沒有標示'); await click('[data-a=unfill]');
    await go('todo'); await click('[data-a=rxopen]'); assert(!$('[data-f=fsign]'), '還有開簽呈'); await click('[data-a=rxreply][data-f=fin]'); await wait(60); assert($('[data-ro=s1]').textContent === '教育部' && !$('#fill-fin-s1') && !$('[data-a=seg][data-f=k20]'), '來文資料可以改'); await click('[data-a=unfill]'); const id = await submit('fin', '擬存查'); const x = db().ex.in.find(x => x.cases); assert(x?.cases[0] === id && !kase(id).data._in && kase(id).data.s1 === '教育部', '沒有連結'); assert(main().includes('來文主旨') && !$('[data-a=again]'), '公文上看不到來文'); });
  await test('電子收文：已有草稿時先確認才取代', async () => {
    await load(ready('u1', s => { s.ui.fill.fletter = { a1: '原草稿', _: 1 }; })); await click('[data-a=rxopen]'); await click('[data-a=rxreply][data-f=fletter]'); assert($('#dlg').open && state().ui.fill.fletter.a1 === '原草稿', '直接取代了'); await click('[data-a=nodlg]'); assert(state().ui.fill.fletter.a1 === '原草稿', '取消後不見'); });
  await test('外來公文：從開新公文進入時先選來文', async () => {
    await load(ready('u1'), 'new'); await pickForm('fin'); assert(!$('[data-a=submit]') && $('[data-a=rxopen]'), '可以空白填寫'); await click('[data-a=rxopen]'); await wait(60); assert($('[data-ro=s1]').textContent === '教育部' && $('[data-a=submit]'), '沒有帶入來文'); await as('u5'); await go('new'); await pickForm('fin'); assert(main().includes('目前沒有'), '沒有說明'); });
  await test('電子收文：匯入公文檔與附件，可下載，核決後歸檔', async () => {
    await load(ready('u26'), 'rxin'); const W = win(), get = async n => new W.File([await (await fetch('../samples/' + n)).arrayBuffer()], n), put = async l => { const t = new W.DataTransfer(); l.forEach(f => t.items.add(f)); const e = $('#rximp'); e.files = t.files; e.dispatchEvent(new W.Event('input', { bubbles: true })); await wait(250); };
    await put([await get('demo-attachment.txt')]); assert($('.err'), '沒有公文檔也能匯入'); await put([await get('demo-incoming.di'), await get('demo-attachment.txt')]); const x = db().ex.in.at(-1); assert(x.from === '教育部' && x.sendNo === '示範匯入字第1160000001號' && !x.miss && x.fids['demo-attachment.txt'] && main().includes('已匯入 1 件'), JSON.stringify(x));
    await click(`[data-a=rxopen][data-id=${x.id}]`); assert($('[data-a=rxdl]'), '不能下載附件'); await click('[data-a=pickv][data-v=reg]'); await click('[data-a=rxlv][data-v=一級主管]'); await click('[data-a=rxtake]');
    await as('u1'); await go('todo'); await click(`[data-a=rxopen][data-id=${x.id}]`); await click('[data-a=rxreply][data-f=fin]'); await wait(60); await click('[data-a=unfill]'); const id = await submit('fin', '擬存查'); assert(kase(id).files.some(f => f.name === 'demo-attachment.txt' && f.fid), '附件沒有帶入');
    win().eval(`for (let i = 0; i < 20 && by(db.cases, '${id}').status !== 'done'; i++) { const c = by(db.cases, '${id}'), t = c.tasks.find(t => t.status === 'open'); setDb(E.act(db, c.id, t.id, t.user, { type: 'approve', decide: 'keep' }).db); } save()`);
    await as('u26'); await go('rxin'); await click('[data-a=rxt][data-v=done]'); await click(`[data-a=rxopen][data-id=${x.id}]`); await click('[data-a=rxarch]'); assert(db().ex.in.at(-1).st === 'arch' && db().ex.in.at(-1).arch === 'reg', '沒有歸檔'); });
  await test('電子發文：公函從地址簿選機關，核決後發文並可重送', async () => {
    await load(ready('u1'), 'new'); await pickForm('fletter'); await click($$('[data-a=seg][data-f=l0]')[1]); await click('[data-a=seg][data-f=l3][data-v=電子]'); await click('[data-a=pickv][data-t=org][data-f=l5][data-v=桃園市政府]'); await click('[data-a=pickv][data-t=org][data-f=l5][data-v=國立中央大學]'); assert($('#fill-fletter-l5').value === '桃園市政府、國立中央大學', $('#fill-fletter-l5').value); await set($('#fill-fletter-l5'), '桃園市政府、國立中央大學、某公司'); assert($('[data-tip=l5]').textContent.includes('某公司'), '沒有提醒');
    await click('[data-a=seg][data-f=k20][data-v^=一級]'); await click('[data-a=unfill]'); const id = await submit('fletter', '測試發函'); win().eval(`for (let i = 0; i < 20 && by(db.cases, '${id}').status !== 'done'; i++) { const c = by(db.cases, '${id}'), t = c.tasks.find(t => t.status === 'open'); setDb(E.act(db, c.id, t.id, t.user, { type: 'approve', decide: 'keep', data: E.problems(E.defOf(db, c), c.data, t.stage).length ? { l7: '2027-01-05' } : {} }).db); } save()`);
    await as('u26'); await go('rxout'); await click(`[data-a=roopen][data-id=${id}]`); await click('[data-a=rosend]'); await click('[data-a=rosim]'); assert($('[data-a=roretry]') && main().includes('對方已收'), '狀態不對'); await click('[data-a=roretry]'); await click('[data-a=rosim]'); await click('[data-a=romail]'); assert(db().ex.out[0].to.every(t => t.st === 'ok'), '沒有完成'); });
  await test('業管單位：確認後才更換並留下紀錄', async () => { await load(ready('u21'), 'biz'); const s = $('#main select[data-bizf]'), k = (db().audit || []).length; assert(s, '沒有選單'); const v = [...s.options].map(o => o.value).find(x => x && x !== s.value); await set(s, v); assert($('#dlg').open && (db().audit || []).length === k, '沒有先確認'); await click('[data-a=bizok]'); assert(db().audit.length === k + 1 && !$('#dlg').open, '沒有更新'); });
  await test('公文還原：沒選關卡或原因不能還原', async () => { await load(ready('u21'), 'restore'); if (!$('[data-a=rsask]')) await click('[data-a=rs][data-v=run]'); const b = $('[data-a=rsask]'); assert(b, '沒有可還原的公文'); const k = (db().audit || []).length; await click(b); await click('[data-a=rsok]'); assert($('#rserr').textContent && $('#dlg').open, '沒有提示'); const o = [...$('#rspt').options].at(-1).value; $('#rspt').value = o; $('#rswhy').value = '測試還原'; await click('[data-a=rsok]'); assert(db().audit.length === k + 1 && !$('#dlg').open, '沒有還原'); });
  await test('設計表單：改欄位名稱會存檔，可以復原', async () => { await load(ready('u13'), 'forms'); await click('#main [data-a=tpl]'); const hit = $('.blk .hit'); assert(hit, '沒有欄位'); await click(hit); const e = $('.panel [data-p=label]'), was = e.value, all = () => JSON.stringify(db().formTpls); await type('.panel [data-p=label]', '新'); assert($('.panel [data-p=label]').value !== was && all().includes($('.panel [data-p=label]').value), '沒有存檔'); await click('[data-a=undo]'); assert(!all().includes('新' + was) && !all().includes(was + '新'), '沒有復原'); });
  await test('單位與人員：上級單位不能形成循環', async () => { await load(ready('u21'), 'org'); const a = db().units.find(u => u.parent), p = by(db().units, a.parent); await choose(`#p-${p.id}`, a.id); assert($('.err') && by(db().units, p.id).parent === p.parent, '可以循環'); });
  await test('選單：每一頁都能開啟', async () => { await load(ready('u21')); for (const u of ['u21', 'u13', 'u7']) { await as(u); for (const a of $$('#side a').map(x => x.hash.slice(1))) { await go(a); assert(h1() && !$('.err'), `${a} 打不開`); } } });
  await test('同意書：全文在視窗內捲動，簽署按鈕不必捲動整頁', async () => { await load(base); await click('[data-a=login]'); const b = $('#cstx'); assert(b.scrollHeight > b.clientHeight && b.tabIndex === 0, '沒有捲軸'); assert($('[data-a=agree]').getBoundingClientRect().bottom <= win().innerHeight, '看不到簽署按鈕'); b.scrollTop = 120; await click('[data-a=agree]'); assert($('#cstx').scrollTop === 120, '捲動位置跑掉'); });
  await test('個人設定：字體與背景跟著帳號，登入前用預設', async () => {
    const root = () => doc().documentElement, px = () => parseFloat(root().style.fontSize); await load(ready(), 'self'); const d = px(); assert(!$('#side .fs') && !$('#side .thm'), '選單還有');
    await click('[data-a=theme][data-t=dark]'); await choose('#fsz', '18'); assert(root().dataset.theme === 'dark' && px() > d, '沒有套用'); await click('[data-a=logout]'); assert(!root().dataset.theme && px() === d && !$('.fs,.thm'), '登入前仍套用');
    await click('[data-a=login]'); assert(root().dataset.theme === 'dark' && px() > d, '登入後沒有恢復'); await as('u2'); await go('self'); await click('[data-a=theme][data-t=light]'); await as('u1'); assert(root().dataset.theme === 'dark', '被別的帳號改掉'); await load(state()); assert(root().dataset.theme === 'dark' && px() > d, '重新開啟沒有保留'); });
  await test('標誌：圖檔載入成功，跟著背景顏色切換', async () => {
    await load(ready(), 'self'); const seen = () => $$('#side .logo img').filter(i => i.getClientRects().length); await click('#thm-light'); await wait(150); assert(seen().length === 1 && seen()[0].matches('.on-light') && seen()[0].naturalWidth, '淺色標誌不對'); await click('#thm-dark'); await wait(150); assert(seen().length === 1 && seen()[0].matches('.on-dark') && seen()[0].naturalWidth, '深色標誌不對'); assert($('#side .brand').textContent.includes('node') && $('footer').textContent.includes('node 電子核簽平台') && /測試版 0\.\d+\.\d+/.test($('footer').textContent), '平台名稱或版本不對'); assert(!/長庚|CGU|AGE|電子簽核系統/.test(doc().title + $('#side .brand').innerHTML + $('footer').textContent), '還有校名或舊名稱');
    for (const l of $$('link[rel*=icon],link[rel=manifest]')) assert((await fetch(l.href)).ok, `${l.href} 找不到`); await click('#thm-auto'); });
  await test('個人設定：常用語還沒儲存時，改其他設定不會不見', async () => { await load(ready(), 'self'); await set($('#phl'), '敬請核示'); await click('[data-a=theme][data-t=dark]'); assert($('#phl').value === '敬請核示', '內容不見'); await click('[data-a=phsave]'); assert(db().phr.u1.join() === '敬請核示', '沒有儲存'); });
  await test('個人設定：指定與結束代理人', async () => {
    await load(ready('u2'), 'self'); const k = db().deps.length; await click('[data-a=mydepadd]'); assert($('#deperr').textContent && db().deps.length === k, '沒選人也能新增');
    await type('#depto', '採購組承辦'); await click([...$$('.pick li:not([hidden]) button')].find(b => b.textContent.includes('採購組承辦'))); const t = $('#depfrom').value; await set($('#depuntil'), t); await click('[data-a=mydepadd]'); assert(db().deps.length === k + 1 && db().deps[0].to === 'u5' && $('.deps').textContent.includes('代理中'), '沒有新增');
    await as('u5'); await go('self'); assert(main().includes('你目前代理的人'), '代理人看不到'); await as('u2'); await go('self'); await click('[data-a=mydepend]'); assert(db().deps.length === k, '沒有結束'); });
  await test('改呈核決：主任秘書可直接改呈校長，公文與紀錄都更新', async () => {
    const s = ready('u13'), E = win().Engine; let d = s.db; const def = E.published(d.forms.find(f => f.id === 'fsign')), data = { k20: '主任秘書', a5: [] }; for (const f of def.fields) if (f.required && !(f.id in data) && !['note', 'heading', 'file'].includes(f.type)) data[f.id] = f.options?.[0] || (f.type === 'number' ? 1 : f.type === 'date' ? '2027-01-04' : '測試改呈');
    let r = E.submit(d, 'fsign', 'u1', data), t; const c = () => r.db.cases.find(x => x.id === r.id); while ((t = c().tasks.find(x => x.status === 'open')).user !== 'u13') r = E.act(r.db, r.id, t.id, t.user, { type: 'approve', decide: 'keep' }); s.db = r.db;
    await load(s, 'todo'); await click(`[data-a=open][data-id="${r.id}"]`); await click([...$$('.nx button')].find(b => b.textContent.startsWith('校長'))); assert($('#nxbox').textContent.includes('原定由主任秘書核決'), '沒有說明'); await click('#yes');
    const k = db().cases.find(x => x.id === r.id); assert(k.data.k20 === '校長' && k.tasks.find(x => x.status === 'open').user === 'u14', '沒有送校長'); });
  await test('重新會簽：主管可選沿用上次意見', async () => {
    const s = ready('u3'), E = win().Engine, def = E.published(s.db.forms.find(f => f.id === 'fsign')), data = { k20: '主任秘書', a5: ['acc'] }; for (const f of def.fields) if (f.required && !(f.id in data) && !['note', 'heading', 'file'].includes(f.type)) data[f.id] = f.options?.[0] || '測試會簽';
    let r = E.submit(s.db, 'fsign', 'u1', data); const c = () => r.db.cases.find(x => x.id === r.id), t = () => c().tasks.find(x => x.status === 'open'), act = a => { r = E.act(r.db, r.id, t().id, t().user, { decide: 'keep', ...a }); }; while (t().user !== 'u12') act({ type: 'approve' }); act({ type: 'back', comment: '請修正' }); act({ type: 'revise', data: { a2: '改過的說明' } }); while (t().user !== 'u3') act({ type: 'approve' }); s.db = r.db;
    await load(s, 'todo'); await click(`[data-a=open][data-id="${r.id}"]`); assert($('#nxbox').textContent.includes('要重新會簽嗎') && $('#nxbox').textContent.includes('說明'), '沒有選項'); await click('[data-a=again2][data-v=keep]'); assert($('[data-a=again2][data-v=keep]').getAttribute('aria-pressed') === 'true', '沒有選到'); await click('#yes');
    const k = db().cases.find(x => x.id === r.id); assert(k.tasks.find(x => x.status === 'open').user === 'u10', '沒有略過會簽'); });
  await test('設計表單：鎖定預設內容後，申請人只能看', async () => {
    const s = ready('u18'), doc = s.db.forms.find(f => f.id === 'fpow'), t = s.db.formTpls.find(x => x.id === doc.formTpl), it = Object.entries(t.scenes.items)[0], id = Object.keys(it[1].preset)[0]; s.ui.form = t.id; s.ui.tab = 'scene'; s.ui.sc = 0; await load(s, 'forms'); if (!$(`#sl-${id}`)) await click('[data-a=tab][data-t=scene]'); await click(`#sl-${id}`); const s2 = state(); assert(s2.db.formTpls.find(x => x.id === t.id).scenes.items[it[0]].lock.join() === id, '沒有存下');
    s2.db = win().Engine.publish(s2.db, 'fpow'); s2.ui.me = 'u1'; s2.ui.apply = 'fpow'; s2.db.consents = ready('u1').db.consents; s2.ui.fill = { fpow: { [t.scenes.field]: it[0] } }; await load(s2, 'new'); assert($(`[data-ro="${id}"]`) && !$(`#fill-fpow-${id}`) && main().includes('依規定帶入，不能修改'), '還可以改'); });
  await test('業管單位：可調整核到哪一級', async () => { await load(ready('u18'), 'biz'); await choose('#bl-fpow-c4', '2'); await click('[data-a=bizok]'); assert(db().forms.find(f => f.id === 'fpow').biz.levels.c4 === 2 && $('#bl-fpow-c4').value === '2', '沒有更新'); });
  await test('設計表單：沒有情境的表單也能開「預設與情境」', async () => { await load(ready('u18'), 'forms'); const s = state(), t = s.db.formTpls.find(x => !x.scenes && !x.group); s.ui.form = t.id; await load(s, 'forms'); await click('[data-a=tab][data-t=scene]'); assert($('#scf'), '畫面打不開'); });
  await test('還原示範資料：回到登入頁', async () => { await load(ready()); await click('[data-a=ask]'); await click('[data-a=reset]'); assert(h1() === '登入' && !db().consents, '沒有還原'); });
  await test('存檔失敗：持續提醒，不顯示成功訊息，恢復後可再存', async () => {
    await load(ready()); const P = win().Storage.prototype, real = P.setItem; P.setItem = () => { throw new Error('空間不足'); }; await go('new'); await pickForm('fsign'); await set($('#fill-fsign-a1'), '沒存到');
    assert($('#warn').textContent.includes('沒有存進瀏覽器') && !state().ui.fill.fsign, '沒有提醒'); await go('todo'); assert($('#warn').textContent && !$('#toast').textContent, '提醒消失了'); await click('[data-a=resave]'); assert($('#warn').textContent, '還沒存成功就收掉提醒');
    P.setItem = real; await click('[data-a=resave]'); assert(!$('#warn').textContent && state().ui.fill.fsign.a1 === '沒存到', '恢復後沒有存檔'); });
  await test('資料升級：失敗時保留原資料並提醒，下次再試', async () => {
    const s = ready('u1', x => { delete x.db.demo2; x.keep = by(x.db.users, 'u9'); x.db.users = x.db.users.filter(u => u.id !== 'u9'); }), f = s.keep, k = s.db.cases.length; delete s.keep;
    await load(s); assert(!db().demo2 && db().cases.length === k, '失敗仍標記完成'); assert($('#warn').textContent.includes('沒有更新完成'), '沒有提醒'); await click('[data-a=upok]'); assert(!$('#warn').textContent, '不能收起');
    const s2 = state(); s2.db.users.push(f); await load(s2); assert(db().demo2 && db().cases.length === k + 1 && !$('#warn').textContent, '沒有重試'); await load(state()); assert(db().cases.length === k + 1, '重複加入'); });
  await test('資料升級：完成後再開啟，內容不變', async () => { await load(ready()); const a = JSON.stringify(db()); assert(Array.from({ length: 17 }, (_, i) => db()[`demo${i + 1}`]).every(Boolean), '有步驟沒完成'); await load(state()); assert(JSON.stringify(db()) === a, '資料改變了'); });
  localStorage.removeItem(KEY); frame.remove(); indexedDB.deleteDatabase('esign-files-test');
  const bad = results.filter(r => !r.ok); window.testResults = { total: results.length, failed: bad };
  document.getElementById('sum').textContent = `共 ${results.length} 項，通過 ${results.length - bad.length} 項，失敗 ${bad.length} 項`;
  for (const r of results) { const li = document.createElement('li'); li.textContent = (r.ok ? '✓ ' : '✗ ') + r.name + (r.ok ? '' : '：' + r.error); if (!r.ok) li.className = 'bad'; document.getElementById('out').append(li); }
})();
