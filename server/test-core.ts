import { ConfigLoader } from './core/ConfigLoader.js';
import { PlatformManager } from './core/PlatformManager.js';

async function runTest() {
  console.log('--- [開始核心引擎測試] ---');

  // 1. 測試 ConfigLoader
  console.log('\n[1/3] 正在加載配置 (測試環境變數替換)...');
  const config = ConfigLoader.load();
  const testSecret = config.platforms['test-platform-1'].config.testSecret;
  
  if (testSecret === 'bitcoin-gold-12345') {
    console.log('✅ 環境變數替換成功！');
  } else {
    console.error(`❌ 環境變數替換失敗：預期 'bitcoin-gold-12345'，得到 '${testSecret}'`);
    process.exit(1);
  }

  // 2. 測試 PlatformManager 初始化
  console.log('\n[2/3] 正在初始化 PlatformManager...');
  const manager = new PlatformManager();
  await manager.initialize(config);
  console.log('✅ 初始化完成。');

  // 3. 測試數據抓取與快取
  console.log('\n[3/3] 正在執行第一次數據抓取 (預期延遲 500ms)...');
  const start1 = Date.now();
  const results1 = await manager.fetchAll();
  const end1 = Date.now();
  console.log(`✅ 抓取完成，耗時 ${end1 - start1}ms。結果數量：${results1.length}`);
  console.log('   數據範例：', JSON.stringify(results1[0], null, 2));

  console.log('\n正在執行第二次數據抓取 (預期從快取讀取，耗時 < 10ms)...');
  const start2 = Date.now();
  const results2 = await manager.fetchAll();
  const end2 = Date.now();
  console.log(`✅ 抓取完成，耗時 ${end2 - start2}ms。`);

  if (end2 - start2 < 50) {
    console.log('✅ 快取機制正常運作！');
  } else {
    console.error('❌ 快取機制失效：第二次抓取仍產生延遲。');
    process.exit(1);
  }

  console.log('\n--- [測試通過：核心引擎正常運作] ---');
}

runTest().catch(err => {
  console.error('❌ 測試過程中發生錯誤：', err);
  process.exit(1);
});
