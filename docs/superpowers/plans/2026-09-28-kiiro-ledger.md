# KIIRO 生活共帳與信用卡回饋精算系統 實作計畫 (Implementation Plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建置 KIIRO 生活共帳與信用卡回饋精算系統，包含 Turborepo Monorepo、共用型別庫 (`packages/shared`)、NestJS + TypeORM 後端 (`apps/api`) 以及 React 19 + Tailwind 前端 (`apps/web`)。

**Architecture:** 採用 Turborepo + pnpm Monorepo 架構。後端採用 NestJS + TypeORM 操作 Supabase PostgreSQL（嚴格 3NF 關聯正規化），提供雙層支付架構、活動起訖比對、卡片結帳期額度快取與一筆支出多帳本歸屬。前端採用 React 19 + Tailwind CSS 實現日系米色白與深炭灰、Framer Motion 物理動效、日曆記帳全景與 Apple Pay 擬真立體卡夾。

**Tech Stack:** Turborepo, pnpm, TypeScript, React 19, Vite, Tailwind CSS, Lucide React, NestJS 10, TypeORM, Supabase PostgreSQL, Firebase Auth (Google OAuth), Vitest / Jest.

## Global Constraints

- **字體規範**：全站統一採用 `Noto Sans TC`（繁體中文）與 `JetBrains Mono`（等寬數字），嚴格禁用日文字符。
- **色彩系統**：淺色基底採用和紙米色白 `Kinari (#F6F5F1)`；暗黑模式採用深炭灰 `Charcoal (#161618)`；重點標記採用電光螢光亮黃 `Acid (#EAFF00)`。
- **資料庫規範**：嚴格遵守第三正規化（3NF），禁止在欄位存儲 JSON 物件或逗號分隔字串，所有關聯採用外鍵或中介關聯表（如 `transaction_wallets`）。
- **Slogan 嚴格鎖定**：`留白生活，螢光標記。`（不添加任何額外副標文字）。
- **無技術術語**：前台介面與設定頁面嚴禁出現「資料庫」、「後端」、「API」等工程名詞。

---

## 檔案結構規劃 (File Structure)

```
C:\Code\CH-Chang\mc\
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── packages/
│   └── shared/
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           ├── enums.ts
│           ├── types.ts
│           ├── dtos/
│           └── utils/
│               ├── cycle.ts
│               └── cashback.ts
├── apps/
│   ├── api/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── database/
│   │   │   │   └── entities/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── wallets/
│   │   │   │   ├── channels/
│   │   │   │   ├── payment-methods/
│   │   │   │   └── transactions/
│   │   │   └── common/
│   │   │       ├── guards/
│   │   │       └── filters/
│   │   └── test/
│   └── web/
│       ├── package.json
│       ├── vite.config.ts
│       ├── tailwind.config.ts
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── App.tsx
│           ├── components/
│           ├── pages/
│           │   ├── LandingPage.tsx
│           │   ├── CalendarPage.tsx
│           │   ├── CardsPage.tsx
│           │   ├── ChannelsPage.tsx
│           │   ├── RecordPage.tsx
│           │   ├── WalletsPage.tsx
│           │   └── SettingsPage.tsx
│           └── hooks/
```

---

### Task 1: 初始化 Monorepo 與共用型別庫 (`packages/shared`)

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `turbo.json`
- Create: `tsconfig.base.json`
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/enums.ts`
- Create: `packages/shared/src/types.ts`
- Create: `packages/shared/src/utils/cycle.ts`
- Create: `packages/shared/src/utils/cashback.ts`
- Create: `packages/shared/src/index.ts`
- Test: `packages/shared/src/utils/cycle.spec.ts`
- Test: `packages/shared/src/utils/cashback.spec.ts`

**Interfaces:**
- Produces:
  - `calculateBillingCycleKey(date: Date | string, statementDay: number): string`
  - `calculateCashback(amount: number, rate: number, usedCap: number, maxCap?: number): { cashback: number; netAmount: number }`
  - Enums: `WalletType`, `WalletRole`, `PaymentToolCode`

- [ ] **Step 1: 建立 Monorepo 基礎設定檔**

在根目錄建立 `package.json`、`pnpm-workspace.yaml`、`turbo.json`、`tsconfig.base.json`。

- [ ] **Step 2: 撰寫 `cycle.spec.ts` 測試（結帳週期 Key 演算）**

```typescript
import { describe, it, expect } from 'vitest';
import { calculateBillingCycleKey } from './cycle';

