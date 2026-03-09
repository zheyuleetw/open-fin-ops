import axios from 'axios';
import { BaseProvider } from '../core/BaseProvider.js';
import { BillingData } from '../core/types.js';

/**
 * Render 平台 Provider。
 * 透過獲取服務清單並根據 plan 價格進行估算。
 */
export class RenderProvider extends BaseProvider {
  private readonly API_BASE = 'https://api.render.com/v1';

  protected async implementation(): Promise<Partial<BillingData>> {
    const apiKey = this.config.apiKey;
    if (!apiKey) throw new Error('Render API Key 未配置。');

    // 1. 獲取所有服務清單
    const response = await axios.get(`${this.API_BASE}/services`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      }
    });

    const services = response.data as any[];
    
    // 2. 計費基準時間 (全面對齊 UTC 以消除時區價差)
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth();
    
    // 計算本月 1 號的 UTC 時間
    const firstDayOfMonth = new Date(Date.UTC(currentYear, currentMonth, 1));
    
    // 計算本月總天數與總毫秒數 (UTC)
    const daysInMonth = new Date(Date.UTC(currentYear, currentMonth + 1, 0)).getUTCDate();
    const msInMonth = daysInMonth * 24 * 60 * 60 * 1000;

    // 3. 根據各服務的建立時間進行精確比例估算
    const planPrices: Record<string, number> = {
      'free': 0,
      'starter': 7,
      'starter_plus': 15,
      'pro': 25,
      'pro_plus': 50,
      'organization': 100,
    };

    let basePlanAmount = 0;
    const serviceIds: string[] = [];

    services.forEach((serviceItem: any) => {
      const service = serviceItem.service;
      serviceIds.push(service.id);
      
      const plan = service.serviceDetails?.plan || 'free';
      const monthlyRate = planPrices[plan.toLowerCase()] || 0;
      
      if (monthlyRate === 0) return;

      const createdAt = new Date(service.createdAt);
      const billingStart = createdAt.getTime() > firstDayOfMonth.getTime() 
        ? createdAt 
        : firstDayOfMonth;
      
      const activeMs = now.getTime() - billingStart.getTime();
      const activeRatio = Math.max(0, activeMs / msInMonth);
      basePlanAmount += monthlyRate * activeRatio;
    });

    // 4. 計算超額流量費用 (Bandwidth Overage)
    let bandwidthCost = 0;
    let totalBandwidthGB = 0;
    
    // 智慧偵測：根據現有服務的最高階方案自動決定免費額度
    let autoIncludedGB = 100; // 預設 Hobby 為 100GB
    services.forEach((s: any) => {
      const p = (s.service.serviceDetails?.plan || 'free').toLowerCase();
      if (p.includes('pro') && autoIncludedGB < 500) autoIncludedGB = 500;
      if (p.includes('organization') && autoIncludedGB < 1024) autoIncludedGB = 1024;
    });

    // 如果 config 有手動填寫則優先使用，否則使用智慧偵測結果
    const includedGB = this.config.includedBandwidthGB || autoIncludedGB;

    try {
      const startTime = Math.floor(firstDayOfMonth.getTime() / 1000);
      const bandwidthRes = await axios.get(`${this.API_BASE}/metrics/bandwidth`, {
        params: {
          resource: serviceIds,
          startTime
        },
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json'
        }
      });

      const metrics = bandwidthRes.data as any[];
      metrics.forEach(m => {
        totalBandwidthGB += m.value || 0;
      });

      if (totalBandwidthGB > includedGB) {
        const overageGB = totalBandwidthGB - includedGB;
        bandwidthCost = Math.ceil(overageGB / 100) * 15;
      }
    } catch (err) {
      console.warn('[Render] 無法獲取流量數據，將僅顯示基礎方案費用。', (err as Error).message);
    }

    const totalAmount = basePlanAmount + bandwidthCost;
    const firstDayStr = firstDayOfMonth.toISOString();
    const lastDayStr = now.toISOString();

    return {
      platformType: 'render',
      amount: parseFloat(totalAmount.toFixed(2)),
      currency: 'USD',
      sourceType: 'estimated',
      platformUrl: 'https://dashboard.render.com/billing',
      billingPeriod: {
        start: firstDayStr,
        end: lastDayStr
      },
      metadata: {
        serviceCount: services.length,
        basePlanAmount: parseFloat(basePlanAmount.toFixed(2)),
        bandwidthGB: parseFloat(totalBandwidthGB.toFixed(2)),
        includedBandwidthGB: includedGB,
        bandwidthCost,
        lastUpdated: lastDayStr
      }
    };
  }

  public override validateConfig(): boolean {
    return !!this.config.apiKey;
  }
}
