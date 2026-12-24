# SmartQPass B2B 第三版交接｜目前定稿與串接清單

更新日期：2026-12-24。適用 GitHub `codex/v3`；以此文件所列最終狀態為準。

本文件整理第三版相對第二版的全部修改主題，並核對目前程式。V3_CHANGELOG.md 保留歷次調整過程，含已被取代的尺寸／配色；不得把歷史數值直接當成最新規格。第一版 main、第二版 codex/v2 保留，未覆寫。

- 第三版程式：https://github.com/Fabiolali/Smartqpass-B2B/tree/codex/v3
- 測試網站：https://smartqpass-b2b-mobile-test-20261214.s09950017.chatgpt.site/
- 詳細 adapter 契約：BACKEND_HANDOFF.md。
- 目前仍為 demoMode=true，所有正式 API URL 尚為 null。展示站可操作不代表後端或消費者端已串接。

## 1. 共用控制項與排版

| 項目 | 目前定稿 |
| --- | --- |
| 一般電腦按鈕／單行文字與密碼輸入框 | 寬度 >600px 時，高度 44px；不套用於下列專用控制項 |
| 首頁 +1／+5／+10 | 保留桌機 82px 及原兩行排版，手機保留既有尺寸 |
| 開放取號／再取號開關 | 52×32px；白色圓點 24px、上下 4px，不受 44px 規則拉伸 |
| 眼睛圖示 | 登入與帳號頁皆 24×24px；點擊按鈕 44×44px |
| 移除廣告圖片 × | 電腦 36×36px，手機仍 28×28px；內部 × 圖示 16px |
| 記住帳號列 | 桌機視覺高度 24px，表單 gap 20px；忘記密碼以偽元素保留 44px 點擊範圍 |
| 多行自動增高欄位 | 保留自動增減高度；桌機上下內距各 8.5px，字數列下內距亦 8.5px |
| 輸入框外框 | 一般、停用、多行外容器均 1.5px；textarea 內層無框，避免雙框 |
| Checkbox | 登入／確認視窗 20×20px、1.5px 框線 |
| 一般焦點 | 文字框、多行外容器、標籤選擇區取得焦點時 #838383 |
| 錯誤焦點 | aria-invalid=true 優先維持 #F16D72，輸入／選中時不轉灰 |
| Placeholder | 原生 input／textarea 與自訂標籤提示皆 500；保留 #B8B8B8 |
| 設定系統卡片 | 電腦通常 24px；手機以設定頁為準，設定、攤商介紹、廣告編輯／預覽卡片內距皆 16px |
| 頁面大標題 | 一般頁面／登入桌機 32px、手機 28px，行高 40px；QR 工具標題沿用桌機 28px／手機 24px |

44px 規則已排除叫號按鈕、開關、標籤 chip／選項、標籤箭頭、移除廣告圖按鈕及純文字按鈕；checkbox、radio、file／hidden input 亦不套用單行框高度。

共用覆寫在 desktop-controls.css；部分預覽 CSS 在其後載入，手機卡片 padding 已在各預覽檔補齊。HTML 對共用 CSS 加版本 query，避免舊焦點／錯誤樣式快取。請保留載入順序，不要只修改較早的 CSS 就認定已生效。

## 2. 登入與品牌

- 桌機圖片區／表單區最終為 50%／50%，不是過程中的 45%／55%；表單最大寬度 380px。
- 表單區塊 gap 20px；欄位 label 到輸入框 8px。手機保留上下排版。
- 使用更新後 assets/Banner.png，移除圖片左上額外的智序遊字樣；登入標題與一般內頁大標題同尺寸。
- 六個後台頁面側欄改用 assets/logo_32x32.svg 白色遮罩圖示，顯示 30×30px；包裝 Frame 讓 Logo 至首頁項目留白約 20px。手機底部導覽不新增 Logo。
- 登入／帳號頁眼睛圖示統一 24px，顯示與隱藏密碼流程維持。
- 帳號與密碼皆必填；記住帳號只保存帳號。Demo 任意非空帳密可登入，並非真實驗證。

## 3. 首頁叫號與取號設定

