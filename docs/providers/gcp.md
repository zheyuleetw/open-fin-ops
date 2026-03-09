# 如何獲取 GCP Cloud Billing 數據 (Official Billing)

GCP 透過 BigQuery 帳單導出提供極其精確的消費數據。`open-fin-ops` 將直接查詢 BigQuery。

### 1. 啟用帳單導出 (Billing Export)
1.  進入 [GCP Console -> Billing -> Billing Export](https://console.cloud.google.com/billing/export)。
2.  選擇 **BigQuery Export**，將帳單導出至一個特定的 BigQuery 資料集 (Dataset)。
3.  確認導出表名 (Table Name)，通常為 `gcp_billing_export_v1_XXXXXX`。

### 2. 建立 Service Account 與權限
1.  在 **IAM -> Service Accounts** 建立一個新的 Service Account。
2.  **配置權限**：
    - 在 BigQuery 資料集頁面，對該 Service Account 賦予 `roles/bigquery.dataViewer`。
    - 在專案權限中，對該 Service Account 賦予 `roles/bigquery.jobUser` (用於執行查詢)。
3.  進入該 Service Account -> **Keys** -> **Add Key** -> **Create new key (JSON)**。
4.  下載該 JSON 檔案。

### 3. 安全配置
在 `config.json` 中配置：
```json
{
  "type": "gcp",
  "config": {
    "projectId": "${GCP_PROJECT_ID}",
    "datasetId": "billing_data",
    "tableName": "gcp_billing_export_v1_XXXXXX",
    "keyFilePath": "./keys/gcp.json"
  }
}
```

### 4. 延遲提醒
- GCP 帳單導出通常有 **24-48 小時** 的延遲。
- 數據來源標記為 **Official**。
