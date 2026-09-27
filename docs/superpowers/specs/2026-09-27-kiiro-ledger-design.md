# KIIRO 生活共帳與信用卡回饋精算系統 - 設計規格書 (Design Spec)

- **專案名稱**：KIIRO (キイロ)
- **品牌標語 (Slogan)**：留白生活，螢光標記。
- **文件版本**：1.0.0
- **建立日期**：2026-09-27
- **文件狀態**：Approved (已完成訪談與原型驗證)

---

## 1. 專案背景與願景 (Overview & Vision)

現代人在共同生活（情侶、室友、小家庭）記帳時，常常面臨兩大核心痛點：
1. **共同記帳與分帳過度繁瑣**：多數 App 強迫每筆交易精算互相欠款，導致日常生活充滿算計感；或是純條列流水帳，缺乏時間感與生活全景。
2. **信用卡回饋無法自動精算**：每個人使用的信用卡不同，信用卡有「通路加碼」、「限時活動起訖日」、「每期上限」，甚至常透過「行動支付 (LINE Pay) 綁定信用卡」消費。傳統記帳無法正確記錄「扣除回饋前原價」與「扣除回饋後實付淨額」，也無法提醒加碼額度是否超刷。
3. **單筆開銷跨帳本歸屬**：例如去旅行的聚餐，既屬於「旅行專案帳本」，也屬於「家庭日常總帳」，傳統系統只能二選一或手動記兩次。

**KIIRO** 以日系「留白生活」為哲學，結合「螢光標記」的現代先鋒視覺，提供：
- 以**「日曆（Calendar）」為核心的生活記帳**。
- **純共用記帳本**：成員共同記錄與檢視支出，不在乎誰代墊算清帳，專注於生活總花費與分析。
- **Apple Pay 擬真立體卡夾**：個人私有信用卡管理，依發卡銀行歸戶，自動追蹤結帳週期與加碼進度條。
- **兩層式付款架構**：支付工具 (LINE Pay / 街口) ➔ 底層扣款卡片 (台新 / 富邦)。
- **活動檔期起訖管理**：自動比對消費日期的活動檔期有效區間。
- **一筆支出多帳本歸屬**：一筆花費可同時關聯主帳本與專案帳本，金額與卡片額度只扣一次。

---

## 2. 視覺與設計系統 (Design System)

嚴格杜絕公式化 AI 模板感，回歸當代日系高質感生活工藝：

- **色彩哲學 (Color Palette)**：
  - **日系米色白 (Kinari / Linen White `#F6F5F1`)**：淺色模式基底，如高級和紙與文庫本書頁，溫潤柔和、不刺眼。
  - **象牙純白 (Ivory Surface `#FFFFFF`)**：卡片與模態框表面，與米白底形成細膩層次。
  - **沉穩深炭灰 (Charcoal Slate `#161618` / `#202024`)**：暗黑模式基底，摒棄死板冷硬的純黑，具備人文溫度。
  - **電光螢光亮黃 (Acid Highlighter Yellow `#EAFF00`)**：全站焦點色，如螢光筆般醒目標註「省下回饋」、「活動進行中」與「核心操作」。
  - **細緻線條 (Hairlines `#E6E4DD` / `#2D2D33`)**：1px 纖細邊框，取代厚重陰影。
- **排版與字體 (Typography)**：
  - 全站統一採用 **Noto Sans TC (思源黑體)**，字重從 300 到 900 嚴格定義。
  - 數值與日期採用 **JetBrains Mono / Inter** 等寬排列，確保金融數據對齊俐落。
- **動態語言 (Motion & Physics)**：
  - Framer Motion 風格 Spring 物理彈性動效（按鈕 `active:scale-[0.97]`，卡片懸浮立體微位移）。
  - 下拉選單與彈窗採用平滑貝茲曲線進出場。

---

## 3. 系統頁面架構與核心動線 (Screens & UX Flows)

系統由 6 大核心頁面構成（原型檔案已封存於 `prototypes/`）：