- 說明：可在發放號碼牌之前預先叫號（最多至 9999）。
- +1／+5／+10 與批次確認均用 min(9999, currentNumber + increment)。未發券可叫號，currentNumber 可以大於 issuedCount；9999 停用叫號。
- 叫號不增加領號／核銷統計；不以 isOpen 阻擋叫號，開放領券與叫號為不同操作。
- 未新增任意手動叫號輸入、歸零、日切重置；正式服務的這些規則仍需協議。
- 取號設定中間分隔線、攤位數據垂直分隔線與卡片框色一致為 #C4C4C4。
- 兩組設定標題與說明 gap 4px；標題與說明皆 16px／行高 24px，手機也相同。
- 預先叫號說明、參觀者可以領取整理券、允許同一會員核銷後重新領券：#838383。
- 領號人數、核銷進場人數兩個統計標題最終為 #575757；數字色維持原設計。
- Demo 重新載入首頁重置 0030／56／27，非正式資料保存邏輯。

**後端必須同步改動：**叫號上限 9999、不以發券數封頂、原子更新與多裝置併發、合法 increment、當前攤商權限。預先叫號後的發券、可入場判斷及等待組數也要聯合驗收；不能把叫號當發券或核銷。

## 4. 設定／攤商介紹／標籤

- 未發布離頁確認文字由確定改為離開；登出確認維持原本確定。重新整理沿用瀏覽器原生提醒。
- 攤商名稱必填、發布時 trim；攤位號碼為平台指定唯讀欄位，不列入可編輯欄位與 dirty。
- 展示預設攤位 A-13；缺值／純數字舊假資料不再顯示 12345。已儲存非純數字攤位值不強制改寫。正式以後端資料為準。
- 位置說明可編輯文字並恢復平台 defaultLocation；修改文字不改變地圖座標。
- 攤商介紹上限 50 字、現場體驗亮點 32 字，使用 Unicode grapheme 計數，不是 px，也不是 UTF-16 length。
- 超限部分標紅，發布停用；舊超限內容不自動截斷，需人工修正至上限內。後端需同步驗證與舊資料處理政策。
- 上方已選標籤與下方選項總高皆 35px（含 1.5px 邊框）；已選 chip 外框 #E9EFF6 與底色同色，視覺上無框。
- 已選 chip padding：上／下 4px、左 12px／右 8px；選項：上／下 4px、左 8px／右 12px；圖文 gap 4px，標籤間 gap 8px，寬隨文字。
- 標籤選擇框 padding 上下 8px／左右 12px，標籤區到箭頭 12px；單列總高 54px，多列自動增高。箭頭高 32px，不套用 44px。
- 標籤由主辦方 availableTags 提供；展示 18 個可複選，不限制選取數量。正式不可將 demo 清單當固定分類。
- 兩句平台說明（位置由平台設定、帳號由平台發放）已從 16px 改為 14px，手機與桌機一致。

## 5. 參觀者預覽：最終狀態

兩頁預覽外卡片最大 420px；桌機足夠寬時右欄 420px，左欄使用剩餘空間。兩頁內部手機長寬比相同為 300:656，最大顯示 360×787.2px。

- >800px：以廣告頁為尺寸基準，依卡片可用寬度與視窗剩餘高度調整，最高 1.2 倍。廣告頁整體縮放；攤商介紹保留既有文字 zoom=1.2，以調整容器寬高達到相同尺寸，因此兩頁並非以同一方式縮放字體。
- ≤800px：兩頁皆以卡片內容寬度等比縮放 300×656，最高 1.2 倍，不再因位於整頁下方而被壓成極小視窗，也不固定 360px 而溢出右側。頁面可繼續向下捲動，不強制整張卡片塞進手機可視高度。
- resize／字型載入後重算。預覽卡片標題與模擬畫面 gap 20px，手機內部依各頁設計捲動。
- 不再沿用 334／360／380px 外卡片、固定 610px 高上限或強制拉伸背景等歷史版本。

### 攤商介紹地圖預覽

- 模糊地圖背景＋白色底部卡片，即時連動草稿名稱、攤位、位置、分類、介紹、標籤、亮點。
- 亮點後的目前跳號／等待組數已移除，不讀 queue 快照。
- 背景 assets/merchant-map-reference.png 僅為參考截圖，採 cover 等比裁切，沒有真實地圖座標服務。
- 收藏、地圖定位、掃碼取號、關閉均為靜態示意；內容過長可在卡片內部捲動。

### 廣告看板首頁預覽

