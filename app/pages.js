/* 一般人員的頁面：輪到我、追蹤與查閱、開新公文 */

/* ---- 一般人員的頁面 ---- */
const V = {};

V.todo = () => {
  const all = mine();
  const K = {
    urgent: ['急件', c => c.urgent],
    ret: ['退回', c => isRet(c, mineT(c)) || coBack(c, mineT(c)).length],
    late: ['逾期', c => late(c, mineT(c)) >= 0],
    adv: ['幕僚意見', c => E.staffSays(db, c, ui.me).length]
  };
  const cnt = Object.entries(K).map(([k, [n, f]]) => [k, n, all.filter(f).length]).filter(x => x[2]);
  const td = cnt.some(x => x[0] === ui.td) ? ui.td : '';
  const l = td ? all.filter(K[td][1]) : all;
  const c = by(db.cases, ui.cs);
  if (c) return view(l, c);
  const x = openIn(), inb = X.inbox(db, ui.me);
  if (x) return inView(x);
  const hold = [...new Set(db.cases.flatMap(c => c.tasks.filter(t => t.status === 'open').map(t => uname(t.user))))];
  if (!l.length && inb.length) return `<h1>輪到我 ${inb.length} 件</h1>${inboxBox(inb)}`;
  if (!l.length) {
    return `<h1>都處理完了</h1><div class="empty"><p>目前沒有輪到你的公文。</p><div class="row">` +
      `${btn('goto', '開新公文', { h: 'new' }, 'go')}${btn('goto', '查看我的公文', { h: 'track' })}</div>` +
      `${
        hold.length
          ? `<p class="mute" style="margin-top:1.125rem">示範提示：待處理的公文在${esc(hold.join('、'))}，切換身分就能繼續。</p>`
          : ''
      }` +
      `</div>`;
  }
  const mineDep = db.deps.find(d => d.manual && d.user === ui.me && E.depOn(d, E.iso(Date.now())));
  return `<h1>輪到我 ${all.length + inb.length} 件</h1>${inboxBox(inb)}${inb.length ? `<h2>公文</h2>` : ''}` +
    `${
      cnt.length
        ? `<div class="seg td">` +
            [['', '全部', all.length], ...cnt].map(([k, n, x]) => btn(
              'td',
              `${n} ${x}`,
              { v: k },
              '',
              `aria-pressed="${td === k}"`
            )).join('') +
            `</div>`
        : ''
    }` +
    `${
      mineDep ? `<p class="mute">今天由${esc(uname(mineDep.to))}代理你的公文。${btn('depend', '結束代理', {}, 'link')}</p>` : ''
    }` +
    rowsOf(
      l,
      c => {
        const t = mineT(c), no = t.user === ui.me && (t.declined || []).at(-1);
        const bk = isRet(c, t) && lastBack(c);
        const adv = advTag(c, bk || coBack(c, t).length);
        return (`${bk ? backTag(bk) : c.pulled && t.kind === 'revise' ? '你已撤回，待修改。' : ''}` +
          `${coBack(c, t).length ? `${RET} ` : t.kind === 'recheck' ? '會簽都已同意，' : ''}` +
          `${
            no
              ? `${esc(uname(no))}已退回代理，`
              : t.ent && t.user === ui.me
              ? `已委託${esc(uname(t.ent))}，`
              : ''
          }` +
          `${t.user !== ui.me ? `代理${esc(uname(t.user))}。` : ''}${t.reminded ? `已提醒 ${t.reminded} 次` : ''}`).replace(/，$/, '') +
          (adv ? ` ${adv}` : '');
      },
      1
    );
};

const FL = () => (ui.fl ||= {});

/* 只列出自己有權查閱的公文，再依條件篩選 */
function found() {
  const q = ui.q.trim().toLowerCase(), x = FL();
  return db.cases.filter(c =>
    E.canView(db, c, ui.me)
      && (!ui.st
        || (ui.st === 'mine'
          ? c.by === ui.me
          : ui.st === 'urgent'
          ? c.urgent
          : ui.st === 'run'
          ? c.status === 'running'
          : c.status === ui.st))
      && (!x.by || c.by === x.by)
      && (!x.form || c.form === x.form)
      && (!x.unit || user(c.by)?.unit === x.unit)
      && (!x.from || E.iso(c.at) >= x.from)
      && (!x.to || E.iso(c.at) <= x.to)
      && (!q || (title(c) + c.no + uname(c.by) + by(db.forms, c.form)?.name).toLowerCase().includes(q))).sort(
    (a, b) => b.log.at(-1).at - a.log.at(-1).at
  );
}