describe('calculateBillingCycleKey', () => {
  it('should return current month key when transaction day is <= statementDay', () => {
    // 2026-09-08 <= 10 -> cycle ends on 2026-09-10
    expect(calculateBillingCycleKey('2026-09-08', 10)).toBe('2026-09-10');
  });

  it('should return next month key when transaction day is > statementDay', () => {
    // 2026-09-15 > 10 -> cycle ends on 2026-10-10
    expect(calculateBillingCycleKey('2026-09-15', 10)).toBe('2026-10-10');
  });

  it('should handle year rollover when transaction in December is > statementDay', () => {
    expect(calculateBillingCycleKey('2026-12-20', 10)).toBe('2027-01-10');
  });
});
```

- [ ] **Step 3: 撰寫 `cashback.spec.ts` 測試（回饋試算與上限截斷）**

```typescript
import { describe, it, expect } from 'vitest';
import { calculateCashback } from './cashback';

describe('calculateCashback', () => {
  it('should calculate uncapped cashback accurately', () => {
    const res = calculateCashback(1000, 3.8);
    expect(res.cashback).toBe(38);
    expect(res.netAmount).toBe(962);
  });

  it('should cap cashback when remaining limit is less than theoretical cashback', () => {
    // maxCap 300, used 280 -> remaining 20, theoretical 38 -> capped at 20
    const res = calculateCashback(1000, 3.8, 280, 300);
    expect(res.cashback).toBe(20);
    expect(res.netAmount).toBe(980);
  });

  it('should return 0 cashback when cap is already exhausted', () => {
    const res = calculateCashback(1000, 3.8, 300, 300);
    expect(res.cashback).toBe(0);
    expect(res.netAmount).toBe(1000);
  });
});
```

- [ ] **Step 4: 實作 `packages/shared` 模組與函式並驗證測試通過**

執行 `pnpm --filter @kiiro/shared test`，確保測試全數 PASS。

- [ ] **Step 5: Git Commit**

```bash
git add package.json pnpm-workspace.yaml turbo.json tsconfig.base.json packages/shared
git commit -m "feat(shared): setup monorepo and shared models with cycle/cashback logic"
```

---

### Task 2: 建置後端 NestJS 與 TypeORM 實體 (`apps/api`)

**Files:**
- Create: `apps/api/package.json`
- Create: `apps/api/tsconfig.json`
- Create: `apps/api/src/main.ts`
- Create: `apps/api/src/app.module.ts`
- Create: `apps/api/src/database/entities/user.entity.ts`
- Create: `apps/api/src/database/entities/wallet.entity.ts`
- Create: `apps/api/src/database/entities/wallet-member.entity.ts`
- Create: `apps/api/src/database/entities/channel.entity.ts`
- Create: `apps/api/src/database/entities/payment-tool.entity.ts`
- Create: `apps/api/src/database/entities/payment-method.entity.ts`
- Create: `apps/api/src/database/entities/cashback-rule.entity.ts`
- Create: `apps/api/src/database/entities/transaction.entity.ts`
- Create: `apps/api/src/database/entities/transaction-wallet.entity.ts`
- Create: `apps/api/src/database/entities/card-cycle-summary.entity.ts`
- Create: `apps/api/src/database/entities/card-cycle-rule-usage.entity.ts`
- Test: `apps/api/test/database/entities.spec.ts`

**Interfaces:**
- Consumes: `@kiiro/shared`
- Produces: TypeORM Entities with strict 3NF relations, cascaded deletes, and unique indexes.

- [ ] **Step 1: 建立 NestJS 專案基底與相依套件**

安裝 `@nestjs/common`, `@nestjs/core`, `@nestjs/typeorm`, `typeorm`, `pg`, `passport`, `passport-jwt` 等。

- [ ] **Step 2: 撰寫實體關聯測試**

驗證各 Entity 具備正確的外鍵關係、UniqueConstraint（如 `wallet_members(walletId, userId)` 與 `transaction_wallets(transactionId, walletId)`）。

- [ ] **Step 3: 實作 11 個標準 3NF TypeORM 實體檔案**

嚴格遵守規格書第 5 節之欄位型別，禁止使用 `type: 'json'`。

- [ ] **Step 4: 執行測試並驗證編譯通過**

執行 `pnpm --filter @kiiro/api test`。

- [ ] **Step 5: Git Commit**

```bash
git add apps/api
git commit -m "feat(api): scaffold nestjs with normalized typeorm entities"
```

---

### Task 3: 實作後端核心商業邏輯模組 (`apps/api`)

**Files:**
- Create: `apps/api/src/modules/auth/`
- Create: `apps/api/src/modules/wallets/`
- Create: `apps/api/src/modules/channels/`
- Create: `apps/api/src/modules/payment-methods/`
- Create: `apps/api/src/modules/transactions/`
- Test: `apps/api/src/modules/transactions/transactions.service.spec.ts`
- Test: `apps/api/src/modules/wallets/wallets.service.spec.ts`

**Interfaces:**
- Produces:
  - `POST /api/auth/sync`
  - `GET /api/wallets`
  - `POST /api/wallets`
  - `POST /api/wallets/join`
  - `GET /api/channels`
  - `GET /api/payment-methods`
  - `POST /api/transactions` (支援傳入多帳本 `walletIds`、自動比對活動起訖與計算回饋快照)
  - `GET /api/wallets/:id/calendar` (月曆每日消費與回饋標註資料)

- [ ] **Step 1: 撰寫 `transactions.service.spec.ts` 測試**

測試兩層式支付比對（LINE Pay 綁定 @GoGo 卡在活動起訖期間內正確套用加碼 3.8%）、測試一筆交易寫入多個帳本（`transaction_wallets` 產生 2 筆關聯）、測試卡片累計額度更新。

- [ ] **Step 2: 實作 TransactionsService 與原子資料庫交易 (TypeORM Transaction)**

確保交易寫入、帳本多對多關聯、卡片結帳期匯總在同一個 TransactionRunner 內完成。

- [ ] **Step 3: 實作 WalletsService、ChannelsService、PaymentMethodsService**

實作帳本邀請碼生成與驗證、個人卡片與活動起訖管理。

- [ ] **Step 4: 執行單元與整合測試確保 PASS**

執行 `pnpm --filter @kiiro/api test`。

- [ ] **Step 5: Git Commit**

```bash
git add apps/api/src/modules
git commit -m "feat(api): implement business logic services and controllers"
```

---

### Task 4: 建置前端 React 19 與 Tailwind CSS 基底 (`apps/web`)

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/tailwind.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/App.tsx`
- Create: `apps/web/src/components/Navbar.tsx`
- Create: `apps/web/src/components/BottomNav.tsx`
- Create: `apps/web/src/components/CustomDropdown.tsx`
- Test: `apps/web/src/components/CustomDropdown.spec.tsx`

