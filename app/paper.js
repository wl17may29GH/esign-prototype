/* 看公文與簽核區 */

/* ---- 看公文與決定 ---- */
function paper(c) {
  if (ui.prn) return E.defOf(db, c).letter && ui.prn !== 2 ? letterPage(c) : printable(c);
  const def = E.defOf(db, c);
  const t = mineT(c);
  const live = ['running', 'returned'].includes(c.status);
  const { shown } = E.visible(def, c.data);
  const body = def.fields.filter(f =>
    E.isInput(f)
      && f.type !== 'file'
      && shown.has(f.id)
      && !E.isEmpty(c.data[f.id])
      && !(f.type === 'text' && c.data[f.id] === title(c))
      && (!f.derive?.field || f.soft || c.raised?.some(u => u.f === f.id))
      && !(t && !ui.act.mode && E.allowed(db, c, t).edit && E.editable(f, t.stage)));
  const says = c.log.filter(l => l.user && l.text && !l.ev && !l.void);
  const files = E.filesOf(db, c);
  const wait = c.tasks.find(x => x.status === 'open');
  const state = c.status === 'returned'
    ? (c.pulled
        ? `已撤回，等${uname(c.by)}修改後重新送出`
        : `被${lastBack(c) ? uname(lastBack(c).user) : ''}${backWord(c)}，等${uname(c.by)}修正`)
    : c.status === 'done'
    ? `已核決（${when(c.log.at(-1).at)}）`
    : c.status === 'withdrawn'
    ? `已撤案（${when(c.log.findLast(l => l.type === 'withdraw').at)}），不再送簽，紀錄保留`
    : t
    ? (t.user !== ui.me ? `你代理${uname(t.user)}。` : '') +
        (back2(c, t)
          ? (coBack(c, t).length
              ? `✕ 會簽退回：${unames(coBack(c, t))}。所有單位都已處理完，由你決定下一步`
              : '會簽或加簽已回覆，回到你這裡決定')
          : isRet(c, t)
          ? `✕ ${lastBack(c) ? uname(lastBack(c).user) : ''}${backWord(c)}到你這裡：${t.name}`
          : `輪到你：${t.name}`)
    : `目前在${holding(c)}，已等 ${ago(wait ? since(wait) : c.at)}`;
  return `<article><h1>${c.urgent ? URG + ' ' : ''}${esc(title(c))}</h1><p class="mute">` +
    `${esc(uname(c.by))}於 ${when(c.at)} 送出，${esc(by(db.forms, c.form)?.name)}，${esc(c.no || '尚未編號')}</p>\n` +
    `<div class="state${t ? ' me' : ''}${coBack(c, t).length || isRet(c, t) ? ' warn' : ''} row"><b>${esc(state)}</b>` +
    `<span class="push"></span>` +
    `${E.canPull(c, ui.me) ? btn('pull', '撤回修改', {}, '', 'title="拿回來修改後再送出；下一位開啟前都可以撤回"') : ''}` +
    `${
      c.by === ui.me
        ? `${live ? btn('urgent', c.urgent ? '取消急件' : '設為急件', {}, 'link') : ''}` +
            `${c.form === X.FORM ? '' : btn('again', '複製成新公文', { id: c.id }, 'link')}` +
            `${E.canWithdraw(c, ui.me) ? btn('wdask', '撤案', {}, 'link red', 'title="整案不再辦理，紀錄保留"') : ''}`
        : ''
    }` +
    `${btn('prn', def.letter ? '放大公函或列印' : '列印版面', {}, 'link')}</div>` +
    `${
      c.by === ui.me && c.status === 'running'
        ? `<p class="mute" style="margin-top:-0.75rem">` +
            `${E.canPull(c, ui.me) ? '要撤案，請先按「撤回修改」。' : '要修改或撤案，請目前的簽核人先退回。'}</p>`
        : ''
    }\n${advBox(c)}${exBox(c)}` +
    `${packBox(c)}<div class="doc"><div>` +
    `${
      c.status === 'returned' && t
        ? ''
        : `${def.letter ? `${letterBox('case', ' cap', c.id)}<details><summary>欄位明細</summary>` : ''}<dl>` +
            body.map(f =>
              `<div class="${f.wide || ['textarea', 'table'].includes(f.type) ? 'wide' : ''}"><dt>${esc(f.label)}</dt><dd>` +
                `${show(f, c.data[f.id])}</dd></div>`).join('') +
            `</dl>${def.letter ? '</details>' : ''}`
    }\n${
      files.length
        ? `<div class="hd"><h2>附件</h2>` +
            `${files.some(x => x.fid) ? btn('dlall', `全部下載（${files.filter(x => x.fid).length} 個）`) : ''}</div>` +
            [...new Set(files.map(x => x.unit))].map(u =>
              `<section class="files"><h3>${esc(unit(u)?.name || '未指定單位')}</h3><ul>` +
                files.filter(x => x.unit === u)
                  .map(x =>
                    `<li>` +
                      `${
                        x.fid
                          ? btn('dl', esc(x.name), { fid: x.fid, n: x.name }, 'link', `aria-label="下載 ${esc(x.name)}"`)
                          : esc(x.name)
                      }` +
                      `<small>${x.doc ? esc(x.doc) + '，' : ''}${esc(uname(x.by))}，${when(x.at)}` +
                      `${x.fid ? '' : '，只有檔名，沒有檔案'}</small></li>`)
                  .join('') +
                `</ul></section>`).join('')
        : ''
    }` +
    `${rounds(c)}\n${
      says.length
        ? `<h2>大家的意見</h2>` +
            says.map(l => `<p class="say">${esc(l.text)}<small>${esc(lname(l))}，${verb(l)}，${when(l.at)}</small></p>`).join('')
        : ''
    }` +
    `${t ? decide(c, t, def) + savedLine() : ''}</div>\n<aside><h2>進度</h2>${progress(c)}<details><summary>完整紀錄</summary>` +
    c.log.map(l =>
      `<p class="mute" style="margin:0 0 6px">` +
        `${when(l.at)} ${esc(l.user
          ? `${lname(l)}${verb(l)}`
          : l.type === 'skip'
          ? `略過「${l.name}」，${l.own ? ownSay(l) : l.same ? `${uname(l.same)}剛簽過` : l.reuse ? `沿用${unames(l.reuse)}上次的會簽意見` : '不符合啟用條件'}`
          : l.type === 'done'
          ? '結案'
          : `${l.name}：${l.text}`)}` +
        `${l.changes?.length ? `，修改${esc(l.changes.join('、'))}` : ''}${l.void ? '（已撤回）' : ''}</p>`).join('') +
    `</details></aside></div></article>`;
}

