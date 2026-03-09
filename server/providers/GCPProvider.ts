import { BigQuery } from '@google-cloud/bigquery';
import { BaseProvider } from '../core/BaseProvider.js';
import { BillingData } from '../core/types.js';

/**
 * GCP 平台 Provider。
 * 透過查詢 BigQuery Billing Export 獲取精確帳單數據。
 */
export class GCPProvider extends BaseProvider {
  protected async implementation(): Promise<Partial<BillingData>> {
    const { projectId, datasetId, tableName, keyFilePath } = this.config;
    if (!projectId || !datasetId || !tableName || !keyFilePath) {
      throw new Error('GCP 配置參數不足 (projectId, datasetId, tableName, keyFilePath)。');
    }

    // 1. 初始化 BigQuery 客戶端
    const bq = new BigQuery({
      projectId,
      keyFilename: keyFilePath
    });

    // 2. 準備 SQL 查詢 (獲取當月總額)
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7).replace('-', ''); // e.g., "202403"
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    
    // 使用分區欄位 _PARTITIONTIME 優化效能與費用
    const query = `
      SELECT SUM(cost) as total_cost, currency
      FROM \`${projectId}.${datasetId}.${tableName}\`
      WHERE _PARTITIONTIME >= TIMESTAMP_TRUNC(CURRENT_TIMESTAMP(), MONTH)
      GROUP BY currency
    `;

    const [rows] = await bq.query({ query });

    let totalAmount = 0;
    let currency = 'USD';

    if (rows.length > 0) {
      totalAmount = rows[0].total_cost || 0;
      currency = rows[0].currency || 'USD';
    }

    return {
      platformType: 'gcp',
      amount: parseFloat(totalAmount.toFixed(2)),
      currency,
      sourceType: 'official',
      platformUrl: `https://console.cloud.google.com/billing`,
      billingPeriod: {
        start: firstDay,
        end: now.toISOString()
      },
      metadata: {
        dataset: datasetId,
        table: tableName
      }
    };
  }

  public override validateConfig(): boolean {
    return !!this.config.projectId && !!this.config.datasetId && !!this.config.tableName && !!this.config.keyFilePath;
  }
}
