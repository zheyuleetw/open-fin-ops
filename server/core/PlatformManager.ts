import { AppConfig, BillingData, IBillingProvider } from './types.js';
import { MockProvider } from '../providers/MockProvider.js';
import { RenderProvider } from '../providers/RenderProvider.js';
import { NeonProvider } from '../providers/NeonProvider.js';
import { GCPProvider } from '../providers/GCPProvider.js';
import { CloudflareProvider } from '../providers/CloudflareProvider.js';

/**
 * 平台管理器，負責管理所有註冊的 Provider 實例。
 */
export class PlatformManager {
  private providers: Map<string, IBillingProvider> = new Map();

  /**
   * 根據 AppConfig 實例化所有啟用的 Provider。
   */
  public async initialize(config: AppConfig): Promise<void> {
    // 重新初始化時，先清空現有的 providers，確保停用的平台被移除
    this.providers.clear();
    
    for (const [id, platformConfig] of Object.entries(config.platforms)) {
      if (!platformConfig.enabled) continue;

      try {
        const provider = await this.createProvider(id, platformConfig, config.refreshInterval);
        if (provider.validateConfig()) {
          this.providers.set(id, provider);
        } else {
          console.warn(`[${id}] 配置驗證失敗，略過此平台。`);
        }
      } catch (error) {
        console.error(`[${id}] 實例化失敗:`, (error as Error).message);
      }
    }
  }

  /**
   * 並行抓取所有平台的帳單數據。
   */
  public async fetchAll(forceRefresh: boolean = false): Promise<BillingData[]> {
    const promises = Array.from(this.providers.values()).map(p => p.fetchMonthlySpend(forceRefresh));
    const results = await Promise.allSettled(promises);
    
    return results.map(res => {
      if (res.status === 'fulfilled') {
        return res.value;
      } else {
        return {
          id: 'error',
          platformType: 'error',
          displayName: 'Error',
          amount: 0,
          currency: 'USD',
          sourceType: 'estimated',
          platformUrl: '',
          status: 'error',
          errorMessage: '發生不可預期錯誤',
          billingPeriod: { start: '', end: '' },
          lastUpdated: new Date().toISOString()
        } as BillingData;
      }
    });
  }

  /**
   * 動態實例化 Provider 的工廠方法。
   */
  private async createProvider(id: string, platformConfig: any, refreshInterval: number): Promise<IBillingProvider> {
    switch (platformConfig.type) {
      case 'mock' as any:
        return new MockProvider(id, platformConfig, refreshInterval);
      case 'render':
        return new RenderProvider(id, platformConfig, refreshInterval);
      case 'neon':
        return new NeonProvider(id, platformConfig, refreshInterval);
      case 'gcp':
        return new GCPProvider(id, platformConfig, refreshInterval);
      case 'cloudflare':
        return new CloudflareProvider(id, platformConfig, refreshInterval);
      default:
        throw new Error(`不支援的平台類型: ${platformConfig.type}`);
    }
  }
}