### 3.1 形象首頁 (Landing Page - `prototypes/index.html`)
- **未登入狀態**：極致純淨留白，僅包含：
  - 品牌 Logo `KIIRO`
  - 核心 Slogan（無贅字）：
    ```
    留白生活，
    螢光標記。
    ```
  - **Google 一鍵登入按鈕**（Google OAuth）。
  - 深淺色切換。

### 3.2 日曆記帳主頁 (`prototypes/calendar.html`)
- **月曆全景網格 (Calendar View)**：顯示整月日期、每日支出總額，若有回饋則標註螢光黃小圓點。
- **當日支出抽屜/清單**：點擊日曆中某一天，右側即時展示當日明細清單與「+ 記這天」快捷鍵。
- **消費類別佔比圓餅圖 (Doughnut Chart)**：純 SVG 環形圖展示當月餐飲、採買、交通佔比與省下回饋總額。

### 3.3 個人信用卡夾 (Apple Wallet Style - `prototypes/cards.html`)
- **依發卡銀行組織**：台新銀行、台北富邦、國泰世華、玉山銀行等分組。
- **Apple Pay 擬真立體金屬質感卡面**：帶有 EMV 晶片紋理、卡號末四碼、結帳日標記與懸浮立體效果。
- **結帳週期與通路加碼進度條**：當期結帳區間（例如 08/11 ~ 09/10）、累計刷卡金額、已用加碼額度百分比（如 93% 螢光黃警示）。
- **隱私聲明**：個人卡庫與刷卡總量對共同帳本其他成員完全保密。

### 3.4 通路與活動檔期管理 (`prototypes/channels.html`)
- **常用通路標籤庫**：餐飲美食、全聯福利中心、Uber Eats、日本實體店等，支援自訂新增。
- **信用卡活動檔期庫**：
  - 設定活動名稱、所屬卡片、指定付款工具 (如 LINE Pay)、適用通路、加碼 %、每期上限。
  - **活動有效起訖區間（Effective Dates: 開始日 ~ 結束日）**。
  - 自動判斷狀態：`[ 檔期進行中 ]`、`[ 已過期 ]`。

### 3.5 記錄支出頁面 (`prototypes/record.html`)
- **主次分明**：頂部為 48px 大字金額輸入（Hero Amount Display）。
- **手刻自訂下拉元件 (Custom Dropdown)**：捨棄原生 Select，手刻滑動展開選單。
- **兩層式付款工具組合**：
  - 第一層：支付工具 (LINE Pay / 街口 / Apple Pay / 實體卡 / 現金)。
  - 第二層：底層扣款信用卡 (Alex 私有卡庫)。
- **一筆支出多帳本歸屬**：可複選同時歸屬主帳本（家庭帳本）與專案帳本（香港旅行），金額與卡片回饋僅計算一次。
- **即時回饋折抵動態試算**：即時比對有效檔期，算出實付淨額與現省金額。

### 3.6 獨立帳本管理專區 (`prototypes/wallets.html`)
- 獨立於頂部 Nav，專門管理共同帳本與個人私密帳本。
- 專屬 6 碼加入邀請碼（如 `KIIRO-8820`）一鍵複製。
- 輸入邀請碼加入他人帳本彈窗。
- 成員清單與權限檢視（Owner / Member）。

### 3.7 個人設定頁面 (`prototypes/settings.html`)
- 掃除所有技術字眼，僅保留個人 Google 帳號、大頭貼、深淺色切換、推播提醒。

---

## 4. 技術架構與選型 (Technical Architecture)

```
                    ┌───────────────────────────────────┐
                    │       React 19 + Tailwind CSS     │
                    │       (Capacitor for Android)     │
                    └─────────────────┬─────────────────┘
                                      │ Bearer JWT (Google Auth)
                                      ▼
                    ┌───────────────────────────────────┐
                    │      Google Cloud Run (NestJS)    │
                    │      TypeORM + RESTful APIs       │
                    └─────────────────┬─────────────────┘
                                      │ Connection Pool (PgBouncer)
                                      ▼
                    ┌───────────────────────────────────┐
                    │    Supabase Serverless Postgres   │
                    │     (Strict 3NF, Zero JSON cols)  │
                    └───────────────────────────────────┘
```

