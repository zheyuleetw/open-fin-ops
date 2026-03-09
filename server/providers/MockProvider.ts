import { BaseProvider } from '../core/BaseProvider.js';
import { BillingData } from '../core/types.js';

/**
 * 用於測試核心引擎的模擬 Provider。
 */
export class MockProvider extends BaseProvider {
  protected async implementation(): Promise<Partial<BillingData>> {
    // 模擬 API 延遲
    await new Promise(resolve => setTimeout(resolve, 500));

    return {
      platformType: 'mock',
      amount: 99.99,
      currency: 'USD',
      sourceType: 'estimated',
      platformUrl: 'https://example.com/billing',
      billingPeriod: {
        start: new Date().toISOString(),
        end: new Date().toISOString()
      },
      metadata: {
        testKey: this.config.testSecret || 'no-secret'
      }
    };
  }

  public override validateConfig(): boolean {
    return !!this.config.testSecret;
  }
}
