# 信用卡資料庫與個人持卡分離、常態活動整合、卡面圖片與銀行標章 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 重構信用卡模組，將「系統卡片資料庫」與「使用者個人持卡」分屬獨立頁面與資料層，將基礎回饋納入常態活動規則，支援卡面圖片上傳/網址與銀行 Logo，並修復卡夾卡片跑版問題。

**Architecture:** 
後端以 NestJS + TypeORM (SQLite) 支援獨立的 `banks`（含 `logoUrl`）、系統卡片字典 `cards`（含 `imageUrl` 與活動規則）以及使用者持卡 `payment_methods`（關聯卡片，含 AES-256 加密的末四碼與到期日）；前端 React + Tailwind 分設「我的卡夾」主頁面與「卡片資料庫」子頁面，以黃金比例卡片容器與 BankLogo 元件呈現擬物設計。

**Tech Stack:** NestJS, TypeORM, SQLite, Node.js Crypto (AES-256-GCM), React 18, TypeScript, Tailwind CSS, Lucide Icons.

## Global Constraints

- 回應與文件一律使用繁體中文（正體中文）。
- Git Commit Message 嚴格遵守格式：`feat: [英文訊息]` 或 `fix: [英文訊息]`。
- 敏感資料（末四碼、有效月年到期日）嚴格以 AES-256 加密儲存於後端，且均為選填非必填。
- 不使用非標準 Tailwind 色彩類別，確保暗黑模式視覺對比正常。

---

### Task 1: 後端實體與端點升級 (Bank Logo, Card Catalog, User Holdings)

**Files:**
- Modify: `apps/api/src/database/entities/bank.entity.ts`
- Modify: `apps/api/src/database/seed.service.ts`
- Modify: `apps/api/src/modules/payment-methods/payment-methods.service.ts`
- Modify: `apps/api/src/modules/payment-methods/payment-methods.controller.ts`

**Interfaces:**
- Consumes: TypeORM Repository, `encryptSensitive` / `decryptSensitive` from `crypto.util.ts`
- Produces: 
  - `GET /api/payment-methods/catalog`: 回傳系統卡片資料庫清單（含銀行與活動）
  - `POST /api/payment-methods/catalog`: 建立系統卡片產品（自動生成一筆常態一般消費基礎活動）
  - `GET /api/payment-methods/cards`: 回傳使用者個人持卡（含遮罩末四碼、卡片產品資訊）
  - `POST /api/payment-methods/cards`: 使用者從卡片庫加入持卡（儲存選填加密末四碼與到期日）

- [ ] **Step 1: 擴充 Bank 實體增加 logoUrl**
在 `Bank` 實體中加入 `@Column({ nullable: true }) logoUrl: string;`，並在 `seed.service.ts` 中為 34 家銀行補上 `https://ec.tfmi.com.tw/Images/Bank/{code}.jpg` 作為預設官方 Logo。

- [ ] **Step 2: 升級 PaymentMethodsService 支援卡片庫與使用者持卡分離**
在 `PaymentMethodsService` 中加入 `getCatalog()`、`createCatalogCard()`、以及在 `createCard` 時支援傳入 `cardId`（或繼承卡片庫屬性），並在建立卡片時預設附加「常態一般消費基礎回饋」活動規則。

- [ ] **Step 3: 升級 Controller 端點**
暴露 `/catalog` 與 `/catalog/:id` 端點供卡片資料庫使用。

- [ ] **Step 4: 測試端點回傳**
執行 `pnpm --filter @kiiro/api build` 與 `pnpm --filter @kiiro/api test` 驗證編譯與測試皆通過。

- [ ] **Step 5: Commit**
```bash
git add apps/api/src/
git commit -m "feat: add bank logoUrl and card catalog endpoints in api"
```

---

### Task 2: 前端 API 客戶端與型別擴充

**Files:**
- Modify: `apps/web/src/services/api.ts`

**Interfaces:**
- Consumes: API endpoints from Task 1
- Produces:
  - `getCardCatalog()`: Promise<Card[]>
  - `createCatalogCard(data)`: Promise<Card>
  - `updateCatalogCard(id, data)`: Promise<Card>
  - `deleteCatalogCard(id)`: Promise<void>
  - `addUserHolding(data)`: Promise<Card>
  - `updateUserHolding(id, data)`: Promise<Card>

- [ ] **Step 1: 更新 Bank 介面與 Card 介面**
在 `Bank` 介面增加 `logoUrl?: string;`，在 `Card` 介面增加 `imageUrl?: string;` 與 `catalogCardId?: string;`。

- [ ] **Step 2: 新增卡片資料庫與使用者持卡 API 呼叫方法**
在 `api.ts` 中加入 `getCardCatalog`、`createCatalogCard`、`updateCatalogCard`、`deleteCatalogCard`、`addUserHolding`、`updateUserHolding`。

- [ ] **Step 3: 驗證型別與建置**
執行 `pnpm --filter @kiiro/web build` 確保無 TypeScript 報錯。

- [ ] **Step 4: Commit**
```bash
git add apps/web/src/services/api.ts
git commit -m "feat: add catalog and holdings api methods in web client"
```

