import { Article, Comment, NewsNotification } from '../types';

const LOCAL_STORAGE_KEY = 'local_custom_articles';
const LIKES_KEY = 'local_user_likes';
const COMMENTS_KEY = 'local_user_comments';
const NOTIFICATIONS_KEY = 'local_user_notifications';

// --- ARTICLES PERSISTENCE ---
export function getLocalArticles(): Article[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (e) {
    console.error('Error reading local custom articles:', e);
    return [];
  }
}

export function saveLocalArticles(articles: Article[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(articles));
  } catch (e) {
    console.error('Error saving local custom articles:', e);
  }
}

export function updateLocalArticle(article: Article): void {
  const articles = getLocalArticles();
  const existingIndex = articles.findIndex(a => a.id === article.id);
  if (existingIndex !== -1) {
    articles[existingIndex] = article;
  } else {
    articles.unshift(article);
  }
  saveLocalArticles(articles);
}

export function deleteLocalArticle(id: string): void {
  const articles = getLocalArticles();
  const filtered = articles.filter(a => a.id !== id);
  saveLocalArticles(filtered);
}

// Merges official Firestore articles list with our local custom additions/edits
export function mergeArticles(
  firestoreArticles: Article[],
  categoryFilter: string = 'All',
  onlyPublished: boolean = false
): Article[] {
  const localArticles = getLocalArticles();
  
  // Filter local articles by status if onlyPublished is true
  let filteredLocal = onlyPublished 
    ? localArticles.filter(a => a.status === 'published')
    : localArticles;
  
  // Filter local articles based on category if looking at a specific category page
  if (categoryFilter !== 'All') {
    filteredLocal = filteredLocal.filter(a => a.category === categoryFilter);
  }

  // Map to speed up lookup by ID
  const firestoreIds = new Set(firestoreArticles.map(a => a.id));

  // Find local articles that aren't in Firestore results yet (or overrides)
  const uniqueLocal = filteredLocal.filter(a => !firestoreIds.has(a.id));

  // Combine both arrays. We put any local custom articles at the top (newest first)
  // or sort them if needed. Let's merge them and then sort by date descending
  let combined = [...uniqueLocal, ...firestoreArticles];

  // If onlyPublished is true, double check filter status for everything
  if (onlyPublished) {
    combined = combined.filter(a => a.status === 'published');
  }

  // Apply extra local likes/comments counts to articles dynamically
  combined = combined.map(art => {
    if (!art.id) return art;
    const extraLikes = getExtraLikesForArticle(art.id);
    const extraComments = getLocalComments(art.id).length;
    return {
      ...art,
      likesCount: (art.likesCount || 0) + extraLikes,
      commentsCount: (art.commentsCount || 0) + extraComments
    };
  });

  combined.sort((a, b) => {
    const getTime = (val: any) => {
      if (!val) return 0;
      if (typeof val.toMillis === 'function') return val.toMillis();
      if (val instanceof Date) return val.getTime();
      if (typeof val === 'string') return new Date(val).getTime();
      if (val.seconds) return val.seconds * 1000;
      return 0;
    };
    const timeA = a.publishedAt ? getTime(a.publishedAt) : getTime(a.createdAt);
    const timeB = b.publishedAt ? getTime(b.publishedAt) : getTime(b.createdAt);
    return timeB - timeA;
  });

  return combined;
}

// --- LIKES GRACEFUL PERSISTENCE ---
export function getLocalLikedStatus(articleId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const likedStr = localStorage.getItem(LIKES_KEY);
    if (!likedStr) return false;
    const likedList: string[] = JSON.parse(likedStr);
    return likedList.includes(articleId);
  } catch (e) {
    return false;
  }
}

export function registerLocalLike(articleId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const likedStr = localStorage.getItem(LIKES_KEY) || '[]';
    const likedList: string[] = JSON.parse(likedStr);
    if (!likedList.includes(articleId)) {
      likedList.push(articleId);
      localStorage.setItem(LIKES_KEY, JSON.stringify(likedList));
      
      // Save extra likes count lookup map
      const extraLikesStr = localStorage.getItem('local_extra_likes_counts') || '{}';
      const extraLikesMap = JSON.parse(extraLikesStr);
      extraLikesMap[articleId] = (extraLikesMap[articleId] || 0) + 1;
      localStorage.setItem('local_extra_likes_counts', JSON.stringify(extraLikesMap));
    }
  } catch (e) {
    console.error('Error saving local like:', e);
  }
}

