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

/* raw：這個分頁最後一次存入或讀到的內容，用來判斷其他分頁有沒有更新過 */
let raw = '';
try { raw = localStorage.getItem(KEY) || ''; } catch {}
let pulling = false;

function save() {
  if (pulling) return;
  const was = saveBad;
  stamp();
  try {
    const j = JSON.stringify(S);
    localStorage.setItem(KEY, j);
    raw = j;
    saveBad = false;
  } catch (e) {
    saveBad = true;
    $('toast').innerHTML = '';
    if (!was) console.warn('存檔失敗：' + e.message);
  }
  if (saveBad !== was) warnBar();
  showSaved();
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

/* 填寫中的內容：開新公文存在 ui.fill，簽核意見與補填內容存在 ui.acts。
   簽核草稿以「帳號｜公文｜關卡」分開，切到別頁或別件再回來都還在；送出或換關後清掉 */
const actKey = () => {
  const c = ui.cs && by(db.cases, ui.cs), t = c && mineT(c);
  return t ? [ui.me, c.id, t.id].join('|') : '';
};
let actOf = '';

function syncAct() {
  const l = ui.acts ||= {}, k = actKey();
  for (const x of Object.keys(l)) {
    const [, c, t] = x.split('|');
    if (by(by(db.cases, c)?.tasks || [], t)?.status === 'open') continue;
    delete l[x];
    if (ui.at) delete ui.at[x];
  }
  if (k) ui.act = l[k] ||= actOf && actOf !== k ? {} : ui.act;
  else if (actOf) ui.act = {};
  actOf = k;
}

/* 記下草稿最後一次改動的時間，顯示「已自動儲存」 */
const draftKey = () => page() === 'new' && ui.apply ? [ui.me, 'fill', ui.apply].join('|') : actKey();
let snap = {};
let synced = false;

function stamp() {
  const k = draftKey(), j = k && JSON.stringify(k === actKey() ? ui.act : ui.fill[ui.apply]);
  if (k && snap.k === k && snap.j !== j) {
    (ui.at ||= {})[k] = Date.now();
    synced = false;
  }
  snap = { k, j };
}

const unstamp = k => { if (ui.at) delete ui.at[k]; snap = {}; };

function savedText() {
  if (saveBad) return '還沒有儲存，請先不要關閉這一頁';
  const t = ui.at?.[draftKey()];
  return synced ? '已載入另一個分頁的最新內容' : t ? `已自動儲存 ${when(t)}` : '內容會自動存成草稿';
}

const savedLine = () => `<p class="mute sv" style="margin:0.625rem 0 0">${savedText()}</p>`;
const showSaved = () => document.querySelectorAll('.sv').forEach(x => { x.textContent = savedText(); });

/* 同一個瀏覽器開了多個分頁：其他分頁存檔後，載入最新資料與草稿，只保留自己目前看的畫面，避免互相覆蓋。
   這裡重畫時不存檔，否則兩個分頁會一直互相觸發 */
const SHARED = ['fill', 'fills', 'acts', 'at', 'stage', 'prefs', 'seen'];

function pullTab() {
  if (saveBad) return;
  let j, n;
  try { j = localStorage.getItem(KEY); if (!j || j === raw) return; n = JSON.parse(j); } catch { return; }
  if (n?.db?.schema !== 1 || !n.ui) return;
  const own = ui, got = n.ui, same = got.me === own.me && !got.on === !own.on;
  raw = j;
  S = n;
  if (same) {
    S.ui = own;
    for (const k of SHARED) if (got[k] === undefined) delete own[k]; else own[k] = got[k];
  }
  bind();
  prev = null;
  undo = [];
  snap = {};
  synced = same;
  prefFor = null;
  if (ui.cs && !by(db.cases, ui.cs)) ui.cs = null;
  if (!same) {
    actOf = '';
    bad = [];
    err = '';
    closeDlg();
    if (history.state?.cs) history.replaceState(null, '');
    toast(ui.on ? `另一個分頁已切換為「${me().name}」` : '你已在另一個分頁登出');
  }
  pulling = true;
  try { render(); } finally { pulling = false; }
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
