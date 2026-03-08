import { ScrapedAnime, UnifiedAnime, AnimeSource, ScrapedEpisode, UnifiedEpisode, EpisodeSource } from '@/types';

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/episode\s+[\d\.]+.*/i, '') // Remove "Episode X..."
    .replace(/season\s+\d+/i, '') // Remove "Season X"
    .replace(/subtitle\s+indonesia/i, '')
    .replace(/sub\s+indo/i, '')
    .trim();
}

export function extractSeriesTitle(title: string): string {
  // "Title Episode 123 Subtitle Indonesia" -> "Title"
  let clean = title
    .replace(/episode\s+[\d\.]+.*/i, '')
    .replace(/subtitle\s+indonesia/i, '')
    .replace(/sub\s+indo/i, '')
    .replace(/\s+$/, '');
    
  return clean.trim();
}

export function unifyAnimeList(
  anichinList: ScrapedAnime[],
  donghubList: ScrapedAnime[]
): UnifiedAnime[] {
  const map = new Map<string, UnifiedAnime>();

  const processAnime = (anime: ScrapedAnime, sourceId: 'anichin' | 'donghub') => {
    // For Anichin, the title often includes "Episode ...". We need the series title.
    const seriesTitle = extractSeriesTitle(anime.title);
    // Create a normalized ID for merging (e.g., "soul-land-season-2")
    const normalizedId = seriesTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    
    // Check if we already have this anime
    let unified = map.get(normalizedId);

    if (!unified) {
      // Check variations
      // 1. "season 2" <-> "2"
      // 2. "title: subtitle" <-> "title"
      const variations = [
        normalizedId.replace(/-season-(\d+)/, '-$1'), // soul-land-season-2 -> soul-land-2
        normalizedId.replace(/-(\d+)$/, '-season-$1'), // soul-land-2 -> soul-land-season-2
        normalizedId.split('-').slice(0, 3).join('-'), // "title-long-subtitle" -> "title-long" (fuzzy)
        normalizedId.replace(/-subtitle-indonesia/, ''),
        normalizedId.replace(/-sub-indo/, '')
      ];
      
      for (const v of variations) {
        if (v !== normalizedId && map.has(v)) {
          unified = map.get(v);
          break;
        }
      }
    }

    // Parse episode number if available
    const episodeMatch = anime.title.match(/episode\s+([\d\.]+)/i);
    const episodeNum = episodeMatch ? episodeMatch[1] : undefined;

    const source: AnimeSource = {
      id: sourceId,
      slug: anime.slug,
      url: anime.detailUrl,
      latestEpisode: episodeNum,
      rating: anime.rating
    };

    if (!unified) {
      unified = {
        id: normalizedId,
        title: seriesTitle, // Use the cleaner series title
        thumbnail: anime.thumbnail,
        description: anime.description,
        genres: anime.genres || [],
        status: anime.status,
        releaseYear: anime.releaseYear,
        sources: [source],
        episodes: [], 
        scrapedAt: new Date().toISOString(),
        rating: anime.rating
      };
      map.set(normalizedId, unified);
    } else {
      // Update existing entry
      // Merge genres
      if (anime.genres) {
        unified.genres = Array.from(new Set([...unified.genres, ...anime.genres]));
      }
      
      // Update or Add source
      const existingSourceIndex = unified.sources.findIndex(s => s.id === sourceId);
      if (existingSourceIndex !== -1) {
        unified.sources[existingSourceIndex] = source;
      } else {
        unified.sources.push(source);
      }
    }
  };

  // Process Anichin first
  anichinList.forEach(a => processAnime(a, 'anichin'));
  
  // Process Donghub second (merging into Anichin if exists)
  donghubList.forEach(a => processAnime(a, 'donghub'));

  return Array.from(map.values());
}

export function unifyAnimeDetail(
  anichinAnime: ScrapedAnime | null,
  donghubAnime: ScrapedAnime | null
): UnifiedAnime | null {
  if (!anichinAnime && !donghubAnime) return null;

  const primary = anichinAnime || donghubAnime!;
  const secondary = anichinAnime ? donghubAnime : null;

  const sources: AnimeSource[] = [];
  if (anichinAnime) {
    sources.push({
      id: 'anichin',
      slug: anichinAnime.slug,
      url: anichinAnime.detailUrl,
      episodeCount: anichinAnime.episodeCount,
      rating: anichinAnime.rating
    });
  }
  if (donghubAnime) {
    sources.push({
      id: 'donghub',
      slug: donghubAnime.slug,
      url: donghubAnime.detailUrl,
      episodeCount: donghubAnime.episodeCount,
      rating: donghubAnime.rating
    });
  }

  // Merge genres
  let genres = primary.genres || [];
  if (secondary?.genres) {
    genres = Array.from(new Set([...genres, ...secondary.genres]));
  }

  // Merge episodes
  const episodeMap = new Map<number, UnifiedEpisode>();

  const processEpisodes = (episodes: ScrapedEpisode[] | undefined, sourceId: string) => {
    if (!episodes) return;
    episodes.forEach(ep => {
      const num = typeof ep.number === 'string' ? parseFloat(ep.number) : ep.number;
      if (isNaN(num)) return;

      let unifiedEp = episodeMap.get(num);
      const source: EpisodeSource = {
        sourceId,
        url: ep.url,
        iframeSrc: ep.iframeSrc,
        quality: 'HD' // Placeholder
      };

      if (!unifiedEp) {
        unifiedEp = {
          number: num,
          title: ep.title,
          releasedAt: ep.releasedAt,
          sources: [source]
        };
        episodeMap.set(num, unifiedEp);
      } else {
        if (!unifiedEp.sources.find(s => s.sourceId === sourceId)) {
          unifiedEp.sources.push(source);
        }
      }
    });
  };

  processEpisodes(anichinAnime?.episodes, 'anichin');
  processEpisodes(donghubAnime?.episodes, 'donghub');

  const episodes = Array.from(episodeMap.values()).sort((a, b) => b.number - a.number);

  return {
    id: primary.slug, // Use primary slug as ID for now
    title: primary.title, // Prefer primary title
    thumbnail: primary.thumbnail, // Prefer primary thumbnail
    description: primary.description || secondary?.description,
    genres,
    status: primary.status || secondary?.status,
    releaseYear: primary.releaseYear || secondary?.releaseYear,
    sources,
    episodes,
    scrapedAt: new Date().toISOString(),
    rating: primary.rating || secondary?.rating
  };
}