export function getExtraLikesForArticle(articleId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const extraLikesStr = localStorage.getItem('local_extra_likes_counts');
    if (!extraLikesStr) return 0;
    const extraLikesMap = JSON.parse(extraLikesStr);
    return extraLikesMap[articleId] || 0;
  } catch (e) {
    return 0;
  }
}

// --- COMMENTS GRACEFUL PERSISTENCE ---
export function getLocalComments(articleId: string): Comment[] {
  if (typeof window === 'undefined') return [];
  try {
    const commentsStr = localStorage.getItem(COMMENTS_KEY);
    if (!commentsStr) return [];
    const allComments: Comment[] = JSON.parse(commentsStr);
    return allComments.filter(c => c.articleId === articleId);
  } catch (e) {
    return [];
  }
}

export function registerLocalComment(comment: Comment): void {
  if (typeof window === 'undefined') return;
  try {
    const commentsStr = localStorage.getItem(COMMENTS_KEY) || '[]';
    const allComments: Comment[] = JSON.parse(commentsStr);
    allComments.unshift(comment); // newest comes first
    localStorage.setItem(COMMENTS_KEY, JSON.stringify(allComments));
  } catch (e) {
    console.error('Error registering local comment:', e);
  }
}

export function mergeComments(articleId: string, firestoreComments: Comment[]): Comment[] {
  const localComments = getLocalComments(articleId);
  const combined = [...localComments, ...firestoreComments];
  
  // Sort by date descending
  combined.sort((a, b) => {
    const getTime = (val: any) => {
      if (!val) return 0;
      if (typeof val.toMillis === 'function') return val.toMillis();
      if (val instanceof Date) return val.getTime();
      if (typeof val === 'string') return new Date(val).getTime();
      if (val.seconds) return val.seconds * 1000;
      return 0;
    };
    return getTime(b.createdAt) - getTime(a.createdAt);
  });
  
  return combined;
}

// --- NOTIFICATIONS GRACEFUL PERSISTENCE ---
export function getLocalNotifications(): NewsNotification[] {
  if (typeof window === 'undefined') return [];
  try {
    const notifsStr = localStorage.getItem(NOTIFICATIONS_KEY);
    if (!notifsStr) return [];
    return JSON.parse(notifsStr);
  } catch (e) {
    return [];
  }
}

export function registerLocalNotification(notif: NewsNotification): void {
  if (typeof window === 'undefined') return;
  try {
    const notifsStr = localStorage.getItem(NOTIFICATIONS_KEY) || '[]';
    const allNotifs: NewsNotification[] = JSON.parse(notifsStr);
    allNotifs.unshift(notif); // newest comes first
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(allNotifs));
    // Trigger window event for active notifications
    window.dispatchEvent(new CustomEvent('local-notifications-updated'));
  } catch (e) {
    console.error('Error registering local notification:', e);
  }
}

export function mergeNotifications(firestoreNotifications: NewsNotification[]): NewsNotification[] {
  const localNotifications = getLocalNotifications();
  
  // Make sure we filter out duplicates from firestore
  const firestoreIds = new Set(firestoreNotifications.filter(n => n.id).map(n => n.id));
  const uniqueLocal = localNotifications.filter(n => !n.id || !firestoreIds.has(n.id));
  
  const combined = [...uniqueLocal, ...firestoreNotifications];
  
  // Sort by date descending
  combined.sort((a, b) => {
    const getTime = (val: any) => {
      if (!val) return 0;
      if (typeof val.toMillis === 'function') return val.toMillis();
      if (val instanceof Date) return val.getTime();
      if (typeof val === 'string') return new Date(val).getTime();
      if (val.seconds) return val.seconds * 1000;
      return 0;
    };
    return getTime(b.createdAt) - getTime(a.createdAt);
  });
  
  return combined;
}
