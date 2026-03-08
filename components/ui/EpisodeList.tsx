import Link from 'next/link';
import { UnifiedEpisode, AnimeSource } from '@/types';

export function EpisodeList({ 
  episodes, 
  animeId,
  sources 
}: { 
  episodes: UnifiedEpisode[], 
  animeId: string,
  sources: AnimeSource[]
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
      {episodes.map((ep) => {
        const query = new URLSearchParams();
        ep.sources.forEach(s => {
          query.append(`${s.sourceId}Url`, s.url);
        });
        
        // Also pass the main anime source slugs for navigation back or switching
        sources.forEach(s => {
           query.append(`${s.id}Slug`, s.slug);
        });

        return (
          <Link
            key={ep.number}
            href={`/watch/${animeId}/${ep.number}?${query.toString()}`}
            className="block p-3 rounded-lg bg-white/5 hover:bg-primary/20 border border-white/10 hover:border-primary/50 transition-all text-center group"
          >
            <div className="text-sm font-medium text-gray-300 group-hover:text-white truncate">
              {ep.title || `Episode ${ep.number}`}
            </div>
            <div className="text-xs text-primary/70 mt-1 font-mono">
              Ep {ep.number}
            </div>
            {ep.releasedAt && <div className="text-xs text-gray-500 mt-1">{ep.releasedAt}</div>}
            <div className="flex justify-center gap-1 mt-2">
               {ep.sources.map(s => (
                 <div key={s.sourceId} className={`w-2 h-2 rounded-full ${s.sourceId === 'anichin' ? 'bg-blue-500' : 'bg-green-500'}`} title={s.sourceId} />
               ))}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
