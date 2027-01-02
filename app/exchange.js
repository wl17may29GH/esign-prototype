/* 電子收文、電子發文，以及承辦人收到的來文。規則在根目錄的 exchange.js */

const X = Exchange;
const SIM = '<p class="mute">這是模擬畫面，沒有連到公文電子交換系統，不會真的收發公文。機關名稱取自公開地址簿，來文內容都是虛構。</p>';

const xTag = x => {
  const k = X.stateOf(db, x);
  return `<b class="tag${k === 'new' && X.oddOf(db, x).length ? ' hot' : ''}">${X.NAMES[k]}</b>`;
};

const dueSay = x => x.due ? `${x.due < E.iso(Date.now()) && !['done', 'file', 'back'].includes(X.stateOf(db, x)) ? '<b class="red">已逾期</b> ' : ''}${esc(x.due)}` : '沒有期限';

const exList = (head, rows) =>
  `<div class="lhd" aria-hidden="true">${head.map(h => `<span>${h}</span>`).join('')}</div><ul class="list">${
    rows.map(r => `<li><button type="button" class="r" data-a="${r.a}" data-id="${esc(r.id)}">${
      r.cols.map(([b, s], i) => `<span${i ? '' : ' class="c1"'}>${i ? b : `<b>${b}</b>`}${s ? `<small>${s}</small>` : ''}</span>`).join('')
    }</button></li>`).join('')
  }</ul>`;

const inRows = l => exList(['主旨', '來文機關與字號', '收文號', '期限', '收到'], l.map(x => ({
  a: 'rxopen',
  id: x.id,
  cols: [
    [esc(x.subject), X.stateOf(db, x) === 'new' ? esc(X.oddOf(db, x).join('；')) : ''],
    [esc(x.from), esc(x.sendNo)],
    [esc(x.no || '尚未取號'), x.unit ? esc(`${unit(x.unit)?.name || ''} ${uname(x.to)}`) : ''],
    [dueSay(x), x.speed === '普通件' ? '' : esc(x.speed)],
    [ago(x.at), xTag(x)]
  ]
})));

const filesBox = x =>
  `<div class="wide"><dt>附件</dt><dd>${(x.files || []).map(f =>
    `${esc(f)}${x.miss?.includes(f) ? '　<b class="red">沒有收到</b>' : ''}`).join('\n') || '沒有附件'}</dd></div>`;

const inBody = x =>
  `<dl><div><dt>來文機關</dt><dd>${esc(x.from)}</dd></div><div><dt>發文字號</dt><dd>${esc(x.sendNo)}</dd></div>` +
    `<div><dt>發文日期</dt><dd>${esc(x.date)}</dd></div><div><dt>辦理期限</dt><dd>${dueSay(x)}</dd></div>` +
    `<div><dt>收文號</dt><dd>${esc(x.no || '尚未取號')}</dd></div><div><dt>速別</dt><dd>${esc(x.speed)}</dd></div>` +
    `<div class="wide"><dt>主旨</dt><dd>${esc(x.subject)}</dd></div><div class="wide"><dt>說明</dt><dd>${esc(x.body)}</dd></div>${filesBox(x)}</dl>`;

const exNote = ph => `<textarea data-act="exn" id="exn" aria-label="${ph}" placeholder="${ph}">${esc(ui.act.exn || '')}</textarea>`;

