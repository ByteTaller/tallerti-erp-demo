import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types/index.js';
import { api } from '../services/api.js';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (identifier: string, pass: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(api.getToken());
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    (async () => {
      try {
        if (api.getToken()) {
          const res = await api.getMe();
          setUser(res.user);
        }
      } catch {
        api.setToken(null); setToken(null); setUser(null);
      } finally { setLoading(false); }
    })();
  }, []);

  const login = async (identifier: string, pass: string) => {
    const res = await api.login(identifier, pass);
    api.setToken(res.token); setToken(res.token); setUser(res.user);
  };
  const demoLogin = async () => { const res = await api.demoLogin(); api.setToken(res.token); setToken(res.token); setUser(res.user); };
  const logout = () => { api.setToken(null); setToken(null); setUser(null); };

  return <AuthContext.Provider value={{ user, token, loading, login, demoLogin, logout }}>{children}</AuthContext.Provider>;
};
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
