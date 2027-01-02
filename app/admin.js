/* 管理頁面：發布、業管單位、郵件、窗口、還原、單位與人員、同意書、後台紀錄 */

const numWarn = () => {
  const u = E.usage(db);
  return u.near
    ? `<div class="state warn" role="status"><b>本月公文編號已用 ${u.n.toLocaleString('zh-TW')} 號。</b>` +
        `${
          u.over
            ? '數字流水號已用完，目前以英文字母接續，總長不變。'
            : `數字流水號共 ${u.cap.toLocaleString('zh-TW')} 號，用完後會自動改用英文字母接續（例如 A0001），總長不變。`
        }` +
        `</div>`
    : '';
};

const nextNo = () => {
  try { return E.number({ numbering: db.numbering, seq: { ...db.seq } }, {}); } catch (e) { return e.message; }
};

V.publish = () => {
  const f = curDoc();
  if (!f) {
    return `<h1>發布公文</h1><p>把一張表單和一套流程組合起來，發布後各單位就能使用。</p>` +
      `<section class="box" style="max-width:40rem"><h2>催辦提醒</h2>` +
      `<p>所有公文共用。個別關卡要不同時，在流程的「更多設定」調整。</p><div class="form"><div>` +
      `<label for="rd">超過幾天沒處理就提醒，空白為不提醒</label>` +
      `<input id="rd" data-rem="days" inputmode="decimal" value="${esc(db.remind.days)}"></div><div>` +
      `<label for="re">之後每隔幾天再提醒</label>` +
      `<input id="re" data-rem="every" inputmode="decimal" value="${esc(db.remind.every)}"></div></div></section>` +
      `<section class="box" style="max-width:40rem"><h2>公文編號</h2>` +
      `<p>全校共用。送出時取號，每月從 1 重新起算。退回後重送沿用原編號，撤案的編號不再使用。數字用完後，自動從第一碼起逐碼改用英文字母（不含 I、O），總長不變；用到八成時會提醒公文表單維護單位。公函的發文字號也用這個編號。</p>` +
      `<div class="form"><div><label for="nfmt">格式</label>` +
      `<input id="nfmt" data-numb="numbering" value="${esc(db.numbering)}">` +
      `<small>{roc} 民國年，{mm} 月份，{seq5} 五碼流水號。下一號：<b id="nprev">${esc(nextNo())}</b></small></div><div>` +
      `<label for="nsign">上行文的首長署名</label>` +
      `<input id="nsign" data-numb="sign" value="${esc(db.sign)}" placeholder="校 長　○ ○ ○"></div></div></section>` +
      `<div class="cards">${btn('newdoc', '<b>組合新公文</b><small>選表單、選流程、發布</small>')}` +
      db.forms.map(f => {
        const st = E.state(db, f);
        return btn(
          'doc',
          `<span><b>${esc(f.name)}</b><small>` +
            `${esc(by(db.formTpls, f.formTpl)?.name || '未選表單')}，${esc(by(db.flowTpls, f.flowTpl)?.name || '未選流程')}` +
            `</small></span><span class="tag${st === 'live' ? '' : ' hot'}">${DS[st]}</span>`,
          { id: f.id }
        );
      }).join('') +
      `</div>`;
  }
  const { def, errs } = E.compile(db, f);
  const ft = by(db.formTpls, f.formTpl);
  const wt = by(db.flowTpls, f.flowTpl);
  const st = E.state(db, f);
  const human = (wt?.flow || []).filter(s => s.type !== 'auto');
  const inputs = (ft?.fields || []).filter(E.isInput);
  const slots = ft && wt ? wt.slots : [];
  const open = slots.filter(s => !by(ft.fields, f.map?.[s.id]));
  const row = s =>
    `<div><label for="m-${s.id}">${esc(s.label)}</label><select id="m-${s.id}" data-map="${s.id}">` +
      opt(
        ft.fields.filter(x => x.type === s.type).map(x => [x.id, x.label]),
        f.map?.[s.id],
        ft.fields.some(x => x.type === s.type) ? '選擇表單欄位' : `表單沒有「${FT[s.type]}」欄位`
      ) +
      `</select></div>`;
  const pk = (id, p, l, items, v) =>
    `<div><label for="${id}">${l}</label><select id="${id}" data-doc="${p}">${opt(items, v, '請選擇')}</select></div>`;
  const set = inputs.filter(x => f.fill?.[x.id] || f.also?.[x.id]?.length);
  return `<div class="top"><div>${btn('undoc', '所有公文', {}, 'link')}<h1 id="dt">${esc(f.name)}</h1><small>${DS[st]}` +
    `${E.published(f) ? `，各單位使用第 ${E.published(f).id} 版` : ''}</small>` +
    `${f.off && f.offNote ? `<p class="mute" style="margin:0">${esc(f.offNote)}。進行中的公文照原版本走完。</p>` : ''}</div>` +
    `<div class="row">${E.published(f) ? btn('toggle', f.off ? '恢復使用' : '停用') : btn('deldoc', '刪除', {}, 'red')}` +
    `${btn('publish', st === 'live' ? '已是最新' : '發布', {}, 'go', st === 'live' || errs.length ? 'disabled' : '')}</div>` +
    `</div>\n<div class="doc"><div><section class="box"><h2>表單和流程</h2><div class="form">` +
    `${pk('df', 'formTpl', '表單', db.formTpls.filter(t => !t.group).map(t => [t.id, t.name]), f.formTpl)}` +
    `${pk('dw', 'flowTpl', '流程', db.flowTpls.map(t => [t.id, t.name]), f.flowTpl)}</div>` +
    `</section>\n${
      ft && wt
        ? `<section class="box"><h2>流程需要的資料</h2>` +
            `${
              open.length
                ? `<p>還有 ${open.length} 項要指定對應的表單欄位。</p><div class="form">${open.map(row).join('')}</div>`
                : `<p class="ok">${slots.length ? `${slots.length} 項都已對應到表單欄位。` : '這套流程不需要公文資料。'}</p>`
            }` +
            `${
              slots.length > open.length
                ? `<details id="mapd"${ui.mapd ? ' open' : ''}>` +
                    `<summary>查看已對應的 ${slots.length - open.length} 項</summary><div class="form">` +
                    `${slots.filter(s => !open.includes(s)).map(row).join('')}</div></details>`
                : ''
            }` +
            `${
              errs.filter(e => !e.includes('還沒有對應')).length
                ? `<div class="err"><ul>` +
                    `${errs.filter(e => !e.includes('還沒有對應')).map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`
                : ''
            }` +
            `</section>\n${coBox(f, wt)}\n<section class="box"><h2>誰填寫、誰能修改</h2><p>` +
            `${set.length ? '' : '全部由申請人填寫。'}</p>` +
            set.map(x =>
              `<p style="margin:0 0 6px"><b>${esc(x.label)}` +
                `</b>：${esc(f.fill?.[x.id] ? `「${by(human, f.fill[x.id])?.name || '已刪除的關卡'}」填寫` : '申請人填寫')}` +
                `${
                  f.also?.[x.id]?.length
                    ? `，「${esc(f.also[x.id].map(i => by(human, i)?.name || '已刪除的關卡').join('」「'))}」可修改`
                    : ''
                }` +
                `</p>`).join('') +
            `<label for="fx">調整欄位</label><select id="fx" data-ui="fx">` +
            `${opt(inputs.map(x => [x.id, x.label]), ui.fx, '選擇要調整的欄位')}</select>` +
            `${
              by(inputs, ui.fx)
                ? `<div class="cond"><label for="ff">由誰填寫</label><select id="ff" data-fill="${ui.fx}">` +
                    `${opt(human.map(s => [s.id, s.name]), f.fill?.[ui.fx], '申請人')}</select>` +
                    `<div class="l">簽核時哪些關卡可以修改</div><div class="checks">` +
                    human.filter(s => s.id !== f.fill?.[ui.fx])
                      .map(s =>
                        `<label>` +
                          `<input type="checkbox" id="al-${s.id}" data-also="${ui.fx}" value="${s.id}"${
                            (f.also?.[ui.fx] || []).includes(s.id) ? ' checked' : ''
                          }>` +
                          `${esc(s.name)}</label>`)
                      .join('') +
                    `</div></div>`
                : ''
            }` +
            `</section>`
        : ''
    }\n` +
    `<section class="box"><h2>各單位看到的名稱</h2><div class="form"><div><label for="dn">名稱</label>` +
    `<input id="dn" data-doc="name" value="${esc(f.name)}"></div><div><label for="dc">代碼</label>` +
    `<input id="dc" data-doc="code" value="${esc(f.code)}"></div><div><label for="dcat">分類</label>` +
    `<input id="dcat" data-doc="cat" list="cats" value="${esc(f.cat)}" placeholder="例如 人事、採購"><datalist id="cats">` +
    `${[...new Set(db.forms.map(x => x.cat).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>` +
    `</div><div class="wide"><label for="dd">一句話說明</label><input id="dd" data-doc="desc" value="${esc(f.desc)}"></div>` +
    `</div><details class="more"><summary>另訂編號格式</summary>` +
    `<input id="dnum" data-doc="numbering" aria-label="編號格式" value="${esc(f.numbering)}">` +
    `<small>空白就用全校共用的格式。要另訂時，可用 {code} {roc} {yyyy} {mm} {dd} {seq5}，5 是流水號的位數</small></details>` +
    `</section>\n${
      f.versions.length
        ? `<details class="more"><summary>發布紀錄</summary>` +
            [...f.versions]
              .reverse()
              .map((v, i) =>
                `<div class="row" style="min-height:3rem"><b>第 ${v.id} 版</b><small>` +
                  `${when(v.at)}，${db.cases.filter(c => c.form === f.id && c.v === v.id).length} 件公文</small>` +
                  `${i ? btn('revert', '改回這一版', { v: v.id }, 'link push') : ''}</div>`)
              .join('') +
            `</details>`
        : ''
    }` +
    `</div>\n<aside><h2>${esc(tester().name)}申請時</h2>` +
    `${
      def && !errs.length
        ? `<div id="plan">${route(f.id, prep(def, ui.fill['p' + f.id] ||= {}), def)}</div>` +
            `<small>依預設內容試算。要試不同條件，請到流程的「試用」。</small>`
        : '<p class="mute">設定完成後會顯示流程。</p>'
    }` +
    `</aside></div>`;
};

