# SmartQPass 智序遊｜攤商後台 V3

原生 HTML、CSS、JavaScript 的第三版前端交付，包含桌機、平板與手機版。沒有框架或建置步驟，QR Code 產生器已隨專案附上，不依賴執行時 CDN。

## 啟動

安裝 Node.js 22 或以上，於專案目錄執行：

```sh
npm start
```

開啟 http://127.0.0.1:5173 。亦可執行 `node server.cjs`。請以 HTTP 開啟，不要直接雙擊 HTML。手機相機測試需要 HTTPS；本機 localhost 亦可。

```sh
npm run check
```

這會檢查 JavaScript 語法與 HTML/CSS 引用的本機檔案，並驗證 QR Code 產生器。未包含實機瀏覽器或正式 API 整合測試。

## 目前頁面範圍

| 頁面 | 檔案 | 功能 |
| --- | --- | --- |
| 登入 | index.html / app.js | 必填驗證、密碼顯示、記住帳號 |
| 首頁 | dashboard.html / dashboard.js | 叫號、攤位統計、取號設定 |
| 掃碼 | scan.html / scan.js | 後鏡頭優先預覽、權限處理、核銷結果展示 |
| 設定 | settings.html / settings.js | 設定入口、QR 工具 |
| 攤商介紹 | merchant.html / merchant.js / merchant-profile.js | 介紹與亮點、18 個複選標籤、位置說明、即時預覽、發布與離頁提醒 |
| 帳號資訊 | account.html / account.js / account-validation.js | 唯讀帳號、密碼顯示切換、8 碼與一致性驗證、修改密碼展示流程 |
| 廣告看板 | advertising.html / media-settings.js / media-store.js | 圖片上傳、移除、即時預覽、發布與離頁提醒；展示圖片以 IndexedDB 保存 |
| 看板／立牌 | qr.html / qr.js / qr.css | 看板等比例縮放／全螢幕、立牌 PNG 下載及 A4 列印 |
| 元件展示 | popup-preview.html | Popup、Toast 展示，供驗收 |

## 後端接手必讀

請先閱讀 [V3 目前定稿交接](docs/V3_HANDOFF.md)（另附 [純文字版](docs/V3_HANDOFF.txt)）及 [後端交接說明](docs/BACKEND_HANDOFF.md)。目前 `api.js` 的 `demoMode` 為 `true`：任意非空帳密均可進入展示，不是真實登入；相機尚未接 QR 解碼／核銷服務；看板號碼為開啟時快照，尚無跨裝置同步；QR Code 為展示內容，未連接參觀者取號網址。

這些功能需要後端接入後才能投入正式營運。正式權限由伺服器驗證，不能依賴前端 sessionStorage 標記。

## 共用元件與樣式

- `api.js`：API adapter 與 mock 資料；正式串接優先從此處開始
- `ui.js`：共用確認視窗、批次叫號今日不再提示、登出導向
- `result-popup.js` / `.css`、`checkin-results.js`：核銷結果視窗
- `toast.js` / `.css`：共用 Toast（light / dark）、獨立計時、淡出
- `buttons.css`：共用按鈕 Medium 500 字重
- `styles.css`：基礎樣式與登入頁；各頁 CSS：頁面樣式；`mobile.css`：600px 以下覆寫
- `assets/`：本地圖片與 SVG；`assets/vendor/qrcode.js`：MIT 第三方 QR 產生器

目前設計經多輪確認，部分 CSS 使用後置覆寫。變更時請留意載入順序；未進行大型重構，以保留已驗收外觀。

## 交付與部署

交付快照：2026-12-24，V3（codex/v3）。第一版保留於 GitHub `main` 分支；第二版位於 `codex/v2` 分支。直接以任一靜態 HTTP 伺服器提供本專案即可；正式環境需 HTTPS，並依後端架構設定路由、Cookie 與 API。

現有測試站：https://smartqpass-b2b-mobile-test-20261214.s09950017.chatgpt.site （存取仍依測試站帳號權限）

`server.cjs` 僅供本機預覽。`sites/` 是獨立測試站的部署工作區，不納入 GitHub 交付，避免重複檔案與平台設定混入。

第三方授權見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
