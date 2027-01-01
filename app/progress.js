/* 簽核進度與預計路線 */

/* ---- 進度 ---- */
const way = l => {
  let s = null;
  return `<ol class="way">` +
    l.map(x => {
      const h = x.stage && x.stage !== s ? x.stage : '';
      s = x.stage;
      return `<li class="${x.st}"><div>${h ? `<small>${esc(h)}</small>` : ''}<b>${esc(x.who)}</b>` +
        `${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div></li>`;
    }).join('') +
    `</ol>`;
};

/* 主管用「核准」，承辦與被請來加簽的人用「送出」 */
const signs = (kind, u) => kind !== 'added' && Number(user(u)?.level) >= 2;

const VERB = {
  submit: '送出',
  resubmit: '修正後重送',
  approve: '核准',
  assign: '交辦',
  add: '請人加簽',
  counter: '送會簽',
  back: '退回',
  withdraw: '撤案',
  pull: '撤回修改'
};

const verb = l =>
  verb0(l) +
    (l.keep
      ? `（不是${unit(l.keep)?.name || '該單位'}主管，選擇仍自行核決）`
      : l.pass
      ? `，改送${uname(l.pass)}核決`
      : '') +
    (l.reuse ? `，沿用${unames(l.reuse)}上次的會簽意見` : '') +
    (l.raise ? `，核決者由「${l.raise.from}」改為「${l.raise.to}」` : '') +
    (l.next ? `，指定送${uname(l.next)}` : '') +
    (l.jump ? `（略過${l.jump.map(uname).join('、')}）` : '');

const verb0 = l =>
  l.type === 'restore'
    ? `${l.late === false ? '' : '核決後'}還原到「${l.target}」`
    : l.type === 'urgent'
    ? (l.on ? '設為急件' : '取消急件')
    : l.type === 'approve' && !signs(l.kind, l.user)
    ? (l.kind === 'added' ? '送出意見' : '送出')
    : l.type === 'assign'
    ? `交給${uname(l.to)}`
    : l.type === 'add'
    ? `請${uname(l.to)}加簽`
    : l.type === 'counter'
    ? `送${unames(l.units)}會簽`
    : l.type === 'back'
    ? `${l.ev ? '會簽退回，交回' : '退回給'}${uname(l.to)}`
    : l.type === 'entrust'
    ? `委託${uname(l.to)}代理${l.scope === 'today' ? '今天的所有公文' : '這件公文'}`
    : l.type === 'unproxy'
    ? `退回代理，交還${uname(l.to)}`
    : l.type === 'recall'
    ? `收回給${uname(l.to)}的代理`
    : VERB[l.type];

const ownSay = l => `提案單位就是${unit(l.own)?.name || '這個單位'}，不必再送審`;

function progress(c) {
  const l = c.log.filter(x => !x.void && (x.own || (x.user && !['entrust', 'recall', 'unproxy', 'urgent'].includes(x.type)))).map(
    x =>
      x.own
        ? { st: 'past', stage: x.name, who: '自動略過', sub: ownSay(x) }
        : ({
            st: ['back', 'restore'].includes(x.type) ? 'past back' : 'past',
            stage: x.ev ? `${x.name}（第 ${x.ev} 次會簽）` : x.name || '',
            who: lname(x),
            sub: `${verb(x)}，${when(x.at)}`
          })
  );
  c.tasks.filter(t => ['waiting', 'open'].includes(t.status)).forEach(t => l.push({
    st: t.status === 'open' ? 'now' : 'next',
    stage: t.ev ? `${t.name}（第 ${t.ev} 次會簽）` : t.name,
    who: nowAt(c, t),
    sub: t.status === 'open'
      ? `${t.read ? '處理中' : '還沒開啟'}，已等 ${ago(since(t))}${late(c, t) >= 0 ? '，已逾期' : ''}`
      : '等候回覆'
  }));
  if (['running', 'returned'].includes(c.status)) {
    try {
      E.ahead(db, c.id).forEach(t => l.push({ st: 'next', stage: t.name, who: uname(t.user) }));
    } catch {}
    l.push({ st: 'next', stage: '', who: '全案核決，通知所有簽核人員' });
  }
  if (c.status === 'done') l.push({ st: 'past', stage: '', who: '已核決', sub: '所有簽核人員都可查閱' });
  return way(l);
}

const tester = () => me().unit ? me() : db.users.find(u => u.unit && Number(u.level) === 1) || me();

function route(id, data, def) {
  const d0 = def || E.published(by(db.forms, id));
  const used = new Set((d0?.flow || []).flatMap(s => [
    s.when,
    ...(s.rules || []),
    s.type === 'person' && s.from === 'field' ? s : null
  ]).map(c => c?.field).filter(Boolean));
  const seen = d0 && E.visible(d0, data).shown;
  const pre = d0?.fields.find(f =>
    f.type === 'select'
      && f.required
      && seen.has(f.id)
      && E.isEmpty(data[f.id])
      && (f.id === d0.scenes?.field || used.has(f.id)));
  if (pre) return `<p class="mute">先選「${esc(pre.label)}」，這裡就會列出簽核人。</p>`;
  try {
    const nx = !def && ui.act.nx ? (ui.act.nx === '*' ? ui.act.nxto : ui.act.nx) : '';
    const c = E.forecast(db, id, def ? tester().id : ui.me, { ...data, ...(nx ? { _next: nx } : {}) }, def);
    return way([
      ...c.tasks.map(t => ({ st: 'next', stage: t.name, who: uname(t.user) })),
      { st: 'next', stage: '', who: '全案核決，通知所有簽核人員' }
    ]) +
      c.log
        .filter(l => l.own)
        .map(l => `<p class="mute" style="margin-top:0.75rem">已略過「${esc(l.name)}」關卡：${esc(ownSay(l))}。</p>`)
        .join('');
  } catch (e) {
    return `<p class="mute">${esc(e.message)}</p>`;
  }
}