const depSay = p => {
  const d = E.iso(Date.now());
  return !p.user || !p.to || !p.from || !p.until
    ? '尚未設定完成'
    : p.user === p.to
    ? '不能代理自己'
    : p.from > p.until
    ? '日期前後顛倒'
    : d < p.from
    ? '尚未開始'
    : d > p.until
    ? '已結束'
    : '代理中';
};

/* 業管單位：每張表單各自指定，改了直接發布 */
const levelsOf = s => db.levels.map((n, i) => [i + 1, n]).filter(([k]) => (k >= 2 && k < db.levels.length) || k === Number(s.level));

V.biz = () => {
  const l = db.forms.filter(f => E.published(f) && !f.off);
  const need = l.filter(f => E.bizOf(db, f).length && f.cat !== E.GENERAL);
  const gen = l.filter(f => f.cat === E.GENERAL);
  const none = l.filter(f => !E.bizOf(db, f).length && f.cat !== E.GENERAL);
  const names = x => x.map(u => unit(u)?.name).filter(Boolean).join('、');
  const rows = f => E.bizOf(db, f)
    .map(s => {
      const u = f.biz?.units?.[s.id] || (s.from === 'field' ? '' : s.unit), st = E.state(db, f);
      return `<tr><td data-l="表單"><span><b>${esc(f.name)}</b><small style="display:block">${esc(f.cat || '其他')}</small></span></td><td data-l="關卡">` +
        `${esc(by(E.published(f).flow, s.id)?.name || s.name)}</td><td data-l="業管單位">` +
        `<select id="bz-${f.id}-${s.id}" data-bizf="${f.id}" data-stage="${s.id}" aria-label="${esc(f.name)}，${esc(s.name)}的業管單位"${
          st === 'live' ? '' : ' disabled'
        }>` +
        `${opt(units(), u, s.from === 'field' ? '由申請人選擇' : null)}</select>` +
        `${st === 'live' ? '' : '<small>有其他尚未發布的修改，請先由公文表單維護單位發布</small>'}</td><td data-l="核到哪一級">` +
        `${
          E.bizLevel(s)
            ? `<select id="bl-${f.id}-${s.id}" data-bizf="${f.id}" data-stage="${s.id}" data-lv aria-label="${esc(f.name)}，${esc(s.name)}核到哪一級"${
                st === 'live' ? '' : ' disabled'
              }>${opt(levelsOf(s), f.biz?.levels?.[s.id] || s.level)}</select>`
            : '<small>依條件決定，在「設計流程」設定</small>'
        }</td></tr>`;
    })
    .join('');
  const table = x =>
    `<div class="scroll"><table class="stack"><thead><tr><th>表單</th><th>關卡</th><th>業管單位</th><th>核到哪一級</th></tr></thead><tbody>` +
      `${x.map(rows).join('')}</tbody></table></div>`;
  return `<h1>業管單位</h1><p>指定各表單由哪個單位負責審核、核到哪一級。修改後立即生效，只影響之後送出的公文；進行中的公文照原設定走完。</p>\n` +
    `<h2>表單</h2><p>換單位時，關卡名稱會一起改。表單說明和「由誰核決」選項裡的文字不會自動改，需要到「設計表單」調整。</p>` +
    `${table(need)}\n${
      none.length
        ? `<p class="mute" style="margin-top:0.875rem">流程沒有業管關卡：${esc(none.map(f => f.name).join('、'))}。需要時，請到「設計流程」加入。</p>`
        : ''
    }\n` +
    `<h2 style="margin-top:2.25rem">通用公文</h2><p>通用公文不是依單位規章設計的表單，預設不顯示業管功能。</p>` +
    gen.map(f => {
      const h = E.bizHidden(db, f);
      return `<div class="row" style="min-height:3rem"><b>${esc(f.name)}</b>` +
        `${
          E.canHide(db, f)
            ? `<span class="tag">${h ? '已隱藏' : '顯示中'}</span>` +
                `${btn('bizoff', h ? '顯示業管功能' : '隱藏業管功能', { id: f.id, v: h ? '' : 1 }, 'link')}`
            : '<small>流程沒有業管關卡</small>'
        }` +
        `</div>`;
    }).join('') +
    `${
      gen.some(f => E.canHide(db, f) && !E.bizHidden(db, f))
        ? table(gen.filter(f => E.canHide(db, f) && !E.bizHidden(db, f)))
        : ''
    }\n${
      db.audit?.some(x => x.kind === 'biz')
        ? `<details class="more"><summary>異動紀錄</summary>` +
            db.audit
              .filter(x => x.kind === 'biz')
              .reverse()
              .slice(0, 50)
              .map(x =>
                `<p style="margin:0 0 6px"><b>${esc(by(db.forms, x.form)?.name || '已刪除')}</b>，${esc(x.text)}` +
                  `<small style="display:block">${esc(uname(x.user))}，${when(x.at)}</small></p>`)
              .join('') +
            `</details>`
        : ''
    }`;
};