1. **Monorepo 管理**：
   - 工具：**Turborepo + pnpm**
   - 目錄結構：
     - `apps/web`：React 19 + Tailwind CSS + Capacitor (Android Ready)
     - `apps/api`：NestJS (唯一核心 API 服務，Docker 容器化部署至 Cloud Run 免費額度)
     - `packages/shared`：前後端共用 TypeScript DTO、Enum、實體型別與驗證規則 (Zod)
2. **前端技術**：
   - React 19 + Vite
   - Tailwind CSS (客製 Kinari `#F6F5F1` 與 Charcoal `#161618` 色票)
   - TanStack Query v5 (React Query)
   - Lucide Icons (簡約現代圖標)
   - Capacitor 6/7 (預備 Android 打包與 Safe Area 適配)
3. **後端技術**：
   - NestJS 10 + TypeORM
   - Passport + Firebase Admin SDK (驗證前端 Google OAuth 簽發之 JWT ID Token)
   - Google Cloud Run (無狀態容器，利用每月 200 萬次免費請求額度)
4. **資料庫**：
   - **Supabase Serverless PostgreSQL** (永久免費額度 500MB，完美契合關聯正規化與連線池)

---

## 5. 資料庫模型設計 (Normalized Relational Database Schema)

嚴格遵守第三正規化（3NF）：
- **零 JSON 欄位**：所有多項屬性拆為獨立實體。
- **零逗號字串**：所有關聯透過外鍵或 Junction Table 維護。
- **完整外鍵約束 (Foreign Keys) 與唯一索引 (Unique Constraints)**。

### 5.1 實體定義 (Entity Definitions)

```
[User] 1 ──── N [WalletMember] N ──── 1 [Wallet]
   │                                       │
   │ 1                                     │ 1
   ▼ N                                     ▼ N
[PaymentMethod] 1 ── N [Transaction] N ── 1 [TransactionWallet]
   │                         │
   ├── 1 ── N [CashbackRule] ┘
   │                │
   │ 1              │ 1
   ▼ N              ▼ N
[CardCycleSummary] 1 ── N [CardCycleRuleUsage]
```

#### 1. `users` (使用者)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 系統使用者唯一識別碼 |
| `firebaseUid` | VARCHAR(128) (Unique) | 對應 Google OAuth / Firebase UID |
| `email` | VARCHAR(255) (Unique) | 電子郵件 |
| `displayName` | VARCHAR(100) | 暱稱 |
| `photoUrl` | VARCHAR(500) | 大頭貼網址 (可為空) |
| `defaultWalletId`| UUID (FK, Nullable) | 預設個人帳本 ID |
| `createdAt` | TIMESTAMPTZ | 建立時間 |
| `updatedAt` | TIMESTAMPTZ | 更新時間 |

#### 2. `wallets` (帳本 / 錢包)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 帳本唯一識別碼 |
| `name` | VARCHAR(100) | 帳本名稱 (如「台北小窩」、「香港旅行 2026」) |
| `type` | ENUM ('PERSONAL', 'SHARED') | 帳本類型 |
| `ownerId` | UUID (FK -> users.id) | 建立者 UID |
| `inviteCode` | VARCHAR(32) (Unique, Nullable) | 專屬 6-8 碼加入邀請碼 |
| `createdAt` | TIMESTAMPTZ | 建立時間 |
| `updatedAt` | TIMESTAMPTZ | 更新時間 |

#### 3. `wallet_members` (帳本成員關聯表，正規化多對多)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 關聯識別碼 |
| `walletId` | UUID (FK -> wallets.id, Cascade) | 帳本 ID |
| `userId` | UUID (FK -> users.id, Cascade) | 成員 ID |
| `role` | ENUM ('OWNER', 'MEMBER') | 角色權限 |
| `joinedAt` | TIMESTAMPTZ | 加入時間 |
- *Unique Constraint*: `(walletId, userId)`

