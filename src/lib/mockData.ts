import { Article } from '../types';

export const MOCK_ARTICLES: Article[] = [
  {
    id: '1',
    headline: "The Future of Quantum Computing in Global Finance",
    summary: "New breakthroughs in quantum algorithms are set to reshape high-frequency trading and risk assessment models.",
    content: "Full content here...",
    category: "Tech",
    authorId: "raunak_founder",
    authorName: "Raunak Thakur",
    imageUrl: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&q=80&w=2000",
    createdAt: new Date(),
    updatedAt: new Date(),
    status: 'published',
    readTime: "4 min read",
    featured: true
  },
  {
    id: '2',
    headline: "Global Markets Rally Amid Interest Rate Stability Hints",
    summary: "Federal Reserve officials suggest a pause in rate hikes, sparking optimistic sentiment across Asia and Europe.",
    content: "Full content here...",
    category: "Business",
    authorId: "raunak_founder",
    authorName: "Raunak Thakur",
    imageUrl: "https://images.unsplash.com/photo-1611974717482-58a25d3d171d?auto=format&fit=crop&q=80&w=2000",
    createdAt: new Date(),
    updatedAt: new Date(),
    status: 'published',
    readTime: "3 min read",
    featured: false
  },
  {
    id: '3',
    headline: "Artificially Intelligent Diplomacy: The New Frontier",
    summary: "How AI is being used to model diplomatic outcomes and resolve cross-border disputes in real-time.",
    content: "Full content here...",
    category: "Politics",
    authorId: "raunak_founder",
    authorName: "Raunak Thakur",
    imageUrl: "https://images.unsplash.com/photo-1541873676947-9ea5dcd4c2a4?auto=format&fit=crop&q=80&w=2000",
    createdAt: new Date(),
    updatedAt: new Date(),
    status: 'published',
    readTime: "5 min read",
    featured: true
  }
];
