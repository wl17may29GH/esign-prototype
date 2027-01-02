/* 固定的名稱、選單與畫面狀態的初始值 */

/* 平台版本：原型階段用 0.大改.小改，規則與各版內容見 CHANGELOG.md */
const APP_VER = '0.13.0';

/* 網址帶 ?uitest 時改用另一份資料，畫面測試不會動到平常使用的內容 */
const BOX = new URLSearchParams(location.search).has('uitest') ? '-test' : '';

const E = Engine;
const KEY = 'esign-proto-1' + BOX;
const $ = i => document.getElementById(i);
const by = E.by;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const FT = {
  text: '短文字',
  textarea: '長文字',
  number: '數字',
  date: '日期',
  select: '選一項',
  checks: '可選多項',
  unit: '單位',
  units: '多個單位',
  users: '多位人員',
  table: '明細表',
  file: '附件',
  heading: '段落標題',
  note: '說明文字',
  sys: '系統帶入',
  colog: '會簽意見表'
};

const ST = { chain: '主管逐級簽核', unit: '交給單位辦理', counter: '多單位會簽', person: '指定人員簽核', auto: '系統自動' };

const AU = { number: '取得公文編號（送出時已取號，可省略）', grant: '分送其他人查閱', notify: '通知所有簽核人員' };
const CS = { running: '進行中', returned: '等你修正', done: '已核決', withdrawn: '已撤案' };

const NAV = {
  todo: '輪到我',
  new: '開新公文',
  track: '追蹤與查閱',
  self: '個人設定',
  rxin: '電子收文',
  rxout: '電子發文',
  forms: '設計表單',
  flows: '設計流程',
  publish: '發布公文',
  biz: '業管單位',
  mail: '郵件通知',
  windows: '收件窗口',
  restore: '公文還原',
  org: '單位與人員',
  consent: '個資同意書',
  audit: '後台紀錄'
};
const ADMIN = {
  rxin: ['doc'],
  rxout: ['doc'],
  forms: ['form'],
  flows: ['form'],
  publish: ['form'],
  biz: ['sys', 'form'],
  mail: ['sys', 'form'],
  windows: ['win'],
  restore: ['sys'],
  org: ['sys'],
  consent: ['sys'],
  audit: ['sys']
};

const DS = { live: '使用中', stale: '有修改還沒發布', new: '還沒發布', off: '已停用' };
const SLOT = ['select', 'number', 'text', 'date', 'checks', 'unit', 'units', 'users'];

const freshUi = () => ({
  v: 2,
  me: 'u1',
  q: '',
  st: '',
  fill: {},
  act: {},
  seen: {},
  sel: '',
  tab: 'edit',
  cs: null,
  apply: null,
  form: null,
  flow: null,
  doc: null,
  paste: '',
  json: '',
  ins: null
});