/* 秘書室一次取得公文內容和附件，自行用 AI 預審 */
const packBox = c =>
  CasePack.canUse(db, c, ui.me)
    ? `<section class="box pk">${btn('pack', '下載公文與附件')}` +
        `<small>供 AI 預審使用的 ZIP。機密公文交給 AI 前，請先確認符合規定。</small></section>`
    : '';

const back2 = (c, t) => t.kind === 'recheck' || c.tasks.some(x => x.parent === t.id && ['done', 'returned'].includes(x.status));

/* 每次會簽分開列出：誰發動、每個單位的結果與意見 */
const rounds = c =>
  (c.co || []).length
    ? `<h2>會簽</h2>` +
        [...c.co].reverse()
          .map(e =>
            `<section class="round"><b>第 ${e.n} 次</b><small>${esc(uname(e.by))}發動，${when(e.at)}</small>` +
              (n => n ? `<p style="margin:6px 0 0"><b class="ret">${n} 個單位退回</b></p>` : '')(e.units.filter(
                u => c.tasks.some(t => t.ev === e.n && t.unit === u && t.status === 'returned')
              ).length) +
              e.units.map(u => {
                const ts = c.tasks.filter(t => t.ev === e.n && t.unit === u);
                const l = c.log.filter(l => l.ev === e.n && l.unit === u && l.user && l.text && !l.void);
                const open = ts.find(t => ['open', 'waiting'].includes(t.status));
                const st = !ts.length
                  ? (c.status === 'running' ? '依序等候' : '未送出')
                  : open
                  ? `處理中：${uname(open.user)}`
                  : ts.some(t => t.status === 'returned')
                  ? '✕ 退回'
                  : ts.at(-1).status === 'cancelled'
                  ? '已取消'
                  : '已回覆';
                return `<div class="cou"><span>${esc(unit(u)?.name || '已移除的單位')}</span>` +
                  `<span class="${st === '✕ 退回' ? 'ret' : 'tag'}">${esc(st)}</span>` +
                  `${l.map(l => `<p>${esc(l.text)}<small>${esc(lname(l))}，${verb(l)}，${when(l.at)}</small></p>`).join('')}` +
                  `</div>`;
              }).join('') +
              `</section>`)
          .join('')
    : '';