const hits = l =>
  `<p class="mute" role="status">找到 ${l.length} 件</p>` +
    `${
      l.length
        ? rowsOf(l, c => {
            const t = c.tasks.find(t => t.status === 'open');
            return (`${unread(c) ? '<b class="tag hot" style="display:inline">新結果</b> ' : ''}` +
              `${t && coBack(c, t).length ? `${RET} ` : ''}` +
              `${c.status === 'returned' && !c.pulled ? (b => b ? backTag(b) : BACK)(lastBack(c)) : ''}` +
              `${c.pulled && c.status === 'returned' ? '已撤回，待修改' : ''} ${advTag(
                c,
                (c.status === 'returned' && !c.pulled) || (t && coBack(c, t).length)
              )}`).trim();
          })
        : '<p class="mute">沒有符合的公文，請放寬條件。</p>'
    }`;

V.track = () => {
  const open = by(db.cases, ui.cs);
  if (open) return view(found(), open);
  const all = db.cases.filter(c => E.canView(db, c, ui.me));
  const l = found();
  const x = FL();
  const n = Object.values(x).filter(Boolean).length;
  const uq = f => [...new Set(all.map(f))].filter(Boolean);
  const F = [
    ['', '全部'], ['mine', '我送出的'], ['run', '進行中'], ['urgent', '急件'], ['returned', '退回修正'], ['done', '已核決'],
    ['withdrawn', '已撤案']
  ];
  const s1 = (k, lab, items, none) =>
    `<div><label for="fl-${k}">${lab}</label><select id="fl-${k}" data-fl="${k}">${opt(items, x[k], none)}</select></div>`;
  const dt = (k, lab) =>
    `<div><label for="fl-${k}">${lab}</label><input type="date" id="fl-${k}" data-fl="${k}" value="${esc(x[k])}"></div>`;
  return `<h1>追蹤與查閱</h1>` +
    `<input id="q" type="search" style="max-width:32.5rem" data-ui="q" value="${esc(ui.q)}" placeholder="找主旨、編號或申請人" aria-label="搜尋公文">` +
    `<div class="seg" style="margin:10px 0 0">` +
    `${F.map(([k, n]) => btn('st', n, { v: k }, '', `aria-pressed="${ui.st === k}"`)).join('')}</div>\n` +
    `<details id="flt"${ui.flt ? ' open' : ''}><summary>更多條件${n ? `（已用 ${n} 項）` : ''}</summary><div class="flt">` +
    `${s1('by', '申請人', uq(c => c.by).map(u => [u, uname(u)]), '不限')}` +
    `${s1('unit', '申請單位', uq(c => user(c.by)?.unit).map(u => [u, unit(u)?.name || '']), '不限')}` +
    `${s1('form', '公文種類', uq(c => c.form).map(f => [f, by(db.forms, f)?.name || '已刪除']), '不限')}` +
    `${dt('from', '送出日期從')}${dt('to', '到')}${btn('flclear', '清除條件', {}, 'link')}</div></details><div id="hits">` +
    `${hits(l)}</div>`;
};

const scenesOf = f => {
  const d = E.published(f), s = d?.scenes?.field && by(d.fields, d.scenes.field);
  return s?.options || [];
};

/* 開新公文：左側分類、右側單行清單。預設列出草稿與最近使用；搜尋不受分類限制 */
const approver = f => [...new Set([...(f.desc || '').matchAll(/(?:由|呈)([^，；。由呈]+?)核決/g)].map(m => m[1]))].join('或');

const formRow = (f, { draft, cat, scene } = {}) => {
  const n = scenesOf(f).length;
  const who = approver(f);
  const hint = scene
    ? '直接帶入這個情境'
    : draft
    ? '繼續填寫'
    : who
    ? `${who}核決`
    : n
    ? ''
    : f.desc || '';
  return `<li>` +
    btn(
      'fill',
      `<b>${esc(f.name)}${scene ? `：${esc(scene)}` : ''}</b><small>` +
        `${[cat ? f.cat || '其他' : '', hint, !scene && !draft && n ? `${n} 種情境` : ''].filter(Boolean).map(esc).join('，')}` +
        `</small>`,
      scene ? { id: f.id, scene } : { id: f.id }
    ) +
    `</li>`;
};

const formList = (l, o) => `<ul class="nf-l">${l.map(f => formRow(f, o)).join('')}</ul>`;

