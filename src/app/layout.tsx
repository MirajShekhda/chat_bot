// src/app/layout.tsx

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { GlobalProviders } from '@/context/GlobalProviders';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'KRUX Finance Support',
  description: 'Dual Chatbot System Assignment',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <GlobalProviders>
          <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            {children}
          </div>
        </GlobalProviders>
      </body>
    </html>
  );
}