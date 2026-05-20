import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useCategories } from '../lib/useSettings';
import { Scale, Briefcase, Cpu, Trophy, Film, Sparkles, LayoutGrid, ChevronRight } from 'lucide-react';

const CATEGORY_META: Record<string, { desc: string; icon: any; color: string; image: string }> = {
  All: {
    desc: "A unified, live news stream coverage of all global sectors.",
    icon: Sparkles,
    color: "border-amber-500/20 hover:border-amber-500/50 hover:bg-amber-500/5 group-hover:scale-110 text-amber-400 bg-amber-500/10",
    image: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&q=80&w=800"
  },
  Politics: {
    desc: "Analysis and real-time coverage of global politics, policy updates, and state governance.",
    icon: Scale,
    color: "border-blue-500/20 hover:border-blue-500/50 hover:bg-blue-500/5 group-hover:scale-110 text-blue-400 bg-blue-500/10",
    image: "https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&q=80&w=800"
  },
  Business: {
    desc: "Market indicators, finance trends, tech-venture analyses, and macroeconomics.",
    icon: Briefcase,
    color: "border-emerald-500/20 hover:border-emerald-500/50 hover:bg-emerald-500/5 group-hover:scale-110 text-emerald-400 bg-emerald-500/10",
    image: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=800"
  },
  Tech: {
    desc: "Breakthrough integrations, synthetic systems, software pipelines, and hardware innovations.",
    icon: Cpu,
    color: "border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-500/5 group-hover:scale-110 text-purple-400 bg-purple-500/10",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=800"
  },
  Sports: {
    desc: "Championship results, elite-athlete profiles, tournament brackets, and sports analytics.",
    icon: Trophy,
    color: "border-red-500/20 hover:border-red-500/50 hover:bg-red-500/5 group-hover:scale-110 text-red-400 bg-red-500/10",
    image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&q=80&w=800"
  },
  Entertainment: {
    desc: "Cinematic highlights, streaming records, creative music features, and pop cultural commentary.",
    icon: Film,
    color: "border-pink-500/20 hover:border-pink-500/50 hover:bg-pink-500/5 group-hover:scale-110 text-pink-400 bg-pink-500/10",
    image: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&q=80&w=800"
  }
};

const DEFAULT_META = {
  desc: "High quality investigative journalism, news collections, and perspectives.",
  icon: LayoutGrid,
  color: "border-zinc-500/20 hover:border-zinc-500/50 hover:bg-zinc-500/5 group-hover:scale-110 text-zinc-400 bg-zinc-500/10",
  image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800"
};

export default function CategoriesPage() {
  const categoriesList = useCategories();
  const navigate = useNavigate();
  const categories = ['All', ...categoriesList];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: 'spring' as const, stiffness: 100 } }
  };

  const handleCategorySelect = (category: string) => {
    if (category === 'All') {
      navigate('/');
    } else {
      navigate(`/category/${category.toLowerCase()}`);
    }
  };

  return (
    <div className="bg-black min-h-screen">
      {/* Header Banner */}
      <section className="relative h-[30vh] flex items-center justify-center overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.08)_0%,transparent_70%)]" />
        <div className="relative z-10 text-center space-y-3 px-4">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-display font-bold tracking-tighter"
          >
            Explore Categories
          </motion.h1>
          <p className="text-zinc-500 uppercase tracking-[0.3em] text-xs font-bold font-mono">
            Filter high-impact stories categorized by sector
          </p>
        </div>
      </section>

      {/* Grid of Categories */}
      <div className="max-w-7xl mx-auto px-4 py-16">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {categories.map((cat) => {
            const meta = CATEGORY_META[cat] || DEFAULT_META;
            const IconComponent = meta.icon;

            return (
              <motion.div
                key={cat}
                variants={itemVariants}
                whileHover={{ y: -6 }}
                onClick={() => handleCategorySelect(cat)}
                className="group relative h-72 rounded-3xl overflow-hidden border border-white/5 bg-zinc-900/40 cursor-pointer transition-all duration-300 shadow-xl hover:border-white/15"
              >
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                  <img 
                    src={meta.image} 
                    alt={cat} 
                    className="w-full h-full object-cover opacity-20 grayscale transition-transform duration-500 group-hover:scale-105 group-hover:opacity-30 group-hover:grayscale-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent" />
                </div>

                {/* Card Content */}
                <div className="absolute inset-0 z-10 p-6 flex flex-col justify-between">
                  {/* Icon */}
                  <div className={`p-4 rounded-2xl w-fit border transition-all duration-300 ${meta.color}`}>
                    <IconComponent className="w-6 h-6" />
                  </div>

                  {/* Text Details */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-display font-bold text-white tracking-tight">
                        {cat}
                      </h3>
                      <div className="p-2 bg-white/5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <ChevronRight className="w-4 h-4 text-brand-red" />
                      </div>
                    </div>
                    <p className="text-zinc-400 text-sm leading-relaxed line-clamp-2">
                      {meta.desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
