/* 全域事件與啟動 */

document.addEventListener('mousedown', e => { if (e.target.closest('.pick ul')) e.preventDefault(); });

/* 點開公文，或在公文上操作，才算已開啟 */
function opened() {
  const c = by(db.cases, ui.cs), t = c && mineT(c);
  if (t && !t.read) { t.read = Date.now(); save(); }
}

for (const ev of ['pointerdown', 'focusin', 'input']) {
  document.addEventListener(
    ev,
    e => {
      if (e.target.closest?.('main article') && !e.target.closest('[data-a=pull],[data-a=close]')) opened();
    },
    true
  );
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  err = '';
  last = '';
  if (b.dataset.a !== 'deltpl' && ui.ask !== 'reset') ui.ask = '';
  if (b.dataset.a === 'pickv') {
    if (b.dataset.one) document.activeElement?.blur(); else $(b.dataset.i)?.focus();
  }
  try { await A[b.dataset.a](b.dataset, b); } catch (x) { err = x.message; top0(); }
  render();
});

/* 修改既有公文的欄位前，先帶入原值 */
function seed(id) {
  const c = by(db.cases, ui.cs), a = bag('act');
  if (!(id in a) && c?.data[id] !== undefined) a[id] = structuredClone(c.data[id]);
}

function refresh(k, id) {
  const act = k === 'act';
  const c = act && by(db.cases, ui.cs);
  const def = act ? E.defOf(db, c) : curDef(k.slice(5));
  const data = act ? { ...c.data, ...ui.act.data } : bag(k);
  if (!def) return;
  E.derive(def, data);
  const own = !act || mineT(c)?.kind === 'revise';
  if (!act) E.preset(db, def, data); else if (own) E.fix(db, def, data, c.by);
  document.querySelectorAll(`[data-form="${k}"] [data-ro]`).forEach(x => { x.innerHTML = show(by(def.fields, x.dataset.ro), data[x.dataset.ro]); });
  const { shown } = E.visible(def, data);
  if (id === def.scenes?.field) return render();
  const ids = E.presetIds(def);
  if (!act) {
    for (const p of ids) {
      const x = $(`${k}-${p}`);
      if (x && p !== id && x.matches('input:not([data-find]),textarea,select') && x.value !== String(data[p] ?? '')) {
        x.value = data[p] ?? '';
      }
    }
  }
  document.querySelectorAll(`[data-form="${k}"] [data-pre]`).forEach(x => {
    const h = preHtml(def, data, x.dataset.pre);
    if (x.innerHTML !== h) x.innerHTML = h;
  });
  document.querySelectorAll(`[data-form="${k}"] [data-box]`).forEach(b => {
    const f = by(def.fields, b.dataset.box);
    b.hidden = !shown.has(f.id) || E.locked(f, data);
  });
  if (def.letter) {
    const tp = tipsOf(def, data);
    document.querySelectorAll(`[data-form="${k}"] [data-tip]`).forEach(x => { x.textContent = tp[x.dataset.tip] || ''; });
    remount();
  }
  if ($('nxbox')) {
    $('nxbox').innerHTML = act
      ? actBox(c, mineT(c))
      : page() === 'new'
      ? nextBox({ form: k.slice(5), user: ui.me, data })
      : '';
  }
  if (!act && $('plan')) $('plan').innerHTML = route(k.slice(5), data, page() === 'new' ? undefined : def);
  if (!act && $('autos')) $('autos').textContent = autos(def, data);
  const n = bad.findIndex(b => b.id === id);
  if (n >= 0) {
    bad.splice(n, 1);
    const x = document.querySelector(`[data-box="${id}"].bad`);
    x?.classList.remove('bad');
    x?.querySelector('.e')?.remove();
  }
}

/* 注音等輸入法選字途中不重畫，選定後才更新搜尋結果 */
document.addEventListener('compositionend', e => {
  if (e.target.dataset?.ui) e.target.dispatchEvent(new Event('input', { bubbles: true }));
});

