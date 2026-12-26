# 架構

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

畫面只呼叫 `Gateway`。連線到伺服器時由 API 執行 usecase,使用 Google Drive 時則直接在瀏覽器執行同一套 usecase。

```text
畫面 → Gateway ─┬─ API → usecases → Store(D1、SQLite、PostgreSQL、Google Sheets)
                └─ 瀏覽器 → usecases → Store(Google Drive 的試算表)
```

新增儲存方式時,實作 `packages/core/src/ports/store.ts` 的 `Store`,並加入 `packages/storage/test/stores.ts`,即可套用同一組測試。

資料表定義在 `packages/storage/src/schema.ts` 與 `sql/migrations.ts`。修改後先建置 `packages/storage`,再到 `apps/api` 執行 `node scripts/write-migrations.mjs` 更新 D1 的 migration。

銀行與卡片資料放在 `apps/web/catalog-source`,建置網頁時會產生 `catalog.json`;銀行圖示放在 `apps/web/public/bank-logos/<銀行代碼>.jpg`。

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

登入有效 30 天,使用期間自動延長。Google Drive 的 refresh token 以 `SESSION_SECRET` 加密後交由裝置保存,伺服器不留存。

AI 助理以裝置授權流程連線:AI 取得代碼並打開瀏覽器,使用者在 `/connect` 核對後同意,AI 輪詢取得自己的憑證。AI 只能呼叫 `apps/api/src/agents.ts` 列出的功能,使用者可隨時在設定中斷。使用方式見 `apps/web/public/ai/guide.md`。

支援 MCP 的 AI 直接連到 `/mcp`,採用 Streamable HTTP,不保存連線狀態。授權依 OAuth 2.1:AI 自行登記後,使用者在 `/authorize` 同意,AI 以授權碼與 PKCE 換取 1 小時的 access token;refresh token 每次使用都會更換,只容許 60 秒內重試,重複使用更舊的會中斷連線,30 天沒使用則失效。登記資料簽章後交由 AI 保存,伺服器只留授權紀錄。工具定義在 `apps/api/src/mcp.ts`,授權在 `apps/api/src/oauth.ts`。

共用帳本的邀請要對方同意後才生效。成員被移除或改為只能查看後,不能再修改記在該帳本的帳目。

兩步驟驗證為選用,以驗證器 App(TOTP)為主,開啟後可再加 Passkey。TOTP 金鑰以 `SESSION_SECRET` 加密,備用碼只存雜湊值;15 分鐘內輸入錯誤 5 次會暫停驗證。Passkey 綁定網域,網頁與 Android App 共用;GitHub Pages 版只能用驗證碼。「登出所有裝置」會讓先前簽發的登入憑證全部失效,並中斷所有 AI 連線。程式在 `apps/api/src/account-security.ts`。

每次登入都有獨立的簽章金鑰。瀏覽器以不可匯出的 `CryptoKey` 保存,Android 以 Keystore 加密保存。網站必須使用 HTTPS;`localhost` 除外。
