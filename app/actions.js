/* 按鈕的動作，名稱對應畫面上的 data-a */

let stale = null;

/* 附件內容另外存放：選檔時先記下代號，送出後再寫進公文的附件清單 */
const stageKey = (scope, doc, name) => [ui.me, scope, doc || '', name].join('|');

function keep(list, scope, doc) {
  for (const f of list) {
    const id = Files.newId();
    (ui.stage ||= {})[stageKey(scope, doc, f.name)] = id;
    Files.put(id, f).catch(() => { toast(`「${f.name}」沒有存進瀏覽器，之後無法下載`); });
  }
}

function linkFiles(r) {
  const c = by(r.db.cases, r.id);
  const old = by(db.cases, r.id);
  const scope = old ? 'act:' + r.id : 'fill-' + c?.form;
  (c?.files || []).slice(old?.files?.length || 0).forEach(x => {
    const id = ui.stage?.[stageKey(scope, x.doc, x.name)];
    if (id && !x.fid) x.fid = id;
  });
}

const caseName = c => c.no || c.id;

/* 依公文附件清單的順序取出檔案；拿不到的 blob 是空的 */
const blobs = c => Promise.all(E.filesOf(db, c).map(async x => ({
  ...x,
  blob: x.fid ? await Files.get(x.fid).catch(() => null) : null
})));

const viewing = () => {
  const c = by(db.cases, ui.cs);
  if (!c || !E.canView(db, c, ui.me)) throw Error('你沒有查閱這件公文的權限');
  return c;
};

/* 套用引擎結果並提示。back 為 false 時不提供「復原」，用在另有撤回方式或不能恢復的動作 */
const done = (r, m, back = true) => {
  linkFiles(r);
  const k = actKey(), old = { db: S.db, me: ui.me, cs: ui.cs, page: page(), k, act: ui.act };
  if (k) { delete ui.acts?.[k]; unstamp(k); }
  setDb(r.db);
  if (back) prev = old;
  ui.act = {};
  bad = [];
  toast(m, back);
};

const openTpl = id => {
  ui[isFlow() ? 'flow' : 'form'] = id;
  ui.sel = '';
  ui.tab = 'edit';
  ui.sc = 0;
  ui.json = '';
  ui.ins = null;
  undo = [];
  top0();
};

function setPick(d, fn) {
  if (d.t === 'role') { setDb(E.setRole(db, ui.me, d.role, fn(db.roles[d.role] || []))); return; }
  if (d.t === 'co') {
    const f = curDoc(), o = ((f.co ||= {})[d.s] ||= {});
    (o.units ||= {})[d.v] = coOf({ coTo: o.to ?? coOf(by(by(db.flowTpls, f.flowTpl).flow, d.s)) });
    return;
  }
  if (d.t === 'stage') {
    const s = by(touch().flow, ui.sel);
    s.units = fn(s.units || []);
  } else if (d.t === 'scene') {
    const s = curScene(touch());
    s.preset[d.p] = fn(s.preset[d.p] || []);
  } else if (d.t === 'org') {
    if (d.k === 'act') seed(d.f);
    const b = bag(d.k), old = String(b[d.f] || '').trim();
    if (!X.split(old).includes(d.v)) b[d.f] = old ? `${old}${/[、,，;；]$/.test(old) ? '' : '、'}${d.v}` : d.v;
    b._ = 1;
    touched(b, d.f);
  } else if (d.t === 'exto') {
    exDo(X.hand(db, ui.me, ui.rx, d.v, ui.act.exd), `已交給${uname(d.v)}`);
  } else if (d.t) {
    const x = fn([].concat(ui.act[d.t] || []));
    ui.act[d.t] = d.one ? x[0] || '' : x;
  } else {
    if (d.k === 'act') seed(d.f);
    const b = bag(d.k), x = fn([].concat(E.isEmpty(b[d.f]) ? [] : b[d.f]));
    b[d.f] = d.one ? x[0] || '' : x;
    touched(b, d.f);
    b._ = 1;
  }
}

const touched = (b, id) => { if (b._p?.[id]) b._p[id].mine = true; };

function fails(def, data, at, k) {
  bad = E.problems(def, data, at);
  bad.k = k;
  if (bad.length) {
    setTimeout(() => {
      const e = document.querySelector('.f.bad');
      e?.scrollIntoView({ block: 'center' });
      e?.querySelector('input,textarea,select,button')?.focus({ preventScroll: true });
    });
  }
  return bad.length;
}