document.addEventListener('input', e => {
  if (e.target.id === 'fsz') return;
  if (e.target.id === 'pz') {
    ui.pz = e.target.value;
    $('pzv').textContent = ui.pz + '%';
    const sh = document.querySelector('.sheet');
    if (sh) sh.style.zoom = pzoom(); else mount();
    return save();
  }
  const t = e.target;
  const d = t.dataset;
  const v = t.type === 'checkbox' ? t.checked : t.value;
  const typing = t.matches('input:not([type=checkbox]),textarea');
  prev = null;
  if ($('toast').querySelector('button')) $('toast').innerHTML = '';
  if ('find' in d) {
    const q = v.trim().toLowerCase();
    t.parentNode.querySelectorAll('li').forEach(li => li.hidden = !li.textContent.toLowerCase().includes(q));
    return;
  }
  if ('rximp' in d) {
    if (t.files.length) { err = ''; ui.rxm = ''; importDi(t.files).catch(x => { err = x.message; }).then(render); }
    return;
  }
  if (t.type === 'file' && !('draft' in d) && t.files.length) {
    keep(t.files, d.k === 'act' || 'attach' in d ? 'act:' + ui.cs : d.k, d.need);
  }
  if ('draft' in d) {
    const file = t.files[0];
    if (file) {
      file.text()
        .then(x => {
          const r = Letter.fromDraft(JSON.parse(x));
          const def = curDef(ui.apply);
          const old = ui.fill[ui.apply] || {};
          const l0 = Object.keys(def.letter.kinds).find(k => def.letter.kinds[k] === r.kind);
          if (!l0) throw Error('這張表單沒有對應的公函類別');
          ui.fill[ui.apply] = { ...(old.k20 ? { k20: old.k20 } : {}), ...(old.l3 ? { l3: old.l3 } : {}), ...r.data, l0, _: 1 };
          bad = [];
          err = '';
          toast('已匯入草稿，請檢查內容');
        })
        .catch(x => {
          err = x instanceof SyntaxError ? '檔案格式不正確，請選擇 eFormalDoc 匯出的 JSON 草稿' : x.message;
        })
        .then(render);
    }
    return;
  }
  if (d.lt) {
    LT()[d.lt] = v;
    mount();
    return save();
  }
  if (d.numb) {
    db[d.numb] = v;
    if ($('nprev')) $('nprev').textContent = nextNo();
    return save();
  }
  if (d.k && d.f) {
    if (d.k === 'act') seed(d.f);
    const b = bag(d.k);
    b._ = 1;
    if ('many' in d) {
      const s = new Set(b[d.f] || []);
      v ? s.add(t.value) : s.delete(t.value);
      b[d.f] = [...s];
    } else if (d.r != null) {
      if (!b[d.f]?.length) b[d.f] = [[]];
      (b[d.f][d.r] ||= [])[d.c] = v;
    } else if (d.need) {
      const n = 'need:' + d.f;
      if (d.k === 'act') seed(n);
      b[n] = { ...b[n], [d.need]: [...new Set([...(b[n]?.[d.need] || []), ...[...t.files].map(f => f.name)])] };
      bad = bad.filter(x => x.id !== d.f);
      render();
      return save();
    } else if (t.type === 'file') {
      b[d.f] = [...new Set([].concat(b[d.f] || [], [...t.files].map(f => f.name)))];
      render();
    } else {
      b[d.f] = v;
    }
    touched(b, d.f);
    refresh(d.k, d.f);
  } else if ('attach' in d) {
    ui.act.files = [...new Set([...(ui.act.files || []), ...[...t.files].map(f => f.name)])];
    render();
  } else if (d.ui) {
    ui[d.ui] = v;
    if (d.ui === 'nc') ui.q = '';
    if (['q', 'fx', 'nc'].includes(d.ui) && !e.isComposing) render();
  } else if (d.fl) {
    FL()[d.fl] = v;
    ui.cs = null;
    $('hits').innerHTML = hits(found());
  } else if (d.bizf) {
    askBiz(d.bizf, 'lv' in d ? { stage: d.stage, level: v } : { stage: d.stage, unit: v });
  } else if (d.win) {
    const w = db.users.find(x => x.unit === d.win && x.window);
    const n = w ? db.cases.flatMap(c => c.tasks).filter(t => t.status === 'open' && t.user === w.id).length : 0;
    try {
      setDb(E.setWindow(db, ui.me, d.win, v));
      err = '';
      toast(n ? `已更新。${w.name}手上還有 ${n} 件，仍由原窗口處理` : '已更新');
    } catch (x) {
      err = x.message;
      top0();
    }
    render();
  } else if (d.ml) {
    ui.ml[d.ml] = v;
    render();
  } else if (d.rem) {
    db.remind[d.rem] = v;
  } else if (d.act) {
    ui.act[d.act] = v;
  } else if (d.meta) {
    if (last !== t.id) touch();
    ed()[d.meta] = v;
    document.querySelector('.top h1').textContent = v;
  } else if (d.doc) {
    const f = curDoc();
    f[d.doc] = v;
    if (d.doc === 'name') $('dt').textContent = v;
    if (d.doc.endsWith('Tpl')) {
      E.autoMap(db, f);
      if (d.doc === 'formTpl' && f.name === '新公文') f.name = by(db.formTpls, v)?.name || f.name;
      render();
    }
  } else if (d.map) {
    const f = curDoc();
    if (v) f.map[d.map] = v; else delete f.map[d.map];
    render();
  } else if (d.coopen) {
    const f = curDoc(), o = ((f.co ||= {})[d.coopen] ||= {});
    if (v === 'flow') delete o.open; else o.open = v === '1';
    render();
  } else if (d.co) {
    const f = curDoc(), o = ((f.co ||= {})[d.co] ||= {});
    if (d.cu) o.units[d.cu] = v; else if (v === 'flow') delete o.to; else o.to = v;
    render();
  } else if (d.fill) {
    const f = curDoc();
    if (v) {
      f.fill[d.fill] = v;
      f.also[d.fill] = (f.also[d.fill] || []).filter(x => x !== v);
      if (!f.also[d.fill].length) delete f.also[d.fill];
    } else {
      delete f.fill[d.fill];
    }
    render();
  } else if (d.also) {
    const f = curDoc(), s = new Set(f.also[d.also] || []);
    v ? s.add(t.value) : s.delete(t.value);
    if (s.size) f.also[d.also] = [...s]; else delete f.also[d.also];
    render();
  } else if (d.slot) {
    if (last !== t.id) touch();
    const s = by(ed().slots, d.slot);
    s[d.sp] = d.sp === 'options' ? v.split('\n').map(x => x.trim()).filter(Boolean) : v;
    if (d.sp === 'type') render();
  } else if (d.org) {
    const o = by(db[d.org], d.id);
    if (d.p === 'parent') {
      for (let u = unit(v); u; u = unit(u.parent)) if (u.id === o.id) { err = '上級單位不能是自己的下級單位'; return render(); }
    }
    if (d.org === 'users' && d.p === 'unit') {
      const was = o.unit;
      o.unit = v;
      if (!db.users.some(u => E.hasRole(db, u.id, 'sys'))) {
        o.unit = was;
        err = '系統維護單位至少要保留一位人員';
        return render();
      }
      delete o.window;
    }
    err = '';
    o[d.p] = d.p === 'level' ? Number(v) : v;
    if (v === true) db.users.forEach(u => { if (u !== o && u.unit === o.unit) u[d.p] = false; });
    if (d.org === 'deps' && t.type === 'date') $('ds-' + o.id).textContent = depSay(o); else if (d.p !== 'name') render();
  } else if (page() === 'forms' && ed() && ['scf', 'scn', 'so', 'sl', 'sp', 'spa', 'sfl'].some(k => k in d)) {
    const t0 = last === t.id && typing ? ed() : touch();
    const sc = 'scf' in d ? null : curScene(t0);
    const src = sc && t0.scenes.field ? by(t0.fields, t0.scenes.field) : null;
    const name = src?.options[Math.min(ui.sc || 0, src.options.length - 1)];
    if ('scf' in d) {
      if (v) t0.scenes = { field: v, items: t0.scenes?.items || {} }; else if (t0.scenes) t0.scenes.field = '';
      ui.sc = 0;
      t0.fields.forEach(f => { delete f.off; });
      render();
    } else if ('so' in d) {
      const f = by(t0.fields, d.so);
      f.off = (f.off || []).filter(x => x !== name);
      if (!v) f.off.push(name);
      if (!f.off.length) delete f.off;
    } else if ('spa' in d) {
      const f = by(t0.fields, v);
      if (f) (sc.preset ||= {})[v] = f.type === 'units' ? [] : '';
      render();
    } else if (d.sl) {
      sc.lock = (sc.lock || []).filter(x => x !== d.sl);
      if (v) sc.lock.push(d.sl);
      if (!sc.lock.length) delete sc.lock;
    } else if (d.sp) {
      sc.preset[d.sp] = v;
    } else if ('sfl' in d) {
      sc.files = v.split('\n').map(x => x.trim()).filter(Boolean);
    } else if (v.trim() && !src.options.includes(v.trim())) {
      const n = v.trim();
      src.options[src.options.indexOf(name)] = n;
      t0.scenes.items[n] = sc;
      delete t0.scenes.items[name];
      if (t0.letter?.kinds[name]) { t0.letter.kinds[n] = t0.letter.kinds[name]; delete t0.letter.kinds[name]; }
      t0.fields.forEach(f => {
        if (f.off) f.off = f.off.map(x => x === name ? n : x);
        if (f.derive?.field === src.id && name in (f.derive.map || {})) {
          f.derive.map[n] = f.derive.map[name];
          delete f.derive.map[name];
        }
        for (const c of [f.showIf, f.showIf?.and]) if (c?.field === src.id && c.value === name) c.value = n;
      });
      const b = document.querySelector('.seg [data-a=scene][aria-pressed=true]');
      if (b) b.textContent = n;
    }
  } else if (ui.sel && (d.p || d.dm != null || d.ho != null || 'df' in d) && ed()) {
    const o = by(list(last === t.id && typing ? ed() : touch()), ui.sel);
    if ('df' in d) {
      if (v) o.derive = { field: v, map: {} }; else { delete o.derive; delete o.soft; }
    } else if (d.ho != null) {
      o.hosts ||= {};
      if (v) o.hosts[d.ho] = v; else delete o.hosts[d.ho];
    } else if (d.dm != null) {
      if (v) o.derive.map[d.dm] = v; else delete o.derive.map[d.dm];
    } else if (d.c) {
      const c = d.c === 'rules'
        ? o.rules[d.i]
        : d.i === 'and'
        ? (o[d.c].and ||= { field: '', op: 'eq', value: '' })
        : (o[d.c] ||= { field: '', op: 'eq', value: '' });
      c[d.p] = v;
      if (d.p === 'field') c.value = '';
      if (d.c !== 'rules' && !c.field) { if (d.i === 'and') delete o[d.c].and; else delete o[d.c]; }
    } else if (d.p === 'label' && !isFlow()) {
      E.relabel(ed(), o.label, v);
      o.label = v;
    } else if ('lines' in d) {
      o[d.p] = v.split('\n').map(s => s.trim()).filter(Boolean);
    } else {
      o[d.p] = v;
    }
    if (d.p === 'type' && isFlow()) {
      o.from ||= 'fixed';
      o.action ||= 'notify';
      o.mode ||= 'parallel';
      o.level ||= 2;
      o.rules ||= [];
      o.field = '';
    }
    if (d.p === 'from') o.field = '';
    /* 新加的秘書室關卡預設略過自審，可在「更多設定」取消 */
    if (d.p === 'unit' && isFlow() && o.type === 'unit' && o.skipOwn == null) {
      let u = unit(v), k = 0;
      while (u && u.id !== 'sec' && k++ < 20) u = unit(u.parent);
      if (u) o.skipOwn = true;
    }
    if (!typing) {
      render();
    } else if (isFlow()) {
      const n = document.querySelector('.node.on');
      if (n) {
        n.children[0].textContent = o.name;
        n.children[1].textContent = say(o, ed());
      }
    } else if (d.p === 'label') {
      const l = document.querySelector('.blk.on label,.blk.on .l,.blk.on h2,.blk.on b');
      if (l) l.textContent = v;
    }
  }
  if ($('dh')) $('dh').innerHTML = tools();
  last = t.id;
  save();
});

