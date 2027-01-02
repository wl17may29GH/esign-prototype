/* 舊資料升級，開啟時執行一次 */

/* 把瀏覽器裡的舊資料補到最新。直接更新傳入的 S，回傳沒有完成的步驟 */
function upgrade(S) {
  /* 校內便簽加入新版本，原有範本、版本、案件都保留 */
  if (S.ui.v !== 2) {
    const d = S.db, had = !!d.formTpls;
    if (!(d.look >= 2)) {
      const n = makeSeed(), f = by(d.forms, 'f48'), g = by(n.forms, 'f48');
      d.formTpls ||= [];
      d.flowTpls ||= [];
      for (const k of ['units', 'users']) for (const x of n[k]) if (!by(d[k], x.id)) d[k].push(x);
      if (!had) {
        for (const x of d.forms) {
          Object.assign(x, E.split(d, x.draft || E.published(x), x.name, x.id));
          delete x.draft;
        }
      }
      if (!by(d.flowTpls, 'tweasy')) d.flowTpls.push(by(n.flowTpls, 'tweasy'));
      if (f) {
        for (const [k, p, id] of [['formTpls', 'formTpl', 'tff48'], ['flowTpls', 'flowTpl', 'twf48']]) {
          const old = by(d[k], f[p]);
          if (old) old.name += '（前一版）';
          d[k].push({ ...by(n[k], id), id: id + 'b' });
          f[p] = id + 'b';
        }
        Object.assign(f, { map: g.map, fill: g.fill, also: g.also, desc: g.desc });
        if (f.name === '示範簽呈') f.name = g.name;
        f.versions.push({ ...g.versions[0], id: (f.versions.at(-1)?.id || 0) + 1, at: Date.now() });
      }
    }
    S.ui = { ...freshUi(), me: S.ui.me || 'u1', fill: S.ui.fill || {} };
  }
  /* 每一步成功才記為完成並換上新資料；失敗時保留原資料，下次開啟再試 */
  const upBad = [];
  function step(key, fn) {
    if (S.db[key]) return;
    try {
      const d = fn(S.db);
      d[key] = true;
      S.db = d;
    } catch (e) {
      upBad.push(key);
      console.warn(`資料升級 ${key} 沒有完成：${e.message}`);
    }
  }
  step('demo1', d => {
    if (by(d.users, 'u19') || !by(d.units, 'hr')) return d;
    const n = structuredClone(d);
    n.users.push({ ...by(makeSeed().users, 'u19') });
    return demoOffUnit(n);
  });
  step('demo2', d => demoCo(d));
  if (!S.db.deps) {
    const n = makeSeed();
    S.db.deps = n.deps.filter(d => by(S.db.users, d.user) && by(S.db.users, d.to));
    S.db.remind = n.remind;
  }
  step('demo3', d => demoBuy(d));
  step('demo4', d => demoItem(d));
  step('demo5', d => demoSplit(d));
  step('demo6', d => demoLevel(d));
  step('demo7', d => demoLetter(d));
  step('demo8', d => demoOwn(d));
  step('demo9', d => demoGen(d));
  step('demo10', d => demoSecret(d));
  step('demo11', d => demoGen(d, ['ftel', 'fpress']));
  step('demo12', d => demoBiz(d));
  step('demo13', d => demoRoles(d));
  step('demo14', d => demoGen(d, ['fhesp']));
  step('demo15', d => demoMore(d));
  step('demo16', d => demoExchange(d));
  step('demo17', d => demoIn(d));
  S.db.look = 3;
  return upBad;
}
