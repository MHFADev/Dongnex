'use client';

import useSWR from 'swr';
import { UnifiedAnime, PaginatedResponse } from '@/types';
import { AnimeCard } from '@/components/ui/AnimeCard';
import { CardSkeleton } from '@/components/ui/Loader';
import { useState, useEffect } from 'react';
import { Search, Filter, X } from 'lucide-react';
import { GENRES } from '@/lib/constants';
import { useDebounce } from '@/lib/hooks/useDebounce';

export default function Home() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  const debouncedSearch = useDebounce(search, 500);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedGenre]);

  const queryParams = new URLSearchParams();
  queryParams.append('source', 'all');
  queryParams.append('page', page.toString());
  if (debouncedSearch) queryParams.append('search', debouncedSearch);
  if (selectedGenre) queryParams.append('genre', selectedGenre);

  const { data, error, isLoading } = useSWR<PaginatedResponse<UnifiedAnime>>(
    `/api/anime/list?${queryParams.toString()}`
  );

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            {debouncedSearch ? `Search: ${debouncedSearch}` : selectedGenre ? `Genre: ${selectedGenre}` : 'Latest Updates'}
          </h1>
          
          <div className="flex w-full md:w-auto gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search donghua..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-white/5 border border-white/10 focus:border-primary focus:outline-none transition-colors"
              />
              {search && (
                <button 
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 rounded-lg border border-white/10 transition-colors ${showFilters || selectedGenre ? 'bg-primary text-white border-primary' : 'bg-white/5 hover:bg-white/10 text-gray-400'}`}
            >
              <Filter className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        {(showFilters || selectedGenre) && (
          <div className="bg-white/5 p-4 rounded-xl border border-white/10 animate-fade-in">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Genres</h3>
              {selectedGenre && (
                <button 
                  onClick={() => setSelectedGenre('')}
                  className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> Clear Filter
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {GENRES.map(genre => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(selectedGenre === genre ? '' : genre)}
                  className={`px-3 py-1 rounded-full text-xs transition-all ${
                    selectedGenre === genre
                      ? 'bg-primary text-white shadow-lg scale-105'
                      : 'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Content Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {[...Array(10)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="text-center text-red-400 py-20 bg-white/5 rounded-xl border border-red-500/20">
          <p>Failed to load anime.</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      ) : data?.data?.length === 0 ? (
        <div className="text-center text-gray-400 py-20 bg-white/5 rounded-xl border border-white/10">
          No results found. Try different keywords or filters.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {data?.data?.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </div>
          
          {/* Pagination */}
          <div className="flex justify-center mt-10 gap-4">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-6 py-2 rounded bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <span className="flex items-center px-4 font-mono text-gray-400 bg-white/5 rounded">Page {page}</span>
            <button
              disabled={!data?.pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="px-6 py-2 rounded bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