#### 4. `channels` (消費通路 / 商家標籤表)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 通路識別碼 |
| `name` | VARCHAR(50) | 通路名稱 (如「餐飲美食」、「全聯福利中心」) |
| `code` | VARCHAR(50) (Unique) | 通路代碼 (如 `RESTAURANT`, `PX_MART`, `UBER_EATS`) |
| `isSystem` | BOOLEAN | 是否為系統內建 (預設 true) |

#### 5. `payment_tools` (第一層支付工具 / 渠道表)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 工具識別碼 |
| `code` | VARCHAR(50) (Unique) | 代碼 (如 `LINE_PAY`, `APPLE_PAY`, `PHYSICAL_CARD`, `CASH`) |
| `name` | VARCHAR(50) | 名稱 (如「LINE Pay 行動支付」、「現金」) |
| `requiresFundingCard` | BOOLEAN | 是否需要綁定底層信用卡扣款 (現金為 false，LINE Pay 為 true) |

#### 6. `payment_methods` (第二層個人信用卡 / 底層資產表 - Alex 私有)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 卡片識別碼 |
| `userId` | UUID (FK -> users.id, Cascade) | 擁有者 UID (嚴格個人私有) |
| `bankName` | VARCHAR(50) | 發卡銀行 (如「台新銀行」、「台北富邦」) |
| `cardName` | VARCHAR(100) | 卡片名稱 (如「@GoGo 悠遊御璽卡」) |
| `cardLastFour` | VARCHAR(4) | 卡號末四碼 (選填) |
| `billingStatementDay` | SMALLINT | 帳單結帳日 (如 10 號，則週期為上月 11 號～當月 10 號) |
| `defaultCashbackRate` | NUMERIC(5, 2) | 全通路基礎回饋 % (如 0.50 代表 0.5%) |
| `createdAt` | TIMESTAMPTZ | 建立時間 |
| `updatedAt` | TIMESTAMPTZ | 更新時間 |

#### 7. `cashback_rules` (信用卡活動檔期加碼規則表 - 支援有效起訖日)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 規則識別碼 |
| `paymentMethodId` | UUID (FK -> payment_methods.id, Cascade) | 所屬信用卡 ID |
| `paymentToolId` | UUID (FK -> payment_tools.id, Nullable) | 指定付款工具 (如指定 LINE Pay，null 代表無限制) |
| `channelId` | UUID (FK -> channels.id, Nullable) | 指定適用通路 (null 代表全通路) |
| `campaignName` | VARCHAR(100) | 活動名稱 (如「Q3/Q4 LINE Pay 加碼活動」) |
| `rate` | NUMERIC(5, 2) | 加碼回饋百分比 (如 3.80 代表 3.8%) |
| `maxCashback` | NUMERIC(10, 2) | 每期加碼回饋上限金額 (null 為無上限) |
| `startDate` | DATE | **活動起始日** (含) |
| `endDate` | DATE | **活動截止日** (含) |
| `createdAt` | TIMESTAMPTZ | 建立時間 |

#### 8. `transactions` (收支交易明細表 - 快照式儲存)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 交易流水號 |
| `userId` | UUID (FK -> users.id) | 記帳者 / 付款人 UID |
| `paymentToolId` | UUID (FK -> payment_tools.id) | 使用之第一層支付工具 |
| `paymentMethodId` | UUID (FK -> payment_methods.id, Nullable) | 底層扣款信用卡 (現金則為空) |
| `channelId` | UUID (FK -> channels.id) | 消費通路 / 商家 |
| `appliedRuleId` | UUID (FK -> cashback_rules.id, Nullable) | 套用之活動規則 ID (快照) |
| `originalAmount` | NUMERIC(12, 2) | 原始單據消費面額 (原價) |
| `cashbackAmount` | NUMERIC(12, 2) | 計算得出之回饋金額 (預設 0.00) |
| `netAmount` | NUMERIC(12, 2) | 扣除回饋後實付淨額 (`originalAmount - cashbackAmount`) |
| `transactionDate` | TIMESTAMPTZ | 消費時間 |
| `cycleKey` | VARCHAR(20) | 所屬結帳週期標記 (如 `"2026-09-10"`) |
| `paymentSnapshot` | VARCHAR(100) | 卡片/支付工具名稱快照 (避免日後刪卡影響歷史) |
| `channelSnapshot` | VARCHAR(50) | 通路名稱快照 |
| `note` | VARCHAR(255) | 備註說明 (選填) |
| `createdAt` | TIMESTAMPTZ | 建立時間 |

