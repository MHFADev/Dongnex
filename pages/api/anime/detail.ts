import type { NextApiRequest, NextApiResponse } from 'next';
import { cache } from '@/lib/cache';
import { AnichinScraper } from '@/lib/scraper/anichin';
import { DonghubScraper } from '@/lib/scraper/donghub';
import { SCRAPER_CONFIG } from '@/lib/utils';
import { unifyAnimeDetail } from '@/lib/unifier';
import { ScrapedAnime } from '@/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { anichin: anichinSlug, donghub: donghubSlug } = req.query;
  
  if (!anichinSlug && !donghubSlug) {
    return res.status(400).json({ error: 'At least one source slug is required' });
  }

  const cacheKey = `detail:unified:${anichinSlug || ''}:${donghubSlug || ''}`;

  try {
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      return res.status(200).json(cachedData);
    }

    const anichinScraper = new AnichinScraper(SCRAPER_CONFIG.anichin);
    const donghubScraper = new DonghubScraper(SCRAPER_CONFIG.donghub);

    const promises: Promise<ScrapedAnime | null>[] = [];
    
    if (anichinSlug && typeof anichinSlug === 'string') {
      promises.push(anichinScraper.scrapeDetail(anichinSlug).catch(() => null));
    } else {
      promises.push(Promise.resolve(null));
    }

    if (donghubSlug && typeof donghubSlug === 'string') {
      promises.push(donghubScraper.scrapeDetail(donghubSlug).catch(() => null));
    } else {
      promises.push(Promise.resolve(null));
    }

    const [anichinData, donghubData] = await Promise.all(promises);

    if (!anichinData && !donghubData) {
      return res.status(404).json({ error: 'Anime not found' });
    }

    const unifiedData = unifyAnimeDetail(anichinData, donghubData);

    await cache.set(cacheKey, unifiedData, 43200); // 12 hours cache

    res.status(200).json(unifiedData);
  } catch (error) {
    console.error('Detail API Error:', error);
    res.status(500).json({ error: 'Failed to fetch anime details' });
  }
}