function askBiz(id, c) {
  const f = by(db.forms, id);
  const s = 'stage' in c && by(E.bizOf(db, f), c.stage);
  const was = s && (f.biz?.units?.[s.id] || (s.from === 'field' ? '' : s.unit));
  const n = u => unit(u)?.name || '由申請人選擇';
  if ('level' in c) {
    const lv = k => db.levels[k - 1] || '不限';
    return openDlg(`<h2 id="dlgh">要調整核到哪一級嗎？</h2><p>「${esc(f.name)}」的${esc(s.name)}，由${esc(lv(f.biz?.levels?.[s.id] || s.level))}` +
      `改為核到${esc(lv(c.level))}。之後送出的公文適用。</p><div class="row">` +
      `${btn('bizok', '確定', { id, stage: c.stage, level: c.level }, 'go')}${btn('nodlg', '取消', {}, 'link')}</div>`);
  }
  openDlg(`<h2 id="dlgh">${s ? '要更換業管單位嗎？' : c.off ? '要隱藏業管功能嗎？' : '要顯示業管功能嗎？'}</h2>` +
    `<p>「${esc(f.name)}」${
      s
        ? `的業管單位，由${esc(n(was))}改為${esc(n(c.unit))}`
        : c.off
        ? '的申請人將看不到業管單位欄位，流程也不經過業管單位'
        : '的申請人可以選擇需要審核的業管單位'
    }。之後送出的公文適用。</p>` +
    `<div class="row">` +
    `${btn('bizok', '確定', { id, ...(s ? { stage: c.stage, unit: c.unit } : { off: c.off ? 1 : '' }) }, 'go')}` +
    `${btn('nodlg', '取消', {}, 'link')}</div>`);
}

