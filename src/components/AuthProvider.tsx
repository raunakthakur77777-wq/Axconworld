import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, isQuotaError } from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const isAdminEmail = user.email === 'raunakthakur77777@gmail.com';
        const cacheKey = `user_profile_${user.uid}`;
        let cachedProfile: UserProfile | null = null;
        
        try {
          const stored = localStorage.getItem(cacheKey);
          if (stored) {
            cachedProfile = JSON.parse(stored);
          }
        } catch (err) {
          console.error('Failed to parse cached user profile:', err);
        }

        try {
          // Sync user profile
          const userDocRef = doc(db, 'users', user.uid);
          let userDoc = null;
          let fetchErrorOccurred = false;

          try {
            userDoc = await getDoc(userDocRef);
          } catch (e) {
            fetchErrorOccurred = true;
            // Record quota/error in handleFirestoreError, but don't crash
            try {
              handleFirestoreError(e, OperationType.GET, `users/${user.uid}`);
            } catch (feErr) {
              console.warn('Caught expected thrown error during auth sync:', feErr);
            }
          }

          if (fetchErrorOccurred || !userDoc) {
            // Quota/Firestore limit hit, use cached profile or dynamic fallback
            const localProfile: UserProfile = cachedProfile || {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || 'Authorized Editor',
              photoURL: user.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + user.uid.substring(0, 6),
              role: isAdminEmail ? 'admin' : 'publisher',
            };
            setProfile(localProfile);
            setIsAdmin(isAdminEmail || localProfile.role === 'admin');
          } else if (!userDoc.exists()) {
            const newProfile: UserProfile = {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || 'Anonymous User',
              photoURL: user.photoURL || '',
              role: isAdminEmail ? 'admin' : 'publisher', // Default role or admin for owner
            };
            try {
              await setDoc(userDocRef, newProfile);
            } catch (e) {
              // Record quota/error in handleFirestoreError, but don't crash
              try {
                handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`);
              } catch (feErr) {
                console.warn('Caught expected setDoc error in auth sync:', feErr);
              }
            }
            setProfile(newProfile);
            try {
              localStorage.setItem(cacheKey, JSON.stringify(newProfile));
            } catch (e) {}
            setIsAdmin(isAdminEmail);
          } else {
            const existingProfile = userDoc.data() as UserProfile;
            // Ensure owner always has admin role
            if (isAdminEmail && existingProfile.role !== 'admin') {
              existingProfile.role = 'admin';
            }
            setProfile(existingProfile);
            try {
              localStorage.setItem(cacheKey, JSON.stringify(existingProfile));
            } catch (e) {}
            setIsAdmin(isAdminEmail || existingProfile.role === 'admin');
          }

        } catch (error) {
          if (isQuotaError(error)) {
            console.warn('Authentication sync entered offline cache mode due to Firestore quota exhaustion.');
          } else {
            console.error('Critical auth sync error:', error);
          }
          // High-level fallback path
          const localProfile: UserProfile = cachedProfile || {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Authorized Editor',
            photoURL: user.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + user.uid.substring(0, 6),
            role: isAdminEmail ? 'admin' : 'publisher',
          };
          setProfile(localProfile);
          setIsAdmin(isAdminEmail || localProfile.role === 'admin');
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};
