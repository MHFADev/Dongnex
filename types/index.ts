export interface AnimeSource {
  id: string; // "anichin" or "donghub"
  slug: string; // The slug on the source site
  url: string;
  episodeCount?: number | string;
  latestEpisode?: string;
  rating?: number | string;
}

export interface UnifiedAnime {
  id: string; // Normalized ID (e.g., "soul-land")
  title: string;
  thumbnail: string;
  description?: string;
  genres: string[];
  status?: string;
  releaseYear?: string | number;
  sources: AnimeSource[];
  episodes: UnifiedEpisode[];
  scrapedAt: string;
  rating?: number | string;
}

export interface UnifiedEpisode {
  number: number;
  title: string;
  sources: EpisodeSource[];
  releasedAt?: string;
}

export interface EpisodeSource {
  sourceId: string; // "anichin" or "donghub"
  url: string;
  iframeSrc?: string;
  quality?: string; // "360p", "480p", etc. (if available)
}

// Legacy/Scraper specific interfaces
export interface ScrapedAnime {
  id: string;
  source: 'anichin' | 'donghub';
  title: string;
  slug: string;
  thumbnail: string;
  detailUrl: string;
  genres?: string[];
  status?: string;
  type?: string;
  releaseYear?: string | number;
  episodeCount?: number | string;
  rating?: number | string;
  description?: string;
  studio?: string;
  alternativeTitles?: string[];
  episodes?: ScrapedEpisode[];
  scrapedAt: string;
  updatedAt: string;
}

export type Anime = ScrapedAnime; // Alias for backward compatibility

export interface ScrapedEpisode {
  number: number | string;
  title: string;
  url: string;
  iframeSrc?: string;
  thumbnail?: string;
  releasedAt?: string;
}

export type Episode = ScrapedEpisode; // Alias

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    currentPage: number;
    hasNextPage: boolean;
    totalPages?: number;
  };
  source: string;
  cachedAt?: string;
}

export interface ScraperConfig {
  baseUrl: string;
  delayBetweenRequests: number;
  maxRetries: number;
  headers: Record<string, string>;
}
