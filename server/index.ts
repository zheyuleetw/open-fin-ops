import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { ConfigLoader } from './core/ConfigLoader.js';
import { PlatformManager } from './core/PlatformManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3005;

// 1. 初始化核心引擎
const config = ConfigLoader.load();
const manager = new PlatformManager();
await manager.initialize(config);

// 2. 中介軟體
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(morgan('dev'));
app.use(express.json());

// 3. API 路由 (直接定義)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: config.version });
});

app.get('/api/billing', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === 'true';
    
    // 如果強制重新整理，重新載入配置並重新初始化管理器
    if (forceRefresh) {
      console.log('[API] 偵測到強制重新整理，正在重新載入 config.json...');
      const newConfig = ConfigLoader.load();
      await manager.initialize(newConfig);
    }
    
    const data = await manager.fetchAll(forceRefresh);
    res.json(data);
  } catch (error) {
    console.error('[API 錯誤] 抓取帳單失敗:', error);
    res.status(500).json({ error: (error as Error).message });
  }
});

app.get('/api/guide/:id', (req, res) => {
  try {
    const providerId = req.params.id.toLowerCase();
    
    // 安全性防護：防止路徑穿越 (Path Traversal)
    if (!/^[a-z0-9-]+$/.test(providerId)) {
      return res.status(400).json({ error: '無效的平台 ID' });
    }

    const guidePath = path.join(__dirname, '..', 'docs', 'providers', `${providerId}.md`);
    console.log(`[API] 正在讀取指南: ${guidePath}`);
    
    if (fs.existsSync(guidePath)) {
      const content = fs.readFileSync(guidePath, 'utf-8');
      res.json({ content });
    } else {
      res.status(404).json({ error: '檔案不存在', path: guidePath });
    }
  } catch (error) {
    console.error('[API 錯誤]', error);
    res.status(500).json({ error: '讀取指南時發生內部錯誤', message: (error as Error).message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