/* 層級足夠但不是該單位主管：先提醒，再由簽核人選擇 */
function confirmOff(o) {
  const t = mineT(by(db.cases, ui.cs));
  const boss = user(t?.user) || me();
  const px = boss.id !== ui.me;
  const who = px ? uname(boss.id) : '你';
  const n = esc(unit(o.unit)?.name || '該單位');
  const w = o.co ? '回覆' : '核決';
  openDlg(`<h2 id="dlgh">${esc(who)}不是${n}的主管，要由你${w}嗎？</h2><p>` +
    `${esc(who)}的職級是${esc(lvName(boss.level))}，層級足夠，但這份公文通常由${n}的主管${w}。你的選擇會留在簽核紀錄。</p>\n${
      o.to.length > 1
        ? `<label for="dlgto">改送給</label><select id="dlgto">${opt(o.to.map(u => [u, uname(u)]), o.to[0])}</select>`
        : o.to.length
        ? ''
        : `<p class="mute">組織中找不到可以改送的主管。</p>`
    }\n` +
    `<div class="row">` +
    `${
      o.to.length
        ? btn('do', o.to.length > 1 ? '改送' : `改送${esc(uname(o.to[0]))}`, { t: 'approve', dec: 'send', to: o.to[0] }, 'go')
        : ''
    }` +
    `${btn('do', `仍由我${w}`, { t: 'approve', dec: 'keep' })}${btn('nodlg', '取消', {}, 'link')}</div>`);
}

