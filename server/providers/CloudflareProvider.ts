import axios from 'axios';
import { BaseProvider } from '../core/BaseProvider.js';
import { BillingData } from '../core/types.js';

/**
 * Cloudflare 平台 Provider。
 * 透過 Cloudflare Billing API 獲取帳單摘要。
 */
export class CloudflareProvider extends BaseProvider {
  private readonly API_BASE = 'https://api.cloudflare.com/client/v4';

  protected async implementation(): Promise<Partial<BillingData>> {
    const { accountId, apiToken } = this.config;
    if (!accountId || !apiToken) {
      throw new Error('Cloudflare Account ID 或 API Token 未配置。');
    }

    const headers = {
      'Authorization': `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    };

    // 1. 定義時間範圍 (本月)
    const now = new Date();
    const firstDayOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const firstDayStr = firstDayOfMonth.toISOString();
    const lastDayStr = now.toISOString();

    try {
      /**
       * 嘗試獲取帳單歷史紀錄 (Billing History)
       * Cloudflare 並沒有一個直接回傳 "current_month_total" 的單一 API，
       * 但我們可以透過獲取最近的歷史紀錄來估算。
       */
      const response = await axios.get(`${this.API_BASE}/accounts/${accountId}/billing/history`, { headers });
      
      if (!response.data.success) {
        throw new Error(`Cloudflare API 錯誤: ${JSON.stringify(response.data.errors)}`);
      }

      const history = response.data.result as any[];
      
      // 過濾出本月的帳單項目
      const currentMonthItems = history.filter(item => {
        const itemDate = new Date(item.occurred_at);
        return itemDate >= firstDayOfMonth;
      });

      // 加總本月金額
      const totalAmount = currentMonthItems.reduce((sum, item) => sum + (item.amount || 0), 0);

      return {
        platformType: 'cloudflare',
        amount: parseFloat(totalAmount.toFixed(2)),
        currency: 'USD',
        sourceType: 'official',
        platformUrl: `https://dash.cloudflare.com/${accountId}/billing`,
        billingPeriod: {
          start: firstDayStr,
          end: lastDayStr
        },
        metadata: {
          itemCount: currentMonthItems.length,
          latestItem: currentMonthItems[0]?.description || 'No usage detected yet'
        }
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        throw new Error('Cloudflare API 權限不足，請確保 Token 擁有 Account:Billing:Read 權限。');
      }
      
      // 如果正式環境 API 呼叫失敗且處於開發模式，回傳 Mock 數據
      if (process.env.NODE_ENV === 'development' || this.config.useMock) {
        console.warn(`[Cloudflare] API 呼叫失敗，回傳開發用 Mock 數據: ${(error as Error).message}`);
        return {
          platformType: 'cloudflare',
          amount: 25.50,
          currency: 'USD',
          sourceType: 'estimated',
          platformUrl: `https://dash.cloudflare.com/${accountId}/billing`,
          billingPeriod: { start: firstDayStr, end: lastDayStr },
          metadata: { isMock: true, reason: (error as Error).message }
        };
      }
      throw error;
    }
  }

  public override validateConfig(): boolean {
    return !!(this.config.accountId && this.config.apiToken);
  }
}
