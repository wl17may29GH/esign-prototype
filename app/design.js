/* 設計表單與設計流程 */

/* ---- 設計：在畫布上點選，在右側修改 ---- */
const isFlow = () => page() === 'flows';

const ed = () => isFlow() ? by(db.flowTpls, ui.flow) : page() === 'forms' ? by(db.formTpls, ui.form) : null;

const dOf = t =>
  t.slots ? { fields: t.slots, flow: t.flow } : { fields: t.fields, flow: [], ...(t.scenes ? { scenes: t.scenes } : {}) };

const list = t => t.slots ? t.flow : t.fields;
const curDoc = () => by(db.forms, ui.doc);

const curDef = id =>
  page() === 'new'
    ? E.published(by(db.forms, id))
    : page() === 'publish'
    ? E.compile(db, by(db.forms, id)).def
    : dOf(ed());

const usedBy = t => db.forms.filter(f => f[t.slots ? 'flowTpl' : 'formTpl'] === t.id);
const P = (o, p, label, inner) => `<div><label for="${o.id}-${p}">${label}</label>${inner}</div>`;
const inp = (o, p, l, x = '') => P(o, p, l, `<input id="${o.id}-${p}" data-p="${p}" value="${esc(o[p])}" ${x}>`);

const area = (o, p, l, lines) => P(o, p, l, `<textarea id="${o.id}-${p}" data-p="${p}" ${lines ? 'data-lines' : ''}>${esc(lines ? (o[p] || []).join('\n') : o[p])}` +
  `</textarea>`);

const sel = (o, p, l, list, none, v = o[p]) => P(o, p, l, `<select id="${o.id}-${p}" data-p="${p}">${opt(list, v, none)}</select>`);

const ck = (o, p, l, on = !!o[p]) =>
  `<label class="ck"><input type="checkbox" id="${o.id}-${p}" data-p="${p}"${on ? ' checked' : ''}>${l}</label>`;

const cond = (c, l, key, i) => {
  const f = by(l, c?.field);
  const p = `data-c="${key}" data-i="${i ?? ''}"`;
  const id = `${ui.sel}-${key}-${i ?? ''}`;
  const vals = ['unit', 'units'].includes(f?.type)
    ? units()
    : ['select', 'checks'].includes(f?.type)
    ? (f.options || []).map(o => [o, o])
    : null;
  return `<select id="${id}f" aria-label="條件項目" ${p} data-p="field">` +
    opt(
      l.filter(f => E.isInput(f) && f.type !== 'table').map(f => [f.id, f.label]),
      c?.field,
      key === 'rules' ? '選擇項目' : i === 'and' ? '沒有其他條件' : '一律'
    ) +
    `</select>` +
    `${
      c?.field
        ? `<select id="${id}o" aria-label="比較方式" ${p} data-p="op">${opt(Object.entries(E.OPS), c.op)}</select>` +
            `${
              ['filled', 'empty'].includes(c.op)
                ? ''
                : vals
                ? `<select id="${id}v" aria-label="條件值" ${p} data-p="value">${opt(vals, c.value, '選擇值')}</select>`
                : `<input id="${id}v" aria-label="條件值" ${p} data-p="value" value="${esc(c.value)}">`
            }`
        : ''
    }`;
};

function deriveBody(f, before) {
  const src = before.filter(x => x.type === 'select');
  const s = by(src, f.derive?.field);
  const v = o => f.derive.map?.[o];
  return `<div class="wide"><label for="${f.id}-df" class="l">依其他欄位自動帶入</label>` +
    `<select id="${f.id}-df" data-df>${opt(src.map(x => [x.id, x.label]), f.derive?.field, '不自動帶入')}</select>` +
    `${
      s
        ? (s.options || []).map((o, i) =>
            `<div class="cond"><span>${esc(o)}</span>` +
              `${
                f.type === 'text'
                  ? `<input id="${f.id}-dm${i}" aria-label="${esc(o)} 帶入" data-dm="${esc(o)}" value="${esc(v(o))}">`
                  : `<select id="${f.id}-dm${i}" aria-label="${esc(o)} 帶入" data-dm="${esc(o)}">` +
                      `${opt(f.type === 'unit' ? units() : (f.options || []).map(x => [x, x]), v(o), '由填單人選擇')}</select>`
              }` +
              `</div>`).join('') + ck(f, 'soft', '申請人可以修改帶入的內容')
        : ''
    }` +
    `</div>`;
}

