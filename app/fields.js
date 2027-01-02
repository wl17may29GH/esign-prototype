/* 表單欄位：選人、各種欄位、整張填寫區 */

/* ---- 選人、選單位：輸入文字就能找 ---- */
function pick(id, items, val, attrs, ph) {
  const v = [].concat(val || []);
  const d = Object.entries(attrs).map(([k, x]) => `data-${k}="${esc(x)}"`).join(' ');
  return `<div class="pick">` +
    v.map(x =>
      `<button type="button" class="chip" data-a="unpick" data-v="${esc(x)}" ${d} aria-label="移除 ${esc(
          items.find(i => i[0] === x)?.[1] || x
        )}">` +
        `${esc(items.find(i => i[0] === x)?.[1] || '已移除')} ×</button>`).join('') +
    `<input id="${id}" data-find autocomplete="off" placeholder="${v.length ? '' : ph}" aria-label="${ph}"><ul>` +
    `${
      items.filter(i => !v.includes(i[0]))
        .map(i =>
          `<li><button type="button" data-a="pickv" data-v="${esc(i[0])}" data-i="${id}" ${d}>${esc(i[1])} <small>` +
            `${esc(i[2])}</small></button></li>`)
        .join('')
        || '<li><small>沒有其他選項</small></li>'
    }` +
    `</ul></div>`;
}

/* ---- 欄位 ---- */
const link = s => esc(s).replace(/https:\/\/[^\s<&]+/g, u => `<a href="${u}" target="_blank" rel="noopener">開啟網頁</a>`);

const val = (f, v) =>
  f.type === 'unit'
    ? unit(v)?.name || v
    : f.type === 'units'
    ? unames(v)
    : f.type === 'users'
    ? (v || []).map(uname).join('、')
    : Array.isArray(v)
    ? v.join('、')
    : f.type === 'number' && !E.isEmpty(v)
    ? Number(v).toLocaleString('zh-TW')
    : v;

const show = (f, v) =>
  f.type === 'table'
    ? `<div class="scroll"><table class="stack"><tr>${f.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr>` +
        (v || []).map(r => `<tr>${f.columns.map((c, i) => `<td data-l="${esc(c)}">${esc(r[i])}</td>`).join('')}</tr>`).join('') +
        `</table></div>`
    : esc(val(f, v));

const segs = f => {
  const o = f.options || [];
  return f.type === 'select'
    && ((o.length <= 4 && o.every(x => x.length <= 10)) || (o.length <= 6 && o.every(x => x.length <= 6)));
};

const drop = (a, v, d) =>
  `${[].concat(v || [])
      .map((n, i) =>
        `<div class="file">${esc(n)}${btn('filedel', '移除', { ...d, i }, 'link', `aria-label="移除 ${esc(n)}"`)}</div>`)
      .join('')}` +
    `<label class="drop"><input type="file" multiple ${a}>${E.isEmpty(v) ? '選擇檔案或拖到這裡' : '再加檔案'}<br>` +
    `<small>檔案只存在這個瀏覽器，不會上傳</small></label>`;

/* 情境要求的附件各有自己的位置 */
const slotsOf = (def, data, f, k) =>
  E.docField(def) !== f.id
    ? ''
    : E.docsOf(def, data)
        .map((d, i) => {
          const l = data['need:' + f.id]?.[d.name] || [];
          return `<div class="slot${l.length ? ' got' : ''}"><div><b>${esc(d.name)}</b>` +
            `<span class="tag${d.must && !l.length ? ' hot' : ''}">${l.length ? '已附' : d.must ? '必附' : '視情況'}</span>` +
            `</div>` +
            l.map((n, j) =>
              `<div class="file">${esc(n)}` +
                `${btn('filedel', '移除', { f: f.id, k, need: d.name, i: j }, 'link', `aria-label="移除 ${esc(n)}"`)}</div>`).join('') +
            `<label class="drop">` +
            `<input type="file" multiple id="${k}-${f.id}-n${i}" data-f="${f.id}" data-k="${k}" data-need="${esc(d.name)}" aria-label="${esc(d.name)}">` +
            `${l.length ? '再加檔案' : '選擇檔案'}</label></div>`;
        })
        .join('');