/* 郵件通知：原型不寄信，先讓大家確認標題和內文。內容全是示範，不取用實際公文 */
V.mail = () => {
  const o = ui.ml ||= { ev: 'back', urgent: true, secret: true, says: false };
  const m = {
    event: o.ev,
    no: 'CGUOD1160100005',
    form: '簽呈',
    title: '擬請同意辦理研討會',
    secret: o.secret,
    urgent: o.urgent,
    back: { name: '文書組組長', text: '請補充經費來源。' },
    says: o.says || o.ev === 'staff' ? [{ name: '主任秘書', text: '經費請先與主計室確認後再執行。' }] : []
  };
  const x = Mail.build(m);
  const c = (k, n, off) =>
    `<label class="ck"><input type="checkbox" id="ml-${k}" data-ml="${k}"${o[k] || off ? ' checked' : ''}` +
      `${off ? ' disabled' : ''}>${n}</label>`;
  return `<h1>郵件通知</h1><p>原型沒有伺服器，不會寄信。這裡用示範內容預覽，先確認標題和內文；正式系統再接上寄信功能。</p>\n` +
    `<h2>什麼時候寄</h2><div class="scroll" style="margin-bottom:1.75rem"><table><thead><tr><th>時機</th><th>收件人</th>` +
    `<th>標題用語</th></tr></thead><tbody>` +
    `${Object.values(Mail.EVENTS).map(([s, w, t]) => `<tr><td>${w}</td><td>${t}</td><td>${s}</td></tr>`).join('')}</tbody>` +
    `</table></div>\n<h2>預覽</h2><div class="seg" role="group" aria-label="通知種類">` +
    Object.entries({ turn: '輪到你', back: '退回', staff: '幕僚意見', late: '催辦', done: '已核決' })
      .map(([k, n]) => btn('mlev', n, { v: k }, '', `aria-pressed="${o.ev === k}"`))
      .join('') +
    `</div><div class="checks" style="margin:0.5rem 0 1rem">${c('urgent', '急件')}${c('secret', '機密公文')}` +
    `${c('says', '有幕僚意見', o.ev === 'staff')}</div>\n<section class="mail" aria-label="郵件預覽"><p>${esc(x.subject)}</p>` +
    `${Mail.html(m)}</section>\n` +
    `<p class="mute" style="margin-top:1rem">標題最多放兩個標籤，優先順序是退回、急件、幕僚意見。機密公文的郵件不放主旨、人名和意見。</p>`;
};

