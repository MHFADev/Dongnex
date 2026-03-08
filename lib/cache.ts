import { db } from './db';
import fs from 'fs';
import path from 'path';

const CACHE_DIR = path.join(process.cwd(), '.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'anime.json');

// Ensure cache dir exists
try {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
} catch (e) {
  console.error('Failed to create cache dir', e);
}

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

export const cache = {
  get: async <T>(key: string): Promise<T | null> => {
    // Try KV first
    if (process.env.VERCEL_KV_URL) {
      const data = await db.get<T>(key);
      if (data) return data;
    }

    // Fallback to file
    try {
      if (fs.existsSync(CACHE_FILE)) {
        const fileContent = fs.readFileSync(CACHE_FILE, 'utf-8');
        const json = JSON.parse(fileContent);
        const entry = json[key] as CacheEntry<T>;
        
        if (entry && entry.expiry > Date.now()) {
          return entry.data;
        }
      }
    } catch (error) {
      // Ignore file read errors (e.g. file not found or empty)
    }

    return null;
  },

  set: async (key: string, value: any, ttlSeconds: number = 43200): Promise<void> => {
    // Try KV
    if (process.env.VERCEL_KV_URL) {
      await db.set(key, value, { ex: ttlSeconds });
    }

    // Always update file cache as backup/local
    try {
      let json: Record<string, any> = {};
      if (fs.existsSync(CACHE_FILE)) {
        try {
            const content = fs.readFileSync(CACHE_FILE, 'utf-8');
            json = JSON.parse(content) || {};
        } catch {
            json = {};
        }
      }
      
      json[key] = {
        data: value,
        expiry: Date.now() + (ttlSeconds * 1000),
      };

      fs.writeFileSync(CACHE_FILE, JSON.stringify(json, null, 2));
    } catch (error) {
      console.error('File Cache Set Error:', error);
    }
  },
};
