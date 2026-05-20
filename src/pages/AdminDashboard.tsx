import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Settings, 
  Plus, 
  Search, 
  MoreVertical,
  Edit,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { collection, query, onSnapshot, orderBy, doc, deleteDoc, limit, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Article, NewsNotification } from '../types';
import { useAuth } from '../components/AuthProvider';
import { cn, formatArticleDateTime } from '../lib/utils';
import { MOCK_ARTICLES } from '../lib/mockData';
import { mergeArticles, deleteLocalArticle, mergeNotifications } from '../lib/localArticles';

import ArticleForm from '../components/ArticleForm';
import AdminSettings from '../components/AdminSettings';
import { Heart, MessageCircle, Clock as ClockIcon, CheckCircle2 } from 'lucide-react';

export default function AdminDashboard() {
  const { profile, isAdmin, loading: authLoading } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const location = useLocation();

  if (authLoading) return null;
  
  const hasAccess = isAdmin || profile?.role === 'admin' || profile?.role === 'editor';

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <h2 className="text-2xl font-bold">Access Denied</h2>
        <p className="text-zinc-500">You do not have permission to view the dashboard.</p>
        <Link to="/" className="text-brand-red font-bold underline">Go Home</Link>
      </div>
    );
  }

  const handleEdit = (article: Article) => {
    setEditingArticle(article);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;
    try {
      await deleteDoc(doc(db, 'articles', id));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `articles/${id}`);
      } catch (e) {}
    }
    // Always delete locally to update UI instantly
    deleteLocalArticle(id);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingArticle(null);
  };

  const sidebarLinks = [
    { name: 'Overview', path: '/admin', icon: LayoutDashboard },
    { name: 'Articles', path: '/admin/articles', icon: FileText },
    { name: 'Users', path: '/admin/users', icon: Users },
    { name: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  return (
    <div className="relative flex flex-col md:flex-row min-h-[calc(100vh-64px)] bg-zinc-950">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 border-r border-white/10 p-6">
        <div className="flex-1 space-y-8">
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6">Management</h3>
            <nav className="space-y-1">
              {sidebarLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive ? 'bg-brand-red text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Admin Profile Section */}
        <div className="pt-6 border-t border-white/5">
          <div className="flex items-center space-x-3">
            <img 
              src={profile?.photoURL || ''} 
              className="w-10 h-10 rounded-full border border-white/10"
              alt={profile?.displayName || 'Admin'}
            />
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{profile?.displayName}</p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">{profile?.role || 'Admin'}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Nav Bar */}
      <div className="md:hidden sticky top-16 z-40 bg-zinc-900 border-b border-white/5 shadow-xl">
        <div className="flex items-center px-4 py-2 border-b border-white/5">
          <div className="flex items-center space-x-2">
            <img 
              src={profile?.photoURL || ''} 
              className="w-6 h-6 rounded-full border border-white/10"
              alt=""
            />
            <span className="text-[10px] font-bold text-white uppercase tracking-wider">{profile?.displayName}</span>
            <span className="text-[8px] bg-brand-red text-white px-1.5 py-0.5 rounded font-black">{profile?.role || 'ADMIN'}</span>
          </div>
        </div>
        <div className="px-4 overflow-x-auto no-scrollbar">
          <nav className="flex items-center space-x-1 py-3">
            {sidebarLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all ${
                    isActive ? 'bg-brand-red text-white' : 'text-zinc-500 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Content Area */}
      <main className="flex-1 p-4 md:p-8">
        <Routes>
          <Route path="/" element={<Overview onNewArticle={() => setShowForm(true)} />} />
          <Route 
            path="/articles" 
            element={
              <ArticlesList 
                onNewArticle={() => setShowForm(true)} 
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            } 
          />
          <Route path="/users" element={<UsersManagement />} />
          <Route path="/settings" element={<AdminSettings />} />
        </Routes>
      </main>

      {showForm && <ArticleForm article={editingArticle} onClose={handleCloseForm} />}
    </div>
  );
}

interface DetailProps {
  onNewArticle: () => void;
  onEdit?: (article: Article) => void;
  onDelete?: (id: string) => void;
}

function Overview({ onNewArticle }: DetailProps) {
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-display font-bold">Dashboard</h1>
        <button 
          onClick={onNewArticle}
          className="bg-brand-red text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>New Article</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl">
          <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1">Total Stories</p>
          <p className="text-3xl md:text-4xl font-display font-bold">1,248</p>
        </div>
        <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl">
          <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1">Site Visits</p>
          <p className="text-3xl md:text-4xl font-display font-bold">42.5K</p>
        </div>
        <div className="bg-zinc-900 border border-white/5 p-6 rounded-2xl sm:col-span-2 md:col-span-1">
          <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1">Editors</p>
          <p className="text-3xl md:text-4xl font-display font-bold">12</p>
        </div>
      </div>
    </div>
  );
}

function ArticlesList({ onNewArticle, onEdit, onDelete }: DetailProps) {
  const [articles, setArticles] = useState<Article[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'articles'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Article[];
      const merged = mergeArticles(docs, 'All');
      setArticles(merged);
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'articles');
      } catch (e) {}
      setArticles(mergeArticles(MOCK_ARTICLES, 'All'));
    });
    return unsubscribe;
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl md:text-3xl font-display font-bold">Articles</h1>
        <div className="flex items-center space-x-2 sm:space-x-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Search articles..."
              className="bg-zinc-900 border border-white/5 rounded-lg px-10 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-red w-full sm:w-64"
            />
          </div>
          <button 
            onClick={onNewArticle}
            className="bg-brand-red text-white p-2 rounded-lg hover:brightness-110 transition-all flex-shrink-0"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden overflow-x-auto">
        <table className="w-full text-left min-w-[800px]">
          <thead>
            <tr className="bg-white/5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              <th className="px-6 py-4">Image</th>
              <th className="px-6 py-4">Title</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Source</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-sm">
            {articles.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-zinc-500 italic">
                  No articles found. Start publishing!
                </td>
              </tr>
            ) : (
              articles.map((article) => (
                <tr key={article.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="w-12 h-12 rounded bg-zinc-800 overflow-hidden border border-white/10">
                      <img 
                        src={article.imageUrl} 
                        alt="" 
                        className="w-full h-full object-cover"
                        onError={(e) => (e.currentTarget.src = 'https://placehold.co/400x400?text=News')}
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium truncate max-w-md">
                    {article.headline}
                    <div className="text-[10px] text-zinc-500 mt-1">{article.authorName}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-zinc-800 text-zinc-400 px-2 py-1 rounded text-xs">
                      {article.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-zinc-500 italic">
                    {article.source || 'In-house'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`capitalize ${
                      article.status === 'published' ? 'text-green-500' : 'text-zinc-500'
                    }`}>
                      {article.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-zinc-500 whitespace-nowrap">
                    {formatArticleDateTime(article.publishedAt || article.createdAt)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => onEdit?.(article)}
                        className="p-1.5 hover:text-brand-red transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => article.id && onDelete?.(article.id)}
                        className="p-1.5 hover:text-brand-red transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function UsersManagement() {
  const [notifications, setNotifications] = useState<NewsNotification[]>([]);

  useEffect(() => {
    // Synchronize initial state
    setNotifications(mergeNotifications([]));

    const q = query(
      collection(db, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dbNotifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as NewsNotification[];
      setNotifications(mergeNotifications(dbNotifs));
    }, (error) => {
      console.warn('Notifications snapshot error:', error);
      try {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      } catch (e) {}
      setNotifications(mergeNotifications([]));
    });

    // Handle local live notifications updates
    const handleLocalUpdate = () => {
      setNotifications(mergeNotifications([]));
    };
    window.addEventListener('local-notifications-updated', handleLocalUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('local-notifications-updated', handleLocalUpdate);
    };
  }, []);

  const formatNotifTime = (val: any) => {
    if (!val) return 'Just now';
    try {
      if (typeof val.toDate === 'function') {
        return val.toDate().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
      }
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
      }
    } catch (e) {}
    return 'Just now';
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-display font-bold">User Activity</h1>
        <div className="text-xs font-bold text-zinc-500 uppercase tracking-widest bg-white/5 px-3 py-1 rounded-full">
          Live Feed
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {notifications.length === 0 ? (
          <div className="bg-zinc-900 border border-white/5 rounded-2xl p-12 text-center text-zinc-500 italic">
            No user activity recorded yet.
          </div>
        ) : (
          notifications.map((notif, index) => (
            <div 
              key={notif.id || `notif-${index}`} 
              className={cn(
                "bg-zinc-900 border border-white/5 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:border-white/10",
                !notif.read && "border-brand-red/30 bg-brand-red/5"
              )}
            >
              <div className="flex items-start space-x-4">
                <div className={cn(
                  "p-3 rounded-xl",
                  notif.type === 'like' ? "bg-brand-red/20 text-brand-red" : "bg-blue-500/20 text-blue-400"
                )}>
                  {notif.type === 'like' ? <Heart className="w-5 h-5" fill="currentColor" /> : <MessageCircle className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-white capitalize">{notif.userName}</span>
                    <span className="text-zinc-500 text-xs font-medium lowercase">
                      {notif.type === 'like' ? 'liked' : 'commented on'}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-white line-clamp-1 mt-0.5">
                    "{notif.articleHeadline}"
                  </p>
                  {notif.content && (
                    <div className="mt-2 text-sm text-zinc-400 bg-black/40 p-3 rounded-lg border border-white/5 italic">
                      "{notif.content}"
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2">
                <div className="flex items-center space-x-1.5 text-zinc-500">
                  <ClockIcon className="w-3 h-3" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    {formatNotifTime(notif.createdAt)}
                  </span>
                </div>
                {!notif.read && (
                  <div className="flex items-center space-x-1 text-brand-red">
                    <div className="w-1.5 h-1.5 bg-brand-red rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">New Interaction</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
