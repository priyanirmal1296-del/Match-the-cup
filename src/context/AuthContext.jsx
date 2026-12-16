import { createContext, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  getAuthToken,
  isBackendConfigured,
  setAuthToken,
} from '../lib/api';
import { disconnectSocket } from '../lib/socket';
import { AVATARS } from '../data/previewData';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isBackendConfigured);

  useEffect(() => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiFetch('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const signInWithEmail = async (email, password) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data;
  };

  const signUpWithEmail = async (email, password, displayName, avatarId) => {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName, avatarId }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data;
  };

  const signInAsGuest = async (displayName, avatarId) => {
    const data = await apiFetch('/api/auth/guest', {
      method: 'POST',
      body: JSON.stringify({ displayName, avatarId }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data;
  };

  const updateProfile = async (displayName, avatarId) => {
    if (!user) return null;
    const data = await apiFetch('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ displayName, avatarId }),
    });
    setUser(data.user);
    return data.user;
  };

  const signOut = () => {
    setAuthToken(null);
    disconnectSocket();
    setUser(null);
  };

  const currentAvatar =
    AVATARS.find((a) => a.id === user?.avatar_id) || AVATARS[1];

  return (
    <AuthContext.Provider
      value={{
        user,
        profile: user,
        currentAvatar,
        loading,
        isConfigured: isBackendConfigured,
        signInWithEmail,
        signUpWithEmail,
        signInAsGuest,
        updateProfile,
        signOut,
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