const move = (o, L) => {
  const i = L.indexOf(o);
  return `<div class="row">${btn('mv', '往前', { d: -1 }, '', i ? '' : 'disabled')}` +
    `${btn('mv', '往後', { d: 1 }, '', i < L.length - 1 ? '' : 'disabled')}${btn('dup', '複製')}` +
    `${btn('del', '刪除', {}, 'red')}</div>`;
};

function fieldPanel(f, d) {
  const i = d.fields.indexOf(f);
  const inn = E.isInput(f);
  const types = Object.entries(FT).filter(([k]) => !['sys', 'colog'].includes(k) || k === f.type);
  return `<div class="row"><h2>修改欄位</h2>${btn('unsel', '完成', {}, 'push')}</div>${inp(f, 'label', '名稱')}` +
    `${sel(f, 'type', '填寫方式', types)}` +
    `${
      ed().scenes?.field === f.id
        ? '<p class="mute" style="margin:0">這個欄位用來切換情境，選項請到「情境」分頁調整。</p>'
        : ['select', 'checks'].includes(f.type)
        ? area(f, 'options', '選項，每行一個', 1)
        : ''
    }` +
    `${f.type === 'table' ? area(f, 'columns', '明細有哪些欄，每行一個', 1) : ''}` +
    `${f.type === 'note' ? area(f, 'text', '說明內容') : ''}\n${
      inn
        ? inp(f, 'hint', '填寫提示') +
            `<div>${ck(f, 'required', '一定要填')}${ck(f, 'wide', '佔滿整列')}${ck(f, 'more', '少用，收在「更多選項」')}</div>`
        : ''
    }\n${['select', 'unit', 'text'].includes(f.type) ? deriveBody(f, d.fields.slice(0, i)) : ''}` +
    `<div><div class="l">什麼時候顯示</div><div class="cond">${cond(f.showIf, d.fields.slice(0, i), 'showIf')}` +
    `${f.showIf?.field ? `<div class="l">而且（可不設）</div>${cond(f.showIf.and, d.fields.slice(0, i), 'showIf', 'and')}` : ''}` +
    `</div></div>${move(f, d.fields)}`;
}

const asks = s => s.type === 'counter' || !!E.opens(s), coOf = E.coTo;

const coOpts = () => [
  ['match', '和送出會簽的主管同級'],
  ...db.levels.map((n, i) => [String(i + 1), n]).slice(1),
  ['unit', '該單位主管'],
  ['', '不管制，承辦回覆即可']
];

const OFF = [['ask', '提醒，由簽核人選擇'], ['send', '一律改送該單位主管'], ['allow', '只看層級，直接核決']];
const coName = v => coOpts().find(o => o[0] === String(v))?.[1] || '';

/* 每種公文可以個別改動會簽層級，也可以再對特定單位另外設定 */
const coBox = (f, wt) => {
  const flowAsk = asks;
  const pickable = s => ['chain', 'unit'].includes(s.type) && !s.coField;
  const l = wt.flow.filter(s => asks(s) || pickable(s));
  if (!l.length) return '';
  return `<section class="box"><h2>會簽</h2><p>只影響這種公文，不會改到共用的流程。</p>` +
    l.map(s => {
      const o = f.co?.[s.id] || {};
      const us = Object.entries(o.units || {});
      const yesno = pickable(s)
        ? `<label for="cp-${s.id}">「${esc(s.name)}」的主管可以會簽其他單位嗎</label>` +
            `<select id="cp-${s.id}" data-coopen="${s.id}">` +
            opt(
              [['flow', `依流程設定：${flowAsk(s) ? '可以' : '不可以'}`], ['1', '可以'], ['0', '不可以']],
              o.open == null ? 'flow' : o.open ? '1' : '0'
            ) +
            `</select>`
        : '';
      if (!(o.open ?? flowAsk(s))) return `<div style="margin-bottom:1.125rem">${yesno}</div>`;
      return `<div style="margin-bottom:1.125rem">${yesno}` +
        `<label for="co-${s.id}">「${esc(s.name)}」送出的會簽，對方簽到哪一級</label>` +
        `<select id="co-${s.id}" data-co="${s.id}">` +
        `<option value="flow">依流程設定：${esc(coName(o.open && s.coTo == null ? 'match' : coOf(s)))}</option>` +
        `${opt(coOpts(), o.to ?? 'flow')}</select>` +
        us.map(([u, v]) =>
          `<div class="row" style="margin-top:8px"><span style="flex:1 1 6.25rem">${esc(unit(u)?.name || '已移除的單位')}` +
            `</span>` +
            `<select id="cu-${s.id}-${u}" aria-label="${esc(unit(u)?.name)}簽到哪一級" data-co="${s.id}" data-cu="${u}" style="flex:2 1 10.625rem;width:auto">` +
            `${opt(coOpts(), v)}</select>${btn('codel', '移除', { s: s.id, u }, 'link')}</div>`).join('') +
        `<div style="margin-top:8px">` +
        pick(
          'ca-' + s.id,
          units().filter(u => !(u[0] in (o.units || {}))),
          [],
          { t: 'co', s: s.id, one: 1 },
          '個別單位要不同？輸入單位名稱'
        ) +
        `</div></div>`;
    }).join('') +
    `</section>`;
};