/* 按 Esc 關閉對話方塊時，畫面回到目前的設定 */
document.addEventListener('cancel', e => { if (e.target.id === 'dlg') setTimeout(render); }, true);

document.addEventListener('keydown', e => {
  if (e.target.matches?.('[data-find]')) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.target.parentNode.querySelector('li:not([hidden]) button')?.click();
    }
    if (e.key === 'Escape') e.target.blur();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.target.parentNode.querySelector('li:not([hidden]) button')?.focus();
    }
  } else if (e.key === 'Escape' && ui.sel) {
    ui.sel = '';
    render();
  }
});

/* 展開狀態在重畫後保留 */
document.addEventListener(
  'toggle',
  e => {
    const i = e.target.id;
    if (i?.startsWith('more-')) {
      ui['open' + i.slice(5)] = e.target.open;
    } else if (['adv', 'mapd', 'flt'].includes(i)) {
      ui[i] = e.target.open;
    }
  },
  true
);

/* 拖曳排序；檔案可直接拖進附件區 */
let drag = null;

document.addEventListener('dragstart', e => {
  const b = e.target.closest?.('[data-drag]');
  if (b) { drag = b.dataset.drag; e.dataTransfer.setData('text/plain', drag); }
});

document.addEventListener('dragover', e => {
  const b = e.target.closest?.('[data-drag]'), f = e.target.closest?.('.drop');
  if ((drag && b) || f) e.preventDefault();
  document.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
  if (drag && b) b.classList.add('over');
});

