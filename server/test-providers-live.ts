import { PlatformManager } from './core/PlatformManager.js';
import axios from 'axios';

// 模擬 Axios 請求 (Mocking Axios)
// 我們不真的發出請求，而是攔截並回傳模擬數據
import MockAdapter from 'axios-mock-adapter';
const mock = new MockAdapter(axios);

async function runProviderTest() {
  console.log('--- [開始平台 Provider 邏輯測試] ---');

  // 1. 模擬 Render API 數據
  mock.onGet('https://api.render.com/v1/services').reply(200, [
    { service: { serviceDetails: { plan: 'starter' } } }, // $7
    { service: { serviceDetails: { plan: 'pro' } } },     // $25
    { service: { serviceDetails: { plan: 'free' } } }     // $0
  ]);

  // 2. 模擬 Neon API 數據
  mock.onGet(/projects\/.*\/consumption/).reply(200, {
    compute_time_seconds: 5000000, // 5M seconds = $5.00
    written_data_bytes: 10 * 1024 * 1024 * 1024 // 10 GB = $1.60
  });

  // 3. 建立測試配置
  const testConfig = {
    version: '1.0.0',
    currency: 'USD',
    refreshInterval: 30,
    platforms: {
      'my-render': {
        type: 'render',
        enabled: true,
        config: { apiKey: 'test-render-key' }
      },
      'my-neon': {
        type: 'neon',
        enabled: true,
        config: { apiKey: 'test-neon-key', projectId: 'test-project-id' }
      }
    }
  };

  const manager = new PlatformManager();
  console.log('\n[1/2] 正在初始化 PlatformManager (註冊真實 Provider)...');
  await (manager as any).initialize(testConfig);
  console.log('✅ 初始化完成。');

  console.log('\n[2/2] 正在執行並行抓取 (測試解析邏輯)...');
  const results = await manager.fetchAll();

  results.forEach(res => {
    console.log(`\n🔹 平台: ${res.displayName} (${res.platformType})`);
    console.log(`   狀態: ${res.status}`);
    console.log(`   金額: ${res.currency} ${res.amount}`);
    console.log(`   來源: ${res.sourceType}`);
    
    if (res.platformType === 'render' && res.amount === 32) {
      console.log('   ✅ Render 金額計算正確 ($7 + $25 = $32)！');
    } else if (res.platformType === 'neon' && res.amount === 6.6) {
      console.log('   ✅ Neon 金額計算正確 ($5.00 + $1.60 = $6.60)！');
    } else if (res.status === 'error') {
      console.error(`   ❌ 發生錯誤: ${res.errorMessage}`);
    }
  });

  console.log('\n--- [測試結束] ---');
}

runProviderTest().catch(err => {
  console.error('❌ 測試失敗:', err);
  process.exit(1);
});