const roleNames = k => (db.roles?.[k] || []).map(u => unit(u)?.name).filter(Boolean).join('、') || '維護單位';

/* 收件窗口：公文送到單位時由誰收 */
V.windows = () => {
  const q = ui.q.trim().toLowerCase();
  return `<h1>收件窗口</h1>` +
    `<p>公文送到單位時，先由收件窗口收件，再交給承辦人。修改只影響之後送到的公文；已經在原窗口手上的，仍由原窗口處理。</p>` +
    `<input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找單位" aria-label="搜尋單位" style="max-width:26.25rem;margin-bottom:1.5rem">\n` +
    `<div class="scroll"><table><thead><tr><th>單位</th><th>收件窗口</th><th>狀態</th></tr></thead><tbody>` +
    db.units
      .filter(u => !q || u.name.toLowerCase().includes(q))
      .map(u => {
        const l = db.users.filter(x => x.unit === u.id);
        const w = l.find(x => x.window);
        const m = l.find(x => x.manager);
        return `<tr><td><b>${esc(u.name)}</b><small style="display:block">${esc(unit(u.parent)?.name || '')}</small></td><td>` +
          `<select id="wn-${u.id}" data-win="${u.id}" aria-label="${esc(u.name)}的收件窗口"${l.length ? '' : ' disabled'}>` +
          `${opt(l.map(x => [x.id, x.name]), w?.id, m ? `未指定，由${m.name}收件` : '未指定')}</select></td><td>` +
          `${w || m ? '' : `<b class="ret">無人收件</b>`}</td></tr>`;
      })
      .join('') +
    `</tbody></table></div>`;
};