- 重製品牌頁首、搜尋、AI 展覽雷達、我的即時叫號／查看全部、未領券卡片、熱門攤商、Banner、攤商卡片、底部導覽。
- Banner 連動目前廣告草稿；攤商卡片讀已發布 profile，非攤商介紹頁尚未發布的草稿。
- 目前跳號為展示 queue 的一次性快照；ASAX 等其他攤商為靜態示意，非正式清單。
- 搜尋、AI、收藏、地圖、掃碼、整理券、帳戶與導航均未接正式消費者服務。

## 6. 廣告圖片與發布

- 左側上傳區、右側 Banner、未領券卡片最終共用比例 73:20，取代 57:16／57:12。圖片 cover 置中裁切，不修改原檔。
- 無圖時右側顯示 Banner 預覽，文字最終 12px；左側保留上傳引導。
- 上傳虛線框 SVG：線寬 1.5px、dash 6／gap 4，框線沿外緣，避免底色內縮錯位。
- JPG／PNG／WebP、最大 10 MiB；圖片 decode 失敗保留原圖。先變更草稿，再發布；離頁有確認。
- Demo 已發布 Blob 存 IndexedDB smartqpass-demo / advertisements / current，僅限同來源同瀏覽器；不是伺服器檔案或跨裝置同步。
- 正式 PUT 回傳 imageUrl／fileName 目前未回填正在編輯的 draft／baseline；後端若轉檔或正規化 URL，需前端接回傳值或重新 GET 並驗收。重新載入頁面才會讀取正式 GET 結果。

## 7. 錯誤提示與視覺狀態

所有已實作的可見錯誤提示共用 14px／#F16D72，無手機／桌機差異；錯誤框線也是 #F16D72，聚焦不變灰。

覆蓋：登入帳密必填與 API 失敗、忘記密碼客服重設提示、攤商名稱／50與32字超限、攤商資料讀取／發布失敗、密碼欄位驗證與 API 失敗、廣告讀取／格式大小／圖片載入／發布失敗、設定頁讀取失敗、相機錯誤標題與說明、核銷失敗／相機權限 Popup 標題與內文、QR 不支援全螢幕提示。

- 核銷三個結果：NOT_CALLED、ALREADY_REDEEMED、WRONG_BOOTH；成功仍使用既有成功 Toast，不改為紅色。
- 相機以 camera-prompt data-kind=error 區分錯誤與正常操作說明；一般相機說明保留原樣。
- 修改密碼 demo 成功後的未實際變更提醒仍屬 info；一般說明、必填星號、按鈕文字及輸入內容不是此錯誤提示字級規則。
- 首頁叫號／開關失敗、載入失敗目前只有 console 記錄；QR 複製失敗也尚無可見錯誤提示。這些缺口不可標記為已完成錯誤 UX，正式接入時需協議並補上。
- 瀏覽器原生驗證、原生離頁提醒／權限視窗不受網站 CSS 控制。

## 8. 正式串接清單與責任

下列 URL 是 api.js 的設定鍵與現有 adapter 假定，非已部署路由；請雙方確認契約後填入，demoMode=false。路徑尾碼 call/settings 為目前程式使用方式。

| 項目 | 前端目前介面 | 後端／整合責任 | 狀態 |
| --- | --- | --- | --- |
| 登入 | POST loginUrl，account/password；JSON 或 204 | 真實帳密、Cookie Session、權限、401／429 | 待串接 |
| 登出／逾時 | 目前只清前端 sessionStorage | 新增登出端點、撤銷 Session、全頁一致處理過期 | 待新增整合 |
| 帳號資訊 | GET accountUrl → account | 目前登入攤商唯讀帳號 | 待串接 |
| 修改密碼 | POST passwordUrl，currentPassword/newPassword；2xx 含204 | 舊密碼驗證、至少8 code points、新舊 Session 策略、INVALID_CURRENT_PASSWORD／401／429 | 待串接 |
| 首頁 | GET dashboardUrl | 名稱、攤位、叫號、領號／核銷數、開關狀態 | 待串接 |
| 叫號 | POST dashboardUrl/call，increment=1/5/10 | 9999封頂、可預叫、併發與授權；回完整狀態 | 待串接 |
| 取號設定 | POST dashboardUrl/settings，isOpen／allowRepeat | 控制新領券、核銷後再領資格；回完整狀態 | 待串接 |
| 攤商資料 | GET／PUT profileUrl；回完整JSON | 50／32 grapheme、名稱必填、可編輯白名單、發布資料保存 | 待串接 |
| 主辦資料 | profile 含 boothNumber/defaultLocation/availableTags/category | 攤位指定、正式標籤、位置預設／真實座標、禁止越權修改 | 待串接 |
| 廣告 | GET advertisementUrl：imageUrl/fileName或204；PUT multipart image；DELETE移除 | 權限、檔案格式大小、儲存與可讀URL、發布後分發 | 待串接 |
| QR解碼／核銷 | 只有相機與 presentCheckinResult(code) | 前端解碼器＋核銷API、去重節流、票券歸屬／一次性、錯誤碼、重試 | 尚未實作 |
| 正式領券入口 | QR目前固定 SMARTQPASS-DEMO-TICKET-ENTRY | 提供實際消費者領券URL與攤位識別碼 | 待供應 |
| 公開叫號看板 | query為開啟時快照 | 公開唯讀API、輪詢／SSE／WebSocket；兩台裝置驗收 | 尚未同步 |
| 消費者資料呈現 | 目前後台mock預覽 | 發布資料讀取、更新／快取策略、分類標籤、Banner顯示 | 待共同串接 |

