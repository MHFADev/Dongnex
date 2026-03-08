'use client';

import useSWR from 'swr';
import { UnifiedAnime } from '@/types';
import { EpisodeList } from '@/components/ui/EpisodeList';
import { Loader } from '@/components/ui/Loader';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';

export default function AnimeDetail({ params }: { params: { slug: string } }) {
  const searchParams = useSearchParams();
  const anichinSlug = searchParams?.get('anichin');
  const donghubSlug = searchParams?.get('donghub');
  
  const query = new URLSearchParams();
  if (anichinSlug) query.append('anichin', anichinSlug);
  if (donghubSlug) query.append('donghub', donghubSlug);
  
  const { data: anime, error, isLoading } = useSWR<UnifiedAnime>(
    anichinSlug || donghubSlug ? `/api/anime/detail?${query.toString()}` : null
  );

  if (isLoading) return <Loader />;
  if (error || !anime) return <div className="text-center py-20 text-red-400">Failed to load anime details</div>;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="relative h-[40vh] md:h-[50vh] rounded-2xl overflow-hidden">
         {/* Banner/Backdrop */}
        <div className="absolute inset-0">
          <Image
            src={anime.thumbnail || '/placeholder.svg'}
            alt={anime.title}
            fill
            className="object-cover opacity-30 blur-sm"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        </div>

        <div className="relative h-full container mx-auto flex flex-col md:flex-row items-end pb-8 gap-8 px-4">
          <div className="relative w-48 aspect-[2/3] flex-shrink-0 rounded-lg overflow-hidden border-2 border-white/20 shadow-2xl hidden md:block">
            <Image
              src={anime.thumbnail || '/placeholder.svg'}
              alt={anime.title}
              fill
              className="object-cover"
            />
          </div>
          
          <div className="flex-1 space-y-4 mb-4">
            <div className="flex gap-2 mb-2">
               {anime.sources.map(s => (
                 <span key={s.id} className="bg-primary/20 border border-primary/50 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider text-primary">
                   {s.id}
                 </span>
               ))}
               {anime.status && <span className="bg-white/10 px-2 py-1 rounded text-xs uppercase tracking-wider">{anime.status}</span>}
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">
              {anime.title}
            </h1>
            <div className="flex flex-wrap gap-2 text-sm text-gray-300">
               {anime.genres?.map(g => (
                 <span key={g} className="px-2 py-0.5 border border-white/10 rounded-full">{g}</span>
               ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          <section>
            <h2 className="text-xl font-bold mb-4 border-l-4 border-primary pl-4">Synopsis</h2>
            <p className="text-gray-300 leading-relaxed bg-white/5 p-6 rounded-xl border border-white/5">
              {anime.description || 'No description available.'}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-4 border-l-4 border-accent pl-4">Episodes ({anime.episodes?.length || 0})</h2>
            {anime.episodes && anime.episodes.length > 0 ? (
              <EpisodeList episodes={anime.episodes} animeId={anime.id} sources={anime.sources} />
            ) : (
              <div className="text-gray-500 italic">No episodes found.</div>
            )}
          </section>
        </div>

        <div className="space-y-6">
           <div className="bg-white/5 p-6 rounded-xl border border-white/5 space-y-4">
             <h3 className="font-bold text-lg mb-4">Details</h3>
             <div className="flex justify-between border-b border-white/5 pb-2">
               <span className="text-gray-400">Release Year</span>
               <span>{anime.releaseYear || 'N/A'}</span>
             </div>
             <div className="flex justify-between border-b border-white/5 pb-2">
               <span className="text-gray-400">Rating</span>
               <span className="text-yellow-400">{anime.rating ? `★ ${anime.rating}` : 'N/A'}</span>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}