/* 公文還原：只列已核決的公文。機密公文不顯示主旨，維護人員用編號核對 */
const hideT = c => {
  const f = E.defOf(db, c).fields.find(E.isSecret);
  return f && c.data[f.id] === '機密' ? '（機密公文，不顯示主旨）' : title(c);
};

V.restore = () => {
  const run = ui.rs === 'run';
  const q = ui.q.trim().toLowerCase();
  const at = c => run ? c.log.at(-1).at : c.log.findLast(l => l.type === 'done')?.at || 0;
  const is = (c, r) => r ? ['running', 'returned'].includes(c.status) : c.status === 'done';
  const l = db.cases.filter(c =>
    is(c, run) && (!q || [c.no, by(db.forms, c.form)?.name, uname(c.by), hideT(c)].join(' ').toLowerCase().includes(q))).sort(
    (a, b) => at(b) - at(a)
  );
  return `<h1>公文還原</h1>` +
    `<p>特殊狀況時，把公文還原到前面任一關，從那一關重新處理。適用已核決的公文，以及下一位已經開啟、當事人無法自行撤回的公文。原本的簽核紀錄會保留，每次還原都記在「後台紀錄」。</p>\n` +
    `<div class="seg" style="margin-bottom:0.875rem">` +
    [['', '已核決'], ['run', '簽核中']].map(([k, n]) => btn(
      'rs',
      `${n} ${db.cases.filter(c => is(c, k === 'run')).length}`,
      { v: k },
      '',
      `aria-pressed="${(ui.rs || '') === k}"`
    )).join('') +
    `</div>` +
    `<input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找公文編號、種類或申請人" aria-label="搜尋公文" style="max-width:26.25rem;margin-bottom:1rem">` +
    `<p class="mute" role="status">找到 ${l.length} 件${l.length > 50 ? '，只列最近 50 件' : ''}` +
    `</p>\n${
      l.length
        ? `<div class="scroll"><table><thead><tr><th>公文</th><th>申請人</th><th>${run ? '目前在' : '核決時間'}</th><th>` +
            `</th></tr></thead><tbody>` +
            l.slice(0, 50)
              .map(c =>
                `<tr><td><b>${esc(c.no || '尚未編號')}</b><small style="display:block">` +
                  `${esc(by(db.forms, c.form)?.name || '')}，${esc(hideT(c))}</small></td><td>${esc(uname(c.by))}</td>` +
                  `<td${run ? '' : ' style="white-space:nowrap"'}>${run ? esc(holding(c)) : when(at(c))}</td><td>` +
                  `${
                    E.restorePoints(db, c).length
                      ? btn('rsask', '還原', { id: c.id })
                      : `<small>` +
                          `${
                            c.undo && E.canPull(c, c.undo.user)
                              ? `下一位還沒開啟，${esc(uname(c.undo.user))}可自行撤回`
                              : '沒有更早的關卡'
                          }` +
                          `</small>`
                  }` +
                  `</td></tr>`)
              .join('') +
            `</tbody></table></div>`
        : '<p>沒有符合的公文。</p>'
    }`;
};

const AUDIT = { restore: '公文還原', biz: '業管單位', window: '收件窗口', role: '維護單位' };