---

### Task 3: 銀行 Logo 與卡面圖片上傳/網址元件

**Files:**
- Create: `apps/web/src/components/BankLogo.tsx`
- Modify: `apps/web/src/pages/CardsPage.tsx`

**Interfaces:**
- Consumes: Bank entity, standard File Reader API
- Produces: `<BankLogo bank={bank} className="..." />`

- [ ] **Step 1: 建立 BankLogo 元件**
封裝銀行 Logo 渲染，優先載入 `bank.logoUrl` 或 `https://ec.tfmi.com.tw/Images/Bank/${bank.code}.jpg`，若載入失敗或無圖片則平滑 fallback 為銀行縮寫徽章與專屬色票。

- [ ] **Step 2: 整合圖片上傳與網址輸入至卡片表單**
在新增/編輯卡片時，支援檔案上傳（JPG, PNG, SVG, WebP 轉 Base64）與貼上外部圖片網址，並提供即時預覽與清除按鈕。

- [ ] **Step 3: 測試元件顯示**
在瀏覽器中確認銀行 Logo 與卡面自訂圖片皆能正確呈現。

- [ ] **Step 4: Commit**
```bash
git add apps/web/src/components/BankLogo.tsx apps/web/src/pages/CardsPage.tsx
git commit -m "feat: add BankLogo component and image upload support for cards"
```

---

### Task 4: 卡片資料庫獨立頁面與活動策展 (Card Catalog & Rules)

**Files:**
- Modify: `apps/web/src/pages/CardsPage.tsx`

**Interfaces:**
- Consumes: `getCardCatalog`, `createCatalogCard`, `addCardRule`, `updateCardRule`, `deleteCardRule`
- Produces: 獨立的「卡片資料庫」管理視圖，支援維護卡片產品與檔期/常態活動

- [ ] **Step 1: 實作卡片資料庫視圖 (subView: 'CATALOG')**
提供「← 返回我的卡夾」麵包屑、34 家銀行篩選膠囊、卡片搜尋欄、以及「+ 收錄新卡片」按鈕。

- [ ] **Step 2: 實作卡片活動策展**
點擊卡片產品展開詳情抽屜或編輯視圖，列出其下所有活動規則（包含預設的「常態一般消費基礎回饋」），支援新增/編輯加碼活動、回饋率、月上限與起訖日期。

- [ ] **Step 3: 驗證活動增刪改**
建立一筆自訂活動與基礎回饋，確認資料庫同步更新。

- [ ] **Step 4: Commit**
```bash
git add apps/web/src/pages/CardsPage.tsx
git commit -m "feat: implement card catalog view with campaign rules management"
```

---

### Task 5: 我的卡夾頁面重構與跑版修復 (My Cards & Layout Fix)

**Files:**
- Modify: `apps/web/src/pages/CardsPage.tsx`

**Interfaces:**
- Consumes: `getUserCards`, `getCardCatalog`, `addUserHolding`, `deleteCard`
- Produces: 擬物雙層「我的卡夾」主頁面

- [ ] **Step 1: 修復卡片跑版與容器比例**
卡片容器固定為 `w-full max-w-sm aspect-[1.586/1]`（或 `min-h-[210px]` 防溢出），文字加入 `truncate`，將卡號、晶片圖示與銀行標章標準化對齊，在手機螢幕隱藏重複大標題並優先展現卡片。

- [ ] **Step 2: 實作右上角「💳 前往卡片資料庫」導流按鈕**
清晰引導使用者前往資料庫維護公共卡片與活動。

- [ ] **Step 3: 實作「+ 新增持卡」彈窗**
使用者點擊「+ 新增持卡」，可直接搜尋挑選系統卡片庫現有卡片，選定後填寫選填的末四碼、到期日 MM/YY、個人自訂結帳日，確認後加入個人卡夾。

- [ ] **Step 4: 實作持卡編輯與解密展示**
支援查看持卡詳情、更新個人末四碼/到期日或自訂結帳日、或自卡夾移除。

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/pages/CardsPage.tsx
git commit -m "feat: redesign my cards view with layout fix and catalog selector"
```

---

### Task 6: 記帳回饋試算整合與全面驗證

**Files:**
- Modify: `apps/web/src/pages/RecordPage.tsx`
- Test: `apps/api/test/`

**Interfaces:**
- Consumes: Card rules (含常態基礎活動規則)
- Produces: 正確的回饋金額試算

- [ ] **Step 1: 調整記帳回饋試算邏輯**
記帳頁面優先匹配符合通路/支付工具之加碼活動規則，若無加碼規則則自動匹配卡片之「常態一般消費」活動規則的回饋率進行預估。

- [ ] **Step 2: 全面建置與測試驗證**
執行 `pnpm --filter @kiiro/api test`、`pnpm --filter @kiiro/api build`、`pnpm --filter @kiiro/web build`，確保全部 0 報錯。

- [ ] **Step 3: Commit**
```bash
git add apps/web/src/pages/RecordPage.tsx
git commit -m "feat: align cashback calculation with regular campaign rules"
```
