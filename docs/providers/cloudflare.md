# 如何獲取 Cloudflare API Token 與 Account ID

Cloudflare 提供了官方 Billing API，`open-fin-ops` 可以透過此介面獲取本月的預估帳單摘要。

### 1. 獲取 Account ID
1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/)。
2. 進入任何一個網站 (Zone) 或點擊左側的 **Workers & Pages**。
3. 在右側欄位中可以找到 **Account ID**。

### 2. 獲取 API Token
1. 點擊 Dashboard 右上角的 **My Profile** -> **API Tokens**。
2. 點擊 **Create Token**。
3. 使用 **Edit Cloudflare Workers** 模板，或選擇 **Custom Token**。
4. **權限設定 (Permissions)**：
   - **Account** -> **Billing** -> **Read**
5. 點擊 **Continue to summary** 並 **Create Token**。
6. 保存生成的 API Token。

### 3. 安全配置
在 `config.json` 中配置 Cloudflare：

```json
{
  "type": "cloudflare",
  "displayName": "Cloudflare Production",
  "enabled": true,
  "config": {
    "accountId": "your-account-id",
    "apiToken": "${CLOUDFLARE_API_TOKEN}"
  }
}
```

### 4. 計費邏輯
`open-fin-ops` 會呼叫 Cloudflare 的 `accounts/{account_id}/billing/profile` 與 `accounts/{account_id}/billing/history` (或相關的 Usage API) 來獲取本月的預估金額。

- **數據來源**：官方 API 直接提供。
- **延遲**：Cloudflare 的帳單數據通常有 24 小時左右的延遲。
- **標註**：金額旁會標註 **Official**。
