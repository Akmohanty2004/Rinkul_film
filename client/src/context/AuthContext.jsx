import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../utils/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children, initialData }) {
  const [user, setUser] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [movie, setMovie] = useState(initialData?.movie || null);
  const [stats, setStats] = useState(initialData?.stats || null);
  const publicBaseUrl = initialData?.publicBaseUrl || 'https://rinkulrajfilms.com';

  const refreshSession = useCallback(async () => {
    try {
      const me = await apiFetch('/api/auth/me');
      setUser(me.user || null);
      setEligibility(me.eligibility || null);
    } catch {
      setUser(null);
      setEligibility(null);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  const refreshMovieStats = useCallback(async () => {
    try {
      const res = await apiFetch('/api/watch/movie');
      if (res.movie) setMovie(res.movie);
      if (res.stats) setStats(res.stats);
    } catch {
      // keep existing stats
    }
  }, []);

  useEffect(() => {
    refreshSession();
    if (!initialData?.movie) {
      refreshMovieStats();
    }
  }, [refreshSession, refreshMovieStats, initialData?.movie]);

  const logout = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setEligibility(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        eligibility,
        setEligibility,
        loadingAuth,
        movie,
        stats,
        publicBaseUrl,
        refreshSession,
        refreshMovieStats,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
