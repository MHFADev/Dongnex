import Link from 'next/link';
import { Search } from 'lucide-react';

export function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-white/10">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
          AnimeNexus
        </Link>
        <div className="flex items-center gap-4">
           {/* Search functionality can be expanded here */}
           <div className="p-2 rounded-full bg-white/5 hover:bg-white/10 cursor-pointer transition-colors">
             <Search className="w-5 h-5 text-gray-300" />
           </div>
        </div>
      </div>
    </nav>
  );
}