/* 範例文字帶入後可以直接改；改過的不會被取代 */
const sceneName = (def, data) => data[def.scenes?.field] || '';

function preHtml(def, data, id) {
  if (!E.sceneOf(def, data)) return '';
  if (E.fixed(def, by(def.fields, id), data)) return '依規定帶入，不能修改';
  const s = E.sample(db, def, data, id);
  if (E.isEmpty(s)) return '';
  return E.eq(s, data[id])
    ? `${sceneName(def, data) ? `依「${esc(sceneName(def, data))}」` : '依範例'}帶入，可以直接修改`
    : `${data._p ? '你改過這一欄，不會自動替換。' : ''}` +
        `${btn('sample', sceneName(def, data) ? `改用「${esc(sceneName(def, data))}」的範例` : '改用範例', { id }, 'link')}`;
}

function control(f, v, k) {
  const id = `${k}-${f.id}`, a = `id="${id}" data-f="${f.id}" data-k="${k}"`, t = { f: f.id, k };
  switch (f.type) {
    case 'textarea': return `<textarea ${a}>${esc(v)}</textarea>`;
    case 'number': return `<input ${a} inputmode="decimal" value="${esc(v)}">`;
    case 'date': return `<input ${a} type="date" value="${esc(v)}">`;
    case 'select': return segs(f)
      ? `<div class="seg" role="group" aria-label="${esc(f.label)}">` +
          (f.options || []).map((o, i) =>
            `<button type="button" id="${id}-${i}" data-a="seg" data-f="${f.id}" data-k="${k}" data-v="${esc(o)}" aria-pressed="${
                v === o
              }">` +
              `${esc(o)}</button>`).join('') +
          `</div>`
      : `<select ${a}>${opt((f.options || []).map(o => [o, o]), v, '請選擇')}</select>`;
    case 'unit': return pick(id, units(), v, { ...t, one: 1 }, '輸入單位名稱');
    case 'units': return pick(id, units(), v, t, '輸入單位名稱');
    case 'users': return pick(id, people(db.users), v, t, '輸入姓名、職稱或單位');
    case 'checks': return `<div class="checks" role="group" aria-label="${esc(f.label)}">` +
      (f.options || []).map((o, i) =>
        `<label>` +
          `<input type="checkbox" id="${id}-${i}" data-f="${f.id}" data-k="${k}" data-many value="${esc(o)}"${
            (v || []).includes(o) ? ' checked' : ''
          }>` +
          `${esc(o)}</label>`).join('') +
      `</div>`;
    case 'file': return drop(`${a} aria-label="${esc(f.label)}"`, v, { f: f.id, k });
    case 'table': {
      const rows = v?.length ? v : [[]];
      return `<div class="scroll"><table class="stack"><tr>${(f.columns || []).map(c => `<th>${esc(c)}</th>`).join('')}<th></th></tr>` +
        rows.map((r, i) =>
          `<tr>` +
            (f.columns || []).map((c, j) =>
              `<td data-l="${esc(c)}">` +
                `<input id="${id}-${i}-${j}" aria-label="${esc(c)} 第 ${i + 1} 列" data-f="${f.id}" data-k="${k}" data-r="${i}" data-c="${
                  j
                }" value="${esc(r[j])}">` +
                `</td>`).join('') +
            `<td>${rows.length > 1 ? btn('rowdel', '移除', { f: f.id, k, r: i }, 'link') : ''}</td></tr>`).join('') +
        `</table></div>${btn('rowadd', '再加一列', { f: f.id, k }, 'link')}`;
    }
    default: return `<input ${a} value="${esc(v)}">`;
  }
}

const bag = k => k === 'act' ? (ui.act.data ||= {}) : (ui.fill[k.slice(5)] ||= {});

