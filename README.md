# KIIRO

共用記帳與信用卡回饋計算。支援網頁與 Android。

## 結構

| 位置 | 內容 |
|---|---|
| `packages/core/src/domain` | 回饋計算、帳單週期、到期日、輸入驗證 |
| `packages/core/src/usecases` | 帳本、卡片、交易、通路的操作與權限 |
| `packages/core/src/ports` | Repository 介面 |
| `packages/storage/src` | `memory`、`sql`(D1、SQLite、PostgreSQL)、`google-sheets` |
| `apps/api` | Hono API,`node.ts` 與 `worker.ts` 共用 `app.ts` |
| `apps/web/src/features` | 依功能劃分的畫面 |
| `apps/web/src/stores` | Zustand:登入、外觀、目前帳本 |
| `apps/web/src/platform` | 網頁與 Android 的差異 |
| `apps/web/android` | Capacitor 專案與 Keystore、Google 登入外掛 |

## 回饋規則

每張卡各自設定規則,一筆消費會套用所有符合的規則。

| 設定 | 行為 |
|---|---|
| 通路、類別 | 符合其中一個即可,沒有選取代表不限制 |
| 付款方式、星期、地區 | 每一項都要符合 |
| 排除項目 | 優先於其他條件 |
| 計算方式 | 基本回饋與加碼相加;同為「取最高」的加碼只算最高的一個 |
| 上限 | 依回饋或消費金額,每月、每期帳單或活動期間計算,多個規則可共用 |
| 累積消費 | 以整張卡的消費計算,達標後整期都有回饋 |
| 登錄等條件 | 依週期確認,確認後自動重算該期 |
| 點數、哩程 | 依每單位價值換算成金額,上限以點或哩計算 |

修改規則不會改變已記錄的回饋,需在卡片頁執行「重新計算」。有上限或消費門檻的卡片例外:之後新增、修改或刪除消費時,同卡受影響的消費會一併依目前規則重算。

## 開發

需要 Node 24 與 pnpm。

```sh
pnpm install
pnpm build
GOOGLE_CLIENT_ID=... SESSION_SECRET=至少32個字元 pnpm --filter @kiiro/api dev
pnpm --filter @kiiro/web dev
```

## 測試

```sh
pnpm test
pnpm --filter @kiiro/web test:e2e
```

e2e 預設顯示瀏覽器並放慢操作。`SLOW_MO=0` 可全速執行,`CI=1` 會隱藏瀏覽器。

## API 驗證

登入後,每個 API 請求都要同時通過登入憑證與 HMAC-SHA256 簽章。

| 標頭 | 內容 |
|---|---|
| `X-Date` | UTC 時間(ISO 8601),與伺服器相差 5 分鐘內有效 |
| `X-Nonce` | 每次請求不同的識別碼,重複即拒絕 |
| `X-Signature` | 以下字串的 HMAC-SHA256,小寫十六進位 |

```text
KIIRO-HMAC-SHA256
POST
/api/ledgers/list
<X-Date>
<X-Nonce>
<請求內容的 SHA-256>
```

每次登入都有獨立的簽章金鑰。瀏覽器以不可匯出的 `CryptoKey` 保存,Android 以 Keystore 加密保存。網站必須使用 HTTPS;`localhost` 除外。

## 部署

**Cloudflare Worker + D1**

```sh
cd apps/api
npx wrangler d1 create kiiro
npx wrangler d1 migrations apply kiiro --remote
npx wrangler secret put SESSION_SECRET
pnpm deploy:worker
```

先把 `d1 create` 顯示的 `database_id` 填入 `wrangler.jsonc`。

**Docker**:設定 `GOOGLE_CLIENT_ID` 與 `SESSION_SECRET` 後執行 `docker compose up`。預設使用 SQLite;設定 `DATABASE_URL` 則使用 PostgreSQL。

**以 Google Sheets 儲存**:Worker 與 Docker 都支援;Worker 仍需要 D1 防止請求重送。把試算表共用給服務帳戶(編輯者),再設定 `SPREADSHEET_ID` 與 `GOOGLE_SERVICE_ACCOUNT`(金鑰 JSON 全文)。適合少量使用者;同時寫入時,回饋上限可能短暫不準。

**GitHub Actions**

| 流程 | 觸發 | 結果 |
|---|---|---|
| `pages.yml` | 推送 `master` 的網頁改動,或手動 | 發佈到 GitHub Pages |
| `apk.yml` | 推送 `v*` 標籤,或手動 | 正式簽章的 APK,發佈到 Releases;手動執行時版本為 `v1.0.<執行編號>` |

先在 repo 的 Settings → Pages 把來源設為 GitHub Actions。

| 名稱 | 類型 | 內容 |
|---|---|---|
| `ANDROID_KEYSTORE_BASE64` | Secret | PKCS12 金鑰的 Base64,別名 `kiiro` |
| `ANDROID_KEYSTORE_PASSWORD` | Secret | 金鑰密碼 |
| `GOOGLE_CLIENT_ID` | Variable | 網頁類型的 OAuth 用戶端 ID |
| `API_URL` | Variable | 預先填入的伺服器網址,可省略 |

Pages 版開啟後選擇連線到伺服器或 Google Drive。伺服器需以 `WEB_ORIGINS` 列出允許的網站,多個以逗號分隔,例如 `https://ch-chang.github.io`。OAuth 用戶端的「已授權的 JavaScript 來源」也要加入同一個網址。

**純前端 + Google Drive**:建置時設定 `VITE_STANDALONE=true` 與 `VITE_GOOGLE_CLIENT_ID`,將 `apps/web/dist` 放到任何靜態空間。Google Cloud 專案需啟用 Drive API 與 Sheets API。

**位置推薦**:在「設定 → 位置推薦」開啟,預設關閉。在同一處記過兩次的通路,靠近時會詢問是否記錄;位置只存在該裝置。伺服器設定 `GOOGLE_PLACES_KEY`(Places API New)後,找不到去過的地方時會查詢 Google 地圖,只用來比對你自己的通路名稱,不保存 Google 的店名。純前端模式沒有這項查詢。

**Android**

```sh
pnpm --filter @kiiro/web build
cd apps/web && npx cap sync android && npx cap open android
```

支援 Android 8 以上。

**連線方式**:第一次開啟時選擇「連線到伺服器」並填入網址,或選擇「Google Drive」。伺服器必須使用 HTTPS。之後可在「設定 → 連線方式」更換。建置時設定 `VITE_API_URL` 可預先填入網址。

**付款通知**:在 App 的「設定 → 付款通知」開啟通知存取權,再啟用要監聽的規則。收到付款通知時會詢問是否記錄,確認後才儲存。每條規則有條件、排除、金額、項目四個正則;括號圈起的部分就是抓到的內容。網頁版的同一處可以貼上通知內容測試。比對只在裝置上進行;未啟用規則的 App 不會處理。

Google Cloud 需另外建立 Android 類型的 OAuth 用戶端,填入 `app.kiiro.ledger` 與簽章的 SHA-1。伺服器的 `GOOGLE_CLIENT_ID` 仍使用網頁類型的用戶端 ID。
