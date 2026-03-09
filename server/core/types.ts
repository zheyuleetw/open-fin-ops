/**
 * 標準化帳單數據格式，供前端渲染使用。
 * 詳見 docs/TECHNICAL_SPEC.md
 */
export interface BillingData {
  id: string;               // 配置文件中的平台 ID (如: "gcp-prod")
  platformType: string;      // 平台類型 (gcp, render, neon)
  displayName: string;       // 顯示名稱
  amount: number;            // 本月累計金額
  currency: string;          // 貨幣單位 (如: "USD")
  sourceType: 'official' | 'estimated'; // 數據來源類型：官方直接回傳 或 系統估算
  platformUrl: string;       // 該平台帳單頁面的快速跳轉連結
  status: 'loading' | 'success' | 'error';
  billingPeriod: {
    start: string;           // ISO 格式日期
    end: string;             // ISO 格式日期
  };
  lastUpdated: string;       // 最後更新時間 (ISO 格式)
  errorMessage?: string;     // 發生錯誤時的詳細資訊
  metadata?: Record<string, any>; // 各平台特有的額外資訊
}

/**
 * 平台 Provider 必須實作的介面。
 */
export interface IBillingProvider {
  /**
   * 抓取並回傳標準化的帳單數據。
   * @param forceRefresh 是否略過快取。
   */
  fetchMonthlySpend(forceRefresh?: boolean): Promise<BillingData>;

  /**
   * 驗證配置文件中的參數是否正確。
   */
  validateConfig(): boolean;
}

/**
 * 系統核心配置結構 (config.json)
 */
export interface AppConfig {
  version: string;
  currency: string;
  refreshInterval: number; // 秒
  platforms: Record<string, PlatformConfig>;
}

export interface PlatformConfig {
  type: 'gcp' | 'render' | 'neon' | 'cloudflare';
  displayName?: string;
  enabled: boolean;
  config: Record<string, any>;
}
