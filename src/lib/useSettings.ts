import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType, isQuotaError } from './firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { SiteConfig } from '../types';

const DEFAULT_SITE_CONFIG: SiteConfig = {
  aboutText: "Axcon World is a modern news platform bringing you high-impact stories from across the globe in a revolutionary reel-style format.",
  contactInfo: {
    email: "contact@axconworld.com",
    phone: "+1 (555) AXCON-WORLD",
    address: "Global Media Center\nLevel 42, News Tower"
  },
  socialLinks: {
    twitter: "https://twitter.com/axconworld",
    facebook: "https://facebook.com/axconworld",
    instagram: "https://instagram.com/axconworld",
    linkedin: "https://linkedin.com/company/axconworld",
    youtube: "https://youtube.com/axconworld"
  },
  categories: ['Politics', 'Business', 'Tech', 'Sports', 'Entertainment'],
  founder: {
    name: "Raunak Thakur",
    role: "Founder & Editor-in-Chief",
    bio: "Redefining how the world consumes news in an era of rapid information flow.",
    imageUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Raunak"
  },
  editor: {
    name: "Sophia Chen",
    role: "Managing Editor",
    bio: "Passionate about high-integrity storytelling and global journalistic standards.",
    imageUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sophia"
  }
};

export function useCategories() {
  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const cached = localStorage.getItem('cached_categories');
      if (cached) {
         return JSON.parse(cached);
      }
    } catch (e) {}
    return ['Politics', 'Business', 'Tech', 'Sports', 'Entertainment'];
  });

  useEffect(() => {
    const docRef = doc(db, 'configs', 'main');
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const config = snapshot.data() as SiteConfig;
        if (config.categories && config.categories.length > 0) {
          setCategories(config.categories);
          try {
            localStorage.setItem('cached_categories', JSON.stringify(config.categories));
          } catch (e) {}
        }
      }
    }, (error) => {
      if (isQuotaError(error)) {
        console.warn('Firestore database daily quota limit is reached. Using cached or default categories.');
      } else {
        console.error('Error loading categories from Firestore:', error);
      }
      try {
        handleFirestoreError(error, OperationType.GET, 'configs/main');
      } catch (e) {}
    });

    return unsubscribe;
  }, []);

  return categories;
}

export function useSiteConfig() {
  const [config, setConfig] = useState<SiteConfig | null>(() => {
    try {
      const cached = localStorage.getItem('cached_site_config');
      if (cached) {
         return JSON.parse(cached);
      }
    } catch (e) {}
    return DEFAULT_SITE_CONFIG;
  });

  useEffect(() => {
    const docRef = doc(db, 'configs', 'main');
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const configData = snapshot.data() as SiteConfig;
        setConfig(configData);
        try {
          localStorage.setItem('cached_site_config', JSON.stringify(configData));
        } catch (e) {}
      }
    }, (error) => {
      if (isQuotaError(error)) {
        console.warn('Firestore database daily quota limit is reached. Using cached or default site config.');
      } else {
        console.error('Error loading site config from Firestore:', error);
      }
      try {
        handleFirestoreError(error, OperationType.GET, 'configs/main');
      } catch (e) {}
    });

    return unsubscribe;
  }, []);

  return config || DEFAULT_SITE_CONFIG;
}

