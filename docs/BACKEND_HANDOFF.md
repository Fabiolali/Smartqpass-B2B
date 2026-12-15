# 後端交接說明｜V1

此文件記錄現有程式行為與待串接處；以下 API 是前端目前假定的契約，路徑與資料格式可由雙方協議後修改 adapter，尚非已部署的後端服務。

## 1. 登入與權限

`api.js` 的 `API_CONFIG`：

```js
{ demoMode: true, loginUrl: null, dashboardUrl: null, profileUrl: null }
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

伺服器應處理叫號上限、原子更新、多裝置併發及攤商權限。前端避免重複點擊，不能替代後端驗證。叫號／開關操作失敗目前記錄 console，首頁底部不顯示提示（依目前設計）。

Demo 每次進入／重新載入首頁重置隊列為 0030 / 56 / 27，並清除「今日不再提示」。已發布名稱與攤位仍從 localStorage 讀取。正式模式不執行此 reset。

## 3. 公開資訊設定

- GET profileUrl：回傳 `{ merchantName, boothNumber }`
- PUT profileUrl：傳入、回傳 `{ merchantName, boothNumber }`
- 兩欄必填；比對原值判定 dirty；發布時 trim；成功後更新 baseline 並顯示 Toast
- 尚未發布而離開會確認；QR 工具另開分頁，採用最後已發布資料
- Demo 存於 localStorage 的 `smartqpass.demo.profile`，只限同瀏覽器、同來源

## 4. 相機與核銷

`scan.js` 使用 `getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })`，優先後鏡頭。離頁／背景停止 tracks；曾成功啟用時，再次入頁會嘗試自動啟用，權限仍由瀏覽器決定。相機影像不會上傳。

**尚未實作 QR 解碼與核銷請求。** 相機預覽不能代表核銷已完成。請串接解碼器、核銷端點，並加上掃描節流、重複掃描去重、網路失敗／逾時與重試策略。

API 確認結果後才呼叫 `presentCheckinResult(code)`：

- `SUCCESS`：顯示核銷成功 Toast
- `NOT_CALLED`、`ALREADY_REDEEMED`、`WRONG_BOOTH`：顯示共用結果 Popup

這些是前端預留代碼，正式代碼待確認。是否可入場、票券歸屬、核銷一次性、核銷後再領資格都應由伺服器判定。Demo 測試按鈕不會核銷票券，關閉 demoMode 時不顯示。

## 5. 看板與 QR Code 立牌

設定頁另開 `qr.html?mode=display` 或 `mode=print`，URL query 攜帶公開名稱、攤位編號、開啟時號碼快照。此頁不要求攤商登入，方便另一台平板展示；目前沒有私密憑證。未發布表單內容不傳入。

- 看板固定 1440×900 設計座標，依視窗等比例縮放；全螢幕只隱藏工具列，兩側白底
- 複製連結會複製目前網址，成功後顯示 dark Toast
- 看板 **不會即時同步**；需新增公開唯讀展示 API（以可分享的攤位識別碼讀取），並選擇輪詢 / SSE / WebSocket
- QR 目前固定編碼 `SMARTQPASS-DEMO-TICKET-ENTRY`，不是正式取號網址。請由後端供應真實訪客入口，再交由產生器編碼
- 立牌以 HTML/CSS 預覽及 `@media print` A4 輸出，PNG 另由 Canvas 產生（1240×1754）；調版時需同步兩種 renderer
- 手機立牌以 595px 原始寬度整張縮放，避免裁切
- 目前沒有「返回設定」按鈕；關閉分頁即可回原後台
- browser print / fullscreen / clipboard / camera 均依瀏覽器能力與 HTTPS 條件運作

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

交付檢查只保證語法、靜態資源存在及 QR 產生器基本運作；未完成上述正式 API 與實機驗收。本版仍保留使用者要求取消的 focus 外圈，鍵盤焦點可見性待後續無障礙驗收時一併確認。

