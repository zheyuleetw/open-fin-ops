# open-fin-ops 技術規格書 (Technical Spec)

本文件定義 `open-fin-ops` 的數據結構、錯誤處理、快取策略及各平台 (Provider) 的接入指南。

---

## 1. 統一數據合約 (Data Contract)

所有 `PlatformProvider` 必須將原始 API 數據轉換為以下標準格式，供前端渲染。

```typescript
interface BillingData {
  id: string;               // 配置文件中的平台 ID (如: "gcp-prod")
  platformType: string;      // 平台類型 (gcp, render, neon)
  displayName: string;       // 顯示名稱
  amount: number;            // 本月累計金額
  currency: string;          // 貨幣單位 (如: "USD")
  sourceType: 'official' | 'estimated'; // 數據來源類型：官方直接回傳 或 系統估算
  platformUrl: string;       // 該平台帳單頁面的快速跳轉連結
  billingPeriod: {
    start: string;           // ISO 格式日期
    end: string;             // ISO 格式日期
  };
  status: 'loading' | 'success' | 'error';
  errorMessage?: string;     // 發生錯誤時的詳細資訊
  lastUpdated: string;       // 最後更新時間 (ISO 格式)
  metadata?: Record<string, any>; // 各平台特有的額外資訊 (如: 剩餘配額)
}
```

---

## 2. 錯誤處理與彈性機制 (Error & Resilience)

- **局部失敗 (Partial Failure)**：單一平台 API 失敗不應導致整個系統崩潰。後端應捕捉異常，並回傳 `status: 'error'` 的數據物件。
- **超時處理 (Timeout)**：所有外部 API 請求必須設置 10 秒超時限制，避免後端被單一平台卡死。
- **日誌記錄 (Logging)**：錯誤應在後端控制台輸出詳細 Stack Trace，但前端僅顯示友善的錯誤訊息。

---

## 3. 快取策略 (Caching Strategy)

為保持系統「輕巧」且避免觸發雲端平台 API 的 Rate Limit：

- **In-memory TTL Cache**：
    - 預設快取時間：**30 分鐘** (可透過 `config.json` 調整)。
    - 啟動後第一次請求會觸發即時抓取，隨後進入快取循環。
    - 前端支援手動「強制重新整理」按鈕，略過快取。

---

## 4. 平台接入指南 (Provider Onboarding)

