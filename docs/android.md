# Android

```sh
pnpm --filter @kiiro/web build
cd apps/web && npx cap sync android && npx cap open android
```

支援 Android 8 以上。

正式簽章的 APK 由 GitHub Actions 發佈到 [Releases](https://github.com/CH-Chang/kiiro/releases)。

## 原生版與網頁版

同一個 App 內有兩種介面。第一次開啟時選擇,之後開啟會直接進入上次選的介面,也可以在「設定 → 外觀」切換,登入狀態會保留。

原生版需要連線到伺服器。付款通知、App 鎖、兩步驟驗證與 Passkey 的設定、登錄提醒、位置推薦和 Google Drive 只在網頁版提供。

| 模組 | 內容 |
| --- | --- |
| `app` | 入口、網頁版與系統整合 |
| `screens` | 原生版畫面 |
| `design` | 原生版元件、色彩與動畫 |
| `data` | API、快取、登入與設定 |
| `packages/domain` | 和網頁共用的日期與回饋規則 |

## 連線方式

第一次開啟時選擇「連線到伺服器」並填入網址,或選擇「Google Drive」。伺服器必須使用 HTTPS。之後可在「設定 → 帳號」更換。建置時設定 `VITE_API_URL` 可預先填入網址。

## 權限

第一次開啟時會依序詢問通知、位置與通知存取權。不是從 Play 商店安裝的 App,可能要先在「應用程式資訊」右上角選單選「允許受限制的設定」,才能開啟通知存取權。

## 返回鍵

返回鍵依序關閉選單、對話框,再回到上一頁;在日曆頁按返回會詢問是否離開。

## 付款通知

在 App 的「設定 → 付款通知」開啟通知存取權,再啟用要監聽的規則。收到付款通知時會詢問是否記錄,確認後才儲存。每條規則有條件、排除、金額、項目四個正則;括號圈起的部分就是抓到的內容。網頁版的同一處可以貼上通知內容測試。比對只在裝置上進行;未啟用規則的 App 不會處理。

## 掃描加入帳本

共用帳本的擁有者在「帳本」頁可看到 QR Code。在 App 的「帳本 → 加入帳本」掃描,或用手機相機掃描後在網頁加入。掃描使用 Google Play 服務的掃描畫面,App 不需要相機權限;第一次使用會先下載掃描元件。

## App 鎖與截圖

在「設定 → 安全與隱私」啟用後,開啟 App 或離開超過 1 分鐘需要以指紋、臉部辨識或手機的螢幕鎖定解鎖。同一處可以關閉「允許螢幕截圖」。

## Passkey

「設定 → 安全與隱私」開啟兩步驟驗證後可新增 Passkey,需要 Android 9 以上。伺服器在 `/.well-known/assetlinks.json` 公布可使用 Passkey 的 App;自行簽章時,把 `apps/api/src/android-app.ts` 的指紋換成自己憑證的 SHA-256。

## Google 登入

Google Cloud 需另外建立 Android 類型的 OAuth 用戶端,填入 `app.kiiro.ledger` 與簽章的 SHA-1。伺服器的 `GOOGLE_CLIENT_ID` 仍使用網頁類型的用戶端 ID。