const upTo = n => Number(n) === 0 && n !== '' && n != null ? '不管制層級，承辦同意即可' : `簽到${lvName(n)}為止`;

const lvName = n => db.levels[n - 1] || '';
const slotName = (t, id) => by(t.slots, id)?.label || '（尚未指定）';

const condSay = (c, t) =>
  c?.field
    ? `「${slotName(t, c.field)}」${E.OPS[c.op]}` +
        `${['filled', 'empty'].includes(c.op) ? '' : `「${unit(c.value)?.name || c.value || '…'}」`}`
    : '';

function say(s, t) {
  const from = s.from === 'field'
    ? `「${slotName(t, s.field)}」`
    : s.type === 'counter'
    ? unames(s.units) || '（尚未指定單位）'
    : unit(s.unit)?.name || '（尚未指定單位）';
  const up = `${upTo(s.level)}` +
    (s.rules || []).filter(r => r.field).map(r =>
      `；${condSay(r, t)}時${Number(r.level) === 0 ? '不管制' : `到${lvName(r.level)}`}`).join('');
  const m = s.type === 'chain'
    ? `申請人的主管逐級簽核，${up}`
    : s.type === 'unit'
    ? `交給${from}的窗口，可自行處理或交給同事，再由主管逐級簽核，${up}`
    : s.type === 'counter'
    ? `送${from}${s.mode === 'serial' ? '依序' : '同時'}會簽${s.recheck !== false ? '，完成後回到發動會簽的主管確認' : ''}`
    : s.type === 'person'
    ? s.from === 'field' ? `依${from}決定由誰簽核` : `由${user(s.user)?.name || '（尚未指定人員）'}簽核`
    : AU[s.action];
  return `${s.when?.field ? `${condSay(s.when, t)}時，` : ''}${m}` +
    `${s.coField ? `。會簽單位由經辦建議，${s.coAt ? lvName(s.coAt) : '核決主管'}決定送出` : ''}` +
    `${asks(s) ? `。會簽單位簽到：${coName(coOf(s))}` : ''}${s.skipOwn ? '。提案單位就是這個單位時略過' : ''}` +
    `${
      s.offUnit === 'send'
        ? '。非該單位主管一律改送'
        : s.offUnit === 'allow'
        ? '。核決只看層級'
        : ''
    }`;
}

/* 依公文內容決定簽核人：每個選項對應單位主管（換人不必改）或特定人員 */
function hostPick(s, t) {
  const how = sel(s, 'from', '簽核人怎麼決定', [['fixed', '固定人員'], ['field', '依公文內容']], null, s.from || 'fixed');
  if (s.from !== 'field') return how + sel(s, 'user', '由誰簽核', db.users.map(u => [u.id, u.name]), '選擇人員');
  const f = by(t.slots, s.field);
  const boss = id => db.users.find(u => u.unit === id && u.manager);
  const l = [
    ...db.units.filter(u => boss(u.id)).map(u => ['unit:' + u.id, `${u.name}主管（現任：${boss(u.id).name}）`]),
    ...db.users.map(u => ['user:' + u.id, `${u.name}（個人）`])
  ];
  return how +
    sel(s, 'field', '依哪一項資料', t.slots.filter(x => ['select', 'users'].includes(x.type)).map(x => [x.id, x.label]), '選擇') +
    (f?.type === 'users'
      ? '<small>由申請人在這一項選一位簽核人。</small>'
      : f
      ? `<div><div class="l">每個選項由誰簽核</div><small>選單位主管時，換人後會自動改送新主管。</small>` +
          (f.options || []).map((o, i) =>
            `<div class="cond"><span>${esc(o)}</span>` +
              `<select id="${s.id}-ho${i}" aria-label="${esc(o)}由誰簽核" data-ho="${esc(o)}">` +
              `${opt(l, s.hosts?.[o], '選擇簽核人')}</select></div>`).join('') +
          `</div>`
      : '');
}

