import type { NextApiRequest, NextApiResponse } from 'next';
import { cache } from '@/lib/cache';
import { DonghubScraper } from '@/lib/scraper/donghub';
import { SCRAPER_CONFIG } from '@/lib/utils';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    const scraper = new DonghubScraper(SCRAPER_CONFIG.donghub);
    const data = await scraper.scrapeList(1);
    await cache.set('list:donghub:1', data, 3600);
    res.status(200).json({ success: true, count: data.data.length });
  } catch (error) {
    res.status(500).json({ error: 'Scrape failed' });
  }
}