### 4.1 Render (Type: `render`)
- **獲取步驟**：
    1.  登入 [Render Dashboard](https://dashboard.render.com/)。
    2.  點擊右上角個人頭像 -> **Account Settings**。
    3.  捲動至 **API Keys** 區塊並建立一個新的 Key。
    4.  **重要**：務必立即複製 Key，離開頁面後將無法再次查看。
- **權限說明**：API Key 具備帳戶所有權限，請務必透過環境變數注入。
- **實作建議**：由於公開 API 暫無直接回傳「本月總額」的端點，實作時將透過 `GET /services` 獲取清單並根據 `plan` 價格進行估算，且 `sourceType` 應標記為 `estimated`。

### 4.2 Neon (Type: `neon`)
- **獲取步驟**：
    1.  登入 [Neon Console](https://console.neon.tech/)。
    2.  進入 **Account Settings** -> **API Keys**。
    3.  點擊 **Create new key**，命名並保存生成的 API Key。
    4.  **Project ID**：在專案 Dashboard 的 URL 中可以找到（如 `spring-example-302709`），或在 **Settings -> General** 中查看。
- **權限說明**：API Key 具備帳戶的完整管理權限，請透過環境變數注入。
- **實作建議**：
    - 使用 Header：`Authorization: Bearer <API_KEY>`。
    - 使用端點：`GET /projects/{project_id}/consumption`。
    - **參數**：需傳入 `from` (本月 1 號) 與 `to` (現在) 的 ISO 時間字串。
    - **估算邏輯**：抓取 `compute_time_seconds` 與 `written_data_bytes` 等指標，根據 Neon 的定價公式進行累加計算，並將 `sourceType` 設為 `estimated`。
    - **跳轉連結**：`platformUrl` 應設為 `https://console.neon.tech/app/projects/{project_id}/billing`。

### 4.3 Google Cloud (Type: `gcp`)
- **獲取步驟**：
    1.  **啟用帳單導出**：進入 [GCP Console -> Billing -> Billing Export](https://console.cloud.google.com/billing/export)，將帳單數據導出至一個 BigQuery 資料集。
    2.  **建立 Service Account**：在 IAM 頁面建立一個專用的 Service Account。
    3.  **配置權限**：
        - 對該 BigQuery 資料集賦予 `roles/bigquery.dataViewer` 權限。
        - 對該專案賦予 `roles/bigquery.jobUser` 權限（用於執行查詢作業）。
    4.  **下載金鑰**：產生並下載 JSON 格式的金鑰文件。
- **配置參數**：需在 `config.json` 中提供 `projectId`、`datasetId`、`tableName` 以及 `keyFilePath`。
- **實作建議**：
    - **查詢邏輯**：執行 SQL 查詢 `SELECT sum(cost) FROM ... WHERE _PARTITIONTIME >= TIMESTAMP_TRUNC(CURRENT_TIMESTAMP(), MONTH)`。
    - **數據來源**：`sourceType` 設為 `official`。
    - **跳轉連結**：`platformUrl` 設為 `https://console.cloud.google.com/billing/{billing_account_id}/reports`。
    - **延遲提醒**：GCP 帳單導出通常有 24-48 小時延遲，應在 UI 的 Tooltip 中明確提示。

---

## 5. 配置變數替換邏輯 (Secret Injection)

後端在解析 `config.json` 時，必須執行以下正則替換：

- **語法**：`${VAR_NAME}`
- **來源**：系統環境變數 (`process.env`)。
- **安全性**：如果環境變數中找不到對應值，應拋出警告並將該欄位設為空字串，不得直接輸出 `${VAR_NAME}` 原文。

範例：
```json
{
  "apiKey": "${RENDER_API_KEY}"
}
```
*加載後會變成：*
```json
{
  "apiKey": "rnd_xxxxxxxxxxxx"
}
```

---

## 7. 後端架構與 API 規範 (Backend Architecture)

### 7.1 API 路由定義
後端必須提供以下標準端點：

- **`GET /api/billing`**:
    - **功能**：觸發所有已啟用平台的數據抓取。
    - **邏輯**：調用 `PlatformManager.fetchAll()`，並使用 `Promise.allSettled()` 處理並行請求。
    - **回傳**：`BillingData[]`。
- **`GET /api/providers/guide/:id`**:
    - **功能**：讀取並回傳 `docs/providers/` 下的 Markdown 文件內容。
    - **回傳**：`{ content: string }`。
- **`GET /api/health`**:
    - **功能**：系統健康檢查，回傳版本號與運行狀態。
- **`POST /api/refresh`**:
    - **功能**：強制略過快取，重新從各平台 API 獲取最新數據。

### 7.2 中介軟體 (Middleware)
- **CORS**：配置為僅允許受信任的域名（開發環境為 `localhost`）。
- **Request Logging**：使用 `morgan` 或自定義日誌紀錄器，標記請求時間與狀態碼。
- **Rate Limiting**：為了防止本地或部署後的濫用，應限制單一 IP 的請求頻率（如每分鐘 30 次）。
- **Error Handler**：統一的錯誤攔截器，確保 API 失敗時回傳標準 JSON 格式 `{ error: string }`。

### 7.3 快取實作細節
- **Provider-level Cache**：每個實例化的 Provider 內部維護一個 `lastFetched` 時間戳與 `cachedData`。
- **TTL 檢查**：在 `fetchMonthlySpend()` 執行前，先檢查當前時間與 `lastFetched` 的差值是否超過 `config.json` 中的 `refreshInterval`。
- **並行抓取限制**：實作簡單的 `isFetching` 鎖，避免短時間內多次重複請求同一個平台 API。

---

## 8. 部署與啟動規範

- **Docker 支援**：提供 `Dockerfile`，將 React 前端構建為靜態檔案並由 Express 服務。
- **靜態資源處理**：在生產環境中，Express 必須處理 `/` 路由並指向前端的 `dist` 目錄。
- **環境變數載入**：優先從 `.env` 文件加載，隨後才是系統環境變數。