const yes = (c, t, data) => {
  const keep = ui.act.again === 'keep' && againOf(c, t);
  const p = E.pending(db, { ...c, data }, t, user(t.user)).filter(u => !(keep && keep.units.includes(u)));
  const n = signs(t.kind, t.user) ? '核准' : '送出';
  return p.length ? `${n}，先送${unames(p)}會簽` : n;
};

/* 下一位：先選好系統建議的人，需要時再改。同一人有多個身分時只列一次 */
const who1 = o =>
  o.user
    ? `${esc(uname(o.user))}` +
        `${(r => r.length ? `<small>${esc(r.join('、'))}</small>` : '')([...o.roles.filter(x => x !== uname(o.user)), ...(o.raise ? ['改呈核決'] : [])])}`
    : o.end
    ? '全案核決，結案'
    : o.back
    ? `回到${esc(uname(o.back))}<small>發動會簽的人</small>`
    : o.wait
    ? '等其他單位回覆'
    : `進入下一關<small>${esc(o.stage)}：${esc(o.users.map(uname).join('、'))}</small>`;

/* 修正後重送：上次已回覆的會簽單位，由主管決定要不要再送一次。預設重新會簽 */
function againOf(c, t) {
  try { return E.recount(db, { caseId: c.id, taskId: t.id, data: ui.act.data }); } catch { return null; }
}

function againBox(c, t) {
  const r = againOf(c, t);
  if (!r) return '';
  const k = ui.act.again === 'keep' ? 'keep' : 'send';
  return `<div class="agb"><div class="l" id="agl">${esc(unames(r.units))}上次已回覆，要重新會簽嗎？</div>` +
    `<small>${r.changes.length ? `上次會簽後修改了：${esc(r.changes.join('、'))}` : '上次會簽後沒有修改內容'}</small>` +
    `<div class="seg nx" role="group" aria-labelledby="agl">` +
    [['send', '重新會簽'], ['keep', '沿用上次意見']].map(([v, n]) => btn('again2', n, { v }, '', `aria-pressed="${k === v}"`)).join('') +
    `</div></div>`;
}

const actBox = (c, t) =>
  againBox(c, t) + nextBox({ caseId: c.id, taskId: t.id, data: ui.act.data, again: ui.act.again });

function nextBox(o) {
  let l = null;
  try { l = E.nexts(db, o); } catch { return ''; }
  if (!l) return '';
  const a = ui.act;
  const v = a.nx === '*' || l.some(x => x.id === a.nx) ? a.nx : '';
  const on = l.find(x => x.id === v);
  const self = o.user || user(E.taskOf(db, by(db.cases, o.caseId), ui.me)?.user)?.id;
  return `<div class="l" id="nxl">下一位</div><div class="seg nx" role="group" aria-labelledby="nxl">` +
    `${l.map(x => btn('nx', who1(x), { v: x.id }, '', `aria-pressed="${v === x.id}"`)).join('')}` +
    `${btn('nx', '自選<small>指定其他人</small>', { v: '*' }, '', `aria-pressed="${v === '*'}"`)}</div>` +
    `${
      v === '*'
        ? `${pick(
              'nxwho',
              people(db.users.filter(u => u.id !== self && u.id !== (o.caseId ? by(db.cases, o.caseId).by : self))),
              a.nxto,
              { t: 'nxto', one: 1 },
              '輸入姓名、職稱或單位'
            )}` +
            `<small>指定的人簽完後，仍會接著送應簽的主管</small>`
        : (on?.raise
            ? `<small>原定由${esc(on.raise.from)}核決，會改為${esc(on.raise.to)}核決並記入簽核紀錄，不必退回申請人</small>`
            : '') +
          (on?.skip?.length ? `<small class="red">會略過${esc(on.skip.map(uname).join('、'))}，並記入簽核紀錄</small>` : '')
    }`;
}

const nextOf = () => {
  const a = ui.act;
  if (a.nx !== '*') return a.nx || undefined;
  if (!a.nxto) throw Error('請選擇要指定的下一位');
  return a.nxto;
};