function stagePanel(s, t) {
  const lv = db.levels.map((n, i) => [i + 1, n]).slice(1);
  const lv0 = s.type === 'unit' ? [...lv, [0, '不管制（完全不檢查層級）']] : lv;
  const bt = (...k) => t.slots.filter(f => k.includes(f.type)).map(f => [f.id, f.label]);
  const human = s.type !== 'auto';
  const us = () =>
    `<div><div class="l">哪些單位</div>${pick(s.id + '-units', units(), s.units, { t: 'stage' }, '輸入單位名稱')}</div>`;
  const src = () =>
    sel(s, 'from', '單位怎麼決定', [['fixed', '固定單位'], ['field', '依公文內容']]) +
      (s.from === 'field'
        ? sel(s, 'field', '依哪一項資料', bt(s.type === 'counter' ? 'units' : 'unit'), '選擇')
        : s.type === 'counter'
        ? us()
        : sel(s, 'unit', '單位', units(), '選擇單位'));
  return `<div class="row"><h2>修改關卡</h2>${btn('unsel', '完成', {}, 'push')}</div>${inp(s, 'name', '名稱')}` +
    `${sel(s, 'type', '做什麼', Object.entries(ST))}\n${
      s.type === 'auto'
        ? sel(s, 'action', '自動處理', Object.entries(AU)) +
            (s.action === 'grant' ? sel(s, 'userField', '分送給哪些人', bt('users'), '不指定') + us() : '')
        : ''
    }` +
    `${s.type === 'person' ? hostPick(s, t) : ''}` +
    `${['counter', 'unit'].includes(s.type) ? src() : ''}\n${
      ['chain', 'unit'].includes(s.type)
        ? `${sel(s, 'level', '通常簽到哪一級', lv0)}<div><div class="l">例外情況，第一條符合的生效</div>` +
            (s.rules || []).map((r, i) =>
              `<div class="cond">${cond(r, t.slots, 'rules', i)}` +
                `<select id="${s.id}-rl${i}" aria-label="簽到" data-c="rules" data-i="${i}" data-p="level">` +
                `${opt(lv0.map(([k, n]) => [k, k ? '簽到' + n : '不管制']), r.level)}</select>` +
                `${btn('ruledel', '移除', { i }, 'link')}</div>`).join('') +
            `${btn('ruleadd', '新增例外', {}, 'link')}</div>`
        : ''
    }\n` +
    `<div><div class="l">什麼時候需要這一關</div><div class="cond">${cond(s.when, t.slots, 'when')}</div>` +
    `</div>\n${asks(s) ? sel(s, 'coTo', '會簽單位簽到哪一級（各種公文可另外調整）', coOpts(), null, coOf(s)) : ''}\n${
      human
        ? `<details${ui.adv ? ' open' : ''} id="adv"><summary>更多設定</summary><div style="display:grid;gap:14px">` +
            `${
              s.type === 'counter'
                ? sel(s, 'mode', '會簽順序', [['parallel', '同時'], ['serial', '依序']]) +
                    ck(s, 'recheck', '會簽後回到發動會簽的主管', s.recheck !== false)
                : ''
            }` +
            `${
              ['chain', 'unit'].includes(s.type)
                ? sel(s, 'coField', '經辦可建議會簽單位，記在', bt('units'), '不使用') +
                    (s.coField ? sel(s, 'coAt', '由哪一級決定送出', lv, '核決主管') : '')
                : ''
            }` +
            `${
              s.type === 'person' && !s.allowCounter
                ? ''
                : sel(s, 'offUnit', '層級足夠，但不是該單位主管時', OFF, null, s.offUnit || 'ask')
            }` +
            `<div>` +
            `${
              s.type === 'unit'
                ? ck(s, 'biz', '這是業管單位關卡，可在「業管單位」依表單指定單位') +
                    ck(s, 'skipOwn', '提案單位就是這個單位時，略過這一關的審核，需要時直接往上呈')
                : ''
            }` +
            `${ck(s, 'allowReturn', '可以退回', s.allowReturn !== false)}${ck(s, 'allowAdd', '可以先請人加簽')}` +
            `${ck(s, 'allowCounter', '主管可以臨時會簽其他單位', !!E.opens(s))}</div>` +
            `${inp(s, 'days', '超過幾天就催辦，空白為沿用共用天數', 'inputmode="numeric"')}</div></details>`
        : ''
    }` +
    `${move(s, t.flow)}`;
}

