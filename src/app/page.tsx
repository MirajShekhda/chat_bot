// src/app/page.tsx

import Link from 'next/link';
import { LogIn, MessageSquare, Briefcase } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gray-100 dark:bg-gray-900">
      <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-lg w-full">
        <h1 className="text-4xl font-extrabold text-indigo-700 dark:text-indigo-400 mb-4">
          Welcome to KRUX Support
        </h1>
        <p className="text-gray-600 dark:text-gray-300 mb-10">
          Select your interface to continue.
        </p>

        <div className="flex flex-col space-y-4">
          <Link
            href="/customer-chat"
            className="flex items-center justify-center p-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-md transition duration-300"
          >
            <MessageSquare className="w-5 h-5 mr-3" />
            Customer Chatbot (Public)
          </Link>
          <Link
            href="/support-dashboard"
            className="flex items-center justify-center p-4 border border-gray-300 bg-gray-50 hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold rounded-lg shadow-md transition duration-300"
          >
            <Briefcase className="w-5 h-5 mr-3" />
            Support Executive Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}