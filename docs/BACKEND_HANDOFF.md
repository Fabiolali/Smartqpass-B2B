# 後端交接說明｜V3

第三版最終規格與完整待串接清單請先閱讀 [V3 定稿交接](V3_HANDOFF.md)（2026-12-24）；歷次開發紀錄中的舊尺寸以該文件為準。

此文件記錄現有程式行為與待串接處；以下 API 是前端目前假定的契約，路徑與資料格式可由雙方協議後修改 adapter，尚非已部署的後端服務。

## 1. 登入與權限

`api.js` 的 `API_CONFIG`：

```js
{ demoMode: true, loginUrl: null, dashboardUrl: null, profileUrl: null, accountUrl: null, passwordUrl: null, advertisementUrl: null }
```

正式串接需設定 URL 並關閉 demoMode。所有現有 fetch 使用 `credentials: 'include'`，預期採 Cookie Session；若跨來源，需協調 CORS、Cookie SameSite/Secure、CSRF 與過期處理。

- POST loginUrl：`{ account, password }`；成功回傳 JSON 或 204
- 401 顯示帳密錯誤；429 顯示稍後再試；其餘顯示通用錯誤
- `smartqpass.merchant.session=active` 只做頁面導向，不是驗證機制
- 登出目前只清除前端標記。需新增伺服器登出端點、失效 Cookie
- 忘記密碼目前顯示聯絡客服提示，尚無重設流程
- 記住帳號只保存帳號，未保存密碼

## 2. 首頁與取號設定

| 操作 | 現有呼叫 | 傳入內容 |
| --- | --- | --- |
| 讀取 | GET dashboardUrl | 無 |
| 叫號 | POST dashboardUrl/call | `{ increment: 1 / 5 / 10 }` |
| 暫停／開放 | POST dashboardUrl/settings | `{ isOpen: boolean }` |
| 再取號開關 | POST dashboardUrl/settings | `{ allowRepeat: boolean }` |

上述成功回應預期為完整狀態：

```json
{
  "merchantName": "ASES",
  "booth": "A-13攤位",
  "currentNumber": 30,
  "issuedCount": 56,
  "redeemedCount": 27,
  "isOpen": true,
  "allowRepeat": false
}
```

第三版叫號規則：允許尚未發券前預先叫號，currentNumber 可大於 issuedCount。+1／+5／+10 以 min(9999, currentNumber + increment) 推進，達 9999 停用叫號；批次確認目標同樣封頂 9999。叫號不增加 issuedCount 或 redeemedCount。伺服器應以此規則處理上限、原子更新、多裝置併發及攤商權限，不可再用最後已發券號限制叫號。前端避免重複點擊，不能替代後端驗證。叫號／開關操作失敗目前記錄 console，首頁底部不顯示提示（依目前設計）。

Demo 每次進入／重新載入首頁重置隊列為 0030 / 56 / 27，並清除「今日不再提示」。已發布名稱與攤位仍從 localStorage 讀取。正式模式不執行此 reset。

## 3. 設定首頁與攤商介紹（2026-12-19 更新）