const head = (t, back) =>
  `<div class="top"><div>${btn('untpl', back, {}, 'link')}<h1>${esc(t.name)}</h1><small>` +
    `${
      t.group
        ? `欄位組，${
              E.linked(db, t).length
                ? `「${esc(E.linked(db, t).map(x => x.name).join('」「'))}」正在使用。改好後按「套用到表單」。`
                : '還沒有表單使用。'
            }`
        : usedBy(t).length
        ? `「${esc(usedBy(t).map(f => f.name).join('」「'))}」正在使用。修改後到「發布公文」發布才會生效。`
        : '還沒有公文使用。'
    }` +
    `</small></div><div class="row" id="dh">${tools()}</div></div><div class="seg" style="margin-bottom:1.125rem">` +
    [['edit', '編輯'], ...(t.slots || t.group ? [] : [['scene', '預設與情境']]), ['try', '試用'], ['more', '名稱與備份']].map(
      ([k, n]) => btn('tab', n, { t: k }, '', `aria-pressed="${ui.tab === k}"`)
    ).join('') +
    `</div>`;

const tools = () =>
  `${btn('undo', '復原', {}, '', undo.length ? '' : 'disabled')}${btn('duptpl', '另存一份')}` +
    `${ed()?.group && E.linked(db, ed()).length ? btn('sync', `套用到 ${E.linked(db, ed()).length} 張表單`, {}, 'go') : ''}`;

const more = t =>
  `<div style="max-width:38.75rem"><label for="fn">名稱</label><input id="fn" data-meta="name" value="${esc(t.name)}">` +
    `<details class="more"><summary>備份或搬移設定</summary><p class="mute">複製下列內容保存，或貼上備份後匯入。</p>` +
    `<textarea id="json" data-ui="json" aria-label="設定內容" style="max-height:18.75rem">` +
    esc(ui.json || JSON.stringify(isFlow() ? { slots: t.slots, flow: t.flow } : { fields: t.fields, scenes: t.scenes }, null, 1)) +
    `</textarea><div class="row" style="margin-top:0.625rem">${btn('copy', '複製')}${btn('import', '匯入')}</div></details>` +
    `<p style="margin-top:1.375rem">${btn('deltpl', ui.ask === t.id ? '確定永久刪除' : '刪除', {}, 'red')}</p></div>`;