**Interfaces:**
- Consumes: `@kiiro/shared`
- Produces: Design System components (Kinari `#F6F5F1`, Charcoal `#161618`, Acid Yellow `#EAFF00`, Noto Sans TC, Custom Dropdown without native select).

- [ ] **Step 1: 建立 Vite + React 19 專案並配置 Tailwind 與字體**

配置 `@tailwindcss/vite` 或 Tailwind CSS PostCSS，導入 `Noto Sans TC` 與色票規範。

- [ ] **Step 2: 實作手刻自訂下拉元件 (`CustomDropdown.tsx`) 並撰寫測試**

測試點擊展開、選中關閉、點擊外部關閉（Click Outside）等行為。

- [ ] **Step 3: 實作共用導航列 (`Navbar.tsx` 與行動端 `BottomNav.tsx`)**

包含日曆記帳、信用卡夾、通路與活動、帳本管理、個人設定與記一筆按鈕。

- [ ] **Step 4: 驗證建置與測試**

執行 `pnpm --filter @kiiro/web test` 與 `pnpm --filter @kiiro/web build`。

- [ ] **Step 5: Git Commit**

```bash
git add apps/web
git commit -m "feat(web): setup react 19, tailwind design system, and custom dropdown"
```

---

### Task 5: 實作前端 6 大核心頁面與 API 串接 (`apps/web`)

