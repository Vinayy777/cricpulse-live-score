'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { cricketApi } from '../lib/api';
import { AppUser } from '../types/cricket';

export type UserRole = 'Fan' | 'Scorer' | 'Umpire' | 'Admin' | 'SuperAdmin';

export interface AuthUser {
  userId: number;
  name: string;
  role: UserRole;
  email: string;
  avatar?: string;
  provider: 'google' | 'email' | 'guest';
  isLoggedIn: boolean;
}

interface AuthContextType {
  user: AuthUser;
  role: UserRole;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isScorer: boolean;
  isUmpire: boolean;
  isViewer: boolean;
  isLoggedIn: boolean;
  loginWithGoogle: (idToken: string) => Promise<AuthUser>;
  loginWithEmail: (email: string, pass: string) => Promise<AuthUser>;
  signupWithEmail: (name: string, email: string, pass: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'signup';
  openAuthModal: (mode?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
  // Deprecated shim kept for backwards compatibility (does not elevate server role)
  setRole: (role?: any) => void;
}

const GUEST_USER: AuthUser = {
  userId: 0,
  name: 'Guest Cricket Fan',
  role: 'Fan',
  email: 'guest@cricpulse.local',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
  provider: 'guest',
  isLoggedIn: false
};

const USER_STORAGE_KEY = 'cricpulse_auth_user';
const TOKEN_STORAGE_KEY = 'cricpulse_jwt_token';

const AuthContext = createContext<AuthContextType>({
  user: GUEST_USER,
  role: 'Fan',
  isAdmin: false,
  isSuperAdmin: false,
  isScorer: false,
  isUmpire: false,
  isViewer: true,
  isLoggedIn: false,
  loginWithGoogle: async () => GUEST_USER,
  loginWithEmail: async () => GUEST_USER,
  signupWithEmail: async () => GUEST_USER,
  logout: () => {},
  refreshUser: async () => {},
  isAuthModalOpen: false,
  authModalMode: 'login',
  openAuthModal: () => {},
  closeAuthModal: () => {},
  setRole: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser>(GUEST_USER);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');

  const mapAppUserToAuthUser = (appUser: AppUser, provider: 'google' | 'email'): AuthUser => ({
    userId: appUser.userId,
    name: appUser.name,
    email: appUser.email,
    avatar: appUser.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(appUser.name)}`,
    role: (appUser.role as UserRole) || 'Fan',
    provider,
    isLoggedIn: true
  });

  const saveSession = (authUser: AuthUser, token?: string) => {
    setUser(authUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authUser));
      if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      }
    }
  };

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) return;
      const me = await cricketApi.getMe();
      if (me && me.userId) {
        const authUser = mapAppUserToAuthUser(me, me.googleId ? 'google' : 'email');
        saveSession(authUser);
      }
    } catch {
      // Token expired or invalid
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setUser(parsed);
      }
      refreshUser();
    } catch {
      // fallback
    }
  }, []);

  const loginWithGoogle = async (idToken: string): Promise<AuthUser> => {
    const { token, user: appUser } = await cricketApi.googleSignIn(idToken);
    const authUser = mapAppUserToAuthUser(appUser, 'google');
    saveSession(authUser, token);
    setIsAuthModalOpen(false);
    return authUser;
  };

  const loginWithEmail = async (email: string, pass: string): Promise<AuthUser> => {
    const { token, user: appUser } = await cricketApi.login(email, pass);
    const authUser = mapAppUserToAuthUser(appUser, 'email');
    saveSession(authUser, token);
    setIsAuthModalOpen(false);
    return authUser;
  };

  const signupWithEmail = async (name: string, email: string, pass: string): Promise<AuthUser> => {
    const { token, user: appUser } = await cricketApi.register(name, email, pass);
    const authUser = mapAppUserToAuthUser(appUser, 'email');
    saveSession(authUser, token);
    setIsAuthModalOpen(false);
    return authUser;
  };

  const logout = () => {
    setUser(GUEST_USER);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  };

  const openAuthModal = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const role: UserRole = user.role || 'Fan';
  const isSuperAdmin = role === 'SuperAdmin';
  const isAdmin = role === 'Admin' || role === 'SuperAdmin';
  const isScorer = role === 'Scorer' || role === 'Admin' || role === 'SuperAdmin';
  const isUmpire = role === 'Umpire';
  const isViewer = role === 'Fan';
  const isLoggedIn = user.isLoggedIn;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAdmin,
        isSuperAdmin,
        isScorer,
        isUmpire,
        isViewer,
        isLoggedIn,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        logout,
        refreshUser,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        setRole: () => {
          console.warn('Security Note: Roles can only be changed by a SuperAdmin via /admin/users');
        }
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
