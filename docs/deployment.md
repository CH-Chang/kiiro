# 部署

## Google Cloud

1. 啟用 Google Drive API 與 Google Sheets API。
2. 在 OAuth 同意畫面加入 `drive.file` 範圍。停在「測試中」時,只有測試使用者能連接 Google Drive,授權 7 天後過期。
3. 建立網頁應用程式用戶端,「已授權的 JavaScript 來源」填入每個網站的網址,不含路徑。本機開發需同時加入 `http://localhost` 與 `http://localhost:5173`。
4. 要發佈 Android App 時,依 [Android](android.md) 建立另一個用戶端。

網頁類型的 Client Secret 為選用。設定後,Google Drive 模式會換取 refresh token,不必每小時重新授權。

## Cloudflare Worker + D1

```sh
cd apps/api
npx wrangler d1 create kiiro
npx wrangler d1 migrations apply kiiro --remote
npx wrangler secret put SESSION_SECRET
npx wrangler secret put GOOGLE_CLIENT_SECRET
pnpm deploy:worker
```

先把 `d1 create` 顯示的 `database_id` 填入 `wrangler.jsonc`。

更新版本時,先執行 `npx wrangler d1 migrations apply kiiro --remote`,再執行 `pnpm deploy:worker`。

更換 `GOOGLE_CLIENT_ID` 或 `WEB_ORIGINS` 時,修改 `wrangler.jsonc` 後重新部署。

`routes` 是自訂網域,網域必須在同一個 Cloudflare 帳號。改成你的網域,或刪除這一行只使用 `workers.dev`。

## Docker

設定 `GOOGLE_CLIENT_ID` 與 `SESSION_SECRET` 後執行 `docker compose up`。預設使用 SQLite;設定 `DATABASE_URL` 則使用 PostgreSQL。

## 以 Google Sheets 儲存

Worker 與 Docker 都支援;Worker 仍需要 D1 防止請求重送。把試算表共用給服務帳戶(編輯者),再設定 `SPREADSHEET_ID` 與 `GOOGLE_SERVICE_ACCOUNT`(金鑰 JSON 全文)。適合少量使用者;同時寫入時,回饋上限可能短暫不準。

## 純前端 + Google Drive

建置時設定 `VITE_STANDALONE=true` 與 `VITE_GOOGLE_CLIENT_ID`,將 `apps/web/dist` 放到任何靜態空間。

帳目存在使用者「我的雲端硬碟」的「KIIRO 帳本」試算表,可以改名或移動。

## GitHub Actions

| 流程 | 觸發 | 結果 |
|---|---|---|
| `pages.yml` | 推送 `v*` 標籤,或手動 | 發佈到 GitHub Pages |
| `apk.yml` | 推送 `v*` 標籤,或手動 | 正式簽章的 APK,發佈到 Releases;手動執行時需填版本號,例如 `v1.1.1` |
| `worker.yml` | 推送 `v*` 標籤,或手動 | 建置網頁、套用 D1 migrations 並部署到 Cloudflare Worker |
| `tests.yml` | 推送 `v*` 標籤,或手動 | 單元、共用規則與端對端測試 |
| `cache.yml` | `master` 的依賴檔有變動,或手動 | 更新各流程共用的依賴與編譯快取 |

標籤產生的快取只有同一個標籤能用,所以共用快取由 `master` 產生。

先在 repo 的 Settings → Pages 把來源設為 GitHub Actions。

| 名稱 | 類型 | 內容 |
|---|---|---|
| `ANDROID_KEYSTORE_BASE64` | Secret | PKCS12 金鑰的 Base64,別名 `kiiro` |
| `ANDROID_KEYSTORE_PASSWORD` | Secret | 金鑰密碼 |
| `CLOUDFLARE_API_TOKEN` | Secret | Cloudflare API Token(需具備 Workers Scripts: Edit、D1: Edit、Account Settings: Read) |
| `GOOGLE_CLIENT_ID` | Variable | 網頁類型的 OAuth 用戶端 ID |
| `API_URL` | Variable | 預先填入的伺服器網址,可省略 |

Pages 版開啟後選擇連線到伺服器或 Google Drive。伺服器需以 `WEB_ORIGINS` 列出允許的網站,多個以逗號分隔,例如 `https://ch-chang.github.io`。

## MCP

部署後,在 Claude 或 ChatGPT 新增自訂連接器,網址填 `https://<網域>/mcp`。自架時若 HTTPS 由反向代理處理,需設定 `PUBLIC_ORIGIN`,例如 `https://kiiro.example.com`。

更換 `SESSION_SECRET` 會登出所有人,並中斷所有 AI 連線;驗證器 App 的驗證碼也會失效,需以備用碼登入後重新設定。自架並使用 Google Sheets 時,AI 的授權只存在記憶體,重新啟動後需重新連線,也不提供兩步驟驗證與登出所有裝置。

使用者同時遺失驗證器、備用碼與 Passkey 時,先確認身分,再由管理者對資料庫執行:

```sql
UPDATE "accountSecurity" SET "totpSecret" = NULL WHERE "userId" = '<使用者 id>';
DELETE FROM "recoveryCodes" WHERE "userId" = '<使用者 id>';
DELETE FROM "passkeys" WHERE "userId" = '<使用者 id>';
```

## 對外安全

- 在 Cloudflare 的 SSL/TLS → Edge Certificates 開啟 Always Use HTTPS。
- 每位使用者每分鐘最多 120 次請求,附近商店查詢最多 5 次,設定在 `apps/api/wrangler.jsonc` 的 `ratelimits`。自架版沒有這項限制,需由反向代理處理。
- 網頁的安全標頭設定在 `apps/web/public/_headers`,新增外部資源時需一併更新。

## Google 地圖

選用。設定後,附近沒有去過的地方時會查詢 Google 地圖。

1. 啟用 Places API (New) 並建立 API 金鑰。應用程式限制選「無」,API 限制只選 Places API (New)。
2. 將配額 `SearchNearbyRequest per day` 調低,例如 150。
3. 在 `apps/api` 執行 `npx wrangler secret put GOOGLE_PLACES_KEY`。

金鑰只由伺服器使用,不要放進網頁、App 或 GitHub。對外開放前,網站需有公開的使用條款與隱私權政策。