#### 9. `transaction_wallets` (交易與帳本多對多關聯表 - 支援一筆歸屬多帳本)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 關聯識別碼 |
| `transactionId` | UUID (FK -> transactions.id, Cascade) | 交易 ID |
| `walletId` | UUID (FK -> wallets.id, Cascade) | 歸屬帳本 ID |
| `isPrimary` | BOOLEAN | 是否為發起之主要帳本 |
| `createdAt` | TIMESTAMPTZ | 建立時間 |
- *Unique Constraint*: `(transactionId, walletId)`

#### 10. `card_cycle_summaries` (卡片結帳期匯總表)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 匯總識別碼 |
| `paymentMethodId` | UUID (FK -> payment_methods.id, Cascade) | 信用卡 ID |
| `userId` | UUID (FK -> users.id) | 擁有者 UID |
| `cycleKey` | VARCHAR(20) | 週期標記 (如 `"2026-09-10"`) |
| `totalOriginal` | NUMERIC(12, 2) | 當期累積刷卡金額 |
| `totalCashback` | NUMERIC(12, 2) | 當期累積賺取回饋金額 |
| `updatedAt` | TIMESTAMPTZ | 更新時間 |
- *Unique Constraint*: `(paymentMethodId, cycleKey)`

#### 11. `card_cycle_rule_usages` (各加碼規則當期已用額度追蹤表 - 取代 JSON 字典)
| 欄位名 | 型別 | 說明 |
|---|---|---|
| `id` | UUID (PK) | 追蹤識別碼 |
| `cardCycleSummaryId`| UUID (FK -> card_cycle_summaries.id, Cascade) | 結帳期匯總 ID |
| `cashbackRuleId` | UUID (FK -> cashback_rules.id, Cascade) | 活動規則 ID |
| `usedCashback` | NUMERIC(10, 2) | 當期該規則已發放之加碼金額 |
- *Unique Constraint*: `(cardCycleSummaryId, cashbackRuleId)`

---

## 6. 核心商業邏輯與計算引擎 (Business Logic Engine)

### 6.1 結帳週期 Key 演算
根據卡片設定之 `billingStatementDay`（結帳日，例如 10 號）：
- 若消費日期的「日」 $\le$ 10：結帳日為當月 10 號，`cycleKey = "YYYY-MM-10"`（區間為上月 11 號～當月 10 號）。
- 若消費日期的「日」 $>$ 10：結帳日為次月 10 號，`cycleKey = "YYYY-(MM+1)-10"`（區間為當月 11 號～次月 10 號）。

### 6.2 兩層式付款與活動檔期回饋試算流程
1. **輸入**：`originalAmount`, `paymentToolId`, `paymentMethodId`, `channelId`, `transactionDate`。
2. **第一層判定**：若 `paymentTool.requiresFundingCard == false`（如現金），回饋金額為 0，`netAmount = originalAmount`。
3. **第二層判定**：若為信用卡扣款：
   - 計算該筆交易的 `cycleKey`。
   - 搜尋卡片規則庫中符合以下所有條件的加碼規則：
     - `cashbackRule.paymentToolId == paymentToolId`（或為 null 不限工具）
     - `cashbackRule.channelId == channelId`（或為 null 不限通路）
     - **`startDate <= transactionDate.toISODate() <= endDate`（消費日落在活動有效檔期內）**
   - 若匹配到多個規則，取回饋率高者；若無匹配規則，套用卡片 `defaultCashbackRate`。