- `settings.html` 為入口頁，包含 QR 工具與三個設定入口。`merchant.html`、`account.html`、`advertising.html` 均已實作。
- 攤商介紹欄位順序：攤商名稱、攤位號碼、位置說明、攤商介紹、現場體驗亮點、標籤。`boothNumber` 為管理端指定的資料，以 disabled 輸入框顯示，不列入可編輯欄位或 dirty 判定；既有輸入框尺寸維持原規格。首頁進入與返回時讀取同一份 profile 更新副標題。展示模式缺少攤位號碼或為純數字舊假資料時使用 A-13；正式模式由後端提供並驗證管理權限。
- GET profileUrl：保留 `{ merchantName, boothNumber }`，擴充 `introduction`、`experience`、`tags`、`location`、`defaultLocation`、`availableTags`、`category`。
- `availableTags` 為主辦方提供的字串陣列，`tags` 為選中的名稱陣列；展示模式預設 18 個科技展標籤，可全選，不限制選取數量。正式模式缺少標籤時不自動補展示標籤。
- `defaultLocation` 由平台提供，首次沒有自訂 `location` 時使用此值；可修改位置說明或恢復預設。修改文字不會變更實際平面圖座標。
- PUT profileUrl：前端送出完整 profile（舊資料會保留，包括 boothNumber），後端應僅接受可編輯欄位 `merchantName`、`introduction`、`experience`、`tags`、`location`。`boothNumber`、`availableTags`、`defaultLocation`、`category` 由後端管理，不應信任客戶端更新；保存後回傳完整 profile。
- 攤商名稱必填，發布時 trim；介紹最多 50 字、體驗亮點最多 32 字，以 Unicode grapheme 計數，超出文字標紅並停用發布，不截斷貼上內容。兩欄皆為自動增減高度的多行文字框，字數計數獨立顯示於框內的內文下方。
- 比對可編輯欄位判定 dirty；標籤順序不影響 dirty。無變更或輸入不合法時停用發布，成功後更新 baseline 並顯示共用 Toast，失敗保留草稿。
- 表單與參觀者預覽即時同步；右側可獨立捲動；攤商地圖底部資訊卡與廣告首頁底部導覽使用不同結構。預覽按鈕為靜態示意，未接公開訪客頁或地圖功能；實際平面圖素材尚未提供。
- 尚未發布而經返回、側欄或登出離開會確認；瀏覽器重新整理使用原生離頁提醒。QR 工具另開分頁，採用最後已發布資料。
- Demo 存於 localStorage 的 `smartqpass.demo.profile`，只限同瀏覽器、同來源。正式跨裝置發布需串接上述 API。
- `node scripts/check-merchant.cjs` 驗證字數邊界、複合 emoji 計數、18 個標籤、平台預設與發布／重新讀取。

### 帳號資訊與密碼修改（2026-12-19）

- `account.html`：兩張卡片（唯讀帳號、修改密碼），表單最大寬度 508px，欄位間距 20px，卡片內距 24px／手機 16px。標題桌機 32px、手機 28px，返回箭頭 36px、與標題間距 8px。
- GET `accountUrl`：以 Cookie Session 取得目前帳號，回傳 `{ account: string }`。不允許在此頁修改登入帳號。
- POST `passwordUrl`：JSON `{ currentPassword, newPassword }`，附 Cookie；成功接受任意 2xx（含 204），不讀取或保存回傳的密碼資料。再次輸入欄位只做前端一致性驗證，不傳至 API。
- 三欄必填、新密碼至少 8 個 Unicode code points、再次輸入必須完全一致。密碼不 trim，空白保留，不附加截圖以外的複雜度規則。後端仍須獨立驗證。
- 錯誤回應 `{ code: 'INVALID_CURRENT_PASSWORD' }` 顯示舊密碼欄位錯誤；401 顯示登入逾時，429 顯示稍後重試，其他失敗顯示一般錯誤，保留欄位以便修正。
- 成功後清空三欄、恢復隱藏密碼、停用確定修改按鈕並顯示 Toast。尚未送出即離頁時有共用確認，重新整理使用瀏覽器原生提醒。
- Demo 只模擬成功並明確顯示「未變更實際登入密碼」。不比較或儲存任何舊／新密碼，也不影響展示登入。舊 Session 無帳號資訊時顯示範例 `acer`；新登入會以 sessionStorage `smartqpass.merchant.loginAccount` 保存帳號名稱供展示，登出時清除。
- 以上前端不保存密碼、不將密碼寫入網址、localStorage、sessionStorage 或記錄。正式後端負責驗證舊密碼、採既有安全密碼雜湊庫、限制嘗試頻率、CSRF 防護，以及更新後的 Session 撤銷或輪替策略；目前未接實際身分系統。
- `node scripts/check-account.cjs` 使用合成測試資料檢查驗證、無密碼持久化、POST payload、204 成功、舊密碼錯誤與流量限制。

## 4. 相機與核銷

`scan.js` 使用 `getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })`，優先後鏡頭。離頁／背景停止 tracks；曾成功啟用時，再次入頁會嘗試自動啟用，權限仍由瀏覽器決定。相機影像不會上傳。

**尚未實作 QR 解碼與核銷請求。** 相機預覽不能代表核銷已完成。請串接解碼器、核銷端點，並加上掃描節流、重複掃描去重、網路失敗／逾時與重試策略。

API 確認結果後才呼叫 `presentCheckinResult(code)`：

- `SUCCESS`：顯示核銷成功 Toast
- `NOT_CALLED`、`ALREADY_REDEEMED`、`WRONG_BOOTH`：顯示共用結果 Popup