function chooser() {
  const all = db.forms.filter(f => E.published(f) && !f.off);
  const cat = f => f.cat || '其他';
  const q = ui.q.trim().toLowerCase();
  const has = x => (x || '').toLowerCase().includes(q);
  const cats = [...new Set(all.map(cat))].sort((a, b) =>
    (b === E.GENERAL) - (a === E.GENERAL) || (a === '其他') - (b === '其他'));
  const cur = cats.includes(ui.nc) ? ui.nc : '';
  const drafts = all.filter(f => ui.fill[f.id]?._);
  const used = [...new Set(db.cases.filter(c => c.by === ui.me).sort((a, b) => b.at - a.at).map(c => c.form))]
    .map(id => by(all, id))
    .filter(Boolean)
    .slice(0, 6);
  const tabs = [['', '最近使用', null], ...cats.map(c => [c, c, all.filter(f => cat(f) === c).length])];
  let body;
  if (q) {
    const rows = cats.flatMap(c => all.filter(f => cat(f) === c)).flatMap(f => {
      const sc = scenesOf(f).filter(has), self = has(f.name) || has(f.code) || has(f.desc) || has(f.cat);
      return [...(self || sc.length ? [formRow(f, { cat: 1 })] : []), ...sc.map(x => formRow(f, { scene: x }))];
    });
    body = `<h2 aria-live="polite">${rows.length ? `找到 ${rows.length} 項` : '找不到符合的公文'}</h2>` +
      `${rows.length ? `<ul class="nf-l">${rows.join('')}</ul>` : '<p>換個關鍵字，或從分類中找。</p>'}`;
  } else if (cur) {
    body = `<h2>${esc(cur)}</h2>${formList(all.filter(f => cat(f) === cur))}`;
  } else {
    body = `${drafts.length ? `<h2>未送出的草稿</h2>${formList(drafts, { draft: 1 })}` : ''}<h2>` +
      `${used.length ? '最近使用' : '常用公文'}</h2>` +
      `${formList(used.length ? used : all.filter(f => f.cat === E.GENERAL).slice(0, 3))}`;
  }
  return `<h1>你要辦什麼？</h1>` +
    `<input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="搜尋全部公文，例如 用印、調課" aria-label="搜尋全部公文" class="nf-q">\n` +
    `<div class="nf"><nav aria-label="公文分類">` +
    tabs.map(([k, n, c], i) => btn(
      'nc',
      `<span>${esc(n)}</span>${c == null ? '' : `<small>${c}</small>`}`,
      { v: k },
      '',
      `id="nc-${i}" aria-pressed="${!q && cur === k}"`
    )).join('') +
    `</nav>\n<div class="nf-s"><label for="ncs">分類</label><select id="ncs" data-ui="nc">` +
    `${q ? '<option value="" selected disabled>全部（搜尋中）</option>' : ''}` +
    tabs.map(([k, n, c]) =>
      `<option value="${esc(k)}"${!q && cur === k ? ' selected' : ''}>${esc(n)}${c == null ? '' : `（${c}）`}</option>`).join('') +
    `</select></div><div>${body}</div></div>`;
}

V.new = () => {
  const f = ui.apply && by(db.forms, ui.apply), def = f && !f.off && E.published(f);
  if (!def) return chooser();
  const d = prep(def, ui.fill[f.id] ||= {}), lt = def.letter;
  if (f.id === X.FORM && !d._in) return pickIn(f);
  if (lt && ui.big) return letterPage();
  return `${btn('unfill', '選其他公文', {}, 'link')}<h1>${esc(f.name)}</h1><p class="mute">` +
    `${esc(me().name)}，${esc(unit(me().unit)?.name || '未指定單位')}。</p>` +
    `${f.desc ? `<p>${esc(f.desc)}。</p>` : ''}${f.id === X.FORM ? '' : srcLine(d)}` +
    `${
      lt
        ? `<div class="row" style="margin-bottom:1.125rem">${E.kindOf(def, d) ? btn('ltdemo', '載入範例') : ''}` +
            `<label class="drop fl"><input type="file" accept=".json" id="ltf" data-draft>匯入 eFormalDoc 草稿</label></div>`
        : ''
    }\n` +
    `<div class="doc${lt ? ' lt' : ''}"><div>${sheet(def, d, 'fill-' + f.id, 'submit')}` +
    `<div class="f" style="margin-top:1.25rem"><div class="l">處理速度</div>` +
    `<div class="seg" role="group" aria-label="處理速度">` +
    [['', '普通件'], ['1', '急件']].map(([k, n]) => btn('urg', n, { v: k }, '', `aria-pressed="${(d._u || '') === k}"`)).join('') +
    `</div><small>急件會排在簽核人待辦的最前面${lt ? '，不會印在公函上' : ''}</small></div>` +
    `<p class="mute" id="autos" style="margin-top:1.125rem">${esc(autos(def, d))}</p>` +
    `<div id="nxbox" style="margin-top:1.25rem">${nextBox({ form: f.id, user: ui.me, data: d })}</div>` +
    `<div class="row" style="margin-top:1.25rem">${btn('submit', '送出', {}, 'go')}${btn('clear', '清空重填', {}, 'link')}` +
    `</div>${savedLine()}<p class="mute" style="margin:0.625rem 0 0">${
      stale === f.id
        ? `<b>已模擬停留過久，這一頁的驗證碼已失效。</b>請按「送出」，系統會自動換新再送，內容不會消失。${btn('stale', '取消模擬', {}, 'link')}`
        : `測試用：${btn('stale', '模擬停留過久（畫面逾期）', {}, 'link')}`
    }</p></div><aside>` +
    `${
      lt
        ? `<div class="row"><h2>公函預覽</h2>${btn('big', '放大', {}, 'link push')}</div>${letterBox('fill', ' cap')}` +
            `<div style="height:1.5rem"></div>`
        : ''
    }` +
    `<h2>會經過這些人</h2><div id="plan">${route(f.id, d)}</div></aside></div>`;
};

