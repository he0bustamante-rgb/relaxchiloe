import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppUser,
  apiBootstrapAdmin,
  apiGetAdminBootstrapStatus,
  apiGetMe,
  apiLogin,
  apiRegister,
  apiUpdateFavorites,
  getAuthToken,
  setAuthToken,
} from '../services/api';

interface AuthContextValue {
  user: AppUser | null;
  authReady: boolean;
  isAdmin: boolean;
  isOwnerEmail: boolean;
  needsAdminBootstrap: boolean;
  favorites: string[];
  authError: string | null;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ ok: boolean; message?: string }>;
  bootstrapAdminAccount: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ ok: boolean; message?: string }>;
  refreshAuthUser: () => Promise<void>;
  refreshAdminBootstrapStatus: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  toggleFavorite: (listingId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [needsAdminBootstrap, setNeedsAdminBootstrap] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('relaxchiloe_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const isOwnerEmail = Boolean(user?.isOwner);
  const isAdmin = Boolean(user?.isAdmin || user?.isOwner);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const status = await apiGetAdminBootstrapStatus();
        if (active) setNeedsAdminBootstrap(status.needsBootstrap);
      } catch {
        // Ignore startup check error
      }
      if (getAuthToken()) {
        try {
          const { user: me } = await apiGetMe();
          if (active) {
            setUser(me);
            if (Array.isArray(me.favorites)) {
              setFavorites(me.favorites);
              localStorage.setItem('relaxchiloe_favorites', JSON.stringify(me.favorites));
            }
          }
        } catch {
          setAuthToken(null);
        }
      }
      if (active) setAuthReady(true);
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const applyAuthenticatedSession = (token: string, nextUser: AppUser) => {
    setAuthToken(token);
    setUser(nextUser);
    setAuthError(null);
    if (Array.isArray(nextUser.favorites) && nextUser.favorites.length > 0) {
      setFavorites(nextUser.favorites);
      localStorage.setItem('relaxchiloe_favorites', JSON.stringify(nextUser.favorites));
    }
  };

  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; message?: string }> => {
    setAuthError(null);
    try {
      const { token, user: loggedInUser } = await apiLogin({
        email: email.trim(),
        password,
      });
      applyAuthenticatedSession(token, loggedInUser);
      setIsAuthModalOpen(false);
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Correo o contraseña incorrectos.';
      setAuthError(msg);
      return { ok: false, message: msg };
    }
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<{ ok: boolean; message?: string }> => {
    setAuthError(null);
    try {
      const { token, user: newUser } = await apiRegister({
        email: email.trim(),
        password,
        displayName: displayName.trim(),
      });
      applyAuthenticatedSession(token, newUser);
      setIsAuthModalOpen(false);
      return { ok: true, message: 'Cuenta creada e iniciada correctamente.' };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo crear la cuenta.';
      setAuthError(msg);
      return { ok: false, message: msg };
    }
  };

  const bootstrapAdminAccount = async (
    email: string,
    password: string,
    displayName?: string
  ): Promise<{ ok: boolean; message?: string }> => {
    setAuthError(null);
    try {
      const { token, user: ownerUser } = await apiBootstrapAdmin({
        email: email.trim(),
        password,
        displayName: displayName?.trim() || 'Administrador RelaxChiloé',
      });
      applyAuthenticatedSession(token, ownerUser);
      setNeedsAdminBootstrap(false);
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo configurar el administrador.';
      setAuthError(msg);
      return { ok: false, message: msg };
    }
  };

  const refreshAuthUser = async () => {
    if (!getAuthToken()) return;
    try {
      const { user: fresh } = await apiGetMe();
      setUser(fresh);
    } catch {
      setAuthToken(null);
      setUser(null);
    }
  };

  const refreshAdminBootstrapStatus = async (): Promise<boolean> => {
    try {
      const status = await apiGetAdminBootstrapStatus();
      setNeedsAdminBootstrap(status.needsBootstrap);
      return status.needsBootstrap;
    } catch {
      return needsAdminBootstrap;
    }
  };

  const signOutUser = async () => {
    setAuthToken(null);
    setUser(null);
    setAuthError(null);
    void refreshAdminBootstrapStatus();
  };

  const toggleFavorite = async (listingId: string): Promise<boolean> => {
    const exists = favorites.includes(listingId);
    const updated = exists
      ? favorites.filter((id) => id !== listingId)
      : [...favorites, listingId].slice(0, 50);

    setFavorites(updated);
    localStorage.setItem('relaxchiloe_favorites', JSON.stringify(updated));

    if (user && getAuthToken()) {
      try {
        await apiUpdateFavorites(updated);
      } catch {
        // Keep local favorites synced even if offline
      }
    }

    return !exists;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        isOwnerEmail,
        needsAdminBootstrap,
        favorites,
        authError,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signInWithEmail,
        registerWithEmail,
        bootstrapAdminAccount,
        refreshAuthUser,
        refreshAdminBootstrapStatus,
        signOutUser,
        toggleFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