這些是前端預留代碼，正式代碼待確認。是否可入場、票券歸屬、核銷一次性、核銷後再領資格都應由伺服器判定。第二版已從掃碼頁移除四種狀態測試按鈕，保留結果元件與 presentCheckinResult(code) 供正式串接。

## 5. 看板與 QR Code 立牌

設定頁另開 `qr.html?mode=display` 或 `mode=print`，URL query 攜帶公開名稱、攤位編號、開啟時號碼快照。此頁不要求攤商登入，方便另一台平板展示；目前沒有私密憑證。未發布表單內容不傳入。

- 看板固定 1440×900 設計座標，依視窗等比例縮放；全螢幕只隱藏工具列，兩側白底
- 「連結」按鈕複製目前網址並移除 from query，成功後顯示「已複製連結」dark Toast；失敗目前未顯示提示
- 看板 **不會即時同步**；需新增公開唯讀展示 API（以可分享的攤位識別碼讀取），並選擇輪詢 / SSE / WebSocket
- QR 目前固定編碼 `SMARTQPASS-DEMO-TICKET-ENTRY`，不是正式取號網址。請由後端供應真實訪客入口，再交由產生器編碼
- 立牌以 HTML/CSS 預覽及 `@media print` A4 輸出，PNG 另由 Canvas 產生（1240×1754）；調版時需同步兩種 renderer
- 手機立牌以 595px 原始寬度整張縮放，避免裁切
- 目前沒有「返回設定」按鈕；關閉分頁即可回原後台
- browser print / fullscreen / clipboard / camera 均依瀏覽器能力與 HTTPS 條件運作

### 廣告看板

- `advertising.html`：上傳／移除草稿、同步參觀者預覽、發布成功提示與未發布離頁確認。支援 JPG、PNG、WebP，最多 10 MiB，讀取失敗保留原圖。編輯區與參觀者預覽皆以 cover 等比例滿版填滿、置中裁切，不修改原始圖片。
- Demo 已發布的 Blob 存於 IndexedDB `smartqpass-demo`／`advertisements`／`current`，重新整理可保留，僅限同瀏覽器、同來源；清除網站資料會移除。物件 URL 僅供畫面預覽，不寫入儲存。
- 正式設定 `advertisementUrl`：GET 回傳 `{ imageUrl, fileName }`，沒有圖片回 204；PUT 以 multipart/form-data 的 `image` 欄位上傳；DELETE 移除已發布圖片。PUT／DELETE 接受 204 或 JSON 成功回應，使用 Cookie Session。後端應驗證權限、檔案格式與大小，提供可讀取的圖片 URL。
- 右側首頁為靜態示意，只有廣告圖片與已發布攤商資料同步，未接正式參觀者服務。共用手機預覽外觀位於 `visitor-preview.css`。
- `node scripts/check-advertising.cjs` 驗證檔案邊界、API 上傳／刪除與失敗處理。先前瀏覽器操作曾驗證上傳、發布與重新整理保存、移除與離頁確認；完整手機直橫向與實機仍需驗收，本次文件核對未重跑瀏覽器。

## 6. 本地儲存與元件

| key | 儲存位置 | 用途 |
| --- | --- | --- |
| smartqpass.merchant.session | sessionStorage | 前端頁面導向標記 |
| smartqpass.demo.queue | sessionStorage | 模擬隊列 |
| smartqpass.demo.profile | localStorage | 模擬已發布資訊 |
| smartqpass.camera.enabled | localStorage | 曾啟用相機紀錄 |
| smartqpass.batch-reminder-date | localStorage | 批次叫號當日免提示（台北日期） |

其他記住帳號 key 見 app.js。清除網站資料會重置這些偏好與 mock 值。

Toast 以 `createSuccessToasts(container, { message, iconSrc, theme: 'light' | 'dark', variant }).show()` 建立，2 秒後淡出；`clear()` 清理。按鈕字重統一 Medium 500，叫號數字仍為粗體。

## 7. 接手驗收建議

1. 本機啟動、npm run check；測試登入／錯誤回應／Session 過期與登出
2. 驗證叫號上限與多台同時叫號、暫停取號、再領資格
3. 必填、dirty／回復原值、發布成功／失敗、離頁提醒
4. HTTPS 真機測試 iPad Safari、iPhone Safari、Android Chrome：後鏡頭、權限拒絕、背景恢復與停止 tracks
5. 正式 QR 解碼與核銷各狀態，不以展示測試按鈕取代整合測試
6. 兩台裝置測試看板即時更新；測試正確取號網址、長攤商名稱
7. PNG 下載、A4 列印／PDF、手機整張立牌、看板全螢幕與退出