function decide(c, t, def) {
  const can = E.allowed(db, c, t);
  const a = ui.act;
  const at = can.revise ? 'submit' : t.stage;
  const data = { ...c.data, ...a.data };
  const m = a.mode;
  const who = user(t.user);
  const peers = db.users.filter(u => who.unit && u.unit === who.unit && u.id !== who.id && u.id !== ui.me);
  const edit = (can.revise || can.edit) && def.fields.some(f => E.editable(f, at));
  const note = (ph, req) =>
    `<textarea id="cm" data-act="comment" aria-label="意見" placeholder="${ph}">${esc(a.comment)}</textarea>` +
      `<div class="phr" role="group" aria-label="常用語">` +
      `${myPhr().map(x => btn('phrase', esc(x), { t: 'cm', v: x })).join('')}${btn('phadd', '存成常用語', {}, 'link')}` +
      `${btn('phed', '編輯常用語', {}, 'link')}</div>`;
  const go = (type, label, cls = 'go') =>
    `<div class="row">${btn('do', label, { t: type }, cls, type === 'approve' ? 'id="yes"' : '')}` +
      `${btn('mode', '取消', { m: '' }, 'link')}</div>`;
  const att = `<div><div class="l">附件，可不加。送出後大家都看得到，不能刪除</div>` +
    `${drop('id="att" data-attach aria-label="加附件"', a.files, { act: 1 })}</div>`;
  const form = edit && !m ? sheet(def, data, 'act', at) : '';
  if (m === 'back' && E.isCo(t)) {
    return `<section class="act"><h2>退回給${esc(uname(E.initiator(c, t)))}</h2>` +
      `<p class="mute" style="margin:0">這是發動會簽的人。其他單位會繼續會簽，全部回覆後再一起決定。</p>` +
      `${note('請寫下退回的原因')}${go('back', '退回')}</section>`;
  }
  if (m === 'back') {
    return `<section class="act"><h2>退回給誰修正？</h2><div class="seg">` +
      [
        ['applicant', `${uname(c.by)}（申請人）`],
        ...E.targets(c, t).map(x => [x.id, `${uname(x.user)}（${x.name}，${when(x.doneAt || x.at)} 簽）`])
      ].map(([k, n]) =>
        `<button type="button" data-a="to" data-v="${k}" aria-pressed="${(a.to || 'applicant') === k}">${esc(n)}</button>`).join('') +
      `</div>${note('請寫下需要修正的地方')}${go('back', '退回')}</section>`;
  }
  if (m === 'assign' || m === 'add') {
    return `<section class="act"><h2>${m === 'assign' ? '交給哪位同事辦理？' : '先請誰表示意見？'}</h2>` +
      pick(
        'who2',
        people(m === 'assign' ? peers : db.users.filter(u => u.id !== ui.me)),
        a.to,
        { t: 'to', one: 1 },
        '輸入姓名、職稱或單位'
      ) +
      `${note('想交代什麼？可不填')}${go(m, m === 'assign' ? '交給這位同事' : '送出，回覆後再回到我這裡')}</section>`;
  }
  if (m === 'counter') {
    return `<section class="act"><h2>要會簽哪些單位？</h2>${pick('who2', units(), a.units, { t: 'units' }, '輸入單位名稱')}` +
      `${note('想請對方確認什麼？可不填')}${go('counter', '送出會簽')}</section>`;
  }
  if (m === 'entrust') {
    const k = mine().filter(x => mineT(x).user === ui.me).length;
    return `<section class="act"><h2>委託誰代理？</h2>` +
      pick(
        'who2',
        people(db.users.filter(u => u.id !== ui.me && u.id !== c.by)),
        a.to,
        { t: 'to', one: 1 },
        '輸入姓名、職稱或單位'
      ) +
      `<div class="seg">` +
      [['one', '只有這件'], ['today', `今天的所有公文（目前 ${k} 件）`]].map(([v, n]) => btn(
        'scope',
        n,
        { v },
        '',
        `aria-pressed="${(a.scope || 'one') === v}"`
      )).join('') +
      `</div><p class="mute" style="margin:0">委託後你仍可自己處理，也可以隨時收回。</p>${note('想交代什麼？可不填')}` +
      `${go('entrust', '委託代理')}</section>`;
  }
  if (m === 'unproxy') {
    return `<section class="act"><h2>把這件交還${esc(uname(t.user))}？</h2>` +
      `<p class="mute" style="margin:0">交還後你就不再代理這件公文，簽核進度不受影響。</p>${note('想說明什麼？可不填')}` +
      `${go('unproxy', '退回代理')}</section>`;
  }
  if (can.revise) {
    return `<section style="margin-top:1.25rem">` +
      sheet(
        {
          ...def,
          fields: def.fields.filter(f => f.type !== 'file' || (f.id === E.docField(def) && E.docsOf(def, data).length))
        },
        E.fix(db, def, E.derive(def, data), c.by),
        'act',
        at
      ) +
      `<div style="margin-top:1.25rem">${att}</div><div class="act">${note('想說明改了什麼？可不填')}<div id="nxbox">` +
      `${nextBox({ caseId: c.id, taskId: t.id, data: a.data })}</div><div class="row">` +
      `${btn('do', '送出', { t: 'revise' }, 'go')}</div></div></section>`;
  }
  const more = [
    can.back && ['back', '退回'],
    can.assign && peers.length && ['assign', '交給同事'],
    can.add && ['add', '先請人加簽'],
    can.counter && ['counter', '會簽其他單位']
  ].filter(Boolean);
  return `${form ? `<div class="box" style="margin-top:1.375rem">${form}</div>` : ''}<div style="margin-top:1.375rem">${att}</div>` +
    `<section class="act">${note('你的意見，可不填')}<div id="nxbox">${actBox(c, t)}` +
    `</div><div class="row">${btn('do', esc(yes(c, t, data)), { t: 'approve' }, 'go', 'id="yes"')}` +
    `${more.map(([k, n]) => btn('mode', n, { m: k })).join('')}<span class="push"></span>` +
    `${
      t.user !== ui.me
        ? btn('mode', '退回代理', { m: 'unproxy' }, 'link')
        : t.ent
        ? `<small>已委託${esc(uname(t.ent))}代理</small>${btn('do', '收回委託', { t: 'recall' }, 'link')}`
        : btn('mode', '委託代理', { m: 'entrust' }, 'link')
    }` +
    `</div></section>`;
}

