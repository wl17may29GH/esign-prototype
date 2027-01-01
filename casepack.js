/* 預審包：把公文內容整理成 case.json 和 公文內容.md，讓秘書室下載後自行用 AI 預審。只處理資料，不碰畫面，格式說明見 docs/pre-review.md。 */
(function (root) {
  'use strict';
  const CASE = 'cgu-age-case', VERSION = 1, UNITS = ['sec', 'secd'];
  const E = () => root.Engine, fail = m => { throw new Error(m); };
  const iso = t => new Date(t).toISOString();

  /* 秘書室（含文書組）人員，且原本就能查閱這份公文 */
  const canSee = (db, c, userId) => UNITS.includes(E().by(db.users, userId)?.unit) && !!E().canView(db, c, userId);
  /* 公文正在秘書室關卡，而且輪到這個人 */
  function canUse(db, c, userId) {
    if (c.status !== 'running' || !canSee(db, c, userId)) return false;
    const t = E().taskOf(db, c, userId), s = t && E().by(E().defOf(db, c).flow, t.stage);
    return !!s && s.type === 'unit' && s.from !== 'field' && UNITS.includes(s.unit) && !E().isCo(t);
  }

  const sends = c => c.log.filter(l => ['submit', 'resubmit'].includes(l.type) && !l.void);
  const round = c => sends(c).length;
  /* cyrb53：只用來辨認內容是否相同，不是防竄改的雜湊 */
  function digest(text) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) { const x = text.charCodeAt(i); a = Math.imul(a ^ x, 2654435761); b = Math.imul(b ^ x, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0');
  }
  /* 申請內容的識別碼：秘書室自己填的欄位和附件不算，用來判斷同一件公文前後兩次下載的內容有沒有變 */
  function contentId(db, c) {
    const def = E().defOf(db, c), { shown } = E().visible(def, c.data);
    const data = def.fields.filter(f => E().isInput(f) && f.type !== 'file' && shown.has(f.id) && E().place(f) === 'submit' && !E().isEmpty(c.data[f.id])).map(f => [f.id, c.data[f.id]]);
    return digest(JSON.stringify([c.id, c.v, round(c), data, E().filesOf(db, c).filter(x => !UNITS.includes(x.unit)).map(x => [x.name, x.doc || '', x.at])]));
  }
  function text(db, f, v) {
    const name = (k, id) => E().by(db[k], id)?.name || '';
    if (f.type === 'unit') return name('units', v);
    if (f.type === 'units') return v.map(x => name('units', x)).join('、');
    if (f.type === 'users') return v.map(x => name('users', x)).join('、');
    if (f.type === 'table') return v.map(r => f.columns.map((h, i) => `${h}：${r[i] ?? ''}`).join('，')).join('\n');
    return Array.isArray(v) ? v.join('、') : String(v);
  }
  function pack(db, caseId, userId) {
    const c = E().by(db.cases, caseId); if (!c || !canUse(db, c, userId)) fail('公文輪到秘書室時，才能由承辦人下載預審包');
    const def = E().defOf(db, c), form = E().by(db.forms, c.form), { shown } = E().visible(def, c.data), who = id => E().by(db.users, id), unit = id => E().by(db.units, id)?.name || '';
    const at = sends(c).map(l => l.at), secret = def.fields.find(E().isSecret), task = E().taskOf(db, c, userId);
    return {
      format: CASE, version: VERSION, source: 'AGE', exportedAt: iso(db.now || Date.now()),
      caseKey: c.id, contentId: contentId(db, c), round: round(c),
      case: { no: c.no || '', formCode: form.code, formName: form.name, formVersion: c.v, secrecy: secret ? c.data[secret.id] || '' : '', urgent: !!c.urgent, applicant: { name: who(c.by)?.name || '', unit: unit(who(c.by)?.unit) }, submittedAt: iso(c.at), stage: task.name },
      fields: def.fields.filter(f => E().isInput(f) && f.type !== 'file' && shown.has(f.id) && !E().isEmpty(c.data[f.id])).map(f => ({ id: f.id, label: f.label, type: f.type, value: structuredClone(c.data[f.id]), text: text(db, f, c.data[f.id]), ...(f.columns ? { columns: [...f.columns] } : {}), filledAt: E().place(f) === 'submit' ? '申請' : E().by(def.flow, E().place(f))?.name || '' })),
      requiredDocs: E().docsOf(def, c.data).map(d => ({ name: d.name, required: d.must })),
      /* path、size、sha256 由打包的一方補上；拿不到檔案內容時維持空值 */
      attachments: E().filesOf(db, c).map(x => ({ name: x.name, doc: x.doc || '', unit: unit(x.unit), by: who(x.by)?.name || '', at: iso(x.at), round: Math.max(1, at.filter(t => t <= x.at).length), path: null, size: null, sha256: null })),
      changes: c.log.filter(l => l.changes?.length && !l.void).map(l => ({ at: iso(l.at), by: who(l.user)?.name || '', step: l.type === 'resubmit' ? '退回後重新送出' : l.name || '', fields: [...l.changes] })),
      opinions: c.log.filter(l => l.user && !l.void && ['approve', 'back', 'resubmit', 'restore'].includes(l.type)).map(l => ({ at: iso(l.at), by: who(l.user)?.name || '', unit: unit(l.unit || who(l.user)?.unit), step: l.name || '', result: { approve: l.ev ? '回覆' : '同意', back: '退回', resubmit: '重新送出', restore: '核准後還原' }[l.type], text: l.type === 'restore' ? `還原到「${l.target}」` : l.text || '' }))
    };
  }

  /* 給人和 AI 直接閱讀的版本，內容與 case.json 相同 */
  function markdown(p) {
    const k = p.case, when = t => new Date(t).toLocaleString('zh-TW', { hour12: false }), cell = v => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
    const table = (head, rows) => rows.length ? [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)].join('\n') : '無';
    const out = [`# ${k.formName} ${k.no}`, [`- 申請：${k.applicant.unit} ${k.applicant.name}，${when(k.submittedAt)}`, `- 目前關卡：${k.stage}`, `- 第 ${p.round} 次送件`, `- 機密程度：${k.secrecy || '未填'}`, ...(k.urgent ? ['- 急件'] : [])].join('\n'), '## 公文內容'];
    for (const f of p.fields) out.push(`### ${f.label}${f.filledAt === '申請' ? '' : `（${f.filledAt}填寫）`}`, f.type === 'table' ? table(f.columns, f.value) : f.text);
    out.push('## 附件', table(['檔案', '應附文件', '上傳單位', '時間', '第幾次送件'], p.attachments.map(a => [a.path || `${a.name}（沒有檔案）`, a.doc, a.unit, when(a.at), a.round])));
    const lack = p.requiredDocs.filter(d => d.required && !p.attachments.some(a => a.doc === d.name)); if (lack.length) out.push(`尚未附上的必附文件：${lack.map(d => d.name).join('、')}`);
    out.push('## 修改紀錄', table(['時間', '人員', '步驟', '修改欄位'], p.changes.map(c => [when(c.at), c.by, c.step, c.fields.join('、')])), '## 簽核意見', table(['時間', '單位', '人員', '結果', '意見'], p.opinions.map(o => [when(o.at), o.unit, o.by, o.result, o.text])));
    return out.join('\n\n') + '\n';
  }
  root.CasePack = { canUse, contentId, pack, markdown };
})(typeof window === 'undefined' ? globalThis : window);