**Files:**
- Create: `apps/web/src/pages/LandingPage.tsx` (純粹 Slogan + Google 登入按鈕，米白與深炭灰)
- Create: `apps/web/src/pages/CalendarPage.tsx` (月曆全景、每日花費、螢光黃回饋點、SVG 圓餅圖)
- Create: `apps/web/src/pages/CardsPage.tsx` (Apple Pay 擬真立體金屬卡夾、銀行分類、加碼進度條)
- Create: `apps/web/src/pages/ChannelsPage.tsx` (通路標籤庫、活動有效起訖日設定)
- Create: `apps/web/src/pages/RecordPage.tsx` (金額置頂 Hero Display、手刻下拉、兩層式支付、多帳本複選)
- Create: `apps/web/src/pages/WalletsPage.tsx` (共同帳本、6 碼邀請碼、加入他人帳本)
- Create: `apps/web/src/pages/SettingsPage.tsx` (Google 帳號資訊、無技術名詞)
- Test: `apps/web/src/pages/RecordPage.spec.tsx`

**Interfaces:**
- Consumes: `@kiiro/shared`, Backend APIs
- Produces: 完整交互應用程式，忠實還原 `prototypes/` 之高質感視覺。

- [ ] **Step 1: 實作 `LandingPage.tsx`**

嚴格呈現兩行 Slogan：
```
留白生活，
螢光標記。
```
搭配 Google 登入按鈕。

- [ ] **Step 2: 實作 `CalendarPage.tsx`**

實作整月日曆網格、選定日期明細連動、SVG 環形圓餅圖。

- [ ] **Step 3: 實作 `CardsPage.tsx` 與 `ChannelsPage.tsx`**

實作 Apple Pay 擬真卡片外觀、發卡銀行分組、活動起訖日區間提示。

- [ ] **Step 4: 實作 `RecordPage.tsx` 與測試**

實作頂部 48px 大字金額輸入、兩層式支付選擇器、多帳本複選核取方塊、即時回饋折抵試算。撰寫單元測試驗證回饋數值反應。

- [ ] **Step 5: 實作 `WalletsPage.tsx` 與 `SettingsPage.tsx`**

實作帳本邀請碼發送、加入帳本彈窗，個人設定頁確保零技術術語。

- [ ] **Step 6: 驗證整體建置無誤**

執行 `pnpm build`（Turborepo 全庫建置）。

- [ ] **Step 7: Git Commit**

```bash
git add apps/web/src/pages
git commit -m "feat(web): implement all 6 core pages with full feature parity"
```

---

### Task 6: 容器化與 Cloud Run 部署準備 (Deployment Setup)

**Files:**
- Create: `apps/api/Dockerfile`
- Create: `docker-compose.yml` (本地開發含 Postgres 與模擬環境)
- Create: `.env.example`
- Create: `apps/web/capacitor.config.ts`

- [ ] **Step 1: 建立 Cloud Run 專用多階段 Dockerfile (`apps/api/Dockerfile`)**

確保映像檔輕量且啟動快速，契合 Cloud Run 實例自動伸縮。

- [ ] **Step 2: 建立本地 `docker-compose.yml` 與 `.env.example`**

包含 Supabase / Postgres 連線設定、Firebase 專案環境變數。

- [ ] **Step 3: 配置 `capacitor.config.ts` (Android Ready)**

設定 App ID `com.kiiro.app`、App Name `KIIRO`、WebDir `dist`。

- [ ] **Step 4: 執行全域自動化驗證**

執行 `pnpm test` 與 `pnpm build`，確保 Monorepo 所有單元測試與建置 100% 通過。

- [ ] **Step 5: Git Commit**

```bash
git add apps/api/Dockerfile docker-compose.yml .env.example apps/web/capacitor.config.ts
git commit -m "chore(deploy): add dockerfile for cloud run and capacitor android config"
```
