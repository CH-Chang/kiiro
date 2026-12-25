# KIIRO

共用記帳與信用卡回饋計算。支援網頁與 Android。

- **帳本**:個人或共用,一筆支出可以記到多本。
- **卡片回饋**:依台灣信用卡的規則試算,比較每張卡的實付金額。
- **快速記帳**:依習慣、位置或付款通知推薦要記的支出。
- **自選儲存位置**:自己的伺服器,或自己的 Google Drive。

[開啟網頁版](https://ch-chang.github.io/kiiro/) · [下載 Android App](https://github.com/CH-Chang/kiiro/releases/latest)

## 文件

| 文件 | 內容 |
|---|---|
| [架構](docs/architecture.md) | 程式結構、資料流、API 驗證 |
| [回饋規則](docs/rewards.md) | 規則設定與計算方式 |
| [部署](docs/deployment.md) | Google Cloud、Cloudflare、Docker、GitHub Actions |
| [Android](docs/android.md) | 建置、連線方式、付款通知 |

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

## 位置推薦

在「設定 → 位置推薦」開啟,預設關閉。在同一處記過兩次的通路,靠近時會詢問是否記錄;位置只存在該裝置。伺服器設定 Google 地圖後,也能辨識沒去過的分店,只用來比對你自己的通路名稱,不保存 Google 的店名。