/* 情境：選了哪一項，就顯示哪些欄位、帶入什麼文字、要附什麼文件 */
function sceneTab(t) {
  const x = t.scenes;
  const src = x?.field && by(t.fields, x.field);
  const pickSrc = `<label for="scf">依哪個欄位切換</label><select id="scf" data-scf>` +
    `${opt(t.fields.filter(f => f.type === 'select').map(f => [f.id, f.label]), x?.field, '不使用情境')}</select>`;
  const os = src ? src.options || [] : ['*'];
  const i = Math.min(ui.sc || 0, os.length - 1);
  const o = os[i];
  const s = x?.items?.[o] || {};
  const fs = t.fields.filter(f => f.id !== src?.id && f.type !== 'heading' && f.type !== 'note');
  const can = fs.filter(f => ['text', 'textarea', 'select', 'units'].includes(f.type) && !f.derive?.field);
  const has = can.filter(f => f.id in (s.preset || {}));
  const ctl = f => {
    const a = `id="sp-${f.id}" data-sp="${f.id}"`, v = s.preset[f.id];
    return f.type === 'textarea'
      ? `<textarea ${a}>${esc(v)}</textarea>`
      : f.type === 'select'
      ? `<select ${a}>${opt((f.options || []).map(z => [z, z]), v, '不預設')}</select>`
      : f.type === 'units'
      ? pick('sp-' + f.id, units(), v, { t: 'scene', p: f.id }, '輸入單位名稱')
      : `<input ${a} value="${esc(v)}">`;
  };
  return `<div style="max-width:56.25rem">` +
    `<p>同一種用途有不同樣態時，才用情境切換，例如請購單的設備和維修。用途不同，請另外設計一張表單。</p>${pickSrc}` +
    `${
      !src
        ? '<div style="height:1.25rem"></div>'
        : `<div class="row" style="margin:20px 0"><div class="seg">` +
            `${os.map((n, j) => btn('scene', esc(n), { i: j }, '', `aria-pressed="${i === j}"`)).join('')}</div>` +
            `${btn('sceneadd', '新增情境', {}, 'link')}</div>`
    }\n${
      o == null
        ? ''
        : `${
              src
                ? `<section class="box"><label for="scn">情境名稱</label><input id="scn" data-scn="${i}" value="${esc(o)}">` +
                    `${
                      os.length > 1
                        ? `<div class="row">${btn('scenedup', '以這個情境另建一個', {}, 'link')}` +
                            `${btn('scenedel', '刪除這個情境', {}, 'link red')}</div>`
                        : ''
                    }` +
                    `</section>\n<section class="box"><h2>這個情境用到的欄位</h2>` +
                    `<p>取消勾選，選「${esc(o)}」時就不會出現。</p><div class="checks two">` +
                    fs.map(f =>
                      `<label>` +
                        `<input type="checkbox" id="so-${f.id}" data-so="${f.id}"${(f.off || []).includes(o) ? '' : ' checked'}>` +
                        `<span>${esc(f.label)}${f.showIf?.field ? ' <small>另有顯示條件</small>' : ''}</span></label>`).join('') +
                    `</div></section>`
                : ''
            }\n` +
            `<section class="box"><h2>預設內容</h2>` +
            `<p>每一項可以設定申請人能不能修改；可以修改的，改過就不會被取代。用 {欄位名稱} 帶入填寫的內容，例如 {${esc(fs.find(
              f => ['text', 'number'].includes(f.type) && !has.includes(f)
            )?.label
              || fs[0]?.label
              || '欄位')}}。</p>` +
            has.map(f =>
              `<div style="margin-bottom:1rem"><div class="row"><label for="sp-${f.id}">${esc(f.label)}</label>` +
                `${btn('spdel', '移除預設', { id: f.id }, 'link push')}</div>${ctl(f)}` +
                `${
                  E.isSecret(f)
                    ? ''
                    : `<label class="ck"><input type="checkbox" id="sl-${f.id}" data-sl="${f.id}"${s.lock?.includes(f.id) ? ' checked' : ''}>鎖定，申請人不能修改</label>`
                }</div>`).join('') +
            `<label for="spa">為其他欄位加上預設內容</label><select id="spa" data-spa>` +
            `${opt(can.filter(f => !has.includes(f)).map(f => [f.id, f.label]), '', '選擇欄位')}</select></section>\n` +
            `<section class="box"><h2>應附文件</h2><p>每行一份，名稱後加 * 表示一定要附。</p>` +
            `<textarea id="sfl" data-sfl aria-label="應附文件">${esc((s.files || []).join('\n'))}</textarea>` +
            `${E.docField({ fields: t.fields }) ? '' : '<p class="red">表單還沒有「附件」欄位，請先加入。</p>'}</section>`
    }` +
    `</div>`;
}

const curScene = t => {
  if (!t.scenes?.field) return (((t.scenes ||= { field: '' }).items ||= {})['*'] ||= {});
  const os = by(t.fields, t.scenes.field).options, o = os[Math.min(ui.sc || 0, os.length - 1)];
  return ((t.scenes.items ||= {})[o] ||= {});
};

