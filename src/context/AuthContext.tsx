import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleAuthProvider } from '../lib/firebase';

const PRIMARY_ADMIN_EMAIL = 'zakariyesalaad118@gmail.com';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      if (!firebaseUser) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        const isPrimaryEmail =
          firebaseUser.email === PRIMARY_ADMIN_EMAIL && firebaseUser.emailVerified;

        if (isPrimaryEmail) {
          setIsAdmin(true);
          // Ensure admin doc exists for RBAC lookup
          await setDoc(
            doc(db, 'admins', firebaseUser.uid),
            {
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || 'Administrator',
              createdAt: serverTimestamp(),
            },
            { merge: true }
          );
        } else {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminSnap.exists() && firebaseUser.emailVerified) {
            setIsAdmin(true);
          } else {
            setIsAdmin(false);
            setAuthError(
              `Access restricted. Signed in as ${firebaseUser.email || 'unknown user'}, which is not an authorized administrator.`
            );
          }
        }
      } catch (err) {
        console.error('Admin verification error:', err);
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Google authentication failed.';
      setAuthError(message);
      throw err;
    }
  };

  const logout = async () => {
    await signOut(auth);
    setIsAdmin(false);
  };

  const getIdToken = async () => {
    if (!auth.currentUser) return null;
    return await auth.currentUser.getIdToken();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        authError,
        signInWithGoogle,
        logout,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
