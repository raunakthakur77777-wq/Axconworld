import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NewsReel from '../components/NewsReel';
import { TrendingUp, Filter, ChevronRight, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useCategories } from '../lib/useSettings';

export default function HomePage() {
  const [showFilters, setShowFilters] = useState(false);
  const { categoryName } = useParams();
  const navigate = useNavigate();
  
  const categoriesList = useCategories();
  const categories = ['All', ...categoriesList];

  const activeCategory = React.useMemo(() => {
    if (!categoryName) return 'All';
    const match = categories.find(c => c.toLowerCase() === categoryName.toLowerCase());
    return match || 'All';
  }, [categoryName, categories]);

  return (
    <div className="relative bg-black h-[calc(100dvh-64px)] overflow-hidden">
      {/* Primary News Reel */}
      <NewsReel category={activeCategory} />

      {/* Floating Side Controls / Overlays */}
      <div className="absolute top-4 right-4 sm:top-8 sm:right-8 z-30 flex flex-col items-end space-y-4">
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            "p-3 rounded-full border transition-all backdrop-blur-md",
            showFilters ? "bg-brand-red border-brand-red text-white" : "bg-black/20 border-white/10 text-white hover:bg-black/40"
          )}
        >
          <Filter className="w-5 h-5" />
        </button>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 50, opacity: 0 }}
              className="bg-black/80 backdrop-blur-xl border border-white/10 p-6 rounded-2xl w-64 shadow-2xl"
            >
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-4 font-mono">Categories</h3>
              <div className="space-y-2">
                {categories.map((cat) => (
                  <button 
                    key={cat}
                    onClick={() => {
                      if (cat === 'All') {
                        navigate('/');
                      } else {
                        navigate(`/category/${cat.toLowerCase()}`);
                      }
                      setShowFilters(false);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-2 rounded-lg text-sm font-medium transition-all flex justify-between items-center group",
                      activeCategory === cat ? "bg-brand-red text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <span>{cat}</span>
                    <ChevronRight className={cn(
                      "w-4 h-4 transition-opacity",
                      activeCategory === cat ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    )} />
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Trending Sidebar Overlay (Desktop Only) */}
      <div className="absolute left-8 top-1/2 -translate-y-1/2 z-30 hidden xl:flex flex-col space-y-8">
        <div className="group cursor-pointer">
          <div className="flex items-center space-x-3 mb-2">
            <TrendingUp className="w-4 h-4 text-brand-red" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Trending Now</span>
          </div>
          <div className="space-y-4 max-w-[200px]">
            {[1, 2, 3].map((i) => (
              <div key={i} className="group-hover:opacity-100 opacity-60 hover:opacity-100 transition-opacity border-l-2 border-white/5 pl-4 py-1 hover:border-brand-red">
                <p className="text-xs font-bold line-clamp-2 leading-snug">
                  {i === 1 && "Quantum computing breakthroughs reveal path to secure comms."}
                  {i === 2 && "Global tech summit announces new ethics framework."}
                  {i === 3 && "Space exploration: New base planned on Artemis mission."}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