V.audit = () => {
  const l = [...(db.audit || [])].reverse();
  return `<h1>後台紀錄</h1><p>公文還原，以及業管單位、收件窗口、維護單位的異動。只能查閱，不能修改或刪除。</p>` +
    `${
      l.length
        ? `<div class="scroll"><table><thead><tr><th>時間</th><th>人員</th><th>類型</th><th>內容</th></tr></thead><tbody>` +
            l.slice(0, 200)
              .map(x =>
                `<tr><td style="white-space:nowrap">${when(x.at)}</td><td>${esc(uname(x.user))}</td>` +
                  `<td style="white-space:nowrap">${AUDIT[x.kind] || ''}</td><td>` +
                  `${x.no || x.form ? `<b>${esc([x.no, by(db.forms, x.form)?.name].filter(Boolean).join(' '))}</b><br>` : ''}` +
                  `${esc(x.text)}${x.reason ? `<br>原因：${esc(x.reason)}` : ''}` +
                  `${x.approvedAt ? `<small style="display:block">原核決時間 ${when(x.approvedAt)}</small>` : ''}</td></tr>`)
              .join('') +
            `</tbody></table></div>`
        : '<p>目前沒有紀錄。</p>'
    }`;
};

V.org = () => {
  const q = ui.q.trim().toLowerCase();
  const a = (u, p) => `id="${p}-${u.id}" data-org="users" data-id="${u.id}" data-p="${p}"`;
  return `<h1>單位與人員</h1>` +
    `<p>簽核人依單位、職級和主管身分自動找出，組織異動時改這裡，流程不必重做。收件窗口由${esc(roleNames('win'))}在「收件窗口」設定。</p>\n` +
    `<section class="box" style="max-width:40rem"><h2>維護單位</h2><p>單位和所屬下級單位的人員都有權限。</p>` +
    `<div style="display:grid;gap:14px">` +
    Object.entries({
      sys: '單位與人員、公文還原、後台紀錄、業管單位',
      form: '設計表單與流程、發布公文、業管單位',
      win: '各單位的收件窗口',
      doc: '電子收文、分文與電子發文'
    })
      .map(([k, x]) =>
        `<div><div class="l">${E.ROLES[k]}<small style="display:block">${x}</small></div>` +
          `${pick('role-' + k, units(), db.roles[k] || [], { t: 'role', role: k }, '輸入單位名稱')}</div>`)
      .join('') +
    `</div></section>` +
    `<input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找人員或單位" aria-label="搜尋" style="max-width:26.25rem;margin-bottom:1.5rem">\n` +
    `<div class="row"><h2>人員</h2>${btn('useradd', '新增人員', {}, 'push')}</div><div class="scroll"><table><tr><th>職稱</th>` +
    `<th>單位</th><th>職級</th><th>主管</th><th>收件窗口</th></tr>` +
    db.users
      .filter(u => !q || (u.name + (unit(u.unit)?.name || '')).toLowerCase().includes(q))
      .map(u =>
        `<tr><td><input ${a(u, 'name')} aria-label="職稱" value="${esc(u.name)}"></td><td>` +
          `<select ${a(u, 'unit')} aria-label="單位">${opt(units(), u.unit, '未指定')}</select></td><td>` +
          `<select ${a(u, 'level')} aria-label="職級">${opt(db.levels.map((n, i) => [i + 1, n]), u.level)}</select></td>` +
          `<td><input type="checkbox" ${a(u, 'manager')} aria-label="主管"${u.manager ? ' checked' : ''}></td><td>` +
            `${u.window ? '是' : ''}</td>` +
          `</tr>`)
      .join('') +
    `</table></div>\n<div class="row" style="margin-top:2.25rem"><h2>代理人</h2>${btn('depadd', '新增代理', {}, 'push')}` +
    `</div><p>期間內，代理人會收到被代理人的公文並可代簽，本人仍可自己處理。代理人不能代簽自己送出的公文。</p>` +
    `<div class="scroll"><table><tr><th>被代理人</th><th>代理人</th><th>從</th><th>到</th><th>狀態</th><th></th></tr>` +
    db.deps.map(p => {
      const at = k => `id="${k}-${p.id}" data-org="deps" data-id="${p.id}" data-p="${k}"`;
      const us = db.users.map(u => [u.id, u.name]);
      return `<tr><td><select ${at('user')} aria-label="被代理人">${opt(us, p.user, '選擇')}</select></td><td>` +
        `<select ${at('to')} aria-label="代理人">${opt(us, p.to, '選擇')}</select></td><td>` +
        `<input type="date" ${at('from')} aria-label="開始日" value="${esc(p.from)}"></td><td>` +
        `<input type="date" ${at('until')} aria-label="結束日" value="${esc(p.until)}"></td>` +
        `<td id="ds-${p.id}" style="white-space:nowrap">${depSay(p)}</td><td>${btn('depdel', '移除', { id: p.id }, 'link')}` +
        `</td></tr>`;
    }).join('') +
    `</table></div>\n<div class="row" style="margin-top:2.25rem"><h2>單位</h2>${btn('unitadd', '新增單位', {}, 'push')}</div>` +
    `<div class="scroll"><table><tr><th>名稱</th><th>上級單位</th></tr>` +
    db.units
      .filter(u => !q || u.name.toLowerCase().includes(q))
      .map(u =>
        `<tr><td>` +
          `<input id="n-${u.id}" aria-label="單位名稱" data-org="units" data-id="${u.id}" data-p="name" value="${esc(u.name)}">` +
          `</td><td><select id="p-${u.id}" aria-label="上級單位" data-org="units" data-id="${u.id}" data-p="parent">` +
          `${opt(units().filter(x => x[0] !== u.id), u.parent, '無')}</select></td></tr>`)
      .join('') +
    `</table></div>`;
};