/* 一件來文：總收發可收文、退文；承辦可開公文、交給同事、退回改分、存查 */
function inView(x) {
  const k = X.stateOf(db, x), odd = k === 'new' ? X.oddOf(db, x) : [], doc = X.isDoc(db, ui.me);
  const mate = db.users.filter(u => u.unit === x.unit && u.id !== x.to);
  const act = k === 'new' && doc && page() === 'rxin'
    ? `<section class="act"><h2>收文並分文</h2>${pick('exu', units(), ui.act.exu, { t: 'exu', one: 1 }, '輸入承辦單位名稱')}` +
        `<p class="mute" style="margin:0">送出時取得收文號，交給該單位的收件窗口。</p>` +
        `${exNote(odd.length ? '仍要收文或退文時，請寫明原因' : '想交代什麼？收文可不填，退文要寫原因')}` +
        `<div class="row">${btn('rxtake', odd.length ? '仍要收文並分文' : '收文並分文', {}, 'go')}${btn('rxback', '退文')}</div></section>`
    : X.mayHandle(db, x, ui.me)
    ? `<section class="act"><h2>怎麼辦理？</h2><div class="row">${btn('rxreply', '開公函回覆', { f: 'fletter' }, 'go')}` +
        `${btn('rxreply', '開簽呈', { f: 'fsign' })}${btn('rxreply', '開便簽', { f: 'fmemo' })}</div>` +
        `${
          k === 'sent'
            ? `<p class="mute" style="margin:0">來文機關、日期、字號和主旨會自動帶入。不必開公文時，可以在下面處理。</p>${exNote('退回改分或存查時，請寫明原因')}` +
                `<div class="row">${btn('rxfile', '存查')}${btn('rxre', '退回總收發改分')}</div>` +
                `${mate.length ? `<div class="l">交給同事</div>${pick('exto', people(mate), '', { t: 'exto', one: 1 }, '輸入同事姓名或職稱')}` : ''}`
            : ''
        }</section>`
    : '';
  const l = X.casesOf(db, x);
  return `<div class="row dbar noprint">${btn('rxclose', '← 回清單')}</div><h1>${esc(x.subject)}</h1>` +
    `<div class="state row${odd.length ? ' warn' : ''}"><b>${X.NAMES[k]}${x.unit ? `，${esc(unit(x.unit)?.name || '')} ${esc(uname(x.to))}` : ''}</b></div>` +
    `${odd.map(o => `<p class="red"><b>${esc(o)}</b></p>`).join('')}<div class="doc"><div>${inBody(x)}${act}</div><aside>` +
    `${
      l.length
        ? `<h2>辦理的公文</h2>${l.map(c => `<p>${E.canView(db, c, ui.me)
            ? btn('rxcase', esc(c.no || c.id), { id: c.id }, 'link')
            : esc(c.no || c.id)}<small style="display:block">${esc(by(db.forms, c.form)?.name || '')}，${CS[c.status]}</small></p>`).join('')}`
        : ''
    }<h2>處理紀錄</h2>${exLog(x.log)}</aside></div>`;
}

const exLog = l => l.map(o => `<p class="mute" style="margin:0 0 6px">${when(o.at)} ${o.user ? esc(uname(o.user)) + '，' : ''}${esc(o.text)}</p>`).join('');

const openIn = () => {
  const x = ui.rx && (db.ex?.in || []).find(o => o.id === ui.rx);
  return x && X.canSee(db, x, ui.me) ? x : null;
};

V.rxin = () => {
  const o = openIn();
  if (o) return inView(o);
  const all = [...db.ex.in].sort((a, b) => b.at - a.at), is = (x, k) => {
    const s = X.stateOf(db, x), odd = X.oddOf(db, x).length;
    return k === 'odd' ? s === 'new' && odd : k === 'new' ? s === 'new' && !odd : k === 'back' ? s === 'back' : !['new', 'back'].includes(s);
  };
  const T = [['new', '待分文'], ['odd', '有異常'], ['out', '已分文'], ['back', '已退文']], t = ui.rxt || 'new', q = ui.q.trim().toLowerCase();
  const l = all.filter(x => is(x, t) && (!q || [x.subject, x.from, x.sendNo, x.no].join(' ').toLowerCase().includes(q)));
  return `<h1>電子收文</h1>${SIM}<div class="row" style="margin-bottom:0.875rem"><input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找主旨、機關或字號" aria-label="搜尋來文" style="max-width:26.25rem;flex:1">` +
    `${btn('rxnew', '模擬收到新來文')}</div><div class="seg" style="margin-bottom:0.875rem">` +
    `${T.map(([k, n]) => btn('rxt', `${n} ${all.filter(x => is(x, k)).length}`, { v: k }, '', `aria-pressed="${t === k}"`)).join('')}</div>` +
    `${l.length ? inRows(l) : '<div class="empty"><p>沒有符合的來文。</p></div>'}`;
};

/* ---- 電子發文 ---- */
const WAY = { in: '校內', e: '電子交換', p: '紙本' };
const recOut = r => by(db.cases, r.case);

