'use client';

import React from 'react';
import { AuthProvider } from './AuthContext';
import { ChatProvider } from './ChatContext';

export const GlobalProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <AuthProvider>
      <ChatProvider>
        {children}
      </ChatProvider>
    </AuthProvider>
  );
};