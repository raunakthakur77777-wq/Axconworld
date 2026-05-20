export type UserRole = 'admin' | 'editor' | 'publisher';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  bio?: string;
}

export interface Article {
  id?: string;
  headline: string;
  summary: string;
  content: string;
  category: string;
  authorId: string;
  authorName: string;
  source?: string;
  imageUrl: string;
  videoUrl?: string;
  createdAt: any; // Firestore Timestamp
  publishedAt?: any;
  updatedAt: any;
  status: 'draft' | 'published' | 'scheduled';
  readTime: string;
  featured: boolean;
  likesCount?: number;
  commentsCount?: number;
}

export interface Comment {
  id?: string;
  articleId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  content: string;
  createdAt: any;
}

export interface NewsNotification {
  id?: string;
  type: 'like' | 'comment';
  articleId: string;
  articleHeadline: string;
  userId: string;
  userName: string;
  content?: string; // For comments
  createdAt: any;
  read: boolean;
}

export interface Category {
  id?: string;
  name: string;
  slug: string;
  count: number;
}

export interface SocialLinks {
  twitter?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  youtube?: string;
}

export interface ContactInfo {
  email: string;
  phone: string;
  address: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio?: string;
  imageUrl?: string;
}

export interface SiteConfig {
  aboutText: string;
  contactInfo: ContactInfo;
  socialLinks: SocialLinks;
  categories: string[];
  founder?: TeamMember;
  editor?: TeamMember;
}
