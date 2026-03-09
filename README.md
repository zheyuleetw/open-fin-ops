# Open Fin-Ops 🚀

> **極輕量、配置驅動的跨平台雲端成本聚合工具。**  
> 專為工程團隊設計，提供集中化、標準化的多平台帳單監控解決方案。

---

## ✨ 核心特性
- 🛠️ **配置驅動 (Config-driven)**：仿照 MCP 風格，透過單一 `config.json` 即可快速定義所有平台，無需修改代碼。
- 🔗 **多平台支持**：
  - **GCP (BigQuery)**: 透過 SQL 查詢獲取精確的官方帳單數據。
  - **Render.com**: 支援多服務精確比例估算 (Prorated Billing) 與流量超額偵測。
  - **Neon Postgres**: 支援專案級與帳號級消耗量指標監控。
  - **Cloudflare**: 透過 Billing History API 獲取官方預估金額。
- 🔐 **安全第一**：金鑰保留於本地環境，支援 `${ENV_VAR}` 語法，從系統環境變數中動態讀取敏感資訊，確保配置安全。
- ⚡ **高效快取**：後端內建 TTL 快取機制，顯著減少對平台 API 的請求頻率，避免觸發 Rate Limit。
- 📖 **內建指南**：UI 整合了互動式接入指南，引導開發者如何獲取各平台的 API Token。

## 🛠️ 快速開始

### 1. 安裝環境
確保環境中已安裝 **Node.js v18+**。

```bash
# 安裝後端依賴
npm install

# 安裝前端依賴
cd client && npm install && cd ..
```

### 2. 配置服務
複製範本文件以建立本地配置：
```bash
cp config.example.json config.json
```

編輯 `config.json` 並在 `platforms` 中啟用需要的平台：
```json
{
  "platforms": {
    "my-cloudflare": {
      "type": "cloudflare",
      "displayName": "Production CF",
      "enabled": true,
      "config": {
        "accountId": "your-id",
        "apiToken": "${CF_TOKEN}"
      }
    }
  }
}
```

建立 `.env` 檔案並填入環境變數（此檔案已被 git 忽略）：
```env
CF_TOKEN=your_real_token_here
```

### 3. 啟動開發環境
```bash
# 啟動後端伺服器 (預設 Port: 3000)
npm run dev

# 啟動前端介面 (預設 Port: 5173)
cd client && npm run dev
```

## 🔌 擴充指南 (New Provider)
系統採用套件化架構，開發者可以輕鬆接入新平台：
1. 在 `server/providers/` 建立繼承自 `BaseProvider` 的類別。
2. 實作 `implementation()` 方法以抓取並標準化數據。
3. 在 `server/core/PlatformManager.ts` 中註冊新的 Provider 類型。

詳細開發規範請參閱 `docs/TECHNICAL_SPEC.md`。

## 🛡️ 安全規範
- **嚴禁硬編碼**：所有 API Key 與 Token 必須透過 `config.json` 中的環境變數引用。
- **最小權限原則**：建議為該工具建立專用的 API Token，且僅授予 `Billing:Read` 或 `Usage:Read` 等唯讀權限。

---
&copy; 2026 Open Fin-Ops Team. **Engineered for Transparency.**
