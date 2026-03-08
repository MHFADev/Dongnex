import type { NextApiRequest, NextApiResponse } from 'next';
import { AnichinScraper } from '@/lib/scraper/anichin';
import { DonghubScraper } from '@/lib/scraper/donghub';
import { SCRAPER_CONFIG } from '@/lib/utils';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { url, source } = req.query;

  if (!url || typeof url !== 'string' || !source || typeof source !== 'string') {
    return res.status(400).json({ error: 'URL and source are required' });
  }

  try {
    let data;
    if (source === 'anichin') {
      const scraper = new AnichinScraper(SCRAPER_CONFIG.anichin);
      data = await scraper.scrapeEpisode(url);
    } else if (source === 'donghub') {
      const scraper = new DonghubScraper(SCRAPER_CONFIG.donghub);
      data = await scraper.scrapeEpisode(url);
    } else {
      return res.status(400).json({ error: 'Invalid source' });
    }

    res.status(200).json(data);
  } catch (error) {
    console.error('Episode API Error:', error);
    res.status(500).json({ error: 'Failed to fetch episode data' });
  }
}