所有現有 fetch 使用 credentials:include。正式後端負責授權、Session、跨來源設定、CSRF 與伺服器驗證；不能把 sessionStorage 導向標記視為身分驗證。密碼不寫入本地儲存；正式密碼保存使用既有可靠密碼處理實作。

profile 可編輯白名單：merchantName、introduction、experience、tags、location。boothNumber、availableTags、defaultLocation、category 由平台管理；前端目前 PUT 傳完整物件，伺服器不可直接信任全部欄位。profile/dashboard 成功需 JSON，不能一律回204；login/password/advertisement對204的處理不同，詳見 adapter。

## 9. 必須取得消費者端實際前端 code

**需要消費者端實際前端程式碼，才能建立逼真的後台模擬預覽。僅交付截圖、設計稿或後端 API 不足以完成此需求。**

消費者端前端負責人需提供儲存庫／分支／版本、建置與執行方式、依賴、首頁／Banner／攤商卡／地圖底部卡／導覽元件、樣式字型圖示素材、props與事件及mock範例。雙方確認共用元件、獨立預覽入口或 iframe 的嵌入方式。

後台前端負責嵌入、草稿即時連動、已發布資料讀取與縮放；消費者端前端負責正式頁面、地圖、收藏、取號、搜尋、AI與導覽；後端負責資料保存、權限、核銷及消費者服務。需要獨立預覽模式／mock adapter，避免在後台預覽操作修改真實收藏或票券。

目前兩個預覽皆為重製示意，沒有接入正式消費者端 code。地圖背景也不是正式地圖。此項與後端 API 串接是兩個待辦，不能互相取代。

## 10. 檔案、驗證與交接驗收

主要檔案：desktop-controls.css（尺寸、狀態、文字共用）、styles.css/page-titles.css（登入與標題）、merchant.css/merchant-sheet.css/merchant.js/merchant-profile.js（表單與地圖預覽）、media-settings.css/media-home-preview.css/media-settings.js（廣告預覽）、api.js（正式adapter／demo）、scan.js/result-popup.js/checkin-results.js（相機／核銷呈現）、docs/（交接）。

本次可重跑檢查：

```sh
node scripts/check.cjs
node scripts/check-merchant.cjs
node scripts/check-account.cjs
node scripts/check-advertising.cjs
node scripts/check-queue.cjs
```

涵蓋靜態語法資源、QR產生器、Unicode上限、dirty／發布資料、密碼驗證與adapter、圖片格式大小／發布失敗、預叫與9999邊界。另曾以320／390／600／800px的模擬寬度檢查兩頁preview適配計算；不是Safari實機截圖驗收。

尚待正式驗收：真實登入與登出、Session過期、跨裝置叫號／發布、多裝置併發、預叫後領券與核銷、50／32字後端一致性、手機直橫向與字型／鍵盤縮放、錯誤紅框聚焦及14px提示、相機權限與中斷、正式QR解碼／核銷、公開看板同步、Banner伺服器轉檔回填、PNG與A4列印，以及實際消費者元件整合。

目前沒有完成正式API整合測試或完整iOS／Android實機回歸；文件與自動檢查不代表上述項目已完成。
