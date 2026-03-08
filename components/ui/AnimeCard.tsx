'use client';

import Image from 'next/image';
import Link from 'next/link';
import { UnifiedAnime, ScrapedAnime } from '@/types';
import { motion } from 'framer-motion';

export function AnimeCard({ anime }: { anime: UnifiedAnime | ScrapedAnime }) {
  const isUnified = 'sources' in anime;
  
  let href = '';
  let sourceLabel = '';
  
  if (isUnified) {
    const params = new URLSearchParams();
    (anime as UnifiedAnime).sources.forEach(s => params.append(s.id, s.slug));
    href = `/anime/${anime.id}?${params.toString()}`;
    sourceLabel = (anime as UnifiedAnime).sources.map(s => s.id === 'anichin' ? 'Ani' : 'Dong').join(' + ');
  } else {
    href = `/anime/${(anime as ScrapedAnime).slug}?source=${(anime as ScrapedAnime).source}`;
    sourceLabel = (anime as ScrapedAnime).source;
  }

  return (
    <Link href={href}>
      <motion.div
        whileHover={{ scale: 1.05 }}
        className="relative group rounded-xl overflow-hidden aspect-[2/3] bg-white/5 backdrop-blur-sm border border-white/10"
      >
        <Image
          src={anime.thumbnail || '/placeholder.svg'}
          alt={anime.title}
          fill
          className="object-cover transition-opacity duration-300 group-hover:opacity-80"
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent p-4 flex flex-col justify-end">
          <h3 className="text-white font-bold line-clamp-2 text-sm md:text-base group-hover:text-primary transition-colors">
            {anime.title}
          </h3>
          <div className="flex justify-between items-center mt-2 text-xs text-gray-300">
            <span className="capitalize bg-primary/20 px-2 py-0.5 rounded text-primary border border-primary/20 truncate max-w-[100px]">
              {sourceLabel}
            </span>
            {anime.rating ? (
               <span className="text-yellow-400">★ {anime.rating}</span>
            ) : (
               <span>{anime.status}</span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
