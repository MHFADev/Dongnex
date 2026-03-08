import { BaseScraper } from './base';
import { Anime, Episode, PaginatedResponse } from '@/types';
import * as cheerio from 'cheerio';

export class AnichinScraper extends BaseScraper {
  private parseList($: ReturnType<typeof cheerio.load>): Anime[] {
    const data: Anime[] = [];
    $('.listupd article, .listupd .animposx').each((_, element) => {
      try {
        const $el = $(element);
        const title = $el.find('.tt h2, .title').text().trim();
        const detailUrl = $el.find('a').attr('href') || '';
        const thumbnail = $el.find('img').attr('src') || $el.find('img').attr('data-src') || '';
        const type = $el.find('.type').text().trim();
        const status = $el.find('.status, .epstatus').text().trim();
        
        const slug = detailUrl.split('/').filter(Boolean).pop() || '';

        if (title && detailUrl) {
          data.push({
            id: `anichin-${slug}`,
            source: 'anichin',
            title,
            slug,
            thumbnail,
            detailUrl,
            type,
            status,
            scrapedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (e) {
        console.error('[Anichin] Error parsing list item:', e);
      }
    });
    return data;
  }

  async scrapeList(page: number = 1): Promise<PaginatedResponse<Anime>> {
    const url = page === 1 ? '/' : `/page/${page}/`;
    try {
      const $ = await this.fetchHtml(url);
      const data = this.parseList($);
      const hasNextPage = $('.pagination .next, .hpage .r').length > 0;

      return {
        data,
        pagination: { currentPage: page, hasNextPage },
        source: 'anichin',
      };
    } catch (error) {
      console.error(`[Anichin] Failed to scrape list page ${page}:`, error);
      return {
        data: [],
        pagination: { currentPage: page, hasNextPage: false },
        source: 'anichin',
      };
    }
  }

  async scrapeSearch(query: string, page: number = 1): Promise<PaginatedResponse<Anime>> {
    const url = page === 1 ? `/?s=${encodeURIComponent(query)}` : `/page/${page}/?s=${encodeURIComponent(query)}`;
    const $ = await this.fetchHtml(url);
    const data = this.parseList($);
    const hasNextPage = $('.pagination .next, .hpage .r').length > 0;

    return {
      data,
      pagination: { currentPage: page, hasNextPage },
      source: 'anichin',
    };
  }

  async scrapeGenre(genre: string, page: number = 1): Promise<PaginatedResponse<Anime>> {
    const g = genre.toLowerCase();
    const url = page === 1 ? `/genres/${g}/` : `/genres/${g}/page/${page}/`;
    const $ = await this.fetchHtml(url);
    const data = this.parseList($);
    const hasNextPage = $('.pagination .next, .hpage .r').length > 0;

    return {
      data,
      pagination: { currentPage: page, hasNextPage },
      source: 'anichin',
    };
  }

  async scrapeDetail(slug: string): Promise<Anime | null> {
    const url = slug.startsWith('/') ? slug : `/${slug}/`; 
    try {
      const $ = await this.fetchHtml(url);
      
      const title = $('.entry-title, .infox h1').first().text().trim();
      if (!title) {
        console.warn(`[Anichin] Title not found for slug: ${slug}`);
        return null;
      }

      const thumbnail = $('.thumb img').attr('src') || $('.thumb img').attr('data-src') || '';
      const description = $('.entry-content, .desc').text().trim();
      
      const genres: string[] = [];
      $('.genxed a, .genre a').each((_, el) => {
        genres.push($(el).text().trim());
      });

      const episodes: Episode[] = [];
      // Updated selector for Anichin episodes to be more comprehensive
      $('.eplister ul li, .lstepsiode.listeps ul li, .episodelist ul li').each((_, el) => {
        try {
          const $el = $(el);
          const url = $el.find('a').attr('href') || '';
          const numStr = $el.find('.epl-num, .misha_ep_num').text().trim();
          const title = $el.find('.epl-title, .misha_ep_title').text().trim();
          const date = $el.find('.epl-date, .misha_ep_date').text().trim();
          
          const number = parseFloat(numStr) || 0;

          if (url) {
            episodes.push({
              number,
              title,
              url,
              releasedAt: date,
            });
          }
        } catch (e) {
          console.error('[Anichin] Error parsing episode:', e);
        }
      });

      let studio = '';
      let releaseYear: string | number | undefined;
      let status = '';

      $('.infox .spe span').each((_, el) => {
        const text = $(el).text().trim();
        if (text.toLowerCase().includes('studio')) studio = text.split(':')[1]?.trim() || studio;
        if (text.toLowerCase().includes('released')) releaseYear = text.split(':')[1]?.trim() || releaseYear;
        if (text.toLowerCase().includes('status')) status = text.split(':')[1]?.trim() || status;
      });

      return {
        id: `anichin-${slug.replace(/^\//, '').replace(/\/$/, '')}`,
        source: 'anichin',
        title,
        slug: slug.replace(/^\//, '').replace(/\/$/, ''),
        thumbnail,
        detailUrl: url,
        description,
        genres,
        episodes,
        studio,
        releaseYear,
        status,
        scrapedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error(`[Anichin] Failed to scrape detail ${slug}:`, error);
      return null;
    }
  }

  async scrapeEpisode(url: string): Promise<any> {
    try {
      const $ = await this.fetchHtml(url);
      // Try multiple selectors for iframe
      let iframeSrc = $('iframe').attr('src') || 
                      $('.player-embed iframe').attr('src') || 
                      $('#pembed iframe').attr('src') ||
                      '';
      
      // Sometimes src is in data-src
      if (!iframeSrc) {
        iframeSrc = $('iframe').attr('data-src') || '';
      }

      const title = $('.entry-title').text().trim();
      
      return {
        title,
        iframeSrc,
      };
    } catch (error) {
      console.error(`[Anichin] Failed to scrape episode ${url}:`, error);
      throw error;
    }
  }

  /**
   * Batch scrape multiple pages of the list
   */
  async scrapeBatch(startPage: number, maxPages: number): Promise<{ scraped: number, failed: number, data: Anime[] }> {
    let scraped = 0;
    let failed = 0;
    const allData: Anime[] = [];
    
    for (let i = 0; i < maxPages; i++) {
      const page = startPage + i;
      console.log(`[Anichin] Batch scraping page ${page}...`);
      
      const result = await this.scrapeList(page);
      
      if (result.data.length === 0) {
        console.log(`[Anichin] No data found on page ${page}. Stopping batch.`);
        break;
      }
      
      scraped += result.data.length;
      allData.push(...result.data);
      
      if (!result.pagination.hasNextPage) {
        console.log(`[Anichin] Last page reached at ${page}.`);
        break;
      }
      
      // Add a small delay between pages to be polite
      if (i < maxPages - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    return { scraped, failed, data: allData };
  }
}
