# 如何獲取 Render API Key (Estimated Billing)

Render 雖然強大，但其公開 API 暫未直接回傳當月總帳單金額。`open-fin-ops` 透過以下方式獲取數據：

### 1. 獲取 API Key
1.  登入 [Render Dashboard](https://dashboard.render.com/)。
2.  點擊右上角個人頭像 -> **Account Settings**。
3.  捲動至 **API Keys** 區塊，點擊 **Create API Key**。
4.  複製生成的 Key（僅顯示一次）。

### 2. 安全配置
在 `config.json` 中配置：
```json
{
  "type": "render",
  "config": {
    "apiKey": "${RENDER_API_KEY}"
  }
}
```

### 3. 計費邏輯 (按比例與超額預估)
`open-fin-ops` 採用以下混合計演算法來提供精確數據：

1.  **基礎方案按比例折算**：
    - 根據服務的 Plan (Starter $7/mo, Pro $25/mo) 計算。
    - 公式：`月費 × (本月已運行毫秒 / 本月總毫秒)`。
2.  **超額流量費用 (Bandwidth Overage)**：
    - 系統會統計所有服務的總出站流量。
    - **智慧方案偵測 (Smart Detection)**：系統會自動掃描您的服務，若有 `Pro` 服務則自動提供 500GB 額度；若有 `Organization` 則提供 1TB；其餘預設為 100GB。
    - 超額部分按 **每 100GB $15** 計算。

#### 進階配置 (可選)
您可以在 `config.json` 中手動覆蓋智慧偵測的流量額度：
```json
"render": {
  "config": {
    "apiKey": "${RENDER_API_KEY}",
    "includedBandwidthGB": 500
  }
}
```

### 4. 精確度與誤差說明 (Accuracy & Discrepancy)
由於 Render 官方帳單數據更新通常有 **15 分鐘至 1 小時** 的延遲，而 `open-fin-ops` 採用 **「毫秒級即時計算」**，因此您可能會發現兩者間存在幾美分的落差：

-   **即時性**：本系統是根據「現在這一秒」的時間戳來計算，通常會比 Render 官方 Dashboard 的數字更「超前」一點。
-   **UTC 對齊**：所有計費起點與天數比例皆強制對齊 **UTC 國際標準時**，消除時區造成的價差。
-   **限制**：目前已包含超額流量計費，但暫不包含如「自動擴展 (Auto-scaling)」產生的動態資源擴額費用。

> **小技巧**：如果您發現 Render 官方數字正在慢慢追上本系統的預估值，這證明了本系統的即時預估是正確且具備前瞻性的。
