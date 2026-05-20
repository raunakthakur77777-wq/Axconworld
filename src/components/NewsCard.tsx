import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Share2, Bookmark, ArrowDown, ExternalLink, X, Clock, User, Heart, MessageCircle, Send, Check } from 'lucide-react';
import { Article, Comment, NewsNotification } from '../types';
import { cn, formatArticleDateTime, formatArticleTimeOnly } from '../lib/utils';
import Markdown from 'react-markdown';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, updateDoc, increment, collection, addDoc, serverTimestamp, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAuth } from './AuthProvider';
import { 
  getLocalLikedStatus, 
  registerLocalLike, 
  registerLocalComment, 
  mergeComments, 
  registerLocalNotification 
} from '../lib/localArticles';

interface NewsCardProps {
  article: Article;
  isActive: boolean;
}

export default function NewsCard({ article, isActive }: NewsCardProps) {
  const { profile } = useAuth();
  const [showFullStory, setShowFullStory] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isLiked, setIsLiked] = useState(() => getLocalLikedStatus(article.id || ''));
  const [likesCount, setLikesCount] = useState(article.likesCount || 0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (article.id) {
      setIsLiked(getLocalLikedStatus(article.id));
      setLikesCount(article.likesCount || 0);
    }
  }, [article.id, article.likesCount]);

  const getShareUrl = () => {
    try {
      const base = window.location.origin + window.location.pathname;
      return `${base}?article=${article.id}`;
    } catch (e) {
      return `${window.location.href}?article=${article.id}`;
    }
  };

  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(t);
    }
  }, [copied]);

  useEffect(() => {
    if (showFullStory && article.id) {
      const q = query(
        collection(db, 'comments'),
        where('articleId', '==', article.id),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const firestoreComments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Comment[];
        setComments(mergeComments(article.id!, firestoreComments));
      }, (error) => {
        console.warn('Comments snapshot subscription error:', error);
        try {
          handleFirestoreError(error, OperationType.GET, 'comments');
        } catch (e) {}
        setComments(mergeComments(article.id!, []));
      });
      return unsubscribe;
    }
  }, [showFullStory, article.id]);

  const handleLike = async () => {
    if (!article.id) return;
    
    if (isLiked) {
      // Toggle off / Unlike
      setIsLiked(false);
      setLikesCount(prev => Math.max(0, prev - 1));
      
      try {
        const likedStr = localStorage.getItem('local_user_likes') || '[]';
        const likedList: string[] = JSON.parse(likedStr);
        const index = likedList.indexOf(article.id);
        if (index !== -1) {
          likedList.splice(index, 1);
          localStorage.setItem('local_user_likes', JSON.stringify(likedList));
        }

        const extraLikesStr = localStorage.getItem('local_extra_likes_counts') || '{}';
        const extraLikesMap = JSON.parse(extraLikesStr);
        if (extraLikesMap[article.id]) {
          extraLikesMap[article.id] = Math.max(0, extraLikesMap[article.id] - 1);
          localStorage.setItem('local_extra_likes_counts', JSON.stringify(extraLikesMap));
        }

        const articleRef = doc(db, 'articles', article.id);
        await updateDoc(articleRef, {
          likesCount: increment(-1)
        });
      } catch (error) {
        console.warn('Error unliking article on Firestore. Saved locally successfully!', error);
      }
      return;
    }

    // Toggle on / Like
    registerLocalLike(article.id);
    setIsLiked(true);
    setLikesCount(prev => prev + 1);

    const newNotification: NewsNotification = {
      type: 'like',
      articleId: article.id,
      articleHeadline: article.headline,
      userId: profile?.uid || 'anonymous',
      userName: profile?.displayName || 'Anonymous User',
      createdAt: new Date().toISOString(),
      read: false
    };

    // Store notification locally so admin dashboard gets it instantly
    registerLocalNotification(newNotification);

    try {
      const articleRef = doc(db, 'articles', article.id);
      await updateDoc(articleRef, {
        likesCount: increment(1)
      });

      // Create notification
      await addDoc(collection(db, 'notifications'), {
        ...newNotification,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.warn('Error liking article on Firestore (quota likely reached). Like saved locally successfully!', error);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!article.id || !newComment.trim()) return;

    const uniqueCommentId = 'comment_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const commentData: Comment = {
      id: uniqueCommentId,
      articleId: article.id,
      userId: profile?.uid || 'anonymous',
      userName: profile?.displayName || 'Anonymous User',
      userPhoto: profile?.photoURL,
      content: newComment,
      createdAt: new Date().toISOString()
    };

    const newNotification: NewsNotification = {
      type: 'comment',
      articleId: article.id,
      articleHeadline: article.headline,
      userId: profile?.uid || 'anonymous',
      userName: profile?.displayName || 'Anonymous User',
      content: newComment,
      createdAt: new Date().toISOString(),
      read: false
    };

    // Save locally first for instant display
    registerLocalComment(commentData);
    registerLocalNotification(newNotification);
    setNewComment('');

    // Trigger local updates
    setComments(prev => [commentData, ...prev]);

    try {
      await addDoc(collection(db, 'comments'), {
        ...commentData,
        createdAt: serverTimestamp()
      });
      
      const articleRef = doc(db, 'articles', article.id);
      await updateDoc(articleRef, {
        commentsCount: increment(1)
      });

      // Create notification
      await addDoc(collection(db, 'notifications'), {
        ...newNotification,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.warn('Error commenting on Firestore (quota likely reached). Comment saved locally successfully!', error);
    }
  };

  const handleShare = async () => {
    const shareUrl = getShareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.headline,
          text: article.summary,
          url: shareUrl,
        });
      } catch (err: any) {
        // AbortError is thrown when user cancels the share sheet, which is expected and should not show an error
        if (err.name !== 'AbortError' && !err.toString().includes('cancel') && !err.toString().includes('AbortError')) {
          console.warn('Navigator share error, falling back to clipboard:', err);
          try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
          } catch (clipErr) {
            console.error('Clipboard copy backup error:', clipErr);
          }
        } else {
          console.log('Share canceled by user.');
        }
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
      } catch (err) {
        console.error('Clipboard copy error:', err);
      }
    }
  };

  const handleBookmark = () => {
    setIsBookmarked(!isBookmarked);
    // In a real app, this would update Firestore
  };

  return (
    <div className="relative w-full h-[calc(100dvh-64px)] reel-item bg-black overflow-hidden flex items-center justify-center">
      {/* Background Image / Video Placeholder */}
      <motion.div 
        initial={{ scale: 1.1, opacity: 0 }}
        animate={{ scale: isActive ? 1 : 1.1, opacity: isActive ? 0.6 : 0 }}
        transition={{ duration: 1.2 }}
        className="absolute inset-0 z-0"
      >
        <img 
          src={article.imageUrl} 
          className="w-full h-full object-cover grayscale-[20%]"
          alt={article.headline}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
      </motion.div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl px-4 sm:px-8 md:px-12 lg:px-20 flex flex-col h-full pt-16 sm:pt-20 pb-12 sm:pb-28 md:pb-36 lg:pb-40 overflow-y-auto no-scrollbar">
        <div className="flex-1 min-h-[2rem] sm:min-h-[4rem]" />
        <motion.div
           initial={{ y: 50, opacity: 0 }}
           animate={{ y: isActive ? 0 : 50, opacity: isActive ? 1 : 0 }}
           transition={{ duration: 0.6, delay: 0.2 }}
           className="space-y-4 sm:space-y-6 md:space-y-8 flex-shrink-0"
         >
           {/* Category & Time */}
           <div className="flex flex-wrap items-center gap-3">
             <div className="flex items-center space-x-2 bg-brand-red px-3 py-1 rounded-sm shadow-[0_0_15px_rgba(255,0,0,0.3)]">
               <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
               <span className="text-white text-[10px] font-bold uppercase tracking-[0.2em]">
                 {article.category}
               </span>
             </div>
             {(article.publishedAt || article.createdAt) && (
               <div className="flex items-center space-x-2 bg-zinc-900/50 backdrop-blur-md px-2 py-1 rounded border border-white/5">
                 <div className="w-1 h-1 bg-green-500 rounded-full animate-ping" />
                 <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                   Live Update • {formatArticleTimeOnly(article.publishedAt || article.createdAt)}
                 </span>
               </div>
             )}
           </div>
  
           {/* Headline */}
           <h2 className="text-2xl sm:text-4xl md:text-5xl lg:text-7xl font-display font-bold leading-[1.1] sm:leading-[1] md:leading-[0.95] tracking-tighter max-w-4xl break-words">
             {article.headline}
           </h2>
  
           {/* Summary */}
           <p className="text-zinc-300 text-sm sm:text-base md:text-xl max-w-3xl line-clamp-3 sm:line-clamp-4 lg:line-clamp-none font-medium leading-relaxed">
             {article.summary}
           </p>
           {/* Meta */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-6 pt-1 sm:pt-2">
            <div className="flex items-center space-x-2">
              <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-zinc-800 border border-white/10 overflow-hidden">
                <User className="w-full h-full p-1 sm:p-1.5 text-zinc-500" />
              </div>
              <span className="text-[10px] sm:text-xs font-bold text-white uppercase tracking-wider">{article.authorName}</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              {article.source && (
                <span className="text-[8px] sm:text-[10px] font-bold text-brand-red uppercase tracking-widest border border-brand-red/30 px-2 py-0.5 rounded">
                  {article.source}
                </span>
              )}
              <div className="flex items-center space-x-1 sm:space-x-1.5 text-zinc-500">
                <Clock className="w-3 h-3" />
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">{article.readTime}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-4 sm:pt-6 w-full">
            <button 
              onClick={() => setShowFullStory(true)}
              className="w-full sm:w-auto bg-white text-black px-6 sm:px-8 py-3.5 sm:py-3 rounded-full font-bold flex items-center justify-center space-x-2 hover:bg-brand-red hover:text-white transition-all transform active:scale-95 text-sm sm:text-base"
            >
              <span>Read Full Story</span>
              <ExternalLink className="w-4 h-4" />
            </button>
            <div className="flex items-center justify-center gap-2 sm:gap-4">
              <button 
                onClick={handleLike}
                className={cn(
                  "flex-1 sm:flex-none flex items-center justify-center space-x-2 sm:space-x-1 px-5 sm:px-4 py-3.5 sm:py-3 border border-white/20 rounded-full hover:bg-white/10 hover:border-white transition-all active:scale-90",
                  isLiked && "text-brand-red border-brand-red"
                )}
              >
                <Heart className="w-5 h-5" fill={isLiked ? "currentColor" : "none"} />
                <span className="text-xs font-bold">{likesCount}</span>
              </button>
              <button 
                onClick={() => { setShowFullStory(true); setShowComments(true); }}
                className="flex-1 sm:flex-none flex items-center justify-center space-x-2 sm:space-x-1 px-5 sm:px-4 py-3.5 sm:py-3 border border-white/20 rounded-full hover:bg-white/10 hover:border-white transition-all active:scale-90"
              >
                <MessageCircle className="w-5 h-5" />
                <span className="text-xs font-bold">{article.commentsCount || 0}</span>
              </button>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={handleShare}
                  className="p-3.5 sm:p-3 border border-white/20 rounded-full hover:bg-white/10 hover:border-white transition-all active:scale-90"
                >
                  <Share2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={handleBookmark}
                  className={cn(
                    "p-3.5 sm:p-3 border border-white/20 rounded-full hover:bg-white/10 hover:border-white transition-all active:scale-90",
                    isBookmarked && "bg-brand-red border-brand-red text-white"
                  )}
                >
                  <Bookmark className="w-5 h-5" fill={isBookmarked ? "currentColor" : "none"} />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Full Story Overlay */}
      <AnimatePresence>
        {showFullStory && (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 z-[100] bg-zinc-950 flex flex-col"
          >
            {/* Overlay Header */}
            <div className="p-6 border-b border-white/5 flex justify-between items-center sticky top-0 bg-zinc-950/80 backdrop-blur-md z-10">
              <div className="flex items-center space-x-4">
                <div className="bg-brand-red text-white text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-widest">
                  {article.category}
                </div>
                <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">{article.readTime}</span>
              </div>
              <button 
                onClick={() => setShowFullStory(false)}
                className="p-2 hover:bg-white/5 rounded-full transition-colors"
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-12 py-6 md:py-12">
              <div className="max-w-3xl mx-auto space-y-6 md:space-y-12">
                <header className="space-y-4 md:space-y-8">
                  <motion.h1 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold leading-[1.1] sm:leading-[1] md:leading-[0.95] tracking-tighter"
                  >
                    {article.headline}
                  </motion.h1>

                  
                  <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:space-x-4 border-y border-white/5 py-6 md:py-8">
                    <div className="flex items-center space-x-4">
                      <div className="relative">
                        <div className="w-12 h-12 sm:w-14 h-14 rounded-full bg-zinc-800 border border-white/10 overflow-hidden shadow-2xl">
                          <User className="w-full h-full p-2 text-zinc-500" />
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 sm:w-5 h-5 bg-brand-red rounded-full border-2 border-zinc-950 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white uppercase tracking-widest flex items-center space-x-2">
                          <span>{article.authorName}</span>
                          <span className="hidden sm:inline w-1 h-1 bg-zinc-600 rounded-full" />
                          <span className="hidden sm:inline text-brand-red">Verified Editor</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] mt-1">
                          {formatArticleDateTime(article.publishedAt || article.createdAt)}
                          {article.source && ` • Source: ${article.source}`}
                        </div>
                      </div>
                    </div>
                  </div>
                </header>

                {/* 3D Immersive Image Container */}
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, rotateX: 10 }}
                  animate={{ opacity: 1, scale: 1, rotateX: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  style={{ perspective: 1000 }}
                  className="group relative"
                >
                  <motion.div 
                    whileHover={{ rotateY: 2, rotateX: -2, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 100, damping: 15 }}
                    className="aspect-video w-full rounded-2xl overflow-hidden border border-white/20 bg-zinc-900 shadow-[0_50px_100px_-20px_rgba(255,0,0,0.2)] relative"
                  >
                    <img 
                      src={article.imageUrl} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                      alt="" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                    
                    {/* Floating Info Badge */}
                    <div className="absolute bottom-6 left-6 p-4 bg-black/40 backdrop-blur-xl border border-white/10 rounded-xl">
                      <div className="text-[10px] font-bold text-brand-red uppercase tracking-widest mb-1">Source Verified</div>
                      <div className="text-[8px] text-white/60 uppercase tracking-tighter">High Res Imagery • {article.category} Section</div>
                    </div>
                  </motion.div>
                </motion.div>

                <div className="markdown-body text-base sm:text-lg leading-relaxed text-zinc-300 font-serif">
                  <Markdown>{article.content}</Markdown>
                </div>

                {/* Like and Comment Stats */}
                <div className="flex items-center space-x-6 py-6 border-y border-white/5">
                  <button 
                    onClick={handleLike}
                    className={cn(
                      "flex items-center space-x-2 transition-colors",
                      isLiked ? "text-brand-red" : "text-zinc-400 hover:text-white"
                    )}
                  >
                    <Heart className="w-6 h-6" fill={isLiked ? "currentColor" : "none"} />
                    <span className="font-bold">{likesCount} Likes</span>
                  </button>
                  <button 
                    onClick={() => setShowComments(!showComments)}
                    className="flex items-center space-x-2 text-zinc-400 hover:text-white transition-colors"
                  >
                    <MessageCircle className="w-6 h-6" />
                    <span className="font-bold">{article.commentsCount || 0} Comments</span>
                  </button>
                </div>

                {/* Comments Section */}
                {(showComments || showFullStory) && (
                  <div className="space-y-8 pt-6">
                    <h3 className="text-xl font-display font-bold uppercase tracking-widest border-l-4 border-brand-red pl-4">
                      Reader Discussion
                    </h3>
                    
                    {/* Comment Form */}
                    <form onSubmit={handleComment} className="flex flex-col space-y-4 bg-zinc-900/30 p-6 rounded-2xl border border-white/5">
                      <div className="flex items-start space-x-4">
                        <div className="w-10 h-10 rounded-full bg-zinc-800 flex-shrink-0 border border-white/10 overflow-hidden">
                          {profile?.photoURL ? (
                            <img src={profile.photoURL} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-full h-full p-2 text-zinc-500" />
                          )}
                        </div>
                        <textarea
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Join the conversation..."
                          className="flex-1 bg-transparent border-none focus:ring-0 text-zinc-300 placeholder:text-zinc-600 resize-none min-h-[80px]"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button 
                          type="submit"
                          disabled={!newComment.trim()}
                          className="bg-brand-red disabled:opacity-50 text-white px-6 py-2 rounded-full font-bold flex items-center space-x-2 hover:brightness-110 transition-all"
                        >
                          <span>Post Comment</span>
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </form>

                    {/* Comments List */}
                    <div className="space-y-6">
                      {comments.length === 0 ? (
                        <p className="text-zinc-500 text-center py-8 italic">No comments yet. Be the first to share your thoughts.</p>
                      ) : (
                        comments.map((comment, index) => (
                          <div key={comment.id || `comment-${index}`} className="flex space-x-4 group">
                            <div className="w-10 h-10 rounded-full bg-zinc-800 flex-shrink-0 border border-white/10 overflow-hidden">
                              {comment.userPhoto ? (
                                <img src={comment.userPhoto} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <User className="w-full h-full p-2 text-zinc-500" />
                              )}
                            </div>
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-white uppercase tracking-wider">{comment.userName}</span>
                                <span className="text-[10px] text-zinc-600 uppercase tracking-widest italic">
                                  {comment.createdAt?.toDate?.() ? comment.createdAt.toDate().toLocaleDateString('en-IN') : 'Just now'}
                                </span>
                              </div>
                              <p className="text-zinc-400 text-sm leading-relaxed">{comment.content}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Enhanced Triple-Style Sharing Section */}
                <footer className="pt-24 pb-12 border-t border-white/5 space-y-12">
                  <div className="text-center space-y-2">
                    <h3 className="text-2xl font-display font-bold uppercase tracking-tighter italic">Spread the Word</h3>
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Share this exclusive report</p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <button 
                      onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(article.headline + " " + getShareUrl())}`, '_blank')}
                      className="flex flex-col items-center justify-center p-6 bg-zinc-900/50 border border-white/5 rounded-2xl hover:bg-[#25D366]/10 hover:border-[#25D366]/50 transition-all group"
                    >
                      <div className="p-3 bg-[#25D366]/20 rounded-full mb-3 text-[#25D366] group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893.002-3.18-1.238-6.17-3.483-8.413z"/></svg>
                      </div>
                      <span className="text-[10px] font-bold text-white uppercase tracking-widest">WhatsApp</span>
                    </button>

                    <button 
                      onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.headline)}&url=${encodeURIComponent(getShareUrl())}`, '_blank')}
                      className="flex flex-col items-center justify-center p-6 bg-zinc-900/50 border border-white/5 rounded-2xl hover:bg-white/10 hover:border-white/50 transition-all group"
                    >
                      <div className="p-3 bg-white/10 rounded-full mb-3 text-white group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                      </div>
                      <span className="text-[10px] font-bold text-white uppercase tracking-widest">Twitter / X</span>
                    </button>

                    <button 
                      onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getShareUrl())}`, '_blank')}
                      className="flex flex-col items-center justify-center p-6 bg-zinc-900/50 border border-white/5 rounded-2xl hover:bg-[#1877F2]/10 hover:border-[#1877F2]/50 transition-all group"
                    >
                      <div className="p-3 bg-[#1877F2]/20 rounded-full mb-3 text-[#1877F2] group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                      </div>
                      <span className="text-[10px] font-bold text-white uppercase tracking-widest">Facebook</span>
                    </button>

                    <button 
                      onClick={handleShare}
                      className="flex flex-col items-center justify-center p-6 bg-brand-red/10 border border-brand-red/20 rounded-2xl hover:bg-brand-red/20 hover:border-brand-red transition-all group"
                    >
                      <div className="p-3 bg-brand-red text-white rounded-full mb-3 group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(255,0,0,0.4)]">
                        <Share2 className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-bold text-white uppercase tracking-widest">Magic Link</span>
                    </button>
                  </div>

                  <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3 truncate">
                      <div className="w-2 h-2 bg-brand-red rounded-full animate-pulse" />
                      <span className="text-zinc-500 text-xs truncate max-w-[200px] md:max-w-none">{getShareUrl()}</span>
                    </div>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(getShareUrl());
                        setCopied(true);
                      }}
                      className={cn(
                        "text-[10px] font-bold uppercase tracking-widest px-4 py-2 border rounded-lg whitespace-nowrap transition-all",
                        copied 
                          ? "bg-green-500/20 border-green-500 text-green-400" 
                          : "text-brand-red border-brand-red/30 hover:text-white hover:border-brand-red"
                      )}
                    >
                      {copied ? '✓ Copied' : 'Copy Link'}
                    </button>
                  </div>
                </footer>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating HUD Toast Notification */}
      <AnimatePresence>
        {copied && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 16, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="absolute top-4 left-1/2 z-[200] bg-zinc-900 border border-brand-red/40 px-6 py-3 rounded-full flex items-center space-x-2 shadow-[0_10px_40px_rgba(0,0,0,0.7)]"
          >
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-bold text-white uppercase tracking-[0.15em] whitespace-nowrap">Link Copied to Clipboard</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Swipe Indicator */}
      {isActive && !showFullStory && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 opacity-50"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-500">Swipe Down</span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            <ArrowDown className="w-4 h-4 text-brand-red" />
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

