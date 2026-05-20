import React, { useState, useEffect } from 'react';
import { AlertTriangle, ExternalLink, X, RefreshCw } from 'lucide-react';

export default function QuotaWarningBanner() {
  const [hasQuotaExceeded, setHasQuotaExceeded] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Check if quota exceeded from localStorage
    const checkQuota = () => {
      if (typeof window !== 'undefined') {
        const exceeded = localStorage.getItem('firestore_quota_exceeded') === 'true';
        setHasQuotaExceeded(exceeded);
      }
    };

    checkQuota();

    // Check sessionStorage if dismissed for the current session
    if (typeof window !== 'undefined') {
      const dismissed = sessionStorage.getItem('quota_banner_dismissed') === 'true';
      setIsDismissed(dismissed);
    }

    // Listen to custom event for active quota detections during this session
    const handleQuotaEvent = () => {
      setHasQuotaExceeded(true);
    };

    window.addEventListener('firestore-quota-exceeded', handleQuotaEvent);
    return () => {
      window.removeEventListener('firestore-quota-exceeded', handleQuotaEvent);
    };
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('quota_banner_dismissed', 'true');
    }
  };

  const handleResetQuotaTest = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('firestore_quota_exceeded');
      localStorage.removeItem('firestore_quota_exceeded_time');
      setHasQuotaExceeded(false);
      window.location.reload();
    }
  };

  if (!hasQuotaExceeded || isDismissed) return null;

  return (
    <div className="bg-gradient-to-r from-red-900/90 via-amber-900/90 to-red-900/90 text-white border-b border-red-500/30 px-4 py-3 text-sm flex flex-col md:flex-row items-center justify-between gap-4 sticky top-0 z-[100] backdrop-blur-md">
      <div className="flex items-center space-x-3 text-left">
        <div className="w-8 h-8 rounded-full bg-red-500/20 border border-red-500/50 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4 text-amber-400 animate-pulse" />
        </div>
        <div>
          <p className="font-semibold tracking-tight text-white flex items-center gap-1.5">
            Firestore Daily Free-Tier Quota Exceeded
            <span className="text-[10px] bg-red-550 border border-white/20 text-white font-mono px-1.5 py-0.5 rounded uppercase font-bold tracking-widest">
              Demo Safeguard Active
            </span>
          </p>
          <p className="text-zinc-300 text-xs">
            Your Firebase database has exceeded its Spark free daily read units limit. The application has successfully entered 
            <strong className="text-white"> Offline Cache & Fallback Mode</strong> (all layouts, categories, and preloaded mock articles will continue working seamlessly).
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-3 shrink-0">
        <a 
          href="https://console.firebase.google.com/project/gen-lang-client-0118744272/firestore/databases/ai-studio-2ad78e52-0149-4644-9a0c-10add834899a/data?openUpgradeDialog=true"
          target="_blank"
          rel="noreferrer"
          className="flex items-center space-x-1 px-4 py-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs rounded-full transition-all border border-red-500"
        >
          <span>Upgrade/Manage Database</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <button 
          onClick={handleResetQuotaTest}
          title="Retry Loading Firestore Database Connection"
          className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-zinc-300 hover:text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>

        <button 
          onClick={handleDismiss}
          className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-zinc-300 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
