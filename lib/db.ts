import { kv } from '@vercel/kv';

export const db = {
  get: async <T>(key: string): Promise<T | null> => {
    try {
      if (!process.env.VERCEL_KV_URL) return null;
      return await kv.get<T>(key);
    } catch (error) {
      console.error('KV Get Error:', error);
      return null;
    }
  },
  set: async (key: string, value: any, opts?: { ex?: number }): Promise<void> => {
    try {
      if (!process.env.VERCEL_KV_URL) return;
      if (opts?.ex) {
        await kv.set(key, value, { ex: opts.ex });
      } else {
        await kv.set(key, value);
      }
    } catch (error) {
      console.error('KV Set Error:', error);
    }
  },
};