4. **上限額度截斷 (Cap Calculation)**：
   - 理論回饋額 $C_{theoretical} = originalAmount \times (rate / 100)$。
   - 若規則有每期上限 $Max$，查詢 `card_cycle_rule_usages` 取得已用額度 $U$：
     - 剩餘加碼空間 $R = \max(0, Max - U)$
     - 實質回饋額 $C_{actual} = \min(C_{theoretical}, R)$
   - 若無上限：$C_{actual} = C_{theoretical}$。
5. **實付淨額**：$netAmount = originalAmount - C_{actual}$。
6. **原子資料庫交易 (TypeORM Transaction)**：
   - 寫入 `transactions`
   - 寫入 `transaction_wallets`（支援複選多帳本）
   - Upsert `card_cycle_summaries`
   - 若套用加碼規則，Upsert `card_cycle_rule_usages` 累加 `usedCashback += C_{actual}`。

---

## 7. RESTful API 規格列表 (NestJS Endpoints)

所有端點均受 Bearer JWT 守衛（`FirebaseAuthGuard`）保護：

- **Auth & Profile**:
  - `POST /api/auth/sync`：同步 Google 帳號資訊，首次自動建立個人私有預設帳本。
  - `GET /api/users/me`：取得個人資料與帳本列表。
- **Wallets (帳本管理)**:
  - `GET /api/wallets`：取得我加入與擁有的帳本清單。
  - `POST /api/wallets`：建立新的共同帳本 (自動生成專屬邀請碼)。
  - `POST /api/wallets/join`：輸入 6 碼邀請碼加入他人帳本。
  - `GET /api/wallets/:id/members`：取得該帳本成員名單。
- **Channels & Campaigns (通路與檔期管理)**:
  - `GET /api/channels`：取得常用通路清單。
  - `POST /api/channels`：新增自訂通路標籤。
  - `GET /api/campaigns`：取得信用卡活動檔期庫（含起訖日狀態）。
  - `POST /api/campaigns`：為信用卡新增檔期活動規則。
  - `DELETE /api/campaigns/:id`：刪除活動規則。
- **Cards & Vault (個人信用卡夾)**:
  - `GET /api/payment-methods`：取得個人的信用卡夾（依銀行分組）。
  - `POST /api/payment-methods`：新增個人信用卡 (銀行、卡名、結帳日、全通路回饋)。
  - `GET /api/payment-methods/:id/cycle-summary`：取得卡片當期結帳進度與通路加碼額度條。
- **Transactions (收支與日曆)**:
  - `GET /api/wallets/:walletId/calendar?year=2026&month=9`：取得月曆每日花費匯總與回饋標記點。
  - `GET /api/wallets/:walletId/transactions?date=2026-09-25`：取得指定日期或分頁明細。
  - `POST /api/transactions`：新增支出（傳入多個 `walletIds`、金額、支付工具、卡片、通路，自動快照回饋前後數值）。
  - `GET /api/wallets/:walletId/stats?year=2026&month=9`：取得月度圓餅圖分類佔比與總省下回饋。

---

## 8. 非功能性需求與邊界規範 (NFRs & Constraints)

1. **免費額度保護機制 (Zero Cost Guarantee)**：
   - 查詢月曆與首頁時，充分利用 `card_cycle_summaries` 與預先匯總，杜絕頻繁全表遍歷，確保在 Supabase Postgres 500MB 與 Cloud Run 每月 200 萬次請求免費額度內永續運行。
2. **行動裝置原生感 (Capacitor Ready)**：
   - 全面適配 Safe Area Insets（避開 Android 狀態列與底部手勢條）。
   - 按鈕具備觸覺反饋與 Spring 微縮放。
3. **數據隱私與隔離**：
   - 信用卡規則與刷卡額度為個人私有，共同帳本僅呈現消費時套用之折抵數值，其他成員絕對無法查詢他人卡庫。