function outView(c, r) {
  const to = r ? r.to : X.route(db, c.data), lock = !r && X.secret(c), e = to.some(t => t.way === 'e');
  const tell = t => r ? `${t.st === 'fail' ? '<b class="ret">✕ 傳送失敗</b>' : esc(X.say(t))}${t.n > 1 ? `<small style="display:block">已重送 ${t.n - 1} 次</small>` : ''}` : '';
  const more = (t, i) => t.st === 'fail'
    ? btn('roretry', '重送', { i }) + btn('ropaper1', '改用紙本', { i }, 'link')
    : t.st === 'todo'
    ? btn('romail', '登記已寄出', { i })
    : '';
  return `<div class="row dbar noprint">${btn('roclose', '← 回清單')}</div><h1>${esc(title(c))}</h1>` +
    `<p class="mute">${esc(c.no || c.id)}，${esc(uname(c.by))}申請，發文日期 ${esc(c.data.l7 || '未填')}</p>` +
    `${r && c.status !== 'done' ? '<p class="red"><b>這件公文發文後已還原，正在重新處理。已送出的內容不會收回，請通知受文者。</b></p>' : ''}` +
    `${!r && X.recsOf(db, c.id).length ? '<p class="red"><b>這件公文先前發過文，還原後重新核決。請確認是否要再次發文。</b></p>' : ''}` +
    `${lock ? `<p class="red"><b>這件公函是「${esc(c.data.l10)}」，密等以上不得電子交換，只能用紙本發文。</b></p>` : ''}` +
    `<div class="scroll"><table class="stack"><thead><tr><th>受文者</th><th>正副本</th><th>方式</th>${r ? '<th>狀態</th><th></th>' : ''}</tr></thead><tbody>` +
    to.map((t, i) =>
      `<tr><td data-l="受文者"><b>${esc(t.name)}</b>${t.code ? `<small style="display:block">${esc(t.code)}</small>` : ''}</td><td data-l="正副本">${t.kind}</td>` +
        `<td data-l="方式">${lock && t.way === 'e' ? '紙本' : WAY[t.way]}${t.why ? `<small style="display:block">${esc(t.why)}</small>` : ''}</td>` +
        `${r ? `<td data-l="狀態">${tell(t)}</td><td>${more(t, i)}</td>` : ''}</tr>`).join('') +
    `</tbody></table></div><div class="row" style="margin-top:1.25rem">` +
    `${
      r
        ? r.to.some(t => t.st === 'sent') ? btn('rosim', '模擬交換系統回覆', {}, 'go') : ''
        : `${!lock && e ? btn('rosend', '確認發文', {}, 'go') : ''}${btn('ropaper', e && !lock ? '全部改用紙本' : '確認發文', {}, lock || !e ? 'go' : '')}`
    }${btn('rxcase', '查看公文', { id: c.id }, 'link')}</div>` +
    `${r ? `<h2 style="margin-top:1.625rem">處理紀錄</h2>${exLog(r.log)}` : ''}`;
}

const outSum = r => {
  const n = s => r.to.filter(t => t.st === s).length;
  return X.finished(r)
    ? '<b class="tag">全部完成</b>'
    : [n('fail') && `<b class="ret">✕ 失敗 ${n('fail')}</b>`, n('sent') && `等候回覆 ${n('sent')}`, n('todo') && `紙本待寄 ${n('todo')}`].filter(Boolean).join('，');
};

V.rxout = () => {
  const wait = X.waiting(db), sent = [...db.ex.out].reverse();
  const r0 = sent.find(r => r.id === ui.ro), c0 = r0 ? recOut(r0) : wait.find(c => c.id === ui.ro);
  if (c0) return outView(c0, r0);
  const t = ui.rot || (wait.length || !sent.length ? 'wait' : 'sent');
  const names = l => esc(cut(l.map(x => x.name).join('、')));
  const rows = t === 'wait'
    ? wait.map(c => ({ a: 'roopen', id: c.id, cols: [
        [esc(title(c)), X.secret(c) ? '<b class="red">密等以上，只能用紙本</b>' : ''], [names(X.route(db, c.data))], [esc(c.no || c.id)],
        [esc(c.data.l7 || '')], [ago(c.log.findLast(l => l.type === 'done').at), '<b class="tag">待發文</b>']
      ] }))
    : sent.filter(recOut).map(r => ({ a: 'roopen', id: r.id, cols: [[esc(title(recOut(r)))], [names(r.to)], [esc(recOut(r).no || r.case)], [esc(recOut(r).data.l7 || '')], [ago(r.at), outSum(r)]] }));
  return `<h1>電子發文</h1>${SIM}<p>發文方式選「電子」的公函，核決後會出現在這裡。確認受文者後再發文。</p><div class="seg" style="margin-bottom:0.875rem">` +
    `${[['wait', '待發文', wait.length], ['sent', '已發文', sent.length]].map(([k, n, x]) => btn('rot', `${n} ${x}`, { v: k }, '', `aria-pressed="${t === k}"`)).join('')}</div>` +
    `${rows.length ? exList(['主旨', '受文者', '編號', '發文日期', t === 'wait' ? '已核決' : '已發文'], rows) : '<div class="empty"><p>目前沒有公函。</p></div>'}`;
};

/* 公文頁上方：這件公文辦理的來文，以及公函的電子發文狀態 */
const exBox = c => {
  const x = X.sourceOf(db, c.id), r = X.recsOf(db, c.id).at(-1);
  return (x ? `<details class="box"><summary><b>辦理來文：${esc(x.from)} ${esc(x.sendNo)}</b></summary><div style="margin-top:0.875rem">${inBody(x)}</div></details>` : '') +
    (r ? `<details class="box"><summary><b>發文狀態</b>　${outSum(r)}</summary><div style="margin-top:0.875rem">${r.to.map(t => `<p style="margin:0 0 6px">${esc(t.name)}（${t.kind}，${WAY[t.way]}）：${esc(X.say(t))}</p>`).join('')}</div></details>` : '');
};

