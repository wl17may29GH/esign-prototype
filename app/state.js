/* 目前的資料（db）與畫面狀態（ui）：讀取、存檔、查詢人員與單位 */

let S = null;
let last = '';
let err = '';
let undo = [];
let bad = [];
let prev = null;

try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!S?.db || S.db.schema !== 1) S = { db: makeSeed(), ui: freshUi() };
const upBad = upgrade(S);
let db, ui;
const bind = () => { db = S.db; ui = S.ui; };
bind();

/* 存檔失敗時一直提醒到存成功為止，並收掉「已送出」這類訊息，避免誤以為已經保存 */
let saveBad = false;

function save() {
  const was = saveBad;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    saveBad = false;
  } catch (e) {
    saveBad = true;
    $('toast').innerHTML = '';
    if (!was) console.warn('存檔失敗：' + e.message);
  }
  if (saveBad !== was) warnBar();
}

function warnBar() {
  $('warn').innerHTML = saveBad
    ? `<p>` +
        `<b>內容沒有存進瀏覽器</b>，重新整理或關閉這一頁後，剛才的操作會消失。請先不要關閉，清出瀏覽器的儲存空間後再試。</p>` +
        `${btn('resave', '再試一次')}`
    : upBad.length
    ? `<p><b>部分示範資料沒有更新完成</b>，原有內容都保留，下次開啟時會再試。</p>${btn('upok', '知道了')}`
    : '';
}

/* 換成新資料後就不能再「復原」到更早的狀態，避免抹掉後台紀錄 */
const setDb = d => {
  S.db = d;
  db = d;
  prev = null;
};

const mk = p => p + (++db.n);
const user = id => by(db.users, id);
const unit = id => by(db.units, id);
const me = () => user(ui.me) || db.users[0];
