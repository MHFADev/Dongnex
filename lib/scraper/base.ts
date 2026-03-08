import axios, { AxiosInstance } from 'axios';
import * as cheerio from 'cheerio';
import { ScraperConfig, Anime, PaginatedResponse } from '@/types';

export abstract class BaseScraper {
  protected client: AxiosInstance;
  protected config: ScraperConfig;

  constructor(config: ScraperConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl,
      headers: config.headers,
      timeout: 15000, // Increased timeout
    });
  }

  protected async fetchHtml(url: string): Promise<ReturnType<typeof cheerio.load>> {
    let retries = 0;
    while (retries <= this.config.maxRetries) {
      try {
        // Simple delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
        
        const { data } = await this.client.get(url);
        return cheerio.load(data);
      } catch (error) {
        retries++;
        console.error(`Failed to fetch ${url} (Attempt ${retries}/${this.config.maxRetries + 1}):`, error instanceof Error ? error.message : error);
        
        if (retries > this.config.maxRetries) {
          throw error;
        }
        
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, 2000 * Math.pow(2, retries)));
      }
    }
    throw new Error('Failed to fetch after retries');
  }

  abstract scrapeList(page: number): Promise<PaginatedResponse<Anime>>;
  abstract scrapeDetail(slug: string): Promise<Anime | null>;
  abstract scrapeEpisode(url: string): Promise<any>;
  abstract scrapeSearch(query: string, page: number): Promise<PaginatedResponse<Anime>>;
  abstract scrapeGenre(genre: string, page: number): Promise<PaginatedResponse<Anime>>;
}
