import axios from 'axios';
import { BaseProvider } from '../core/BaseProvider.js';
import { BillingData } from '../core/types.js';

/**
 * Neon 平台 Provider。
 * 透過抓取 Consumption 指標並按定價公式估算。
 */
export class NeonProvider extends BaseProvider {
  private readonly API_BASE = 'https://console.neon.tech/api/v2';

  protected async implementation(): Promise<Partial<BillingData>> {
    const { apiKey, projectId } = this.config;
    if (!apiKey) throw new Error('Neon API Key 未配置。');

    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const lastDay = now.toISOString();

    // 1. 決定 API 端點：有 projectId 則查專案，否則查全帳號
    const isAccountLevel = !projectId;
    const endpoint = isAccountLevel 
      ? `${this.API_BASE}/accounts/consumption` 
      : `${this.API_BASE}/projects/${projectId}/consumption`;

    const response = await axios.get(endpoint, {
      params: isAccountLevel ? {} : {
        from: firstDay,
        to: lastDay,
        granularity: 'monthly'
      },
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      }
    });

    // 2. 數據標準化處理 (帳號級別數據通常封裝在 .consumption 欄位中)
    const rawData = response.data as any;
    const consumption = isAccountLevel ? rawData.consumption : rawData;
    
    // 3. 估算邏輯
    const plan = (this.config.plan || 'launch').toLowerCase();
    const computeRate = this.config.customComputeRate || (plan === 'scale' ? 0.222 : 0.106);
    const storageRate = this.config.customStorageRate || 0.35;

    // 優先取 CU 小時 (compute_cu_hours)，其次按秒換算
    const computeCuHours = consumption.compute_cu_hours || (consumption.compute_time_seconds / 3600) || 0;
    
    // 存儲取 written_data_bytes 或 storage_bytes_hour (取最大值作為估算)
    const storageBytes = consumption.written_data_bytes || consumption.storage_bytes_hour || 0;
    const storageGB = storageBytes / (1024 ** 3);

    const computeCost = computeCuHours * computeRate;
    const storageCost = storageGB * storageRate;
    const totalAmount = computeCost + storageCost;

    return {
      platformType: 'neon',
      amount: parseFloat(totalAmount.toFixed(2)),
      currency: 'USD',
      sourceType: 'estimated',
      platformUrl: isAccountLevel 
        ? `https://console.neon.tech/app/settings/billing` 
        : `https://console.neon.tech/app/projects/${projectId}/billing`,
      billingPeriod: {
        start: firstDay,
        end: lastDay
      },
      metadata: {
        scope: isAccountLevel ? 'account' : 'project',
        projectId: projectId || 'all',
        plan,
        computeCuHours: parseFloat(computeCuHours.toFixed(4)),
        storageGB: parseFloat(storageGB.toFixed(4))
      }
    };
  }

  public override validateConfig(): boolean {
    // 現在只需要 apiKey 即可運作
    return !!this.config.apiKey;
  }
}