/* 個資同意書的簽署紀錄 */
const fullT = t => new Date(t).toLocaleString('zh-TW', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
});

V.consent = () => {
  const q = ui.q.trim().toLowerCase();
  const now = Consent.current.ver;
  const all = db.users.map(u => ({ u, r: E.consentOf(db, u.id), ok: !!E.consentOf(db, u.id, now) }));
  const k = ui.cst || '';
  const l = all.filter(x =>
    (!k || (k === 'yes') === x.ok) && (!q || (x.u.name + (unit(x.u.unit)?.name || '')).toLowerCase().includes(q)));
  return `<h1>個資同意書</h1>` +
    `<p>每個帳號第一次登入時簽署「${esc(Consent.current.title)}」，換裝置不必重簽，改版時才重新簽署。目前是 ${esc(now)} 版。只能查閱，不能修改或刪除。</p>\n` +
    `<div class="seg" style="margin-bottom:0.875rem">` +
    [
      ['', '全部', all.length],
      ['yes', '已簽署', all.filter(x => x.ok).length],
      ['no', '尚未簽署', all.filter(x => !x.ok).length]
    ].map(([v, n, c]) => btn('cst', `${n} ${c}`, { v }, '', `aria-pressed="${k === v}"`)).join('') +
    `</div>` +
    `<input id="q" type="search" data-ui="q" value="${esc(ui.q)}" placeholder="找人員或單位" aria-label="搜尋人員或單位" style="max-width:26.25rem;margin-bottom:1rem">\n${
      l.length
        ? `<div class="scroll"><table><thead><tr><th>人員</th><th>簽署時間</th><th>版本</th><th></th></tr></thead><tbody>` +
            l.map(({ u, r, ok }) =>
              `<tr><td><b>${esc(u.name)}</b><small style="display:block">${esc(unit(u.unit)?.name || '未指定單位')}</small>` +
                `</td><td>${r ? fullT(r.at) : '尚未簽署'}</td><td>` +
                `${r ? esc(r.ver) + (ok ? '' : '<small style="display:block">改版後尚未重簽</small>') : ''}</td><td>` +
                `${r ? btn('cview', '查閱', { u: u.id }, '', `aria-label="查閱${esc(u.name)}的同意書"`) : ''}</td></tr>`).join('') +
            `</tbody></table></div>`
        : '<p>沒有符合的人員。</p>'
    }`;
};
