import { BaseScraper } from './base';
import { Anime, Episode, PaginatedResponse } from '@/types';
import * as cheerio from 'cheerio';

export class DonghubScraper extends BaseScraper {
  private parseList($: ReturnType<typeof cheerio.load>): Anime[] {
    const data: Anime[] = [];
    $('.anime-list .item, .items article, .listupd article').each((_, element) => {
      const $el = $(element);
      let title = $el.find('.title, h3, .tt').text().trim();
      
      // Clean up title (remove tabs and excessive spaces)
      title = title.replace(/\s+/g, ' ');
      
      // Heuristic: If title is exactly repeated (e.g. "Title Title")
      const words = title.split(' ');
      if (words.length > 1 && words.length % 2 === 0) {
          const half = words.length / 2;
          const firstHalf = words.slice(0, half).join(' ');
          const secondHalf = words.slice(half).join(' ');
          if (firstHalf === secondHalf) {
              title = firstHalf;
          }
      }
      
      // Remove trailing "Season X" if it's redundant or poorly formatted
      // But keep it if it's part of the name.
      
      const detailUrl = $el.find('a').attr('href') || '';
      const thumbnail = $el.find('img').attr('src') || $el.find('img').attr('data-src') || '';
      const rating = parseFloat($el.find('.rating, .numscore').text().trim()) || 0;
      
      const slug = detailUrl.split('/').filter(Boolean).pop() || '';

      if (title && detailUrl) {
        data.push({
          id: `donghub-${slug}`,
          source: 'donghub',
          title,
          slug,
          thumbnail,
          detailUrl,
          rating,
          scrapedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    });
    return data;
  }

  async scrapeList(page: number = 1): Promise<PaginatedResponse<Anime>> {
    const url = page === 1 ? '/anime/?order=update' : `/anime/page/${page}/?order=update`;
    const $ = await this.fetchHtml(url);
    const data = this.parseList($);
    const hasNextPage = $('.pagination .next, .hpage .r').length > 0;

    return {
      data,
      pagination: { currentPage: page, hasNextPage },
      source: 'donghub',
    };
  }

  async scrapeSearch(query: string, page: number = 1): Promise<PaginatedResponse<Anime>> {
    const url = page === 1 ? `/?s=${encodeURIComponent(query)}` : `/page/${page}/?s=${encodeURIComponent(query)}`;
    const $ = await this.fetchHtml(url);
    const data = this.parseList($);
    const hasNextPage = $('.pagination .next, .hpage .r').length > 0;

    return {
      data,
      pagination: { currentPage: page, hasNextPage },
      source: 'donghub',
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
      source: 'donghub',
    };
  }

  async scrapeDetail(slug: string): Promise<Anime | null> {
    const url = slug.startsWith('/') ? slug : `/${slug}/`;
    const $ = await this.fetchHtml(url);
    
    const title = $('h1.title, .entry-title').text().trim();
    if (!title) return null;

    const thumbnail = $('.poster img, .thumb img').attr('src') || '';
    const description = $('.synopsis, .entry-content').text().trim();
    
    const genres: string[] = [];
    $('.genres a, .genxed a').each((_, el) => genres.push($(el).text().trim()));

    const episodes: Episode[] = [];
    $('.episodes-list li, .eplister li').each((_, el) => {
        const $el = $(el);
        const url = $el.find('a').attr('href') || '';
        const numStr = $el.find('.num, .epl-num').text().trim();
        const title = $el.find('.name, .epl-title').text().trim();
        
        if (url) {
            episodes.push({
                number: parseFloat(numStr) || 0,
                title,
                url,
            });
        }
    });

    return {
      id: `donghub-${slug.replace(/^\//, '').replace(/\/$/, '')}`,
      source: 'donghub',
      title,
      slug: slug.replace(/^\//, '').replace(/\/$/, ''),
      thumbnail,
      detailUrl: url,
      description,
      genres,
      episodes,
      rating: parseFloat($('.rating').text().trim()) || 0,
      scrapedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async scrapeEpisode(url: string): Promise<any> {
      const $ = await this.fetchHtml(url);
      const iframeSrc = $('iframe').attr('src') || $('.player-embed iframe').attr('src') || '';
      return { iframeSrc };
  }
}