交付檢查涵蓋語法、靜態資源、QR 產生器基本運作，以及攤商／帳號／廣告驗證與 API adapter 模擬測試；未完成上述正式 API 與完整實機驗收。本版依先前設計要求取消 focus 外圈，鍵盤焦點可見性待後續無障礙驗收時一併確認。


## 消費者端前端整合責任（補充）

設定頁中的參觀者／消費者模擬畫面目前只是後台內的靜態預覽，並非正式消費者端前端。正式整合時，需與消費者端前端串接或共用對應元件，讓攤商介紹、標籤、位置說明、攤位號碼及已發布 Banner 呈現在實際消費者頁面。預覽中的取號、地圖定位、收藏與底部導覽等操作，也須由消費者端前端實作並串接相應服務；僅接上後台 API 不代表這些功能已完成。後端負責資料保存、權限與發布資料供應，後台及消費者端前端共同確認欄位、呈現與更新方式。


## 第二版完整修改與串接差異核對

請一併閱讀 [12/16 起修改彙整](2026-12-16起修改彙整_後端交接.md) 第 13～14 節：包含消費者預覽逐欄資料對照、前後端責任、正式 Session 與 QR 快照缺口、廣告發布回傳資料未回填，以及本次核對依據。這些是現有程式限制／待整合事項，不代表已完成的正式功能。


## 第三版預先叫號串接補充

POST dashboardUrl/call payload 仍為 increment: 1 / 5 / 10；成功回傳完整狀態，正式服務需實作 9999 封頂，不依發券數限制。此版只修改前端及 demo adapter，正式後端尚未串接。領券是否開放與叫號是不同操作；現有叫號不受 isOpen 開關阻擋。若 currentNumber 超過已發券號，後續發券、等待組數與消費者可入場判斷需一起驗收，不能把預先叫號當成發券或核銷，也不能以 currentNumber <= issuedCount 作為必要資料限制。尚未新增手動輸入叫號、歸零或日切重置功能。既有 V1/V2 文件中的最後已發券上限已被此規格取代。


## 第三版攤商地圖卡片預覽

攤商介紹右側改為模糊地圖背景與白色底部資訊卡，使用 merchant-sheet.css，與廣告頁預覽樣式分開。名稱、攤位、位置、分類、介紹、標籤、亮點同步草稿；此卡片不再顯示叫號與等待組數，也不讀取展示隊列。背景 assets/merchant-map-reference.png 是使用者提供的模糊截圖示意，不是正式地圖或座標資料；需消費者端前端整合真實地圖及卡片。收藏、定位、取號與關閉皆為靜態示意。最新限制為介紹 50 字、亮點 32 字（Unicode grapheme），取代 V2 126／63；超限草稿不截斷，但禁止發布，後端需同步限制與既有資料遷移規則。

## 消費者端前端程式碼交付需求

需求：後台的「參觀者畫面預覽」需要消費者端實際前端 code，才能做出逼真且與正式產品一致的模擬畫面；不能只交付截圖、設計稿或後端 API。

請消費者端前端負責人提供：
- 可存取的程式儲存庫／分支與對應版本、執行及建置方式、必要依賴。
- 消費者首頁、Banner、攤商卡片、地圖底部資訊卡及導覽列等實際元件、樣式、字型、圖示與授權可用素材。
- 元件可傳入的資料欄位、狀態、事件與 mock 資料範例，以及可供後台嵌入的方式（共用元件、獨立預覽入口或 iframe 等，由雙方協議）。

後台前端需接入上述 code，保留草稿即時預覽與已發布資料讀取，並以 300×656 基準、最大顯示寬 360px 且依視窗適配的模擬畫面，核對文字、間距、換行、捲動及不同內容長度。若元件涉及登入／網路服務，需提供獨立預覽模式或 mock adapter，避免測試動作修改真實票券、收藏或其他消費者資料。

責任分工：消費者端前端提供真實畫面程式與元件使用介面；後台前端負責嵌入、縮放與資料連動；後端負責資料保存、權限與正式服務。取得並整合前端 code 仍是待辦，現有截圖背景及重製元件不代表已接入消費者端程式；正式 API 串接也不能取代此項交付。