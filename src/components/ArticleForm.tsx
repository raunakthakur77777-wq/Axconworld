import React, { useState } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { Article } from '../types';
import { Loader2, X, Upload, Image as ImageIcon, Clock } from 'lucide-react'; 
import { useCategories } from '../lib/useSettings';
import { updateLocalArticle } from '../lib/localArticles';

interface ArticleFormProps {
  onClose: () => void;
  article?: Article | null;
}

export default function ArticleForm({ onClose, article }: ArticleFormProps) {
  const categories = useCategories();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    headline: article?.headline || '',
    summary: article?.summary || '',
    content: article?.content || '',
    category: article?.category || categories[0] || 'Uncategorized',
    authorName: article?.authorName || auth.currentUser?.displayName || '',
    source: article?.source || '',
    imageUrl: article?.imageUrl || 'https://images.unsplash.com/photo-1585829365234-3101fd101d01?auto=format&fit=crop&q=80&w=2000',
    status: article?.status || 'draft' as 'draft' | 'published',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setLoading(true);
    try {
      const isPublished = formData.status === 'published';
      const alreadyPublished = article?.status === 'published' && article?.publishedAt;
      
      const publishedAt = (isPublished && !alreadyPublished) ? serverTimestamp() : (alreadyPublished ? article.publishedAt : null);

      const getISOString = (val: any): string => {
        if (!val) return new Date().toISOString();
        if (typeof val.toISOString === 'function') return val.toISOString();
        if (typeof val.toDate === 'function') return val.toDate().toISOString();
        if (typeof val === 'string') return val;
        if (val.seconds) return new Date(val.seconds * 1000).toISOString();
        return new Date().toISOString();
      };

      if (article?.id) {
        // Update existing
        const docRef = doc(db, 'articles', article.id);
        try {
          await updateDoc(docRef, {
            ...formData,
            publishedAt,
            updatedAt: serverTimestamp(),
            readTime: `${Math.ceil(formData.content.length / 1000)} min read`,
          });
        } catch (error) {
          try {
            handleFirestoreError(error, OperationType.UPDATE, `articles/${article.id}`);
          } catch (e) {}
        }

        const localCreatedAt = getISOString(article?.createdAt);
        const localPublishedAt = isPublished 
          ? (article?.publishedAt ? getISOString(article.publishedAt) : new Date().toISOString())
          : null;

        // Always update locally for instant reflection
        updateLocalArticle({
          ...article,
          ...formData,
          id: article.id,
          createdAt: localCreatedAt,
          publishedAt: localPublishedAt,
          updatedAt: new Date().toISOString(),
          readTime: `${Math.ceil(formData.content.length / 1000)} min read`,
        } as Article);
      } else {
        // Create new
        const fallbackId = 'art_' + Date.now();
        const articleData = {
          ...formData,
          authorId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          publishedAt: isPublished ? serverTimestamp() : null,
          updatedAt: serverTimestamp(),
          readTime: `${Math.ceil(formData.content.length / 1000)} min read`,
          featured: false,
          likesCount: 0,
          commentsCount: 0,
        };

        let savedDocId = fallbackId;
        try {
          const docRef = await addDoc(collection(db, 'articles'), articleData);
          savedDocId = docRef.id;
        } catch (error) {
          try {
            handleFirestoreError(error, OperationType.CREATE, 'articles');
          } catch (e) {}
        }

        // Always update locally for instant reflection
        updateLocalArticle({
          ...articleData,
          id: savedDocId,
          createdAt: new Date().toISOString(),
          publishedAt: isPublished ? new Date().toISOString() : null,
          updatedAt: new Date().toISOString(),
        } as Article);
      }
      onClose();
    } catch (error) {
      handleFirestoreError(error, article?.id ? OperationType.UPDATE : OperationType.CREATE, 'articles');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) {
        setError("Image is too large. Please select an image under 800KB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-zinc-900 border border-white/10 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-zinc-900/50">
          <h2 className="text-xl font-bold font-display uppercase tracking-tight">
            {article ? 'Edit Article' : 'Create New Article'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-8 space-y-6 overflow-y-auto">
          {error && (
            <div className="bg-brand-red/10 border border-brand-red/40 text-brand-red px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider flex justify-between items-center transition-all animate-fade-in">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="p-1 hover:bg-brand-red/10 rounded-full"><X className="w-4 h-4" /></button>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Headline</label>
            <input 
              required
              className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
              value={formData.headline}
              onChange={(e) => setFormData({...formData, headline: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Publisher Name</label>
              <input 
                required
                className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                value={formData.authorName}
                onChange={(e) => setFormData({...formData, authorName: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Source</label>
              <input 
                required
                placeholder="e.g. AFP, Reuters, In-house"
                className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
                value={formData.source}
                onChange={(e) => setFormData({...formData, source: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Category</label>
              <select 
                className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none"
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
              >
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Status</label>
              <select 
                className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none"
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value as any})}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Short Summary</label>
            <textarea 
              required
              rows={2}
              className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-brand-red"
              value={formData.summary}
              onChange={(e) => setFormData({...formData, summary: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Full Content</label>
            <textarea 
              required
              rows={8}
              className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white font-mono text-sm focus:outline-none focus:ring-1 focus:ring-brand-red"
              placeholder="Post content in markdown..."
              value={formData.content}
              onChange={(e) => setFormData({...formData, content: e.target.value})}
            />
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Hero Image</label>
              <div className="flex items-center space-x-4">
                <label className="flex-1 flex items-center justify-center space-x-3 px-4 py-8 border-2 border-dashed border-white/10 rounded-xl hover:border-brand-red/50 hover:bg-brand-red/5 transition-all cursor-pointer group">
                  <input 
                    type="file" 
                    accept="image/*"
                    className="hidden" 
                    onChange={handleFileChange}
                  />
                  <div className="flex flex-col items-center">
                    <div className="p-3 bg-zinc-800 rounded-full mb-3 group-hover:scale-110 transition-transform">
                      <Upload className="w-5 h-5 text-zinc-400 group-hover:text-brand-red" />
                    </div>
                    <span className="text-sm font-bold text-zinc-400 group-hover:text-white">Click to upload from device</span>
                    <span className="text-[10px] text-zinc-600 mt-1 uppercase tracking-tighter">JPG, PNG or WEBP (Max 800KB)</span>
                  </div>
                </label>
              </div>
            </div>
            {formData.imageUrl && (
              <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-black">
                <img 
                  src={formData.imageUrl} 
                  alt="Preview" 
                  className="w-full h-full object-cover"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] font-bold text-white uppercase flex items-center space-x-2">
                  <ImageIcon className="w-3 h-3 text-brand-red" />
                  <span>Image Preview</span>
                </div>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, imageUrl: ''})}
                  className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-md rounded hover:bg-brand-red text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {article?.updatedAt && (
            <div className="flex items-center space-x-2 px-4 py-2 bg-white/5 rounded-lg border border-white/5">
              <Clock className="w-3 h-3 text-zinc-500" />
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Last Updated: {article.updatedAt.toDate?.() 
                  ? article.updatedAt.toDate().toLocaleString('en-IN', { 
                      timeZone: 'Asia/Kolkata',
                      hour12: true
                    }) 
                  : 'Recently'}
              </span>
            </div>
          )}

          <div className="pt-6">
            <button 
              disabled={loading}
              className="w-full bg-brand-red text-white py-4 rounded-xl font-bold uppercase tracking-widest hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <span>Save Article</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
