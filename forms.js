/* 獨立表單第二批：37 張（使用者 2026-12-30 決定獨立，2027-01-01 指示製作）。
   填寫項目、附件與核決者依秘書室「線上簽核」網頁及各範例頁（2027-01-01 讀取）整理。
   示範設定：欄位的填寫方式與必填、申請單位核到哪一級、各單位的人員與組別。來源沒有寫明的地方記在 PROGRESS.md。
   only：只補指定的公文，供舊資料升級用。 */
(function (root) {
  const unit = (id, name, parent) => ({ id, name, parent }), user = (id, unit, name, level, o) => ({ id, unit, name, level, ...o });
  const YN = ['是', '否'], R = { required: true }, W = { wide: true }, RW = { ...R, ...W };
  const T = (id, label, type = 'text', o = R) => ({ id, label, type, ...o }), one = (id, label, options, o = R) => T(id, label, 'select', { options, ...o });
  const H = (id, label) => T(id, label, 'heading', {}), N = (id, label, text) => T(id, label, 'note', { text, ...W }), A = (id, label, o) => T(id, label, 'textarea', { ...RW, ...o });
  const D = (id, label, o = R) => T(id, label, 'date', o), M = (id, label, o) => T(id, label, 'number', { ...R, hint: '單位為元', ...o }), C = (id, label, o) => T(id, label, 'number', { ...R, over: 0, limit: '必須大於 0', ...o });
  const is = (field, value) => ({ field, op: 'eq', value }), no = (field, value) => ({ field, op: 'ne', value }), gt = (field, value) => ({ field, op: 'gt', value });
  const pick = (options, o) => one('k20', '由誰核決', options, { ...RW, ...(o?.derive ? { showIf: { field: o.derive.field, op: 'filled' } } : {}), ...o });
  const SUB = ['子計畫一', '子計畫二', '子計畫三', '子計畫四', '子計畫五'], HOSTS = { [SUB[0]]: 'unit:acad', [SUB[1]]: 'unit:intl', [SUB[2]]: 'user:u31', [SUB[3]]: 'user:u32', [SUB[4]]: 'user:u33' };
  const PROXY = '課程負責人是兼任或臨床教師時，可委託系所秘書代為提出，但要附上委託證明。';
  const plan = (money = '計畫核定經費項目') => [T('p1', '計畫案號'), T('p2', '計畫名稱', 'text', RW), A('p3', money, { hint: '列出各項目與金額，例如 人事費 5 萬元、業務費 3 萬元' })];
  const USE = ['不涉及', '涉及'], flowUse = o => one('p4', '是否涉及經費流用', USE, { ...R, hint: '涉及經費流用時，會自動送主計室會簽', ...o });
  /* 各表單的選項 */
  const NEWS = '新聞', LINK = '連結', ONCE = '單次', TIME = '全學期：時間異動', LEAD = '全學期：課程負責人異動', NT = [ONCE, TIME, LEAD], off = (all, ...on) => all.filter(x => !on.includes(x));
  const RP = '研究計畫', IR = '校務研究計畫', HE = '高教深耕計畫', PL = [RP, IR, HE], Q1 = '2 萬元以下', Q2 = '超過 2 萬元至 10 萬元', Q3 = '超過 10 萬元至 20 萬元', Q4 = '超過 20 萬元';
  const B1 = '主持人研究交流（2 萬元以下）', B2 = '主持人研究交流（超過 2 萬元，或同時申請公假）', B3 = '研究生、助理或博士後研究員參加會議發表論文', B4 = '邀請專家指導研究', BM = [B1, B2, B3, B4];
  const CN = '大陸地區', HK = '港澳地區', FR = '外國', SEAL = '蓋用印信', INT = '實習合約用印', GEN = '一般部門', NSC = '國科會計畫案號';
  const say = (name, keys, tail = k => `－${k}`) => Object.fromEntries(keys.map(k => [k, `【表單呈報】${name}${tail(k)}`]));

  const FORMS = [
    /* 資訊 */
    { id: 'fweb', cat: '資訊', code: 'IT-WEB', name: '入口網頁專區異動申請單', desc: '新聞由行銷長核決；連結由資訊中心主任核決', flow: 'tnweb', scene: 'w1', items: say('入口網頁專區異動申請單', [NEWS, LINK]), itemFiles: { [NEWS]: ['新聞圖片檔（依規格提供）'] }, fields: [
      one('w1', '異動型態', [NEWS, LINK], RW), A('w2', '刊登內容', { off: [LINK] }), T('w3', '連結名稱', 'text', { ...R, off: [NEWS] }), T('w4', '連結網址', 'text', { ...R, off: [NEWS] }), A('w5', '異動原因')] },
    { id: 'fip', cat: '資訊', code: 'IT-IP', name: 'IP 申請表', desc: '由資訊中心組長核決', flow: 'tnit2', files: ['多組 IP 佐證（PDF，視個案）'], fields: [
      T('i1', '申請者姓名'), T('i2', '職稱'), T('i3', '分機'), T('i4', '電腦位置', 'text', { ...R, hint: '例如 管理大樓 3 樓' }), one('i5', '設備類型', ['個人電腦', '筆記型電腦', '印表機', '無線分享器', '其他']), T('i6', '其他設備名稱', 'text', { ...R, showIf: is('i5', '其他') }), C('i7', '需要幾組 IP'), A('i8', '需要多組 IP 的原因', { showIf: gt('i7', '1') })] },
    { id: 'fwifi', cat: '資訊', code: 'IT-WIFI', name: 'WIFI 臨時帳號申請表', desc: '來賓使用的臨時帳號，由資訊中心組長核決', flow: 'tnit2', files: ['秘書室核可的簽呈、會議紀錄或便簽（PDF）*', '相關名冊', '其他證明（視個案）'], fields: [
      N('n1', '送出時間', '請在臨時帳號開始使用的一週前送到資訊中心。帳號只供來賓使用。'), T('i1', '申請者姓名'), T('i2', '職稱'), T('i3', '分機'), T('i4', '使用地點', 'checks', { ...R, options: ['教學行政區', '宿舍區'] }), D('i5', '開始使用日期'), D('i6', '結束使用日期'), A('i7', '申請原因')] },
    /* 教務 */
    { id: 'fswap', cat: '教務', code: 'AC-SWAP', name: '調課申請單', desc: '單次或全學期調課，由教務長核決', flow: 'tnacad', scene: 'c1', items: { [ONCE]: '【表單呈報】調課申請單－單次－{課程名稱}', [TIME]: '【表單呈報】調課申請單－全學期－{課程名稱}－時間異動', [LEAD]: '【表單呈報】調課申請單－全學期－{課程名稱}－課程負責人異動' },
      itemFiles: { [ONCE]: ['調課事由證明*'], [TIME]: ['已選課學生同意證明（無學生選課免附）', '異動事由證明（視個案）'], [LEAD]: ['異動事由證明（視個案）'] }, files: ['委託證明（代為提出時）'], fields: [
      N('n1', '代為提出', PROXY), one('c1', '調課類別', NT, RW), T('c2', '開課單位', 'unit'), T('c3', '課程名稱'), T('c4', '年級'), T('c5', '選課人數', 'number', { ...R, off: [ONCE] }), T('c6', '原上課時間', 'text', { ...R, off: [LEAD], hint: '例如 4/1（四）3-4 節' }), T('c7', '調整後上課時間', 'text', { ...R, off: [LEAD], hint: '例如 4/1（四）7-8 節' }),
      T('c8', '異動前課程負責人', 'text', { ...R, off: off(NT, LEAD) }), T('c9', '異動後課程負責人', 'text', { ...R, off: off(NT, LEAD) }), A('c10', '異動原因')] },
    { id: 'fcour', cat: '教務', code: 'AC-COUR', name: '課程異動提報表', desc: '課程內容異動，由教務長核決', flow: 'tnacad', files: ['院課委會同意證明*', '異動後必選修科目表（無異動免附）', '委託證明（代為提出時）'], fields: [
      N('n1', '院課委會同意', '要有三分之二以上委員同意。證明不限格式，但必須能看出同意的事項。'), T('c2', '開課單位', 'unit'), T('c3', '課程名稱'), T('c4', '課程代碼'), T('c5', '變更類別', 'text', { ...R, hint: '例如 變更授課語言' }), A('c6', '課程內容異動項目'), A('c7', '變更原因'), one('c8', '必選修科目表是否異動', YN)] },
    { id: 'fextr', cat: '教務', code: 'AC-EXTR', name: '課程外審委員審查意見追蹤表', desc: '追蹤外審意見的回覆與執行，由教務長核決', flow: 'tnacad', files: ['其他佐證資料（視個案）'], fields: [
      T('c3', '課程名稱'), T('c4', '開課學期', 'text', { ...R, hint: '例如 115-1' }), T('c5', '審查意見追蹤', 'table', { ...RW, columns: ['審查委員編號', '意見回覆與因應策略', '是否需修正', '完成或預定完成日'] })] },
    { id: 'fpart2', cat: '教務', code: 'AC-PAY', name: '外聘（兼任）教師薪級核定暨基本資料表', desc: '外聘、兼任或臨床教師薪級核定，會簽人事室後由教務長核決', flow: 'tnacad', co: ['hr'], files: ['薪級核定暨基本資料表（擬聘教師簽名）*', '教師簡歷*', '存摺影本*', '兼任教師保險調查表*', '個人資料使用同意書*', '委託證明（代為提出時）'], fields: [
      N('n1', '個人資料', '身分證字號、帳號等資料請只放在附件，不要填在這裡。存摺限郵局、合作金庫或元大銀行。'), T('c2', '聘任單位', 'unit'), T('c3', '擬聘教師姓名'), T('c4', '現職單位'), T('c5', '現職職稱'), one('c6', '聘任類別', ['外聘教師', '兼任教師', '臨床教師']), A('c7', '新聘需求說明')] },
    { id: 'fgrade', cat: '教務', code: 'AC-GRADE', name: '成績更正申請書', desc: '更正學生成績，由教務長核決', flow: 'tnacad', always: true, files: ['更正前後成績表（依學號排序，檔名為開課序號）*', '會議紀錄（PDF）*', '其他佐證資料'], fields: [
      N('n1', '及格狀態變更', '會改變及格狀態的，要先經教務會議通過，課程負責教師必須親自到會說明。'), T('c2', '開課系所', 'unit'), T('c3', '課程名稱'), T('c4', '科目代號'), T('c5', '開課序號'), T('c6', '學生學號與姓名', 'text', { ...RW, hint: '多人時填「多人如附」' }), one('c7', '是否改變及格狀態', ['否', '是']), T('c8', '教務會議名稱與日期', 'text', { ...R, showIf: is('c7', '是') }), A('c9', '更正原因')] },
    { id: 'finst', cat: '教務', code: 'AC-INST', name: '學生學雜費分期付款申請表', desc: '系所彙整後提出，經教務處、學務處審核，呈校長核決', flow: 'tninst', a1: '【表單呈報】擬請同意學生申請 {學年度} 學年度第 {學期} 學期學雜費分期延緩註冊', files: ['學生學雜費分期付款申請表（PDF）*'], fields: [
      N('n1', '提出方式', '每學期開學前由系所彙整後統一提出。核准後會通知主計室與總務處。'), T('c2', '系所', 'unit'), T('c3', '學年度', 'number'), one('c4', '學期', ['1', '2']), T('c5', '申請學生', 'table', { ...RW, columns: ['學制班別', '姓名', '學號'] }), A('c6', '申請原因', { required: false })] },
    { id: 'fhalf', cat: '教務', code: 'AC-HALF', name: '二一輔導紀錄單', desc: '學業成績不佳學生的輔導紀錄，由二級主管核決', flow: 'tnhalf', always: true, files: ['其他輔導資料'], fields: [
      T('c2', '學系', 'unit'), T('c3', '學生姓名'), T('c4', '學號'), D('c5', '面談日期'), T('c6', '面談時間', 'text', { ...R, hint: '例如 14:00' }), A('c7', '學業成績不佳原因'), A('c8', '輔導措施')] },
    { id: 'flab', cat: '教務', code: 'AC-LAB', name: '實驗（習）耗用材料變更表', desc: '變更已核定的實驗實習材料，經秘書室審核', flow: 'tnlab', files: ['變更表（Excel）*', '年度已核定的材料擬訂表（PDF）*'], fields: [
      T('c2', '開課單位', 'unit'), T('c3', '課程名稱'), T('c4', '變更項目', 'table', { ...RW, columns: ['材料名稱與規格', '原核定金額', '擬變更金額'] }), T('c5', '異動金額', 'number', { ...R, hint: '單位為元；減少時填負數' }), A('c6', '變更原因')] },
    /* 計畫經費 */
    { id: 'fplan', cat: '計畫經費', code: 'RD-PLAN', name: '計畫延期、變更、撤銷、轉移申請表', desc: '研究、校務研究與高教深耕計畫', flow: 'tnplan', scene: 'd1', items: { [RP]: '【表單呈報】長庚大學研究計畫延期、變更、撤銷、轉移申請表 {計畫案號}', [IR]: '【表單呈報】長庚大學校務研究計畫延期、變更、撤銷、轉移申請表 {計畫案號}', [HE]: '【表單呈報】高教深耕計畫延期、變更、撤銷、轉移申請表 {計畫案號}' },
      itemFiles: { [IR]: ['研究計畫審查通知單（核定版）*'], [HE]: ['高教深耕經費明細表（核定版）*'] }, files: ['其他相關資料（PDF）'], fields: [
      one('d1', '計畫別', PL, RW), pick(['校長', '研發長'], { off: [HE], derive: { field: 'd1', map: { [IR]: '校長' } }, hint: '研究計畫請依計畫規定選擇；校務研究計畫由校長核決' }), one('d2', '申請金額級距', [Q1, Q2, Q3, Q4], { ...RW, off: [RP, IR], hint: '依序由子計畫主持人、主任秘書、副校長、校長核決' }), one('d3', '子計畫', SUB, { ...RW, off: [RP, IR], showIf: is('d2', Q1), hint: '會送這個子計畫的主持人核決' }),
      one('d4', '申請項目', ['延期', '變更', '撤銷', '轉移']), flowUse(), ...plan(), A('p5', '申請事由', { hint: '說明重點；變更經費時請寫明原項目、新項目與金額' })] },
    { id: 'fbudg', cat: '計畫經費', code: 'RD-BUDG', name: '校務發展計畫預算變更申請單', desc: '不追加經費由主任秘書核決；需要追加由校長核決', flow: 'tnbudg', files: ['核定案號清單（PDF，標示擬變更部分）*'], fields: [
      one('d1', '是否需要追加經費', ['不需要', '需要'], RW), T('d2', '原核定項目', 'table', { ...RW, columns: ['核定案號／期別', '設備名稱', '數量', '單價', '總金額'] }), T('d3', '擬變更項目', 'table', { ...RW, columns: ['核定案號／期別', '設備名稱', '數量', '單價', '總金額'] }), T('d4', '異動金額', 'number', { ...R, hint: '單位為元；減少時填負數' }), D('d5', '請購單預定完成日'), D('d6', '預估驗收完成日'), A('d7', '變更原因')] },
    { id: 'fnstc', cat: '計畫經費', code: 'RD-NSTC', name: '國科會專題研究計畫變更申請表', desc: '須報請國科會審核的案件，由研發長核決', flow: 'tnrd', a1: '【表單呈報】國科會專題研究計畫變更申請表 {計畫案號}', files: ['其他相關附件（PDF）'], fields: [one('d1', '計畫類型', ['國科會研究學者計畫', '國科會其他計畫'], R), flowUse(), ...plan(), A('p5', '申請事由')] },
    { id: 'fbmrp', cat: '計畫經費', code: 'RD-BMRP', name: 'BMRP（OMRPD）補助申請表', desc: '延聘專家、參加學術會議、國內外進修', flow: 'tnbmrp', scene: 'd1', items: { [B1]: '【表單呈報】BMRP(OMRPD)補助延聘專家、參加學術會議、國內外進修申請表－研發長核決', ...Object.fromEntries([B2, B3, B4].map(k => [k, '【表單呈報】BMRP(OMRPD)補助延聘專家、參加學術會議、國內外進修申請表－校長核決'])) }, co: { [B2]: ['hr'], [B3]: ['hr'] },
      files: ['校務資訊系統列印的申請表（PDF）*', '其他相關附件（PDF）'], itemFiles: { [B3]: ['相關人員簽署的同意書*'] }, fields: [
      one('d1', '申請事由', BM, RW), pick(['研發長', '校長'], { derive: { field: 'd1', map: { [B1]: '研發長', [B2]: '校長', [B3]: '校長', [B4]: '校長' } } }), T('d2', 'BMRP 或 OMRPD 案號'), T('d3', '主持人'), T('d4', 'BMRP 申請單編號'),
      M('d5', '申請經費', { off: off(BM, B1), max: 20000, over: 0, limit: '必須大於 0 且不超過 2 萬元；超過時請改選另一種事由' }), M('d6', '申請經費', { off: off(BM, B2), over: 0, limit: '必須大於 0' }), M('d7', '申請經費', { off: [B1, B2], max: 50000, over: 0, limit: '必須大於 0 且不超過 5 萬元' }),
      D('d8', '開始日期'), D('d9', '結束日期'), T('d10', '地點', 'text', { ...R, off: [B3, B4] }), T('d11', '會議名稱', 'text', { ...RW, off: off(BM, B3) }), T('d12', '參加人員姓名與身分', 'text', { ...RW, off: off(BM, B3) }), T('d13', '受邀專家姓名與服務單位', 'text', { ...RW, off: off(BM, B4) }), A('d14', '申請內容說明')] },
    { id: 'ffrig', cat: '計畫經費', code: 'RD-FRIG', name: '研究用冰箱購置申請表', desc: '會簽總務處、環安室後，由研發長核決', flow: 'tnrd0', co: ['gen', 'ehs'], files: ['經費來源證明*', '冰箱規格型錄*', '空間規劃圖及審核同意佐證*', '固定資產佐證（汰舊換新時）'], fields: [
      T('d1', '申請人'), T('d2', '分機'), one('d3', '經費來源', ['研究計畫（含專帳）', '全校整體發展項目']), T('d4', '計畫案號或核定案號'), one('d5', '購置類別', ['增購', '汰舊換新']), T('d6', '預計減損年月', 'text', { ...R, showIf: is('d5', '汰舊換新'), hint: '例如 116 年 6 月' }),
      one('d7', '冰箱形式', ['直立式（-65℃ 至 -86℃）', '直立式（-20℃ 至 -40℃）', '臥式（-130℃ 至 -150℃）', '4℃ 冷藏櫃（單門）', '4℃ 冷藏櫃（雙門）', '4℃ 冷藏櫃（三門）', '4℃ 冰箱（一般家電）', '其他'], RW), T('d8', '其他形式說明', 'text', { ...R, showIf: is('d7', '其他') }), C('d9', '數量'), one('d10', '購入用途', ['研究室自用', '單位共用']), T('d11', '放置位置', 'text', { ...RW, hint: '大樓、樓層與研究室；須符合消防與逃生規定' })] },
    /* 產學 */
    { id: 'fcoop', cat: '產學', code: 'IC-COOP', name: '產學合作計畫申請表', desc: '10 萬元以下由技合長核決；超過 10 萬元由校長核決', flow: 'tntc10', files: ['產學合約書及其他附件（PDF）*'], fields: [
      T('d1', '合作對象'), T('p2', '計畫名稱', 'text', RW), T('d2', '計畫主持人'), T('d3', '主持人任職單位', 'unit'), D('d4', '計畫開始日'), D('d5', '計畫結束日'), M('d6', '人事費'), M('d7', '其他費用'), M('d8', '管理費'), M('q6', '計畫總金額', { over: 0, limit: '必須大於 0', hint: '單位為元，決定由誰核決' }), one('d9', '已完成 SDGs 線上調查', ['是', '否'], { ...R, deny: ['否'], limit: '：請先完成調查再送出' })] },
    { id: 'freac', cat: '產學', code: 'IC-REAC', name: '產學合作計畫反應單', desc: '反應計畫執行中的需求，由校長或技合長核決', flow: 'tntcp', a1: '【表單呈報】產學合作計畫反應單 {計畫案號}', files: ['合約書及其他附件（PDF）*'], fields: [pick(['技合長', '校長'], { hint: '不確定時請先洽技合處' }), ...plan(), A('p5', '反應事由')] },
    { id: 'fclos', cat: '產學', code: 'IC-CLOS', name: '產學合作計畫結案提報表', desc: '結案與結餘款轉移，由技合長核決', flow: 'tntc', scene: 'd1', items: { 有: '【表單呈報】產學合作計畫結案提報表暨結案餘款轉移申請表 {計畫案號}', 無: '【表單呈報】產學合作計畫結案提報表 {計畫案號}' }, files: ['研究經費收支明細表（PDF）*'], fields: [
      one('d1', '有沒有結餘款', ['有', '無'], RW), T('p1', '計畫案號'), T('p2', '計畫名稱', 'text', RW), T('d2', '合作對象'), one('d3', '委託單位已同意驗收結案', ['是', '否'], { ...R, deny: ['否'], limit: '：委託單位同意後才能結案' }), M('d4', '結餘款金額', { off: ['無'], over: 0, limit: '必須大於 0' }), T('d5', '轉入的個人 QCRPD 專戶', 'text', { ...R, off: ['無'] })] },
    { id: 'fqcrp', cat: '產學', code: 'IC-QCRP', name: 'QCRPD 學術交流經費動支申請表', desc: '2 萬元以下由技合長核決；超過 2 萬元由校長核決', flow: 'tntc2', a1: '【表單呈報】個人產學合作專戶(QCRPD)學術交流經費動支申請表 {計畫案號}', files: ['其他相關附件（PDF）'], fields: [T('p1', '計畫案號', 'text', { ...R, hint: 'QCRPD 開頭的專戶案號' }), T('d1', '計畫主持人'), T('d2', '使用人'), M('q6', '申請金額', { over: 0, limit: '必須大於 0', hint: '單位為元，決定由誰核決' }), A('d3', '動支用途說明')] },
    { id: 'fpilo', cat: '產學', code: 'IC-PILO', name: '先導型專案委託單', desc: '含計程車申請。2 萬元以下由技合長核決；超過 2 萬元由校長核決', flow: 'tntc2', files: ['其他相關附件（PDF）'], fields: [T('d1', '委託單位'), T('d2', '專案名稱'), one('d3', '是否包含計程車申請', ['否', '是']), M('q6', '專案金額', { over: 0, limit: '必須大於 0', hint: '單位為元，決定由誰核決' }), A('d4', '委託內容說明')] },
    { id: 'fback', cat: '產學', code: 'IC-BACK', name: '教師兼職回饋金申請表', desc: '經技合處審核，由校長核決', flow: 'tntcs', files: ['兼職合約書及其他附件（PDF）*', '校長核准的專任教師兼職申請單（沒有時請說明）'], fields: [T('d1', '教師姓名'), T('d2', '合作對象'), T('p2', '計畫名稱', 'text', RW), M('d3', '學術回饋金', { over: 0, limit: '必須大於 0' }), A('d4', '補充說明', { required: false, hint: '沒有兼職申請單時，請在這裡說明' })] },
    { id: 'favoi', cat: '產學', code: 'IC-AVOI', name: '國科會產學合作計畫利益迴避說明表', desc: '經技合處審核，由校長核決', flow: 'tntcs', files: ['主持人與共同主持人親簽的切結書（PDF）*', '其他相關資料（PDF）'], fields: [N('n1', '切結書', '計畫主持人和共同主持人親簽後，正本請繳交技合處。'), T('d1', '合作對象'), T('p2', '計畫名稱', 'text', RW), T('d2', '計畫主持人'), T('d3', '共同主持人', 'text', {}), D('d4', '執行開始日'), D('d5', '執行結束日')] },
    /* 實習 */
    { id: 'fabro', cat: '實習', code: 'IN-ABRO', name: '學生赴境外實習申請表', desc: '經技合處審核，由校長核決', flow: 'tntcs', files: ['學生切結書及監護人同意書（PDF）*'], fields: [T('d1', '系所', 'unit'), T('d2', '實習國家或地區'), T('d3', '實習機構'), D('d4', '實習開始日'), D('d5', '實習結束日'), C('d6', '學生人數'), T('d7', '學生名單', 'table', { ...RW, columns: ['姓名', '學號', '年級'] }), A('d8', '申請內容說明')] },
    { id: 'finsu', cat: '實習', code: 'IN-INSU', name: '校外實習保險申請表', desc: '由技合長核決', flow: 'tntc', files: ['實習合作機構審查表或實習計畫書（PDF）*', '校外實習團體保險投保清冊（Excel）*'], fields: [N('n1', '個人資料', '學生的身分證字號等投保資料請只放在投保清冊。'), T('d1', '系所', 'unit'), T('d2', '實習機構', 'text', RW), C('d3', '投保學生人數'), D('d4', '保險開始日'), D('d5', '保險結束日'), A('d6', '補充說明', { required: false })] },
    /* 國際 */
    { id: 'fmou', cat: '國際', code: 'IA-MOU', name: '簽訂合作備忘錄申請書', desc: '與外國、大陸或港澳地區學術機構簽訂', flow: 'tnmou', scene: 'd1', items: Object.fromEntries([FR, CN, HK].map(k => [k, '【表單呈報】與境外學術機構簽訂合作備忘錄申請書－{境外學術機構名稱}'])), files: ['合作備忘錄電子檔（Word）*'], itemFiles: { [CN]: ['與大陸地區學校合作行為申報表（Word）*', '大陸地區學校簡介（Word）*'] }, fields: [
      one('d1', '機構所在地區', [FR, CN, HK], RW), pick(['國際長', '校長'], { derive: { field: 'd1', map: { [CN]: '校長', [HK]: '國際長' } }, hint: '外國機構兩種都可能適用，請先洽國際處' }), T('d2', '境外學術機構名稱', 'text', RW), D('d3', '合作開始日'), D('d4', '合作結束日'), one('d5', '合作層級', ['系', '中心', '院', '校']), one('d6', '是否有學分', ['有', '無']), A('d7', '合作項目'),
      T('d8', '校內合作發起人'), T('d9', '發起人單位', 'unit'), T('d10', '校內後續聯絡人'), T('d11', '聯絡人單位', 'unit'), T('d12', '對方機構聯絡人'), T('d13', '對方電子郵件'), A('d14', '機構簡介與合作效益', { hint: '例如世界大學排名、QS 排名，以及合作帶來的效益' })] },
    { id: 'fvisi', cat: '國際', code: 'IA-VISI', name: '大陸地區專業人士來台入境資料送件申請單', desc: '經國際處審核，由校長核決', flow: 'tnias', files: ['入出臺灣地區申請書*', '保證書*', '活動計畫書及行程表*', '邀請函*', '在職、在學或專業造詣證明*', '團體名冊（個人申請免附）', '委託書*', '其他證明文件（視個案）'], fields: [
      N('n1', '個人資料', '證件號碼等資料請只放在附件。'), T('d1', '來訪者姓名'), T('d2', '服務或就讀機構'), T('d3', '職稱'), T('d4', '接待單位', 'unit'), T('d5', '校內邀請人'), D('d6', '來台日期'), D('d7', '離台日期'), A('d8', '活動事由')] },
    { id: 'fexch', cat: '國際', code: 'IA-EXCH', name: '境外姊妹校短期交換生來校申請表', desc: '經國際處審核，由國際長核決', flow: 'tnia', files: ['學生名冊（姓名、國籍、性別、住宿需求）*', '申請文件'], fields: [
      T('d1', '接待系所', 'unit'), T('d2', '姊妹校名稱'), one('d3', '來訪性質', ['短期交流', '實驗室學習', '短期課程', '其他']), T('d4', '其他性質說明', 'text', { ...R, showIf: is('d3', '其他') }), T('d5', '男生人數', 'number'), T('d6', '女生人數', 'number'), D('d7', '來校開始日'), D('d8', '來校結束日'), T('d9', '系所聯絡人或教師'), one('d10', '系所已完成審查並安排接待', ['是', '否'], { ...R, deny: ['否'], limit: '：請先完成審查與安排' }), T('d11', '申請文件連結', 'text', { ...W, hint: '文件放在雲端時才填' })] },
    /* 圖書館 */
    { id: 'fshow', cat: '圖書館', code: 'LB-SHOW', name: '圖書館展示空間借用申請表', desc: '由圖書館長核決', flow: 'tnlib', files: ['展示活動計畫書（視個案）'], fields: [N('n1', '送出前', '可以先到圖書館網頁的行事曆，查看空間是否已有安排。'), T('d1', '活動名稱', 'text', RW), T('d2', '借用展示空間'), T('d3', '展示標題'), D('d4', '開始日期'), T('d5', '開始時間', 'text', { ...R, hint: '例如 09:00' }), D('d6', '結束日期'), T('d7', '結束時間', 'text', { ...R, hint: '例如 17:00' }), A('d8', '展示內容說明')] },
    { id: 'fbook', cat: '圖書館', code: 'LB-BOOK', name: '圖書館課程指定用書借用申請表', desc: '寒暑假期間借用，由圖書館長核決', flow: 'tnlib', fields: [N('n1', '送出時間', '請在借用開始的前三個工作天送出。每次最多借 30 天，沒有人申請時可以再借，最晚到開學前一日。'), T('d1', '教師姓名'), T('d2', '借用書籍', 'table', { ...RW, columns: ['書名', '條碼號（14 碼）'] }), D('d3', '借用開始日'), D('d4', '借用結束日'), A('d5', '借用需求說明')] },
    /* 文書：通用公文 */
    { id: 'fseal', cat: '一般公文', code: 'SEAL', name: '用印申請單', desc: '蓋用印信由校長核決；學院實習合約由院長核決', flow: 'tnseal', scene: 'd1', always: true, items: { [SEAL]: '【表單呈報】蓋用印信申請單', [INT]: '【表單呈報】實習合約用印申請單' }, co: { [INT]: ['tc'] }, itemFiles: { [SEAL]: ['相關會議紀錄（視個案）'], [INT]: ['來函（PDF，如有）'] }, files: ['要用印的文件（PDF）*'], fields: [
      N('n1', '核准後', '請把公文影本和要蓋印的實體文件送秘書室辦理。'), one('d1', '用印類別', [SEAL, INT], RW), pick(['校長', '院長'], { derive: { field: 'd1', map: { [SEAL]: '校長', [INT]: '院長' } } }), T('d2', '用印內容', 'table', { ...RW, columns: ['文件名稱', '印信名稱', '每份章數', '份數', '位置（頁碼）'] }), A('d3', '申請事由'),
      one('d4', '是否為契約', YN, { ...R, off: [INT] }), T('d5', '契約性質', 'text', { ...R, off: [INT], showIf: is('d4', '是') }), T('d6', '契約總金額', 'number', { ...R, off: [INT], showIf: is('d4', '是'), hint: '單位為元；沒有金額填 0' }), M('d7', '單一機構實習費', { off: [SEAL], max: 20000, over: -1, limit: '不能超過 2 萬元；超過時請改用蓋用印信', hint: '單位為元；沒有費用填 0' }),
      D('d8', '契約開始日', { ...R, showIf: no('d4', '否') }), D('d9', '契約結束日', { ...R, showIf: no('d4', '否') })] },
    { id: 'fdisp', cat: '一般公文', code: 'DISP', name: '文書收發單', desc: '公函發文後結案，由一級主管核決', flow: 'tnhead', a1: '【表單呈報】文書收發單 {檔號}－{發文公函主旨}', files: ['文書收發單（PDF）*', '已核文號的公函稿（PDF）*', '已用印或已電子發文的發文函（PDF）*'], fields: [
      T('d1', '檔號'), one('d2', '公函密等是否為機密', ['否', '是'], { ...R, deny: ['是'], limit: '：機密公函請用書面結案' }), T('d3', '發文公函主旨', 'text', RW), D('d4', '發文日期'), one('d5', '發文方式', ['紙本', '電子']), T('d6', '受文者', 'text', RW)] },
    /* 校務 */
    { id: 'fprop', cat: '校務', code: 'SA-PROP', name: '行政／校務會議提案表', desc: '經秘書室審核，由主任秘書核決', flow: 'tnsec', scene: 'd1', items: { 行政會議: '【表單呈報】行政會議提案表－{提案單位}', 校務會議: '【表單呈報】校務會議提案表－{提案單位}' }, files: ['修正案條文對照表（PDF 與 Word，修正規章時）', '修正案全文（PDF 與 Word，修正規章時）', '規章辦法異動生效檢核表（Word，修正規章時）'], fields: [one('d1', '會議別', ['行政會議', '校務會議'], RW), T('d2', '提案單位', 'unit'), one('d3', '是否訂定或修正規章', YN), A('d4', '案由'), A('d5', '說明')] },
    { id: 'faudi', cat: '校務', code: 'SA-DATA', name: '校務資料庫／教育部獎補助表冊查核結果彙整表', desc: '經秘書室審核，由主任秘書核決', flow: 'tnsec', scene: 'd1', items: { 校務資料庫: '【表單呈報】校務資料庫表冊查核結果彙整表－{填報單位}', 教育部獎補助: '【表單呈報】教育部獎補助表冊查核結果彙整表－{填報單位}' }, files: ['資料檢核表（Word）*'], fields: [
      one('d1', '表冊別', ['校務資料庫', '教育部獎補助'], RW), T('d2', '填報單位', 'unit'), T('d3', '本期查核表冊數', 'number'), T('d4', '差異 5% 以內的表冊數', 'number'), T('d5', '差異超過 5% 的表冊數', 'number'), T('d6', '差異超過 5% 的說明與改善建議', 'table', { ...RW, columns: ['表冊名稱', '差異情形', '原因與改善建議'], showIf: gt('d5', '0') }), T('d7', '佐證資料網址', 'text', RW)] },
    { id: 'fctrl', cat: '校務', code: 'SA-CTRL', name: '內部控制制度執行提報表', desc: '每月提報，由一級主管核決並通知秘書室', flow: 'tnheadn', always: true, a1: '【表單呈報】內部控制制度 {提報月份} 月執行提報表－{提報單位}', files: ['自主檢查表（PDF 與 Word）*'], fields: [T('d1', '提報單位', 'unit'), one('d2', '提報月份', ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']), T('d3', '檢查項目數', 'number'), T('d4', '符合規定項數', 'number'), T('d5', '不符合項數', 'number'), A('d6', '不符合項目的改善情形', { showIf: gt('d5', '0') })] },
    { id: 'fself', cat: '校務', code: 'SA-SELF', name: '自主檢查異常明細表（ERP）', desc: '由一級主管核決', flow: 'tnhead', a1: '【表單呈報】{檢查類別}類自主檢查異常明細表', files: ['ERP 異常明細*'], fields: [T('d1', '檢查類別', 'text', { ...R, hint: '例如 採購、財產' }), T('d2', '檢查年月', 'text', { ...R, hint: '例如 116 年 1 月' }), T('d3', '異常明細', 'table', { ...RW, columns: ['異常項目', '原因', '改善措施', '預定完成日'] })] },
    { id: 'fdesi', cat: '校務', code: 'SA-DESI', name: '設計中心工作委託單', desc: '一般部門由二級主管核決；國科會計畫由計畫主持人核決', flow: 'tndesi', scene: 'd1', always: true, items: { [GEN]: '【表單呈報】設計中心工作委託單－{委託類別}－{委託項目}', [NSC]: '【表單呈報】設計中心工作委託單－{委託類別}－{委託項目}' }, files: ['設計服務中心委託單（PDF）*'], itemFiles: { [NSC]: ['計畫核定清單（PDF）*'] }, fields: [
      N('n1', '送出前', '請先電話通知設計中心。'), one('d1', '經費負擔', [GEN, NSC], RW), T('d2', '計畫主持人', 'users', { ...RW, off: [GEN], hint: '只選一位，由這位主持人核決' }), one('d3', '委託類別', ['設計', '印刷', '設計與印刷']), T('d4', '委託項目'), T('d5', '規格與數量', 'text', { ...R, hint: '例如 A1，3 張' }), T('d6', '成本負擔部門代號', 'text', { ...R, off: [NSC] }), T('d7', '計畫案號與費用代號', 'text', { ...R, off: [GEN] }), A('d8', '委託說明')] }];

  const S = (id, label, type = 'select', options) => ({ id, label, type, ...(options ? { options: [...options] } : {}) }), S5 = S('xa5', '建議會簽單位', 'units'), S11 = S('xk11', '核准後也通知', 'users'), S15 = S('xk15', '秘書室建議會簽單位', 'units'), SQ = S('xq6', '金額', 'number'), SP = S('xp4', '是否涉及經費流用', 'select', USE);
  const s20 = (...o) => S('xk20', '由誰核決', 'select', o), ret = { allowReturn: true, allowAdd: true };
  const un = (id, name, u, level = 3, o) => ({ id, name, type: 'unit', from: 'fixed', unit: u, level, rules: [], ...ret, biz: true, ...o }), sec = (level, o) => ({ ...un('c5', '秘書室', 'secd', level), biz: undefined, coField: 'xk15', coAt: 2, coTo: 'match', skipOwn: true, ...o });
  const who = (id, name, o) => ({ id, name, type: 'person', ...ret, ...o }), ACC = { id: 'c8', name: '會簽主計室', type: 'counter', from: 'fixed', units: ['acc'], mode: 'parallel', coTo: 'match', recheck: true, ...ret, when: is('xp4', '涉及') };
  const st = (mid, o = {}) => JSON.parse(JSON.stringify([{ id: 'c1', name: '文件編號', type: 'auto', action: 'number' }, { id: 'c2', name: '主管審核', type: 'chain', level: 3, rules: [], ...ret, ...o.head },
    { id: 'c3', name: '會簽', type: 'counter', from: 'field', field: 'xa5', mode: 'parallel', coTo: 'match', recheck: true, ...ret, when: { field: 'xa5', op: 'filled' } }, ...mid,
    { id: 'c6', name: '分送收件者', type: 'auto', action: 'grant', userField: 'xk11', ...(o.units ? { units: o.units } : {}) }, { id: 'c7', name: '結案通知', type: 'auto', action: 'notify' }]));
  const F = (id, name, mid, o = {}) => { const top = mid.some(s => s.coField); return { id, name, slots: [...(o.slots || []), S5, ...(top ? [S15] : []), S11], flow: st(mid, o) }; };
  const NO = { head: { name: '主管核決' } };
  const FLOWS = [
    F('tnweb', '入口網頁異動流程', [un('c4', '資訊中心審核', 'it'), sec(2, { name: '秘書室審核', when: is('xw1', NEWS) }), who('c9', '行銷長核決', { user: 'u45', when: is('xw1', NEWS) })], { slots: [S('xw1', '異動型態', 'select', [NEWS, LINK])] }),
    F('tnit2', '資訊中心組長核決流程', [un('c4', '資訊中心核決', 'itnet', 2)], { head: { level: 2 } }),
    F('tnacad', '教務長核決流程', [un('c4', '教務處核決', 'reg')]),
    F('tninst', '教務處、學務處審核後呈校長流程', [un('c4', '教務處審核', 'reg'), un('c9', '學務處審核', 'sa'), sec(4)], { units: ['acc', 'gen'] }),
    F('tnhalf', '二級主管核決並通知註冊組流程', [], { ...NO, head: { level: 2, name: '主管核決' }, units: ['reg'] }),
    F('tnlab', '二級主管審核後由秘書室審查流程', [sec(2, { name: '秘書室審查' })], { head: { level: 2 } }),
    F('tnplan', '計畫變更流程', [ACC, un('c4', '研發處審核', 'rd', 3, { when: is('xd1', RP) }), un('c9', '校務研究中心審核', 'ir', 3, { when: is('xd1', IR) }), sec(4, { when: is('xk20', '校長') }),
      { ...sec(3), id: 'c10', name: '秘書室（高教深耕）', rules: [{ ...is('xd2', Q4), level: 4 }, { ...is('xd2', Q1), level: 2 }], when: is('xd1', HE) }, who('c11', '副校長核決', { user: 'u25', when: is('xd2', Q3) }), who('c12', '子計畫主持人核決', { from: 'field', field: 'xd3', hosts: HOSTS, when: is('xd2', Q1) })],
      { slots: [S('xd1', '計畫別', 'select', PL), s20('校長', '研發長'), S('xd2', '申請金額級距', 'select', [Q1, Q2, Q3, Q4]), S('xd3', '子計畫', 'select', SUB), SP] }),
    F('tnbudg', '預算變更流程', [sec(3, { rules: [{ ...is('xd1', '需要'), level: 4 }] })], { slots: [S('xd1', '是否需要追加經費', 'select', ['不需要', '需要'])] }),
    F('tnrd', '研發長核決流程（可會簽主計室）', [ACC, un('c4', '研發處核決', 'rd')], { slots: [SP], units: ['acc'] }),
    F('tnrd0', '研發長核決流程', [un('c4', '研發處核決', 'rd')]),
    F('tnbmrp', '研發長或校長核決流程', [un('c4', '研發處審核', 'rd'), sec(4, { when: is('xk20', '校長') })], { slots: [s20('研發長', '校長')] }),
    F('tntc', '技合長核決流程', [un('c4', '技合處核決', 'tc')]),
    F('tntcp', '技合長或校長核決流程', [un('c4', '技合處審核', 'tc'), sec(4, { when: is('xk20', '校長') })], { slots: [s20('技合長', '校長')] }),
    F('tntcs', '技合處審核後呈校長流程', [un('c4', '技合處審核', 'tc'), sec(4)]),
    F('tntc2', '技合處流程（超過 2 萬元呈校長）', [un('c4', '技合處審核', 'tc'), sec(4, { when: gt('xq6', '20000') })], { slots: [SQ] }),
    F('tntc10', '技合處流程（超過 10 萬元呈校長）', [un('c4', '技合處審核', 'tc'), sec(4, { when: gt('xq6', '100000') })], { slots: [SQ] }),
    F('tnmou', '國際長或校長核決流程', [un('c4', '國際處審核', 'intl'), sec(4, { when: is('xk20', '校長') })], { slots: [s20('國際長', '校長')] }),
    F('tnias', '國際處審核後呈校長流程', [un('c4', '國際處審核', 'intl'), sec(4)]),
    F('tnia', '國際長核決流程', [un('c4', '國際處核決', 'intl')], { units: ['gen', 'sec'] }),
    F('tnlib', '圖書館長核決流程', [un('c4', '圖書館核決', 'lib')]),
    F('tnseal', '用印流程', [sec(4, { when: is('xk20', '校長') })], { slots: [s20('校長', '院長')], units: ['secd'] }),
    F('tnhead', '一級主管核決流程（通知總務處）', [], { ...NO, units: ['gen'] }),
    F('tnheadn', '一級主管核決流程（通知秘書室）', [], { ...NO, units: ['secd'] }),
    F('tnsec', '主任秘書核決流程', [sec(3)]),
    F('tndesi', '設計中心委託流程', [who('c9', '計畫主持人核決', { from: 'field', field: 'xd2', when: is('xd1', NSC) })], { slots: [S('xd1', '經費負擔', 'select', [GEN, NSC]), S('xd2', '計畫主持人', 'users')], head: { level: 2, when: is('xd1', GEN), name: '主管核決' }, units: ['dc'] })];
  /* 外來公文（使用者 2027-01-02 指示）：簽辦外機關來文的專用表單，取代收到來文後另開簽呈或便簽。
     inn 欄位由來文帶入並鎖定；「由誰核決」由總收發分文時決定。會簽、退回、加簽、代理、改呈都沿用現有流程 */
  const TOP = ['一級主管', '主任秘書', '校長'], from = (id, label, type, inn, o) => T(id, label, type, { inn, ...o });
  const INF = { id: 'fin', cat: '一般公文', code: 'INCOMING', name: '外來公文簽辦單', desc: '簽辦外機關來文，從分給你的來文開始', flow: 'tnin', a1: '【外來公文】{來文主旨}', fields: [
    H('h1', '來文資料'), from('s1', '來文機關', 'text', 'from'), from('s2', '來文字號', 'text', 'sendNo'), from('s3', '來文日期', 'date', 'date'), from('s4', '檔號', 'text', 'no'),
    from('s5', '來文主旨', 'text', 'subject', W), from('s6', '來文說明', 'textarea', 'body', W), from('s7', '預定完成日', 'date', 'due'), one('k20', '由誰核決', TOP, { ...R, inn: 'level' }),
    H('h2', '擬辦'), one('d1', '辦理方式', ['存查', '函復', '轉知', '配合辦理'], RW), { ...N('n1', '函復', '核決後，這件來文會回到你的待辦，再開公函回覆。'), showIf: is('d1', '函復') }, { ...N('n2', '轉知', '請在「更多選項」的「核准後也通知」選擇對象，核決後系統會自動通知。'), showIf: is('d1', '轉知') }, A('d2', '擬辦意見')] };
  root.demoIn = db => root.addDocs(structuredClone(db), structuredClone([INF]), [F('tnin', '外來公文流程（一級主管、主任秘書或校長核決）', [sec(3, { rules: [{ ...is('xk20', '校長'), level: 4 }], when: no('xk20', '一級主管') })], { slots: [s20(...TOP)] })]);
  root.MORE_FORMS = FORMS.map(f => f.id);

  root.demoMore = function (db0, only) {
    const E = root.Engine, db = structuredClone(db0), addU = u => { if (!E.by(db.units, u.id)) db.units.push(u); }, addP = p => { if (!E.by(db.users, p.id)) db.users.push(p); };
    [unit('itnet', '網路服務組', 'it'), unit('rd', '研發處', 'pres'), unit('tc', '技術合作處', 'pres'), unit('lib', '圖書館', 'pres'), unit('ir', '校務研究中心', 'pres'), unit('sa', '學生事務處', 'pres'), unit('ehs', '環安室', 'pres'), unit('dc', '設計服務中心', 'pres'), unit('intl', '國際處', 'pres')].forEach(addU);
    [user('u34', 'itnet', '網路服務組窗口', 1, { window: true }), user('u35', 'itnet', '網路服務組組長', 2, { manager: true }), user('u36', 'rd', '研發處窗口', 1, { window: true }), user('u37', 'rd', '研發長', 3, { manager: true }), user('u38', 'tc', '技合處窗口', 1, { window: true }), user('u39', 'tc', '技合長', 3, { manager: true }),
      user('u40', 'lib', '圖書館窗口', 1, { window: true }), user('u41', 'lib', '圖書館館長', 3, { manager: true }), user('u42', 'ir', '校務研究中心窗口', 1, { window: true }), user('u43', 'ir', '校務研究中心主任', 3, { manager: true }), user('u44', 'sa', '學務處窗口', 1, { window: true }), user('u46', 'sa', '學務長', 3, { manager: true }),
      user('u45', '', '行銷長', 3), user('u47', 'ehs', '環安室窗口', 1, { window: true }), user('u48', 'ehs', '環安室主任', 3, { manager: true }), user('u49', 'dc', '設計中心窗口', 1, { window: true }),
      user('u29', 'intl', '國際處承辦', 1, { window: true }), user('u30', 'intl', '國際長', 3, { manager: true }), user('u31', '', '子計畫三主持人（待指定）', 3), user('u32', '', '子計畫四主持人（待指定）', 3), user('u33', '', '子計畫五主持人（待指定）', 3)].forEach(addP);
    const forms = FORMS.filter(f => !only || only.includes(f.id)), need = forms.map(f => f.flow);
    return root.addDocs(db, forms, structuredClone(FLOWS.filter(w => need.includes(w.id))));
  };
})(typeof window === 'undefined' ? globalThis : window);
