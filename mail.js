/* 郵件通知範本：只產生標題與內文，不寄信。正式系統有伺服器後，沿用同一套規則。
   郵件可能被轉寄，機密公文只放編號、種類和狀態；主旨、人名和意見要登入後才看得到。 */
(function (root) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cut = s => s.length > 40 ? s.slice(0, 40) + '…' : s;
  const EVENTS = { turn: ['輪到你簽核', '公文送到時', '下一位簽核人'], back: ['請修正後重新送出', '公文被退回時', '被退回的人'], staff: ['幕僚主管有新意見', '幕僚主管填寫意見後', '申請人'], late: ['等候已久，請儘快處理', '超過催辦天數時', '目前的簽核人'], done: ['已核決', '全案核決時', '申請人、所有簽核人、收件者'] };
  /* 標籤最多兩個，優先順序是退回、急件、幕僚意見；顯示時急件排最前面，和清單一致 */
  function tags(m) {
    const on = [m.event === 'back' && '退回', m.urgent && '急件', m.says?.length && '幕僚意見'].filter(Boolean).slice(0, 2);
    return ['急件', '退回', '幕僚意見'].filter(x => on.includes(x));
  }
  /* m：{ event, no, form, title, secret, urgent, back: { name, text }, says: [{ name, text }] } */
  function build(m) {
    const say = EVENTS[m.event]?.[0]; if (!say) throw new Error('沒有這種通知');
    const t = tags(m), subject = `${t.map(x => `【${x}】`).join('')}${m.no} ${m.form}，${m.event === 'back' && !m.secret && m.back?.name ? `${m.back.name}退回，` : ''}${say}`, lines = [];
    if (m.event === 'back') lines.push(['退回原因', m.secret ? '請登入系統查看' : `${m.back?.name || ''}：${cut(m.back?.text || '未填寫')}`]);
    if (m.says?.length) { if (m.secret) lines.push(['幕僚意見', '請登入系統查看']); else m.says.forEach(x => lines.push(['幕僚意見', `${x.name}：${cut(x.text)}`])); }
    lines.push(['編號', m.no], ['種類', m.form]); if (!m.secret) lines.push(['主旨', m.title]);
    return { subject, tags: t, say, lines, note: m.secret ? '這是機密公文，主旨和意見請登入系統查看。' : '' };
  }
  /* 郵件軟體不支援外部樣式，顏色直接寫在標籤上；紅色狀態列同時寫出文字 */
  function html(m, url = '#') {
    const x = build(m), red = x.tags.some(t => t !== '幕僚意見'), bar = red ? 'background:#b3261e;color:#ffffff' : x.tags.length ? 'background:#ffffff;color:#101418;border:2px solid #101418' : 'background:#f4f4f2;color:#101418';
    return `<div style="background:#ffffff;color:#101418;font-family:'Microsoft JhengHei','PingFang TC',sans-serif;font-size:18px;line-height:1.6;max-width:600px"><div style="${bar};padding:12px 16px;font-weight:bold">${esc([...x.tags, x.say].join('｜'))}</div><table role="presentation" style="border-collapse:collapse;width:100%;margin:12px 0">${x.lines.map(([k, v]) => `<tr><td style="padding:8px 16px;color:#5c636b;white-space:nowrap;vertical-align:top;width:6em;border-bottom:1px solid #dededa">${esc(k)}</td><td style="padding:8px 16px;border-bottom:1px solid #dededa${k === '幕僚意見' || k === '退回原因' ? ';font-weight:bold' : ''}">${esc(v)}</td></tr>`).join('')}</table>${x.note ? `<p style="margin:0 16px 12px">${x.note}</p>` : ''}<p style="margin:16px"><a href="${esc(url)}" style="display:inline-block;background:#101418;color:#ffffff;padding:10px 20px;text-decoration:none;font-weight:bold">登入查看公文</a></p><p style="margin:16px;color:#5c636b;font-size:16px">這封信由系統自動寄出，請勿直接回覆。</p></div>`;
  }
  root.Mail = { EVENTS, tags, build, html };
})(typeof window === 'undefined' ? globalThis : window);
