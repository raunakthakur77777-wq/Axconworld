import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Article } from '../types';
import NewsCard from './NewsCard';
import { MOCK_ARTICLES } from '../lib/mockData';
import { Loader2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { mergeArticles } from '../lib/localArticles';
import { cn } from '../lib/utils';

const PAGE_SIZE = 6;

export default function NewsReel({ category = 'All' }: { category?: string }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [pulling, setPulling] = useState(false);
  
  const [limitCount, setLimitCount] = useState(PAGE_SIZE);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  
  const startY = useRef(0);
  const isPullingRef = useRef(false);
  const pullDistanceRef = useRef(0);

  useEffect(() => {
    pullDistanceRef.current = pullDistance;
  }, [pullDistance]);

  const fetchArticles = (currentLimit: number) => {
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
    }
    
    if (currentLimit === PAGE_SIZE) {
      setLoading(true);
      setActiveIndex(0);
      if (containerRef.current) containerRef.current.scrollTop = 0;
    } else {
      setLoadingMore(true);
    }

    let q = query(
      collection(db, 'articles'),
      where('status', '==', 'published'),
      orderBy('createdAt', 'desc'),
      limit(currentLimit)
    );

    if (category !== 'All') {
      q = query(
        collection(db, 'articles'),
        where('status', '==', 'published'),
        where('category', '==', category),
        orderBy('createdAt', 'desc'),
        limit(currentLimit)
      );
    }

    unsubscribeRef.current = onSnapshot(q, (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Article[];
      
      if (docs.length < currentLimit) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }
      
      const merged = mergeArticles(docs, category, true);
      
      // Support deep linking to a particular article
      const params = new URLSearchParams(window.location.search);
      const targetArticleId = params.get('article');
      if (targetArticleId) {
        const foundIdx = merged.findIndex(a => a.id === targetArticleId);
        if (foundIdx > 0) {
          const target = merged[foundIdx];
          const remaining = merged.filter((_, idx) => idx !== foundIdx);
          setArticles([target, ...remaining]);
        } else {
          setArticles(merged);
        }
      } else {
        setArticles(merged);
      }
      setLoading(false);
      setLoadingMore(false);
      setIsRefreshing(false);
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'articles');
      } catch (e) {
        console.warn('Silent fallback to mock data after error:', e);
      }
      
      const mergedFallback = mergeArticles(MOCK_ARTICLES, category, true);
      
      if (mergedFallback.length <= currentLimit) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }
      
      const slicedFallback = mergedFallback.slice(0, currentLimit);
      
      const params = new URLSearchParams(window.location.search);
      const targetArticleId = params.get('article');
      if (targetArticleId) {
        const foundIdx = slicedFallback.findIndex(a => a.id === targetArticleId);
        if (foundIdx > 0) {
          const target = slicedFallback[foundIdx];
          const remaining = slicedFallback.filter((_, idx) => idx !== foundIdx);
          setArticles([target, ...remaining]);
        } else {
          setArticles(slicedFallback);
        }
      } else {
        setArticles(slicedFallback);
      }
      setLoading(false);
      setLoadingMore(false);
      setIsRefreshing(false);
    });
  };

  useEffect(() => {
    setLimitCount(PAGE_SIZE);
    setHasMore(true);
    setLoadingMore(false);
  }, [category]);

  useEffect(() => {
    fetchArticles(limitCount);
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [category, limitCount]);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    fetchArticles(limitCount);
  };

  const handleManualRefreshRef = useRef(handleManualRefresh);
  useEffect(() => {
    handleManualRefreshRef.current = handleManualRefresh;
  }, [handleManualRefresh]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (container.scrollTop <= 1 && !loading) {
        startY.current = e.clientY;
        isPullingRef.current = true;
        setPulling(true);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isPullingRef.current) return;
      const diffY = e.clientY - startY.current;
      if (diffY > 0) {
        const distance = Math.min(120, diffY * 0.4);
        setPullDistance(distance);
        if (e.cancelable) {
          e.preventDefault();
        }
      } else {
        setPullDistance(0);
      }
    };

    const handlePointerUp = () => {
      if (isPullingRef.current) {
        isPullingRef.current = false;
        setPulling(false);
        if (pullDistanceRef.current >= 50) {
          handleManualRefreshRef.current();
        }
        setPullDistance(0);
      }
    };

    container.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [category, loading]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const scrollPos = containerRef.current.scrollTop;
    const height = containerRef.current.clientHeight;
    // index matches the total count including the refresh card
    const index = Math.round(scrollPos / height);
    if (index !== activeIndex) {
      setActiveIndex(index);
    }

    // Trigger load more when user scrolls to the 2nd to last item
    if (hasMore && !loadingMore && !loading && index >= articles.length - 2) {
      setLimitCount(prev => prev + PAGE_SIZE);
    }
  };

  if (loading && !isRefreshing) {
    return (
      <div className="h-[calc(100dvh-64px)] flex items-center justify-center bg-black">
        <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
      </div>
    );
  }

  const visualOffset = isRefreshing ? Math.max(50, pullDistance) : pullDistance;

  return (
    <div className="relative h-[calc(100dvh-64px)] w-full overflow-hidden bg-black select-none">
      {/* Pull to Refresh Indicator */}
      <div 
        className="absolute top-0 left-0 right-0 flex justify-center items-center pointer-events-none z-50"
        style={{
          height: '60px',
          transform: `translateY(${Math.min(60, visualOffset) - 60}px)`,
          opacity: visualOffset > 0 ? Math.min(1, visualOffset / 60) : 0,
          transition: pulling ? 'none' : 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.3s'
        }}
      >
        <div className="bg-zinc-900/95 backdrop-blur-md border border-white/10 px-4 py-2 rounded-full flex items-center space-x-2 shadow-2xl">
          <RefreshCw 
            className={cn(
              "w-4 h-4 text-brand-red",
              isRefreshing ? "animate-spin" : ""
            )}
            style={{
              transform: isRefreshing ? undefined : `rotate(${visualOffset * 3.6}deg)`
            }}
          />
          <span className="text-xs font-bold text-zinc-300">
            {visualOffset >= 50 
              ? (isRefreshing ? 'Refreshing...' : 'Release to Refresh') 
              : 'Pull to Refresh'}
          </span>
        </div>
      </div>

      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="reels-container"
        style={{
          transform: `translateY(${visualOffset}px)`,
          transition: pulling ? 'none' : 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)'
        }}
      >
        {articles.map((article, index) => (
          <NewsCard 
            key={article.id} 
            article={article} 
            isActive={index === activeIndex} 
          />
        ))}

        {hasMore ? (
          <div className="relative w-full h-[calc(100dvh-64px)] reel-item bg-zinc-950 flex flex-col items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.05)_0%,transparent_70%)]" />
            <div className="relative z-10 text-center space-y-4">
              <Loader2 className="w-8 h-8 text-brand-red animate-spin mx-auto" />
              <span className="text-zinc-500 font-mono text-xs uppercase tracking-widest block">Loading latest stories...</span>
            </div>
          </div>
        ) : (
          /* End of Feed Card */
          <div className="relative w-full h-[calc(100dvh-64px)] reel-item bg-zinc-950 flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.05)_0%,transparent_70%)]" />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              className="relative z-10 text-center space-y-8 px-6"
            >
              <div className="flex justify-center">
                <div className="w-20 h-20 rounded-full bg-brand-red/10 border border-brand-red/20 flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-brand-red" />
                </div>
              </div>
              
              <div className="space-y-2">
                <h2 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tighter">You're All Caught Up</h2>
                <p className="text-zinc-500 text-sm md:text-base max-w-xs mx-auto">
                  You've seen all the latest stories from this category. Check back later for more updates.
                </p>
              </div>

              <button 
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className="group relative inline-flex items-center space-x-3 bg-white text-black px-8 py-4 rounded-full font-bold hover:bg-brand-red hover:text-white transition-all transform active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
                <span>{isRefreshing ? 'Refreshing...' : 'Refresh Feed'}</span>
              </button>
            </motion.div>

            {/* Decorative elements */}
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 opacity-30">
              <div className="w-px h-12 bg-gradient-to-b from-transparent to-zinc-500" />
              <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-500">End of Line</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