document.addEventListener('drop', e => {
  const b = e.target.closest?.('[data-drag]');
  const f = e.target.closest?.('.drop input') || e.target.closest?.('.drop')?.querySelector('input');
  if (f && e.dataTransfer.files.length) {
    e.preventDefault();
    f.files = e.dataTransfer.files;
    f.dispatchEvent(new Event('input', { bubbles: true }));
  } else if (drag && b && b.dataset.drag !== drag) {
    e.preventDefault();
    const l = list(touch()), o = l.splice(l.findIndex(x => x.id === drag), 1)[0];
    l.splice(l.findIndex(x => x.id === b.dataset.drag), 0, o);
    render();
  }
  drag = null;
});

document.addEventListener('dragend', () => {
  drag = null;
  document.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
});

document.addEventListener('change', e => {
  if (e.target.id === 'fsz') { setSize(e.target.value); return render(); }
  if (e.target.id === 'lu') { ui.lu = e.target.value; return save(); }
  if (e.target.id === 'ck') {
    ui.ck = e.target.checked;
    if (ui.ck && ui.ckerr) { delete ui.ckerr; render(); }
    return save();
  }
  if (e.target.id !== 'who') return;
  enter(e.target.value, true);
  render();
  if (gate()) top0();
});

document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.hash === '#' + page()) {
    ui.cs = ui.apply = ui.rx = ui.ro = null;
    ui[{ forms: 'form', flows: 'flow', publish: 'doc' }[page()] || 'cs'] = null;
    ui.act = {};
    err = '';
    render();
  }
});

