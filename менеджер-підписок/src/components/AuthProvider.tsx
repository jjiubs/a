import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signOut as signOutFirebase } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, signIn, signOut, db } from '../lib/firebase';
import { Layers, Loader2 } from 'lucide-react';
import { TeamMemberPermissions } from '../types';

export const DEFAULT_PERMISSIONS: TeamMemberPermissions = {
  canAddOrders: true,
  canEditOrders: true,
  canDeleteOrders: true,
};

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  permissions: TeamMemberPermissions;
  isSuperAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn,
  signOut,
  permissions: DEFAULT_PERMISSIONS,
  isSuperAdmin: false,
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<TeamMemberPermissions>(DEFAULT_PERMISSIONS);

  const ALLOWED_EMAIL = 'ulickadmitricok@gmail.com';
  const isSuperAdmin = user?.email === ALLOWED_EMAIL;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        if (currentUser.email === ALLOWED_EMAIL) {
          setUser(currentUser);
          setPermissions({ canAddOrders: true, canEditOrders: true, canDeleteOrders: true });
          setError(null);
        } else if (currentUser.email) {
          try {
            const teamDocRef = doc(db, 'team', currentUser.email.toLowerCase());
            const teamDoc = await getDoc(teamDocRef);
            if (teamDoc.exists()) {
              const data = teamDoc.data();
              setPermissions(data.permissions || DEFAULT_PERMISSIONS);
              setUser(currentUser);
              setError(null);
            } else {
              await signOutFirebase(auth);
              setUser(null);
              setError('Доступ заборонено: ваш email не додано до команди.');
            }
          } catch (err) {
            console.error("Помилка перевірки доступу:", err);
            await signOutFirebase(auth);
            setUser(null);
            setError('Помилка перевірки доступу. Спробуйте пізніше.');
          }
        } else {
          await signOutFirebase(auth);
          setUser(null);
          setError('Не вдалося отримати email.');
        }
      } else {
        setUser(null);
        setError(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-zinc-200 max-w-sm w-full text-center">
          <div className="w-12 h-12 bg-zinc-900 text-white rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md">
             <Layers size={24} />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-zinc-900">Вітаємо</h1>
          <p className="text-zinc-500 mb-6 text-sm">Увійдіть за допомогою Google, щоб керувати підписками.</p>
          
          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg font-medium text-left">
              {error}
            </div>
          )}

          <button 
            onClick={signIn}
            className="w-full bg-zinc-900 text-white py-2.5 rounded-lg font-medium hover:bg-zinc-800 transition-colors shadow-md flex items-center justify-center gap-2"
          >
            Увійти через Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, permissions, isSuperAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}
