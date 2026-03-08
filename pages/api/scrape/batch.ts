import type { NextApiRequest, NextApiResponse } from 'next';
import { AnichinScraper } from '@/lib/scraper/anichin';
import { SCRAPER_CONFIG } from '@/lib/utils';
import { cache } from '@/lib/cache';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Protect this endpoint with a secret key if deployed
  // const { key } = req.query;
  // if (key !== process.env.SCRAPER_KEY) return res.status(401).json({ error: 'Unauthorized' });

  const { startPage = '1', maxPages = '5' } = req.query;
  const start = parseInt(startPage as string, 10) || 1;
  const max = parseInt(maxPages as string, 10) || 5;

  try {
    const scraper = new AnichinScraper(SCRAPER_CONFIG.anichin);
    const { scraped, failed, data } = await scraper.scrapeBatch(start, max);

    // Store batch results in cache or DB
    // Here we just cache the latest list for simplicity, but in a real DB we'd upsert.
    // Since we don't have a real DB, we'll just log it.
    console.log(`[Batch] Scraped ${scraped} items, failed ${failed}`);

    // Update the main list cache if we started from page 1
    if (start === 1 && data.length > 0) {
       await cache.set('list:anichin:1', {
         data: data.slice(0, 20), // Only cache first page worth
         pagination: { currentPage: 1, hasNextPage: true },
         source: 'anichin'
       }, 3600);
    }

    res.status(200).json({ 
      success: true, 
      scraped, 
      failed,
      message: `Batch scrape completed. Scraped ${scraped} items.` 
    });
  } catch (error) {
    console.error('Batch Scrape Error:', error);
    res.status(500).json({ error: 'Batch scrape failed' });
  }
}