/* 每個人自己的核簽常用語；開頭三句是示範，可以改掉 */
const myPhr = () => db.phr?.[ui.me] || ['同意', '如擬', '請補充說明後再送'];

/* 清單列出判斷要先看哪一件所需的資料；點選後公文使用整個內容區 */
const rowsOf = (l, sub, self) =>
  `<div class="lhd" aria-hidden="true"><span>主旨</span><span>編號與種類</span><span>申請人</span><span>目前在</span><span>` +
    `${self ? '等你' : '停留'}</span></div><ul class="list">` +
    l.map(c => {
      const t = (self && mineT(c)) || c.tasks.find(t => t.status === 'open'), x = sub(c);
      return `<li><button type="button" class="r" data-a="open" data-id="${c.id}"><span class="c1">${c.urgent ? URG + ' ' : ''}<b>` +
        `${esc(title(c))}</b>${x ? `<small>${x}</small>` : ''}</span><span>${esc(c.no || '尚未編號')}<small>` +
        `${esc(by(db.forms, c.form)?.name || '')}</small></span><span>${esc(uname(c.by))}<small>` +
        `${esc(unit(user(c.by)?.unit)?.name || '')}</small></span><span>` +
        `${t ? `${esc(t.name)}<small>${esc(self ? uname(t.user) : holding(c))}</small>` : CS[c.status]}</span><span>` +
        `${t ? ago(since(t)) : day(c.log.at(-1).at)}` +
        `${t && late(c, t) >= 0 ? '<small><b class="tag hot">逾期</b></small>' : ''}</span></button></li>`;
    }).join('') +
    `</ul>`;

/* 公文上方：回清單，或直接看清單裡的上一件、下一件 */
function view(l, c) {
  const i = l.findIndex(x => x.id === c.id);
  const go = (n, t) => btn('open', t, { id: l[i + n]?.id || '', rep: 1 }, '', i < 0 || !l[i + n] ? 'disabled' : '');
  return `${
      ui.prn
        ? ''
        : `<div class="row dbar noprint">${btn('close', '← 回清單')}<span class="push"></span>` +
            `${i < 0 ? '' : `<small>第 ${i + 1} 件，共 ${l.length} 件</small>${go(-1, '上一件')}${go(1, '下一件')}`}</div>`
    }` +
    `${paper(c)}`;
}
