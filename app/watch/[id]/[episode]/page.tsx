'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { UnifiedAnime, UnifiedEpisode, EpisodeSource } from '@/types';
import { Loader } from '@/components/ui/Loader';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Heart, History } from 'lucide-react';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';

export default function WatchPage({ params }: { params: { id: string, episode: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const anichinSlug = searchParams?.get('anichinSlug');
  const donghubSlug = searchParams?.get('donghubSlug');
  
  const episodeNum = parseFloat(params.episode);

  // Fetch Anime Details to get all episodes and sources
  const query = new URLSearchParams();
  if (anichinSlug) query.append('anichin', anichinSlug);
  if (donghubSlug) query.append('donghub', donghubSlug);

  const { data: anime, error: animeError } = useSWR<UnifiedAnime>(
    anichinSlug || donghubSlug ? `/api/anime/detail?${query.toString()}` : null
  );

  const [currentSourceId, setCurrentSourceId] = useState<string>('');
  const [watchlist, setWatchlist] = useLocalStorage<string[]>('watchlist', []);
  const [history, setHistory] = useLocalStorage<Record<string, number>>('history', {});

  // Find current episode
  const currentEpisode = anime?.episodes.find(e => e.number === episodeNum);
  
  // Set default source
  useEffect(() => {
    if (currentEpisode && !currentSourceId) {
      if (currentEpisode.sources.length > 0) {
        setCurrentSourceId(currentEpisode.sources[0].sourceId);
      }
    }
  }, [currentEpisode, currentSourceId]);

  // Update History
  useEffect(() => {
    if (anime) {
      setHistory((prev) => ({
        ...prev,
        [anime.id]: episodeNum
      }));
    }
  }, [anime, episodeNum, setHistory]);

  const currentSource = currentEpisode?.sources.find(s => s.sourceId === currentSourceId);

  // Fetch Video Data (Iframe)
  const { data: videoData, isLoading: videoLoading } = useSWR(
    currentSource ? `/api/anime/episode?url=${encodeURIComponent(currentSource.url)}&source=${currentSourceId}` : null
  );

  if (!anime) return <Loader />;
  if (animeError) return <div className="text-center py-20 text-red-400">Failed to load anime</div>;
  if (!currentEpisode) return <div className="text-center py-20">Episode not found</div>;

  const toggleWatchlist = () => {
    if (watchlist.includes(anime.id)) {
      setWatchlist(watchlist.filter(id => id !== anime.id));
    } else {
      setWatchlist([...watchlist, anime.id]);
    }
  };

  const nextEpisode = anime.episodes.slice().reverse().find(e => e.number > episodeNum);
  const prevEpisode = anime.episodes.find(e => e.number < episodeNum);

  const getEpisodeLink = (ep: UnifiedEpisode) => {
    const q = new URLSearchParams();
    if (anichinSlug) q.append('anichinSlug', anichinSlug);
    if (donghubSlug) q.append('donghubSlug', donghubSlug);
    return `/watch/${anime.id}/${ep.number}?${q.toString()}`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/5 p-4 rounded-xl">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white mb-1">
            {anime.title}
          </h1>
          <div className="text-primary font-mono">Episode {episodeNum}</div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={toggleWatchlist}
            className={`p-2 rounded-full transition-colors ${watchlist.includes(anime.id) ? 'bg-primary text-white' : 'bg-white/10 hover:bg-white/20 text-gray-400'}`}
          >
            <Heart className={`w-5 h-5 ${watchlist.includes(anime.id) ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Player Container */}
      <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-white/10 shadow-2xl">
        {videoLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader />
          </div>
        ) : videoData?.iframeSrc ? (
          <iframe 
            src={videoData.iframeSrc} 
            className="w-full h-full" 
            allowFullScreen 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-red-400">
            Video source unavailable
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex gap-2">
          {prevEpisode ? (
            <Link 
              href={getEpisodeLink(prevEpisode)}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-primary/20 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Prev
            </Link>
          ) : (
            <button disabled className="flex items-center gap-2 px-4 py-2 bg-white/5 opacity-50 cursor-not-allowed rounded-lg">
              <ArrowLeft className="w-4 h-4" /> Prev
            </button>
          )}
          
          {nextEpisode ? (
            <Link 
              href={getEpisodeLink(nextEpisode)}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-primary/20 rounded-lg transition-colors"
            >
              Next <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <button disabled className="flex items-center gap-2 px-4 py-2 bg-white/5 opacity-50 cursor-not-allowed rounded-lg">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Source Selector */}
        <div className="flex items-center gap-2 bg-white/5 p-1 rounded-lg">
          <span className="text-xs text-gray-400 px-2">Source:</span>
          {currentEpisode.sources.map(s => (
            <button
              key={s.sourceId}
              onClick={() => setCurrentSourceId(s.sourceId)}
              className={`px-3 py-1 rounded-md text-sm transition-all ${
                currentSourceId === s.sourceId 
                  ? 'bg-primary text-white shadow-lg' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {s.sourceId === 'anichin' ? 'Anichin' : 'Donghub'}
            </button>
          ))}
        </div>
      </div>

      {/* Episode Grid */}
      <div className="mt-8">
        <h3 className="text-lg font-bold mb-4">All Episodes</h3>
        <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-10 gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
          {anime.episodes.map(ep => (
            <Link
              key={ep.number}
              href={getEpisodeLink(ep)}
              className={`p-2 rounded text-center text-sm font-mono transition-colors ${
                ep.number === episodeNum 
                  ? 'bg-primary text-white' 
                  : 'bg-white/5 hover:bg-white/10 text-gray-300'
              }`}
            >
              {ep.number}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
