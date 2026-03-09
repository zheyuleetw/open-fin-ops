import { BillingData, IBillingProvider, PlatformConfig } from './types.js';

/**
 * 平台 Provider 的基礎抽象類別。
 * 實作了共通的快取邏輯與基礎介面。
 */
export abstract class BaseProvider implements IBillingProvider {
  protected config: Record<string, any>;
  protected id: string;
  protected displayName: string;
  protected refreshInterval: number;

  private cachedData: BillingData | null = null;
  private lastFetched: number = 0;
  private isFetching: boolean = false;

  constructor(id: string, platformConfig: PlatformConfig, globalRefreshInterval: number = 1800) {
    this.id = id;
    this.config = platformConfig.config;
    this.displayName = platformConfig.displayName || id;
    this.refreshInterval = globalRefreshInterval;
  }

  /**
   * 實作抓取邏輯。
   * @param forceRefresh 是否強制刷新。
   */
  public async fetchMonthlySpend(forceRefresh: boolean = false): Promise<BillingData> {
    const now = Date.now();
    const shouldFetch = forceRefresh || 
                        !this.cachedData || 
                        (now - this.lastFetched) > (this.refreshInterval * 1000);

    if (!shouldFetch && this.cachedData) {
      return this.cachedData;
    }

    // 避免並行請求同一個 Provider
    if (this.isFetching) {
      // 如果正在抓取，且有舊快取，先回傳舊的
      if (this.cachedData) return this.cachedData;
      // 否則等待（這裡簡化處理，直接回傳 Loading 狀態）
      return this.getLoadingState();
    }

    this.isFetching = true;
    try {
      const data = await this.implementation();
      this.cachedData = {
        ...this.getLoadingState(),
        ...data,
        lastUpdated: new Date().toISOString(),
        status: 'success'
      };
      this.lastFetched = Date.now();
      return this.cachedData as BillingData;
    } catch (error) {
      console.error(`[${this.id}] 抓取失敗:`, error);
      return {
        ...this.getLoadingState(),
        status: 'error',
        errorMessage: (error as Error).message,
        lastUpdated: new Date().toISOString()
      };
    } finally {
      this.isFetching = false;
    }
  }

  /**
   * 由子類別實作的具體 API 抓取邏輯。
   */
  protected abstract implementation(): Promise<Partial<BillingData>>;

  /**
   * 預設的驗證邏輯（子類別可覆寫）。
   */
  public validateConfig(): boolean {
    return !!this.config;
  }

  /**
   * 產生初始的 Loading 狀態數據。
   */
  protected getLoadingState(): BillingData {
    return {
      id: this.id,
      platformType: 'unknown',
      displayName: this.displayName,
      amount: 0,
      currency: 'USD',
      sourceType: 'estimated',
      platformUrl: '',
      status: 'loading',
      billingPeriod: { start: '', end: '' },
      lastUpdated: new Date().toISOString()
    };
  }
}
