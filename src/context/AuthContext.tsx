'use client';

import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { User, UserRole } from '@/lib/types';
import { loadFromLocalStorage, saveToLocalStorage } from '@/lib/utils';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock Users
const MOCK_USERS: User[] = [
  { id: 'c1', name: 'Rahul Sharma', role: 'customer', phone: '9876543210', password: 'password123' },
  { id: 'c2', name: 'Priya Patel', role: 'customer', phone: '9876543211', password: 'password123' },
  { id: 'a1', name: 'Amit Kumar', role: 'agent', username: 'amit.kumar', password: 'agent123' },
  { id: 'a2', name: 'Sneha Singh', role: 'agent', username: 'sneha.singh', password: 'agent123' },
];

const AUTH_STORAGE_KEY = 'krux_auth_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const saved = loadFromLocalStorage<User | null>(AUTH_STORAGE_KEY, null);
    setUser(saved);
  }, []);

  useEffect(() => {
    saveToLocalStorage(AUTH_STORAGE_KEY, user);
  }, [user]);

  const login = async (identifier: string, password: string): Promise<boolean> => {
    const foundUser = MOCK_USERS.find(u => 
        (u.phone === identifier || u.username === identifier) && u.password === password
    );

    if (foundUser) {
      setUser(foundUser);
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
  };

  const isAuthenticated = useMemo(() => !!user, [user]);

  const value = useMemo(() => ({
    user,
    isAuthenticated,
    login,
    logout,
  }), [user, isAuthenticated]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};