/* 個人設定：只影響自己的帳號。代理人也可由系統維護單位在「單位與人員」設定 */
V.self = () => {
  const today = E.iso(Date.now()), a = ui.act, r = E.consentOf(db, ui.me);
  const row = (d, name, x = '') =>
    `<li><div><b>${esc(name)}</b><small>${d.from === d.until ? esc(d.from) : `${esc(d.from)} 到 ${esc(d.until)}`}` +
      `，${depSay(d)}${d.manual ? '，臨時委託' : ''}</small></div>${x}</li>`;
  const mineD = db.deps.filter(d => d.user === ui.me && d.to && d.until >= today);
  const forMe = db.deps.filter(d => d.to === ui.me && d.user && d.until >= today);
  return `<h1>個人設定</h1><p>只影響你自己的帳號。</p><div class="self">` +
    `<section class="box"><h2>顯示</h2><p class="mute">登入後才會套用。</p>${prefs()}</section>` +
    `<section class="box"><h2>常用簽核用語</h2><label for="phl" class="mute">一行一句，簽核時點一下就能帶入意見欄。只有你自己看得到。</label>` +
    `<textarea id="phl" data-act="phr">${esc(a.phr ?? myPhr().join('\n'))}</textarea><div class="row">${btn('phsave', '儲存用語', {}, 'go')}</div></section>` +
    `<section class="box"><h2>代理人</h2><p class="mute">期間內，代理人會收到你的公文並可代簽，你仍可自己處理。代理人不能代簽自己送出的公文。</p>` +
    (mineD.length
      ? `<ul class="deps">${mineD.map(d => row(d, uname(d.to), btn('mydepend', '結束', { id: d.id }, '', `aria-label="結束${esc(uname(d.to))}的代理"`))).join('')}</ul>`
      : '<p>目前沒有指定代理人。</p>') +
    `<h3>指定代理人</h3>${pick('depto', people(db.users.filter(u => u.id !== ui.me)), a.depto, { t: 'depto', one: 1 }, '輸入姓名、職稱或單位')}` +
    `<div class="two"><div><label for="depfrom">開始日</label>` +
    `<input type="date" id="depfrom" data-act="depfrom" min="${today}" value="${esc(a.depfrom ?? today)}"></div>` +
    `<div><label for="depuntil">結束日</label>` +
    `<input type="date" id="depuntil" data-act="depuntil" min="${today}" value="${esc(a.depuntil ?? '')}"></div></div>` +
    `<p class="red" id="deperr" role="alert">${esc(a.deperr || '')}</p><div class="row">${btn('mydepadd', '新增代理', {}, 'go')}</div>` +
    (forMe.length ? `<h3>你目前代理的人</h3><ul class="deps">${forMe.map(d => row(d, uname(d.user))).join('')}</ul>` : '') +
    `</section>` +
    `<section class="box"><h2>我的同意書</h2><p>${esc(Consent.current.title)}<small style="display:block">${fullT(r.at)} 簽署，${esc(r.ver)} 版</small></p>` +
    `<div class="row">${btn('cview', '查閱同意書', { u: ui.me })}</div></section></div>`;
};