/* 填單時顯示正在辦理哪一件來文 */
const srcLine = d => {
  const x = d._in && (db.ex?.in || []).find(o => o.id === d._in);
  return x ? `<p class="box" style="padding:0.625rem 1rem">正在辦理來文：<b>${esc(x.from)} ${esc(x.sendNo)}</b><small style="display:block">${esc(x.subject)}。送出後會自動連結。</small></p>` : '';
};

/* 待辦上方：分給我、還沒開始辦理的來文 */
const inboxBox = l => l.length ? `<h2>分給我的來文</h2>${inRows(l)}<div style="height:1.5rem"></div>` : '';

/* 公函的正本、副本：從地址簿選機關，接在原文字後面 */
const orgPick = (f, k, def) =>
  def?.letter && ['l5', 'l6'].includes(f.id) && E.editable(f, 'submit')
    ? pick(`${k}-${f.id}-org`, X.ORGS.filter(o => o.st === 'T').map(o => [o.name, o.name, o.code]), '', { t: 'org', f: f.id, k, one: 1 }, '從電子交換地址簿選機關')
    : '';

const tipsOf = (def, data) => {
  const a = E.tips(def, data), b = X.tips(db, def, data);
  for (const k of Object.keys(b)) a[k] = [a[k], b[k]].filter(Boolean).join(' ');
  return a;
};

const exDo = (d, m) => { setDb(d); ui.act = {}; toast(m); };
function openReply(f) {
  const x = X.get(db, ui.rx), t = by(db.forms, f);
  if (!t || t.off || !E.published(t)) throw Error('這種公文目前沒有開放申請');
  unstamp([ui.me, 'fill', f].join('|'));
  ui.fill[f] = { ...X.prefill(x, f), _in: x.id, _: 1 };
  ui.rx = null;
  ui.apply = f;
  closeDlg();
  location.hash = 'new';
  top0();
}

const XA = {
  rxopen: d => { ui.rx = d.id; ui.act = {}; top0(); },
  rxclose: () => { ui.rx = null; ui.act = {}; top0(); },
  rxt: d => { ui.rxt = d.v; },
  rxnew: () => { setDb(X.arrive(db, ui.me)); ui.rxt = X.oddOf(db, db.ex.in.at(-1)).length ? 'odd' : 'new'; toast('已模擬收到一件來文'); },
  rxtake: () => {
    const u = unit(ui.act.exu)?.name;
    exDo(X.take(db, ui.me, ui.rx, { unit: ui.act.exu, note: ui.act.exn }), `已收文並分給${u}`);
  },
  rxback: () => exDo(X.reject(db, ui.me, ui.rx, ui.act.exn), '已退文'),
  rxfile: () => exDo(X.file(db, ui.me, ui.rx, ui.act.exn), '已存查'),
  rxre: () => { exDo(X.resend(db, ui.me, ui.rx, ui.act.exn), '已退回總收發'); ui.rx = null; },
  /* 已有草稿時先確認，避免蓋掉正在寫的內容 */
  rxreply: d => {
    const old = ui.fill[d.f];
    if (!old?._) return openReply(d.f);
    if (old._in === ui.rx) { ui.rx = null; ui.apply = d.f; location.hash = 'new'; return top0(); }
    openDlg(`<h2 id="dlgh">已有未送出的${esc(by(db.forms, d.f)?.name)}草稿</h2><p>開始辦理這件來文會取代原草稿，不能復原。要保留的話，請先把原草稿送出。</p>` +
      `<div class="row">${btn('rxreplyok', '取代原草稿', { f: d.f }, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`);
  },
  rxreplyok: d => openReply(d.f),
  rxcase: d => { ui.rx = ui.ro = null; ui.next = d.id; if (page() === 'track') { ui.cs = d.id; delete ui.next; } else location.hash = 'track'; top0(); },
  rot: d => { ui.rot = d.v; },
  roopen: d => { ui.ro = d.id; top0(); },
  roclose: () => { ui.ro = null; },
  rosend: () => sendOut(false),
  ropaper: () => sendOut(true),
  rosim: () => { setDb(X.reply(db, ui.me, ui.ro)); toast('已更新受文者狀態'); },
  roretry: d => { setDb(X.retry(db, ui.me, ui.ro, d.i)); toast('已重送，等候回覆'); },
  ropaper1: d => { setDb(X.toPaper(db, ui.me, ui.ro, d.i)); toast('已改用紙本'); },
  romail: d => { setDb(X.mailed(db, ui.me, ui.ro, d.i)); toast('已登記寄出'); }
};

function sendOut(paper) {
  setDb(X.send(db, ui.me, ui.ro, paper));
  ui.ro = db.ex.out.at(-1).id;
  ui.rot = 'sent';
  toast(paper ? '已登記，紙本寄出後請逐一登記' : '已送出，等候對方回覆（模擬）');
}