V.forms = () => {
  const t = ed();
  if (!t) {
    return `<h1>設計表單</h1><p>決定申請人要填什麼。流程另外設計，再到「發布公文」組合。</p><div class="cards">` +
      `${btn('newtpl', '<b>新增表單</b><small>從空白開始，或貼上紙本欄位</small>')}` +
      db.formTpls
        .filter(t => !t.group)
        .map(t => btn(
          'tpl',
          `<b>${esc(t.name)}</b><small>` +
            `${t.fields.filter(E.isInput).length} 個欄位，${
              t.scenes?.field ? `${(by(t.fields, t.scenes.field)?.options || []).length} 種情境，` : ''
            }` +
            `${usedBy(t).length} 種公文使用</small>`,
          { id: t.id }
        ))
        .join('') +
      `</div><h2 style="margin-top:2.25rem">欄位組</h2>` +
      `<p>常一起出現的欄位只設計一次，任何表單都能加入。改了欄位組，可以一次更新所有使用它的表單。</p><div class="cards">` +
      `${btn('newtpl', '<b>新增欄位組</b><small>例如 經費來源、採購明細</small>', { group: 1 })}` +
      db.formTpls
        .filter(t => t.group)
        .map(t => btn(
          'tpl',
          `<b>${esc(t.name)}</b><small>` +
            `${esc(t.fields.map(f => f.label).join('、'))}。${E.linked(db, t).length} 張表單使用</small>`,
          { id: t.id }
        ))
        .join('') +
      `</div>`;
  }
  if (ui.tab === 'more') return head(t, '所有表單') + more(t);
  if (ui.tab === 'scene' && !t.group) return head(t, '所有表單') + sceneTab(t);
  if (ui.tab === 'try') {
    const d = prep(dOf(t), ui.fill[t.id] ||= {});
    return head(t, '所有表單') +
      `<div style="max-width:47.5rem">${sheet(dOf(t), d, 'fill-' + t.id, 'submit')}` +
        `<p class="mute" id="autos" style="margin-top:1rem">${esc(autos(dOf(t), d))}</p></div>`;
  }
  const f = by(t.fields, ui.sel), all = new Set(t.fields.map(f => f.id));
  return head(t, '所有表單') +
    `<div class="studio${f ? ' sel' : ''}"><div class="canvas"><div class="paper">` +
      `${
        t.fields.map(f =>
          `<div class="blk${f.wide || ['heading', 'note', 'table', 'textarea'].includes(f.type) ? ' wide' : ''}` +
            `${ui.sel === f.id ? ' on' : ''}" draggable="true" data-drag="${f.id}">` +
            `<button type="button" class="hit" data-a="sel" data-id="${f.id}" aria-label="修改 ${esc(f.label)}"></button>` +
            `<div inert>` +
            `${
              E.isInput(f)
                ? block({ ...f, derive: null }, {}, 'x', all)
                : f.type === 'heading'
                ? `<h2>${esc(f.label)}</h2>`
                : `<b>${esc(f.label)}</b><small class="r">${esc(f.text || FT[f.type])}</small>`
            }` +
            `</div>` +
            `${
              f.more || f.derive?.field || f.showIf?.field || f.off?.length || f.src || f.id === t.scenes?.field
                ? `<small class="r">` +
                    [
                      f.more && '收在更多選項',
                      f.derive?.field && (f.soft ? '自動帶入，可修改' : '自動帶入並鎖定'),
                      f.showIf?.field && '符合條件才顯示',
                      f.off?.length && t.scenes?.field && '部分情境才顯示',
                      f.id === t.scenes?.field && '用來切換情境',
                      f.src && `來自欄位組「${esc(by(db.formTpls, f.src.split('/')[0])?.name || '已刪除')}」`
                    ].filter(Boolean).join('，') +
                    `</small>`
                : ''
            }` +
            `</div>`).join('')
          || '<p class="mute">從右側加入第一個欄位。</p>'
      }` +
      `</div></div>\n<aside class="panel">` +
      `${
        f
          ? fieldPanel(f, dOf(t))
          : `<h2>加入欄位</h2><div class="pal">` +
              Object.entries(FT)
                .filter(([k]) => !['sys', 'colog'].includes(k))
                .map(([k, n]) => btn('add', n, { t: k }))
                .join('') +
              `</div>` +
              `${
                t.group
                  ? ''
                  : `<h2 style="margin-top:0.625rem">加入欄位組</h2><div class="pal">` +
                      `${db.formTpls.filter(g => g.group).map(g => btn('addgroup', esc(g.name), { id: g.id })).join('')}</div>`
              }` +
              `<h2 style="margin-top:0.625rem">從紙本貼上</h2>` +
              `<small>每行一個欄位，名稱後加 * 表示一定要填。也可以指定選項，例如「類別：單選(甲/乙)」。</small>` +
              `<textarea id="paste" data-ui="paste" aria-label="紙本欄位" style="min-height:8.125rem" placeholder="申請事由*&#10;需求日期&#10;類別：單選(新購/汰換)&#10;品項：明細(品名/數量)">` +
              `${esc(ui.paste)}</textarea>${btn('parse', '加入這些欄位', {}, 'go')}` +
              `<small>點左側欄位可以修改，拖曳可以調整順序。</small>`
      }` +
      `</aside></div>`;
};

V.flows = () => {
  const t = ed();
  if (!t) {
    return `<h1>設計流程</h1><p>決定公文由誰、依什麼順序簽核。同一套流程可以給多張表單使用。</p><div class="cards">` +
      `${btn('newtpl', '<b>新增流程</b><small>從主管簽核開始</small>')}` +
      db.flowTpls.map(t => btn(
        'tpl',
        `<b>${esc(t.name)}</b><small>` +
          `${esc(t.flow.filter(s => s.type !== 'auto').map(s => s.name).join('、'))}，${usedBy(t).length} 種公文使用</small>`,
        { id: t.id }
      )).join('') +
      `</div>`;
  }
  if (ui.tab === 'more') return head(t, '所有流程') + more(t);
  if (ui.tab === 'try') {
    const d = ui.fill[t.id] ||= {};
    return head(t, '所有流程') +
      `<div class="doc"><div>` +
        `${t.slots.length ? sheet(dOf(t), d, 'fill-' + t.id, 'submit') : '<p>這套流程不需要公文資料。</p>'}</div><aside>` +
        `<h2>由${esc(tester().name)}申請時</h2><div id="plan">${route(t.id, d, dOf(t))}</div></aside></div>`;
  }
  const s = by(t.flow, ui.sel);
  const plus = i =>
    ui.ins === i
      ? `<div class="plus"></div><div class="menu">` +
          `${Object.entries(ST).map(([k, n]) => btn('add', n, { t: k, i })).join('')}${btn('ins', '取消', { i: '' }, 'link')}` +
          `</div><div class="plus"></div>`
      : `<div class="plus">${btn('ins', '＋', { i }, '', `aria-label="在這裡加入關卡"`)}</div>`;
  return head(t, '所有流程') +
    `<div class="studio${s ? ' sel' : ''}"><div class="canvas"><div class="node auto"><b>申請人送出</b></div>${plus(0)}` +
      t.flow.map((s, i) =>
        `<button type="button" class="node${s.type === 'auto' ? ' auto' : ''}` +
          `${ui.sel === s.id ? ' on' : ''}" draggable="true" data-drag="${s.id}" data-a="sel" data-id="${s.id}"><b>` +
          `${esc(s.name)}</b><small>${esc(say(s, t))}</small></button>${plus(i + 1)}`).join('') +
      `<div class="node auto"><b>結案</b><small>所有簽核人員都可以查閱最終結果</small></div></div>\n<aside class="panel">` +
      `${
        s
          ? stagePanel(s, t)
          : `<h2>這套流程會用到的資料</h2><small>關卡條件要用到的公文內容先列在這裡，發布時再對應到表單欄位。</small>` +
              t.slots.map(s =>
                `<div class="cond">` +
                  `<input id="sl-${s.id}" aria-label="名稱" data-slot="${s.id}" data-sp="label" value="${esc(s.label)}">` +
                  `<select id="st-${s.id}" aria-label="類型" data-slot="${s.id}" data-sp="type">` +
                  `${opt(SLOT.map(k => [k, FT[k]]), s.type)}</select>` +
                  `${
                    ['select', 'checks'].includes(s.type)
                      ? `<textarea id="so-${s.id}" aria-label="選項，每行一個" data-slot="${s.id}" data-sp="options">` +
                          `${esc((s.options || []).join('\n'))}</textarea>`
                      : ''
                  }` +
                  `${btn('slotdel', '移除', { id: s.id }, 'link')}</div>`).join('') +
              `${btn('slotadd', '新增資料')}<small>點左側關卡可以修改，按「＋」可以在中間加入關卡。</small>`
      }` +
      `</aside></div>`;
};