const A = {
  ...XA,
  mlev: d => { ui.ml.ev = d.v; },
  theme: d => setTheme(d.t),
  login: () => {
    enter($('lu').value, true);
    ui.on = 1;
    top0();
  },
  logout: () => {
    enter(ui.me);
    ui.on = 0;
    ui.bye = 1;
    top0();
  },
  agree: () => {
    if (!$('ck').checked) {
      ui.ckerr = 1;
      setTimeout(() => $('ck')?.focus());
      return;
    }
    setDb(E.signConsent(db, ui.me, Consent.current));
    delete ui.ck;
    delete ui.ckerr;
    top0();
    toast('已簽署，紀錄已保存');
  },
  cst: d => { ui.cst = d.v; },
  cview: d => {
    if (d.u !== ui.me && !E.hasRole(db, ui.me, 'sys')) throw Error('你沒有查閱這份同意書的權限');
    const r = E.consentOf(db, d.u), doc = r && db.consentDocs[r.ver];
    if (!doc) throw Error('找不到簽署紀錄');
    openDlg(`<h2 id="dlgh">${esc(doc.title)}</h2><p><b>${esc(r.name)}</b>${r.unit ? `，${esc(r.unit)}` : ''}` +
      `<small style="display:block">${fullT(r.at)} 簽署，${esc(r.ver)} 版</small></p>${Consent.html(doc)}<div class="row">` +
      `${btn('nodlg', '關閉', {}, 'go')}</div>`);
  },
  size: d => setSize(SIZES[SIZES.indexOf(pt) + Number(d.d)]),
  nav: d => {
    navOff = d.v === '1';
    try { localStorage.setItem(NKEY, navOff ? '1' : ''); } catch {}
    fit();
    setTimeout(() => $(navOff ? 'navon' : 'navoff')?.focus({ preventScroll: true }));
  },
  goto: d => { ui.cs = null; location.hash = d.h; },
  open: d => {
    if (!ui.cs) ui.sy = scrollY;
    history[d.rep || ui.cs ? 'replaceState' : 'pushState']({ cs: d.id }, '');
    ui.prn = 0;
    ui.cs = d.id;
    ui.act = {};
    ui.seen[ui.me + d.id] = Date.now();
    opened();
    top0();
  },
  td: d => { ui.td = d.v; ui.cs = null; },
  close: () => toList(),
  st: d => { ui.st = d.v; ui.cs = null; },
  flclear: () => { ui.fl = {}; ui.cs = null; },
  prn: d => {
    ui.prn = Number(d.v) || 1;
    ui.full = false;
    top0();
  },
  unprn: () => { ui.prn = 0; },
  print: () => {
    const c = by(db.cases, ui.cs), o = document.title;
    document.title = Letter.fileName(c ? title(c) : (ui.fill[ui.apply] || {}).a1) || o;
    try { window.print(); } finally { document.title = o; }
  },
  big: () => { ui.big = 1; top0(); },
  small: () => { ui.big = 0; top0(); },
  ltm: d => { LT().mode = d.v; },
  phrase: (d, el) => {
    const x = $(d.t), n = x.selectionStart || x.selectionEnd ? x.selectionStart : x.value.length;
    x.setRangeText(d.v, n, Math.max(n, x.selectionEnd), 'end');
    x.dispatchEvent(new Event('input', { bubbles: true }));
    const at = x.selectionStart;
    setTimeout(() => {
      const y = $(d.t);
      y?.focus({ preventScroll: true });
      y?.setSelectionRange(at, at);
    });
  },
  ltdemo: () => {
    const def = curDef(ui.apply), b = ui.fill[ui.apply], s = def.letter.demo[E.kindOf(def, b)] || {};
    if (E.kindOf(def, b) === 'contact') b.l1 ||= '發文與回文';
    for (const k in s) if (E.isEmpty(b[k])) b[k] = s[k];
    b._ = 1;
    toast('已帶入範例，只填了空白的欄位');
  },
  fill: d => {
    if (d.scene) {
      const b = (ui.fill[d.id] ||= {});
      b[E.published(by(db.forms, d.id)).scenes.field] = d.scene;
      b._ = 1;
    }
    ui.apply = d.id;
    ui.act = {};
    ui.big = 0;
    ui.q = '';
    bad = [];
    top0();
  },
  nc: d => { ui.nc = d.v; ui.q = ''; },
  unfill: () => { ui.apply = null; ui.big = 0; },
  clear: () => { unstamp(draftKey()); delete ui.fill[ui.apply]; bad = []; },
  /* 測試用：模擬填單頁停留過久，頁面驗證碼失效 */
  stale: () => { stale = stale === ui.apply ? null : ui.apply; },
  submit: () => {
    const f = by(db.forms, ui.apply), def = E.published(f), d = prep(def, ui.fill[f.id] ||= {});
    if (fails(def, d, 'submit', 'fill-' + f.id)) return;
    let { _, _p, _u, _in, ...data } = d;
    if (f.id === X.FORM) data = X.signData(db, ui.me, _in, data);
    const r = E.submit(db, f.id, ui.me, { ...data, ...(_u ? { _urgent: true } : {}), _next: nextOf() });
    if (_in) r.db = X.link(r.db, ui.me, _in, r.id);
    const late = stale === f.id ? '頁面已逾期，系統自動換新後完成送出。內容沒有遺失。' : '';
    stale = null;
    unstamp(draftKey());
    done(r, late + (E.canPull(by(r.db.cases, r.id), ui.me) ? '已送出。下一位開啟前，可以按「撤回修改」' : '已送出'), false);
    delete ui.fill[f.id];
    ui.apply = null;
    ui.next = r.id;
    ui.st = '';
    location.hash = 'track';
    top0();
  },
  again: d => {
    const c = by(db.cases, d.id), f = by(db.forms, c.form);
    if (!f || f.off || !E.published(f)) throw Error((f?.off && f.offNote) || '這種公文目前沒有開放申請');
    unstamp([ui.me, 'fill', f.id].join('|'));
    ui.fill[f.id] = { ...E.copy(db, c.id, ui.me), _: 1 };
    ui.apply = f.id;
    location.hash = 'new';
    top0();
    toast('已帶入上次內容，附件要重新選，機密程度已回到預設');
  },
  nx: d => {
    ui.act.nx = d.v;
    if (d.v !== '*') delete ui.act.nxto; else setTimeout(() => $('nxwho')?.focus({ preventScroll: true }));
  },
  again2: d => { ui.act.again = d.v; delete ui.act.nx; },
  mode: d => {
    ui.act.mode = d.m;
    delete ui.act.to;
    delete ui.act.units;
    delete ui.act.scope;
    if (d.m) setTimeout(() => $(['back', 'unproxy'].includes(d.m) ? 'cm' : 'who2')?.focus({ preventScroll: true }));
  },
  to: d => { ui.act.to = d.v; },
  scope: d => { ui.act.scope = d.v; },
  depend: () => {
    db.deps = db.deps.filter(d => !(d.manual && d.user === ui.me));
    toast('已結束代理');
  },
  full: d => { ui.full = d.v === '1'; },
  do: d => {
    const c = by(db.cases, ui.cs), t = c && mineT(c), a = ui.act;
    if (!t) throw Error('這件公文已經處理過了');
    const def = E.defOf(db, c), at = t.kind === 'revise' ? 'submit' : t.stage;
    if ((d.t === 'revise' || (d.t === 'approve' && E.allowed(db, c, t).edit))
      && fails(def, E.derive(def, { ...c.data, ...a.data }), at, 'act')) {
      return;
    }
    let r;
    try {
      r = E.act(db, c.id, t.id, ui.me, {
        type: d.t,
        comment: a.comment,
        data: a.data,
        units: a.units,
        files: a.files,
        scope: a.scope,
        to: d.t === 'back' ? a.to || 'applicant' : a.to,
        next: d.dec || !['approve', 'revise'].includes(d.t) ? undefined : nextOf(),
        decide: d.dec,
        again: a.again,
        sendTo: $('dlgto')?.value || d.to
      });
    } catch (x) {
      if (!x.off) throw x;
      return confirmOff(x.off);
    }
    closeDlg();
    done(
      r,
      d.dec === 'send'
        ? { approve: '已改送核決' }
        : {
            approve: signs(t.kind, t.user) ? '已核准' : '已送出',
            revise: '已送出',
            back: '已退回',
            assign: '已交給同事',
            add: '已請人加簽',
            counter: '已送會簽',
            entrust: '已委託代理',
            recall: '已收回委託',
            unproxy: '已退回代理'
          }[d.t]
    );
    if (!['entrust', 'recall'].includes(d.t)) toList();
  },
  sample: (d, el) => {
    const k = el.closest('[data-form]').dataset.form;
    const c = k === 'act' && by(db.cases, ui.cs);
    const def = c ? E.defOf(db, c) : curDef(k.slice(5));
    const b = bag(k);
    b[d.id] = E.sample(db, def, c ? { ...c.data, ...b } : b, d.id);
    if (b._p?.[d.id]) Object.assign(b._p[d.id], { mine: false, at: b[def.scenes.field] || '' });
  },
  filedel: d => {
    if (d.need) {
      const b = bag(d.k), n = 'need:' + d.f;
      if (d.k === 'act') seed(n);
      b[n] = { ...b[n], [d.need]: b[n][d.need].filter((_, i) => i !== Number(d.i)) };
      b._ = 1;
    } else if (d.act) {
      ui.act.files.splice(d.i, 1);
    } else {
      if (d.k === 'act') seed(d.f);
      const b = bag(d.k);
      b[d.f] = [].concat(b[d.f]).filter((_, i) => i !== Number(d.i));
      b._ = 1;
    }
  },
  nodlg: () => closeDlg(),
  resave: () => save(),
  upok: () => { upBad.length = 0; warnBar(); },
  takeback: () => {
    if (!prev) return;
    S.db = prev.db;
    db = S.db;
    ui.me = prev.me;
    ui.cs = prev.cs;
    if (prev.k) (ui.acts ||= {})[prev.k] = prev.act;
    const p = prev.page;
    prev = null;
    toast('已復原');
    location.hash = p;
  },
  dl: async d => {
    const c = viewing();
    const x = E.filesOf(db, c).find(f => f.fid === d.fid);
    const b = x && await Files.get(x.fid);
    if (!b) throw Error('這個瀏覽器裡已經沒有這個檔案');
    Files.save(b, x.name);
  },
  dlall: async () => {
    const c = viewing();
    const l = await blobs(c);
    const got = l.filter(x => x.blob);
    const name = Files.unique();
    if (!got.length) throw Error('這個瀏覽器裡已經沒有這些檔案');
    const miss = l.filter(x => !x.blob);
    const z = got.map(x => ({
      path: name(Files.safe(unit(x.unit)?.name || '未指定單位') + '/', x.doc ? `${x.doc}_${x.name}` : x.name),
      data: x.blob
    }));
    if (miss.length) {
      z.push({
        path: name('', '沒有包含的附件.txt'),
        data: '\ufeff以下附件只有檔名，沒有檔案：\r\n' + miss.map(x => `${unit(x.unit)?.name || ''} ${x.name}`).join('\r\n')
      });
    }
    Files.save(await Files.zip(z), `${caseName(c)}_附件.zip`);
    toast(miss.length ? `已下載 ${got.length} 個，另有 ${miss.length} 個沒有檔案` : `已下載 ${got.length} 個附件`);
  },
  pack: async () => {
    const c = viewing();
    const p = CasePack.pack(db, c.id, ui.me);
    const l = await blobs(c);
    const name = Files.unique();
    const z = [];
    for (const [i, x] of l.entries()) {
      if (x.blob) {
        const path = name('附件/', `${String(i + 1).padStart(2, '0')}_${x.name}`);
        Object.assign(p.attachments[i], { path, size: x.blob.size, sha256: await Files.sha256(x.blob) });
        z.push({ path, data: x.blob });
      }
    }
    Files.save(
      await Files.zip([
        { path: '公文內容.md', data: CasePack.markdown(p) },
        { path: 'case.json', data: JSON.stringify(p, null, 2) },
        ...z
      ]),
      `${caseName(c)}_R${p.round}_預審包.zip`
    );
    toast(z.length < l.length ? `已下載，其中 ${l.length - z.length} 個附件只有檔名，沒有檔案` : '已下載公文與附件');
  },
  rs: d => { ui.rs = d.v; },
  rsask: d => {
    const c = by(db.cases, d.id);
    openDlg(`<h2 id="dlgh">還原 ${esc(c.no || '')}</h2><p>` +
      `${esc(by(db.forms, c.form)?.name || '')}，${esc(uname(c.by))}申請。選定的關卡之後都要重新簽核，相關人員會收到通知。</p>` +
      `${
        c.status === 'done'
          ? '<p><b>已經對外發文、用印或採購的，系統無法收回，請先確認。</b></p>'
          : `<p>目前在${esc(holding(c))}。還原後，這件會從對方的待辦移除。</p>`
      }` +
      `<label for="rspt">還原到哪一關</label><select id="rspt">` +
      opt(
        E.restorePoints(db, c).map(p => [
          p.id,
          p.user ? `${p.name}（${uname(p.user)}${p.unback ? '，取消退回' : ''}）` : `${p.name}（重新送會簽）`
        ]),
        '',
        '請選擇'
      ) +
      `</select><label for="rswhy" style="margin-top:0.875rem;display:block">還原原因，只記在後台</label>` +
      `<textarea id="rswhy" maxlength="500"></textarea><p class="red" id="rserr" role="alert" style="margin:0.5rem 0 0"></p>` +
      `<div class="row">${btn('rsok', '確定還原', { id: c.id }, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`);
  },
  rsok: d => {
    let r;
    try {
      r = E.restore(db, d.id, ui.me, $('rspt').value, $('rswhy').value);
    } catch (x) {
      $('rserr').textContent = x.message;
      return;
    }
    closeDlg();
    setDb(r.db);
    toast('已還原，並記在後台紀錄');
  },
  bizoff: d => askBiz(d.id, { off: !!d.v }),
  bizok: d => {
    closeDlg();
    setDb(E.setBiz(db, d.id, ui.me, 'level' in d ? { stage: d.stage, level: d.level } : 'stage' in d ? { stage: d.stage, unit: d.unit } : { off: !!d.off }));
    toast('已更新，之後送出的公文適用');
  },
  wdask: () => {
    const c = viewing();
    openDlg(`<h2 id="dlgh">確定要撤案，整件不再辦理嗎？</h2><p>只是要修改內容，請取消，改好後再送出。</p>` +
      `<p>「${esc(title(c))}」會停止簽核，並從你的待辦移除。公文、編號和簽核紀錄都會保留，可在「追蹤與查閱」找到。撤案後不能恢復，要再辦請複製成新公文。</p>` +
      `<label for="wdr">撤案原因，可不填。看得到這件公文的人都會看到</label><textarea id="wdr" maxlength="500"></textarea>` +
      `<div class="row">${btn('withdraw', '確定撤案', {}, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`);
  },
  withdraw: () => {
    const why = $('wdr')?.value;
    closeDlg();
    done(E.withdraw(db, ui.cs, ui.me, why), '已撤案，紀錄保留在「追蹤與查閱」', false);
    if (page() === 'todo') { ui.next = ui.cs; location.hash = 'track'; }
    top0();
  },
  pull: () => {
    const id = ui.cs;
    const c0 = by(db.cases, id);
    const old = c0.undo?.was && c0.log.slice(c0.undo.n).find(l => l.user)?.text;
    done(E.pull(db, id, ui.me), '已撤回，可以修改後再送出');
    if (old) ui.act.comment = old;
    if (mineT(by(db.cases, id))) {
      ui.next = id;
      if (page() === 'todo') { ui.cs = id; delete ui.next; } else { ui.keep = old || ''; location.hash = 'todo'; }
    }
    top0();
  },
  urgent: () => {
    const on = !by(db.cases, ui.cs).urgent, a = ui.act;
    done(E.urgent(db, ui.cs, ui.me, on), on ? '已設為急件' : '已取消急件');
    ui.act = a;
  },
  urg: d => {
    const b = ui.fill[ui.apply] ||= {};
    b._u = d.v;
    b._ = 1;
  },
  phadd: () => {
    const v = ($('cm')?.value || '').trim();
    if (!v) throw Error('請先在意見欄寫下要存的文字');
    const l = myPhr();
    if (!l.includes(v)) (db.phr ||= {})[ui.me] = [...l, v];
    toast('已存成常用語');
  },
  phed: () => {
    openDlg(`<h2 id="dlgh">我的常用語</h2><p class="mute">一行一句，只有你自己看得到。可以新增、修改、刪除或調整順序。</p>` +
      `<textarea id="phl" aria-label="常用語，一行一句" style="min-height:11rem">${esc(myPhr().join('\n'))}</textarea>` +
      `<div class="row">${btn('phsave', '儲存', {}, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`);
  },
  phsave: () => {
    (db.phr ||= {})[ui.me] = [...new Set($('phl').value.split('\n').map(x => x.replace(/\s+$/, '').trim()).filter(Boolean))];
    delete ui.act.phr;
    closeDlg();
    toast('已儲存常用語');
  },
  seg: d => {
    if (d.k === 'act') seed(d.f);
    const b = bag(d.k), def = d.k === 'act' ? E.defOf(db, by(db.cases, ui.cs)) : curDef(d.k.slice(5));
    b[d.f] = b[d.f] === d.v && !by(def.fields, d.f)?.required ? '' : d.v;
    touched(b, d.f);
    b._ = 1;
  },
  pickv: d => setPick(d, l => d.one ? [d.v] : [...l, d.v]),
  unpick: d => setPick(d, l => l.filter(x => x !== d.v)),
  tpl: d => openTpl(d.id),
  untpl: () => { ui[isFlow() ? 'flow' : 'form'] = null; undo = []; },
  tab: d => { ui.tab = d.t; ui.sel = ''; },
  sel: d => { ui.sel = ui.sel === d.id ? '' : d.id; ui.ins = null; },
  unsel: () => { ui.sel = ''; },
  newtpl: d => {
    const id = mk('t');
    if (isFlow()) {
      db.flowTpls.push({
        id,
        name: '未命名流程',
        slots: [],
        flow: [
          { id: mk('s'), name: '編號', type: 'auto', action: 'number' },
          { id: mk('s'), name: '主管簽核', type: 'chain', level: 2, rules: [], allowReturn: true, allowAdd: true },
          { id: mk('s'), name: '通知', type: 'auto', action: 'notify' }
        ]
      });
    } else {
      db.formTpls.push(d.group
        ? { id, name: '未命名欄位組', group: true, fields: [] }
        : {
            id,
            name: '未命名表單',
            fields: [
              { id: mk('a'), label: '主旨', type: 'text', required: true, wide: true },
              { id: mk('a'), label: '機密程度', type: 'select', options: ['非機密', '機密'], required: true }
            ]
          });
    }
    openTpl(id);
    ui.tab = 'more';
    setTimeout(() => $('fn')?.select());
  },
  duptpl: () => {
    const t = structuredClone(ed());
    t.id = mk('t');
    t.name += '（複本）';
    (isFlow() ? db.flowTpls : db.formTpls).push(t);
    openTpl(t.id);
    ui.tab = 'more';
    toast('已另存一份，可以改名');
  },
  deltpl: () => {
    const t = ed(), u = usedBy(t);
    if (u.length) throw Error(`「${u.map(f => f.name).join('」「')}」正在使用，請先到「發布公文」改用其他範本`);
    if (ui.ask !== t.id) { ui.ask = t.id; return; }
    const k = isFlow() ? 'flowTpls' : 'formTpls';
    db[k] = db[k].filter(x => x !== t);
    ui.ask = '';
    ui[isFlow() ? 'flow' : 'form'] = null;
    undo = [];
  },
  ins: d => { ui.ins = d.i === '' ? null : Number(d.i); ui.sel = ''; },
  add: d => {
    const t = touch();
    if (isFlow()) {
      const o = {
        id: mk('s'),
        name: ST[d.t],
        type: d.t,
        level: 2,
        rules: [],
        from: 'fixed',
        mode: 'parallel',
        action: 'notify',
        allowReturn: true
      };
      t.flow.splice(Number(d.i), 0, o);
      ui.sel = o.id;
      ui.ins = null;
    } else {
      const o = { id: mk('a'), label: FT[d.t], type: d.t };
      if (['select', 'checks'].includes(d.t)) o.options = ['選項一', '選項二'];
      if (d.t === 'table') o.columns = ['品名', '數量'];
      if (['textarea', 'table', 'heading', 'note', 'units', 'users', 'file'].includes(d.t)) o.wide = true;
      t.fields.push(o);
      ui.sel = o.id;
      setTimeout(() => {
        $(o.id + '-label')?.select();
        document.querySelector('.blk.on')?.scrollIntoView({ block: 'nearest' });
      });
    }
  },
  mv: d => {
    const l = list(touch()), i = l.findIndex(x => x.id === ui.sel), j = i + Number(d.d);
    [l[i], l[j]] = [l[j], l[i]];
  },
  dup: () => {
    const l = list(touch()), i = l.findIndex(x => x.id === ui.sel), o = structuredClone(l[i]);
    o.id = mk('d');
    if ('label' in o) o.label += '（複本）'; else o.name += '（複本）';
    l.splice(i + 1, 0, o);
    ui.sel = o.id;
  },
  del: () => {
    const l = list(touch());
    l.splice(l.findIndex(x => x.id === ui.sel), 1);
    ui.sel = '';
    toast('已刪除，按「復原」可以取回');
  },
  ruleadd: () => {
    (by(touch().flow, ui.sel).rules ||= []).push({ field: '', op: 'eq', value: '', level: 3 });
  },
  ruledel: d => { by(touch().flow, ui.sel).rules.splice(d.i, 1); },
  parse: () => {
    const l = E.parseFields(ui.paste, () => mk('a'));
    if (!l.length) throw Error('請先貼上欄位名稱');
    touch().fields.push(...l);
    ui.paste = '';
    toast(`已加入 ${l.length} 個欄位`);
  },
  slotadd: () => {
    touch().slots.push({ id: mk('x'), label: '新資料', type: 'select', options: ['是', '否'] });
  },
  slotdel: d => {
    const t = touch();
    t.slots.splice(t.slots.findIndex(s => s.id === d.id), 1);
    toast('已移除，按「復原」可以取回');
  },
  scene: d => { ui.sc = Number(d.i); },
  addgroup: d => {
    const t = touch(), l = E.useGroup(t, by(db.formTpls, d.id), () => mk('a'));
    toast(`已加入 ${l.length} 個欄位`);
  },
  sceneadd: () => {
    const t = touch(), o = (by(t.fields, t.scenes.field).options ||= []);
    let n = '新情境', i = 2;
    while (o.includes(n)) n = '新情境 ' + i++;
    o.push(n);
    ui.sc = o.length - 1;
    setTimeout(() => $('scn')?.select());
  },
  scenedup: () => {
    const t = touch(), o = by(t.fields, t.scenes.field).options, from = o[ui.sc || 0];
    let n = from + '（複本）', i = 2;
    while (o.includes(n)) n = `${from}（複本 ${i++}）`;
    o.push(n);
    t.scenes.items[n] = structuredClone(t.scenes.items[from] || {});
    if (t.letter?.kinds[from]) t.letter.kinds[n] = t.letter.kinds[from];
    t.fields.forEach(f => { if (f.off?.includes(from)) f.off.push(n); });
    ui.sc = o.length - 1;
    setTimeout(() => $('scn')?.select());
  },
  scenedel: () => {
    const t = touch(), o = by(t.fields, t.scenes.field).options, n = o.splice(ui.sc || 0, 1)[0];
    delete t.scenes.items?.[n];
    t.fields.forEach(f => {
      if (f.off) {
        f.off = f.off.filter(x => x !== n);
        if (!f.off.length) delete f.off;
      }
    });
    ui.sc = 0;
    toast('已刪除，按「復原」可以取回');
  },
  spdel: d => {
    const s = curScene(touch());
    delete s.preset[d.id];
    if (s.lock) s.lock = s.lock.filter(x => x !== d.id);
  },
  sync: () => {
    const n = E.syncGroup(db, ed(), () => mk('a'));
    toast(`已套用到 ${n} 張表單，請到「發布公文」發布`);
  },
  undo: () => {
    if (undo.length) {
      const o = JSON.parse(undo.pop()), t = ed();
      for (const k of Object.keys(t)) if (!(k in o)) delete t[k];
      Object.assign(t, o);
    }
    ui.json = '';
  },
  copy: async () => {
    try {
      await navigator.clipboard.writeText($('json').value);
      toast('已複製');
    } catch {
      $('json').select();
      toast('無法自動複製，請按 Ctrl+C');
    }
  },
  import: () => {
    let j;
    try { j = JSON.parse($('json').value); } catch { throw Error('內容格式不正確，請貼上完整的備份'); }
    const ok = a => Array.isArray(a) && a.every(o => o && /^[\w-]+$/.test(o.id)) && new Set(a.map(o => o.id)).size === a.length;
    if (isFlow()
      ? !ok(j.slots) || !ok(j.flow) || !j.slots.every(s => SLOT.includes(s.type)) || !j.flow.every(s => ST[s.type])
      : !ok(j.fields) || !j.fields.every(f => FT[f.type])) {
      throw Error('備份內容不完整，或不是這一類設定');
    }
    const t = touch();
    if (isFlow()) {
      t.slots = j.slots;
      t.flow = j.flow;
    } else {
      t.fields = j.fields;
      if (j.scenes && (!j.scenes.field || by(j.fields, j.scenes.field))) t.scenes = j.scenes; else delete t.scenes;
    }
    toast('已匯入，按「復原」可以取回');
  },
  doc: d => {
    ui.doc = d.id;
    ui.fx = '';
    top0();
  },
  undoc: () => { ui.doc = null; },
  newdoc: () => {
    const id = mk('f');
    db.forms.push({
      id,
      code: 'DOC-' + db.n,
      name: '新公文',
      desc: '',
      numbering: '',
      versions: [],
      formTpl: '',
      flowTpl: '',
      map: {},
      fill: {},
      also: {}
    });
    ui.doc = id;
    ui.fx = '';
    top0();
  },
  deldoc: () => { db.forms = db.forms.filter(f => f.id !== ui.doc); ui.doc = null; },
  toggle: () => {
    const f = curDoc();
    f.off = !f.off;
    toast(f.off ? '已停用，進行中的公文不受影響' : '已恢復使用');
  },
  publish: () => { setDb(E.publish(db, ui.doc)); toast('已發布，各單位現在可以使用'); },
  revert: d => {
    const f = curDoc(), v = by(f.versions, Number(d.v));
    f.versions.push({ ...structuredClone(v), id: E.published(f).id + 1, at: Date.now() });
    toast(`已改回第 ${v.id} 版的內容`);
  },
  codel: d => { delete curDoc().co[d.s].units[d.u]; },
  rowadd: d => {
    if (d.k === 'act') seed(d.f);
    const b = bag(d.k);
    if (!b[d.f]?.length) b[d.f] = [[]];
    b[d.f].push([]);
  },
  rowdel: d => {
    if (d.k === 'act') seed(d.f);
    bag(d.k)[d.f]?.splice(d.r, 1);
  },
  depadd: () => {
    const t = Date.now();
    db.deps.unshift({ id: mk('d'), user: '', to: '', from: E.iso(t), until: E.iso(t + 6 * 864e5) });
  },
  mydepadd: () => {
    const a = ui.act;
    delete a.deperr;
    try {
      setDb(E.addDep(db, ui.me, { to: a.depto, from: $('depfrom').value, until: $('depuntil').value }));
    } catch (x) {
      a.deperr = x.message;
      return;
    }
    for (const k of ['depto', 'depfrom', 'depuntil']) delete a[k];
    toast('已指定代理人');
  },
  mydepend: d => { setDb(E.endDep(db, ui.me, d.id)); toast('已結束代理'); },
  depdel: d => { db.deps = db.deps.filter(x => x.id !== d.id); },
  unitadd: () => { db.units.unshift({ id: mk('n'), name: '新單位', parent: '' }); },
  useradd: () => { db.users.unshift({ id: mk('u'), name: '新人員', unit: '', level: 1 }); },
  ask: () => { ui.ask = 'reset'; },
  noask: () => { ui.ask = ''; },
  reset: () => {
    S = { db: makeSeed(), ui: freshUi() };
    bind();
    undo = [];
    ui.cs = null;
    Files.clear().catch(() => {});
    toast('已還原示範資料');
  }
};
