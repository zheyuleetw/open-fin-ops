# GEMINI.md - open-fin-ops 開發指南

本文件定義 `open-fin-ops` 專案的架構規範與開發標準。所有後續的功能實作與代碼修改必須嚴格遵守此規範。

---

## 1. 專案願景
一個**極輕量**、**配置驅動**的跨平台雲端成本聚合工具，專為工程團隊設計。

---

## 2. 核心架構規範 (Architectural Mandates)

### 2.1 配置驅動 (Config-driven)
- 系統必須透過單一的 `config.json` (MCP 風格) 進行配置。
- **原則**：增加新平台不應修改核心代碼，只需實作 Provider 並在配置文件中定義。
- **變數替換**：配置文件必須支援 `${VAR_NAME}` 語法，從環境變數中動態讀取敏感資訊。

### 2.2 套件化 Provider 模式
- 所有平台接入點必須繼承自 `BaseProvider` 抽象類別或實作 `IBillingProvider` 介面。
- 每個 Provider 必須包含以下方法：
    - `fetchMonthlySpend()`: 回傳標準化的金額與貨幣資訊。
    - `validateConfig()`: 驗證該平台所需的配置參數。

### 2.3 技術棧限制
- **Backend**: Node.js + TypeScript (Express)。
- **Frontend**: React (Vite) + Vanilla CSS。
- **資料持久化**：MVP 階段不使用數據庫。數據應為即時抓取或內存快取。

---

## 3. 開發規範 (Development Standards)

### 3.1 代碼風格
- **手術式更新**：僅修改與任務直接相關的代碼，避免無謂的全局重構。
- **類型安全**：嚴格使用 TypeScript，避免使用 `any`。所有 API 回傳數據必須定義 Interface。
- **模組化**：後端邏輯與平台套件必須嚴格分離（`core/` vs `providers/`）。

### 3.2 安全規範
- **嚴禁 Hardcode 密鑰**：所有 API Key、Token 必須透過 `config.json` 的環境變數引用。
- **.gitignore**：確保 `config.json`、`*.env`、`keys/` 目錄被排除在版本控制之外。

### 3.3 UI 實作規範 (Autoritative Source: docs/UI_GUIDELINE.md)
本專案的視覺實作必須嚴格遵守「Bitcoin DeFi」美學。

- **權威準則**：請參閱 `docs/UI_GUIDELINE.md` 獲取完整的顏色、字體、光效及組件規範。
- **核心摘要**：
    - **Aesthetic**: 數位黃金、科幻深空、精密工程感。
    - **Colors**: True Void (`#030304`), Bitcoin Orange (`#F7931A`), Digital Gold (`#FFD600`)。
    - **Typography**: `Space Grotesk` (Headings), `JetBrains Mono` (Data/Stats)。
    - **Philosophy**: 所有陰影必須帶有橙/金光暈，嚴禁純黑陰影。使用超薄 1px 邊框與網格背景。


---

## 4. 目錄結構規範
```text
/
├── config.example.json     # 配置文件範本
├── docs/                   # 文件目錄
├── server/                 # 後端代碼
│   ├── core/               # 核心引擎 (ConfigLoader, Manager)
│   ├── providers/          # 平台套件 (GCP, Render, Neon)
│   └── index.ts            # 入口點
└── client/                 # 前端代碼 (Vite + React)
```

---

## 5. 指令規範
- 測試指令：`npm test`
- 啟動開發環境：`npm run dev`
- 構建專案：`npm run build`
