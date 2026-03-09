import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { AppConfig } from './types.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class ConfigLoader {
  private static readonly CONFIG_PATH = path.join(__dirname, '..', '..', 'config.json');

  /**
   * 加載並解析配置文件，執行環境變數替換。
   */
  public static load(): AppConfig {
    if (!fs.existsSync(this.CONFIG_PATH)) {
      throw new Error(`配置文件不存在: ${this.CONFIG_PATH}. 請參考 config.example.json 建立之。`);
    }

    const rawContent = fs.readFileSync(this.CONFIG_PATH, 'utf-8');
    const processedContent = this.replaceEnvVars(rawContent);

    try {
      const config = JSON.parse(processedContent) as AppConfig;
      this.validateConfig(config);
      return config;
    } catch (error) {
      throw new Error(`解析 config.json 失敗: ${(error as Error).message}`);
    }
  }

  /**
   * 執行 ${VAR_NAME} 語法的環境變數替換。
   */
  private static replaceEnvVars(content: string): string {
    return content.replace(/\${(\w+)}/g, (_, varName) => {
      const value = process.env[varName];
      if (value === undefined) {
        console.warn(`警告: 環境變數 \${${varName}} 未定義，將被設為空字串。`);
        return '';
      }
      return value;
    });
  }

  /**
   * 基礎架構驗證。
   */
  private static validateConfig(config: AppConfig): void {
    if (!config.platforms || typeof config.platforms !== 'object') {
      throw new Error('config.json 必須包含 "platforms" 物件。');
    }
  }
}
