# open-fin-ops 實作計畫

`open-fin-ops` 是一個輕量級、配置驅動的雲端成本聚合工具，旨在幫助工程團隊快速掌握跨平台的帳單概況。

---

## 1. 核心理念
- **配置即運作 (Config-driven)**：仿照 MCP 配置文件，只需提供 API Keys 即可快速啟動。
- **套件化架構 (Package-based)**：任何平台（GCP, Render, Neon 等）皆為獨立套件，易於擴充。
- **工程師優先 (Engineering-centric)**：介面極簡、數據透明、低資源消耗。

---

## 2. 技術架構 (Architecture)

### 2.1 後端 (Backend)
- **Runtime**: Node.js (TypeScript)
- **Framework**: Express (用於提供 API 給 Frontend)
- **Core Engine**:
    - `ConfigLoader`: 解析 `config.json`，支援熱加載（可選）。
    - `PlatformManager`: 根據配置文件動態載入對應的 `PlatformProvider`。
    - `Provider Interface`: 定義標準的 `fetchBilling()` 介面。

### 2.2 前端 (Frontend)
- **Framework**: React (Vite)
- **Styling**: Vanilla CSS (CSS Modules) — 確保極速加載與輕量化。
- **UI Design**: 
    - 單頁面 Dashboard。
    - 平台卡片：大數字顯示本月累計金額、同步狀態、基礎元數據。

---

## 3. 配置文件規範 (MCP Style)

預計檔名：`config.json`

```json
{
  "version": "1.0.0",
  "currency": "USD",
  "platforms": {
    "gcp-prod": {
      "type": "gcp",
      "enabled": true,
      "config": {
        "billingAccountId": "...",
        "credentialsPath": "./keys/gcp.json"
      }
    },
    "render-api": {
      "type": "render",
      "enabled": true,
      "config": {
        "apiKey": "..."
      }
    }
  }
}
```

---

## 4. 實作階段 (Phases)

### 第一階段：核心引擎開發 (The Core)
1.  初始化專案架構（Node.js + TS）。
2.  建立 `BillingProvider` 抽象類別/介面。
3.  實作 `ConfigLoader`，讀取並驗證 `config.json`。
4.  實作 `PlatformManager`：自動實例化各平台 Provider。

### 第二階段：平台套件實作 (The Packages)
1.  **Render Package**: 呼叫 Render Public API 獲取總額。
2.  **Neon Package**: 透過 Neon API 獲取本月用量與估算金額。
3.  **GCP Package**: 使用 Cloud Billing API 讀取即時帳單。

### 第三階段：極簡前端開發 (The UI)
1.  建立 Vite + React 專案。
2.  設計「輕量化卡片」組件。
3.  串接後端 API，顯示所有平台的聚合數據。
4.  加入簡單的自動重新整理機制。

### 第四階段：優化與交付
1.  撰寫 `README.md` 與 `Quick Start` 指引。
2.  提供 Docker 一鍵啟動方案。

---

## 5. 安全性考量 (Security)
- **API Key 保護**：嚴禁將 `config.json` 提交至 Git（預設加入 `.gitignore`）。
- **最小權限原則**：引導用戶使用唯讀權限的 API Keys。
- **環境變數支援**：支援在配置文件中使用 `${ENV_VAR}` 語法。