/* 開著頁面時也會按時催辦，正在填寫時不重畫 */
setInterval(
  () => {
    if (E.remind(db)) {
      save();
      if (!document.activeElement?.matches('input,textarea,select') && !$('dlg').open) render();
    }
  },
  6e4
);

addEventListener('hashchange', () => {
  err = '';
  bad = [];
  ui.cs = ui.next || null;
  ui.rx = ui.ro = null;
  delete ui.next;
  ui.prn = 0;
  ui.fl = {};
  ui.act = {};
  if (ui.keep) ui.act.comment = ui.keep;
  delete ui.keep;
  ui.td = '';
  ui.sel = '';
  ui.tab = 'edit';
  ui.q = '';
  ui.json = '';
  ui.ins = null;
  undo = [];
  render();
});

/* 其他分頁存檔，或切回這個分頁時，載入最新內容 */
addEventListener('storage', e => { if (e.key === KEY) pullTab(); });
addEventListener('focus', pullTab);
document.addEventListener('visibilitychange', () => { if (!document.hidden) pullTab(); });

addEventListener('resize', () => { if (fit()) render(); });

ui.stage = Object.fromEntries(Object.entries(ui.stage || {}).filter(([k]) =>
  k.split('|')[1]?.startsWith('fill-') || k.split('|')[1] === 'act:' + ui.cs
    || Object.keys(ui.acts || {}).some(x => x.split('|').slice(0, 2).join('|act:') === k.split('|').slice(0, 2).join('|'))));

Files.sweep(new Set([
  ...Object.values(ui.stage),
  ...(db.ex?.in || []).flatMap(x => Object.values(x.fids || {})),
  ...db.cases.flatMap(c => [...(c.files || []), ...(c.undo?.was?.files || [])]).map(x => x.fid).filter(Boolean)
])).catch(() => {});

render();
warnBar();