function block(f, data, k, shown, def, at) {
  const hide = shown.has(f.id) && !E.locked(f, data) ? '' : ' hidden';
  const cls = f.wide || ['heading', 'note', 'table', 'textarea'].includes(f.type) ? ' wide' : '';
  if (f.type === 'heading') return `<h2 class="wide" data-box="${f.id}"${hide}>${esc(f.label)}</h2>`;
  if (f.type === 'note') return `<div class="wide mute" data-box="${f.id}"${hide}>${esc(f.label)}：${link(f.text)}</div>`;
  const plain = ['text', 'textarea', 'number', 'date', 'unit', 'units', 'users'].includes(f.type)
    || (f.type === 'select' && !segs(f));
  const e = bad.find(b => b.id === f.id && k === bad.k);
  const fx = at === 'submit' && def && E.fixed(def, f, data);
  return `<div class="f${cls}${e ? ' bad' : ''}" data-box="${f.id}"${hide}>` +
    `<${plain && !fx ? `label for="${k}-${f.id}"` : 'div class="l"'}>${esc(f.label)}` +
    `${
      f.required || fx || (f.type === 'file' && at === 'submit' && def && E.docsOf(def, data).length)
        ? ''
        : ' <span class="o">可不填</span>'
    }` +
    `</${plain && !fx ? 'label' : 'div'}>${at === 'submit' && !fx ? phrases(f, data, k, def) : ''}` +
    `${f.type === 'file' && at === 'submit' && def?.scenes ? slotsOf(def, data, f, k) : ''}` +
    `${f.type === 'file' && k === 'act' && at === 'submit' ? '' : fx ? `<div class="ro" data-ro="${f.id}">${show(f, data[f.id])}</div>` : control(f, data[f.id], k)}` +
    `${
      at === 'submit' && def && E.presetIds(def).includes(f.id)
        ? `<div class="pre" data-pre="${f.id}">${preHtml(def, data, f.id)}</div>`
        : ''
    }` +
    `${
      at === 'submit' && f.soft && f.derive?.field && !E.isEmpty(f.derive.map?.[data[f.derive.field]])
        ? '<small>系統先帶入建議，可以修改</small>'
        : ''
    }` +
    `${def?.letter ? `<div class="tip" data-tip="${f.id}">${esc(tipsOf(def, data)[f.id])}</div>${at === 'submit' ? orgPick(f, k, def) : ''}` : ''}` +
    `${e ? `<div class="e">${esc(e.text)}</div>` : ''}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</div>`;
}

/* 一次只看需要填的；少用的欄位收合，能自動帶入的不再問 */
function sheet(def, data, k, at) {
  const { shown } = E.visible(def, data);
  const l = def.fields.filter(f => E.editable(f, at) || (at === 'submit' && ['heading', 'note'].includes(f.type)));
  const main = l.filter(f => !f.more || f.required);
  const more = l.filter(f => f.more && !f.required);
  const n = more.filter(f => !E.isEmpty(data[f.id])).length;
  return `<div class="form" data-form="${k}">${main.map(f => block(f, data, k, shown, def, at)).join('')}</div>` +
    `${
      more.length
        ? `<details class="more" id="more-${k}"${ui['open' + k] || more.some(f => bad.some(b => b.id === f.id)) ? ' open' : ''}>` +
            `<summary>更多選項${n ? `（已填 ${n} 項）` : ''}</summary><div class="form" data-form="${k}">` +
            `${more.map(f => block(f, data, k, shown, def, at)).join('')}</div></details>`
        : ''
    }`;
}

const autos = (def, data) => {
  const { shown } = E.visible(def, data);
  const l = def.fields.filter(f => shown.has(f.id) && E.locked(f, data) && !['是', '否'].includes(data[f.id]));
  return l.length ? `已自動帶入：${l.map(f => `${f.label} ${val(f, data[f.id])}`).join('、')}` : '';
};

/* 必填又只有一個選項時直接選好 */
const prep = (def, data) => {
  E.ctx.user = ui.me;
  for (const f of def.fields) {
    if (f.type === 'select' && f.required && f.options?.length === 1 && E.isEmpty(data[f.id])) data[f.id] = f.options[0];
  }
  return E.preset(db, def, E.derive(def, data));
};
