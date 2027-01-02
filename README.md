# node 電子核簽平台（測試版原型）

Electronic Approval Platform｜Review, Routing & Management

重構線上核簽系統的前端原型。**不是校方正式系統**：單位、人員與公文都是示範，資料只存在瀏覽器的 `localStorage`，請勿輸入真實公文或個資。

線上測試版：https://wl17may29gh.github.io/esign-prototype/

## 執行

純 HTML / CSS / JS，不需要安裝套件或建置：

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

- 原型：http://localhost:8765/
- 引擎測試：http://localhost:8765/tests/（在瀏覽器執行，不需要 Node）
- 畫面測試：http://localhost:8765/tests/ui.html（實際點選與輸入，使用獨立資料，不影響平常的內容）

## 檔案

| 檔案 | 用途 |
| :--- | :--- |
| `engine.js` | 簽核引擎：條件、流程、會簽、加簽、退回、代理、催辦、編號、發布。只處理資料，不碰畫面 |
| `seed.js` | 示範的單位、人員、表單、流程與案件 |
| `forms.js` | 依秘書室網頁整理的 37 張獨立表單與流程，以及外來公文簽辦單 |
| `mail.js` | 郵件通知範本：產生標題與內文，不寄信 |
| `consent.js` | 個人資料提供同意書的版本與全文 |
| `exchange.js` | 匯入公文檔、電子收文、分文、歸檔、電子發文與地址簿節錄，不對外連線 |
| `app/` | 畫面與操作，依職責分檔，見下方 |
| `casepack.js` | 秘書室的 AI 預審用資料，格式見 `docs/pre-review.md` |
| `files.js` | 附件存進瀏覽器、打包 ZIP、下載 |
| `letter.js`、`letter.css` | 公函編輯與預覽，規則沿用 eFormalDoc |
| `style.css` | 共用樣式 |
| `img/` | 標誌（淺色、深色）、網站圖示與手機主畫面圖示 |
| `samples/` | 虛構的公文檔與附件，供試用匯入功能 |
| `tests/` | 引擎測試與畫面測試 |

`app/` 的檔案（載入順序寫在 `index.html`，共用同一個範圍，不需建置）：

| 檔案 | 用途 |
| :--- | :--- |
| `labels.js` | 平台版本號、固定的名稱、選單與畫面狀態的初始值 |
| `upgrade.js` | 舊資料升級，開啟時執行一次 |
| `state.js` | 目前的資料與畫面狀態，讀取與存檔 |
| `prefs.js` | 字體大小、選單收合、背景顏色；字體和背景跟著帳號，登入後才套用 |
| `common.js` | 提示、按鈕、下拉選單、對話框等共用元件 |
| `cases.js` | 公文的狀態與標籤 |
| `fields.js` | 表單欄位與填寫區 |
| `progress.js` | 簽核進度與預計路線 |
| `letterview.js` | 公函預覽與列印 |
| `paper.js` | 看公文與簽核區 |
| `pages.js` | 輪到我、追蹤與查閱、開新公文、個人設定 |
| `design.js` | 設計表單與設計流程 |
| `admin.js` | 各管理頁面 |
| `exchange.js` | 電子收文、電子發文，以及承辦收到的來文 |
| `shell.js` | 登入、同意書、整頁重畫與換頁 |
| `actions.js` | 按鈕的動作，名稱對應畫面上的 `data-a` |
| `events.js` | 全域事件與啟動，必須最後載入 |

表單欄位與流程關卡都是資料，新增或修改公文不必改引擎。

整體架構與正式系統規劃見 [系統架構設計規劃書](docs/architecture/系統架構設計規劃書.md)（[PDF](docs/architecture/系統架構設計規劃書.pdf)）。

進度與待決事項見 [PROGRESS.md](PROGRESS.md)，版本號規則與各版內容見 [CHANGELOG.md](CHANGELOG.md)。
