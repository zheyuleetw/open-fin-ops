# 如何獲取 Neon API Key 與 Project ID (Estimated Billing)

Neon 提供了強大的消耗量 (Consumption) 數據接口。`open-fin-ops` 透過以下方式獲取數據：

### 1. 獲取 API Key
1.  登入 [Neon Console](https://console.neon.tech/)。
2.  進入 **Account Settings** -> **API Keys**。
3.  點擊 **Create new key** 並保存生成的 API Key。

### 2. 獲取 Project ID
- 在你的專案 Dashboard URL 中可以找到：`console.neon.tech/app/projects/{project_id}/`。
- 或在 **Settings -> General** 中查看。

### 3. 安全配置
在 `config.json` 中配置，可選擇「帳號級別」或「專案級別」：

#### 帳號級別 (追蹤全帳戶總額)
```json
{
  "type": "neon",
  "displayName": "Neon All Projects",
  "config": {
    "apiKey": "${NEON_API_KEY}"
  }
}
```

#### 專案級別 (追蹤特定專案)
```json
{
  "type": "neon",
  "displayName": "Neon App DB",
  "config": {
    "apiKey": "${NEON_API_KEY}",
    "projectId": "your-project-id"
  }
}
```
> **提示**：`plan` 可選擇 `launch` (預設) 或 `scale`。

### 4. 2026 最新計費邏輯 (估算)
`open-fin-ops` 會抓取本月至今的消耗量指標並按以下 2026 官方定價進行估算：

| 資源項目 | 單位 | Launch Plan | Scale Plan |
| :--- | :--- | :--- | :--- |
| Compute (算力) | CU-hour | $0.106 | $0.222 |
| Storage (存儲) | GB-month | $0.35 | $0.35 |

- **什麼是 CU?**：1 Compute Unit (CU) = 1 vCPU + 4GB RAM。
- **計算公式**：`Total = (CU-hours * Rate) + (GB-month * $0.35)`。
- **資料來源**：透過 `/projects/{id}/consumption` API 獲取即時指標。
- **標註**：金額旁會標註 **Est.** (Estimated)，表示這是基於用量的即時預估。
