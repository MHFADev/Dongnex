import type { NextApiRequest, NextApiResponse } from 'next';
import { cache } from '@/lib/cache';
import { AnichinScraper } from '@/lib/scraper/anichin';
import { DonghubScraper } from '@/lib/scraper/donghub';
import { SCRAPER_CONFIG } from '@/lib/utils';
import { unifyAnimeList } from '@/lib/unifier';
import { ScrapedAnime } from '@/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { source = 'all', page = '1', search, genre } = req.query;
  const pageNum = parseInt(page as string, 10) || 1;
  
  // Construct a unique cache key based on all parameters
  const cacheKey = `list:${source}:${pageNum}:${search || ''}:${genre || ''}`;

  try {
    // 1. Check cache
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      return res.status(200).json(cachedData);
    }

    // 2. Scrape
    let data;
    const anichinScraper = new AnichinScraper(SCRAPER_CONFIG.anichin);
    const donghubScraper = new DonghubScraper(SCRAPER_CONFIG.donghub);

    // Helper to run scrape based on mode
    const runScrape = async (scraper: AnichinScraper | DonghubScraper) => {
      if (search && typeof search === 'string') {
        return scraper.scrapeSearch(search, pageNum);
      } else if (genre && typeof genre === 'string') {
        return scraper.scrapeGenre(genre, pageNum);
      } else {
        return scraper.scrapeList(pageNum);
      }
    };

    if (source === 'all') {
      const [anichinRes, donghubRes] = await Promise.allSettled([
        runScrape(anichinScraper),
        runScrape(donghubScraper)
      ]);

      const anichinList = anichinRes.status === 'fulfilled' ? anichinRes.value.data : [];
      const donghubList = donghubRes.status === 'fulfilled' ? donghubRes.value.data : [];

      const unifiedList = unifyAnimeList(anichinList as ScrapedAnime[], donghubList as ScrapedAnime[]);
      
      data = {
        data: unifiedList,
        pagination: {
          currentPage: pageNum,
          hasNextPage: (anichinRes.status === 'fulfilled' && anichinRes.value.pagination.hasNextPage) || 
                       (donghubRes.status === 'fulfilled' && donghubRes.value.pagination.hasNextPage)
        },
        source: 'all',
        scrapedAt: new Date().toISOString()
      };

    } else if (source === 'anichin') {
      data = await runScrape(anichinScraper);
    } else if (source === 'donghub') {
      data = await runScrape(donghubScraper);
    } else {
      return res.status(400).json({ error: 'Invalid source' });
    }

    // 3. Update cache
    if (data.data.length > 0) {
      await cache.set(cacheKey, data, 3600); // 1 hour cache
    }

    res.status(200).json(data);
  } catch (error) {
    console.error('List API Error:', error);
    res.status(500).json({ error: 'Failed to fetch anime list' });
  }
}
