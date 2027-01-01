/* 公文的狀態與標籤：主旨、目前在誰手上、逾期、退回 */

/* 管理功能依維護單位分工顯示 */
const adm = () => Object.keys(ADMIN).filter(k => ADMIN[k].some(r => E.hasRole(db, ui.me, r)));

const page = () => {
  const h = location.hash.slice(1);
  return NAV[h] && (!ADMIN[h] || adm().includes(h)) ? h : 'todo';
};

const title = c => {
  const d = E.defOf(db, c);
  if (d.letter) {
    const l = E.visible(d, c.data).live;
    if (l.a1 || l.r1) return (l.a1 || l.r1).replace(/\s*\n\s*/g, ' ');
  }
  const f = d.fields.find(f => f.type === 'text' && f.label === '主旨')
    || d.fields.find(f => f.type === 'text' && f.required)
    || d.fields.find(f => f.type === 'text');
  return (f && c.data[f.id]) || by(db.forms, c.form)?.name || '公文';
};

const mineT = c => E.taskOf(db, c, ui.me), since = t => t.back || t.at;

const nowAt = (c, t) => {
  const p = E.proxiesOf(db, c, t).map(uname).join('、');
  return uname(t.user) + (p ? `（${p}代理中）` : '');
};

/* 剛回到這個人手上的會簽中，退回的單位 */
const coBack = (c, t) => {
  const e = t && c.co?.at(-1);
  return e && c.tasks.some(x => x.ev === e.n && (x.parent ? x.parent === t.id : t.kind === 'recheck'))
    ? e.units.filter(u => c.tasks.some(x => x.ev === e.n && x.unit === u && x.status === 'returned'))
    : [];
};

const RET = '<b class="ret">✕ 會簽退回</b>';
const URG = '<b class="urg">急件</b>';
const BACK = '<b class="ret">✕ 被退回</b>';
const ADV = '<b class="adv">幕僚意見</b>';

const backTag = l =>
  `${BACK} ${esc(uname(l.user))}${l.text ? `：${esc(cut(l.text))}` : ''}${/[。！？…]$/.test(l.text || '') ? '' : '。'}`;

/* 清單每件最多兩個標籤，依序是退回、急件、幕僚意見 */
const advTag = (c, ret) => {
  const l = E.staffSays(db, c, ui.me).at(-1);
  return l && !(c.urgent && ret) ? `${ADV} ${esc(uname(l.user))}：${esc(cut(l.text))}` : '';
};

const advBox = c => {
  const l = E.staffSays(db, c, ui.me);
  return l.length
    ? `<section class="advs" aria-labelledby="advh"><h2 id="advh">幕僚意見</h2>` +
        `${l.map(x => `<p>${esc(x.text)}<small>${esc(lname(x))}，${when(x.at)}</small></p>`).join('')}</section>`
    : '';
};

/* 輪到我的這一件是不是被退回的；自己收回的不算 */
const isRet = (c, t) => t && (t.ret || (t.kind === 'revise' && !c.pulled));
const lastBack = c => c.log.findLast(l => (l.type === 'back' && !l.ev && !l.void) || l.type === 'restore');
const backWord = c => lastBack(c)?.type === 'restore' ? '還原' : '退回';
const cut = s => s.length > 40 ? s.slice(0, 40) + '…' : s;

const lname = l => uname(l.user) + (l.proxy ? `（${uname(l.proxy)}代簽）` : '');

const late = (c, t) => {
  const d = E.due(db, c, t);
  return d && Date.now() >= d ? Math.floor((Date.now() - d) / 864e5) : -1;
};

const lateSay = (c, t) =>
  late(c, t) < 0
    ? ''
    : `，<b class="tag hot" style="display:inline">逾期${late(c, t) ? ` ${late(c, t)} 天` : ''}` +
        `${t.reminded ? `，已提醒 ${t.reminded} 次` : ''}</b>`;

/* 急件在最前面，其次是退回的，再依等候時間 */
const rankOf = c => (c.urgent ? 2 : 0) + (isRet(c, mineT(c)) || coBack(c, mineT(c)).length ? 1 : 0);

const mine = () => db.cases.filter(mineT).sort((a, b) => rankOf(b) - rankOf(a) || since(mineT(a)) - since(mineT(b)));
const holding = c => [...new Set(c.tasks.filter(t => t.status === 'open').map(t => nowAt(c, t)))].join('、');
const unread = c => db.notes.some(n => n.user === ui.me && n.case === c.id && !(ui.seen[ui.me + c.id] >= n.at));
