'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send, User, Bot, Loader2, ArrowLeft } from 'lucide-react';
import { CustomerChatForm, customerChatSchema, Message, Ticket } from '@/lib/types';
import Link from 'next/link';
import { LoginForm, loginSchema } from '@/lib/types';

interface ChatBubbleProps {
  message: Message;
  isCurrentUser: boolean;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message, isCurrentUser }) => {
  const isBot = message.source === 'bot';

  return (
    <div className={`flex w-full ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-[75%] p-3 rounded-xl shadow-md ${
          isCurrentUser
            ? 'bg-indigo-500 text-white rounded-br-none'
            : isBot
            ? 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200 rounded-tl-none'
            : 'bg-white text-gray-800 dark:bg-gray-600 dark:text-white rounded-tl-none border border-gray-300' // Agent response
        }`}
      >
        <p className="text-sm break-words whitespace-pre-wrap">{message.content}</p>
        <span className={`text-[10px] block mt-1 ${isCurrentUser ? 'text-indigo-200' : 'text-gray-500 dark:text-gray-400'}`}>
        </span>
      </div>
    </div>
  );
};

interface ChatInputProps {
  onSubmit: (data: CustomerChatForm) => void;
  isLoading: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSubmit, isLoading }) => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CustomerChatForm>({
    resolver: zodResolver(customerChatSchema),
  });

  const handleFormSubmit = (data: CustomerChatForm) => {
    onSubmit(data);
    reset(); // Clear the input after submission
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex">
      <input
        {...register('message')}
        type="text"
        placeholder="Type your question..."
        disabled={isLoading}
        className="flex-grow p-3 border border-gray-300 dark:border-gray-600 rounded-l-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white disabled:opacity-60"
      />
      <button
        type="submit"
        disabled={isLoading}
        className="px-4 py-3 bg-indigo-600 text-white rounded-r-lg hover:bg-indigo-700 transition duration-150 disabled:bg-indigo-400 flex items-center justify-center"
      >
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <Send className="w-5 h-5" />
        )}
      </button>
      {errors.message && <p className="text-red-500 text-xs mt-1 absolute bottom-1 left-4">{errors.message.message}</p>}
    </form>
  );
};

// --- Main Page Component ---

export default function CustomerChatPage() {
  const router = useRouter();
  const { user, isAuthenticated, login, logout } = useAuth();
  const { tickets, activeTicketId, sendCustomerMessage } = useChat();
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isBotTyping, setIsBotTyping] = React.useState(false); // Simulate bot typing


  // Determine the customer's active ticket
  const activeTicket: Ticket | undefined = useMemo(() => {
    if (!user) return undefined;
    
    // Find the latest open or pending ticket for this user
    const userTickets = (tickets || []).filter(t => t.customerId === user.id);
    return userTickets.sort((a, b) => b.lastUpdated - a.lastUpdated).find(t => t.status !== 'resolved');
  }, [tickets, user]);

  const conversationHistory: Message[] = activeTicket ? activeTicket.messages : [];

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationHistory.length]);

  // Stop typing indicator when a bot message arrives
  useEffect(() => {
    if (conversationHistory.length > 0) {
      const last = conversationHistory[conversationHistory.length - 1];
      if (last.source === 'bot') {
        setIsBotTyping(false);
      }
    }
  }, [conversationHistory]);

  const handleMockLogin = async (identifier: string, password: string) => {
    const success = await login(identifier, password);
    if (!success) {
        alert('Login failed. Please check your phone number and password.');
        return false;
    }
    return true;
  };

  const handleSendMessage = (data: CustomerChatForm) => {
    if (!user) return;

    setIsBotTyping(true);
    sendCustomerMessage(user.id, data.message, activeTicket?.id);
  };





  if (!isAuthenticated || user?.role !== 'customer') {
    return (
        <MockCustomerLogin onLogin={handleMockLogin} />
    );
  }

  return (
    <div className="flex flex-col h-screen max-w-xl mx-auto bg-white dark:bg-gray-800 shadow-xl">
      <header className="flex items-center justify-between p-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 text-white shadow-md">
        <Link href="/" className="p-2 -ml-2">
            <ArrowLeft className="w-6 h-6" />
        </Link>
        <div className="flex flex-col items-center">
            <h1 className="text-lg font-semibold">KRUX Bot Support</h1>
            <p className="text-sm font-light">{activeTicket ? `Ticket ID: ${activeTicket.id}` : "New Conversation"}</p>
            {activeTicket && (
              <div className="mt-1 flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/20 border border-white/30">{activeTicket.status.toUpperCase()}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/20 border border-white/30">{activeTicket.priority.toUpperCase()}</span>
              </div>
            )}
        </div>
        <button onClick={logout} className="text-sm p-2 rounded-lg hover:bg-indigo-700 transition">
            Logout
        </button>
      </header>

      <div className="grow overflow-y-auto p-4 space-y-2 custom-scrollbar bg-gray-50 dark:bg-gray-900">
        <ChatBubble
            message={{
                id: 'welcome-msg',
                ticketId: '0',
                content: `Hello ${user.name}! I'm the KRUX Finance Chatbot. How can I assist you with your loan application today? You can ask about: \n1. Loan Help \n2. Document Requirements \n3. Application Status \n4. Speak to an Agent`,
                source: 'bot',
                timestamp: 0,
            }}
            isCurrentUser={false}
        />
        {conversationHistory.map((msg, index) => (
          <ChatBubble
            key={index}
            message={msg}
            isCurrentUser={msg.source === 'customer'}
          />
        ))}
        {isBotTyping && (
             <div className="flex justify-start mb-3">
                <div className="max-w-[75%] p-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl rounded-tl-none shadow-md">
                    <Loader2 className="w-4 h-4 animate-spin inline-block mr-2" />
                    <span className="text-sm">Bot is typing...</span>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <ChatInput onSubmit={handleSendMessage} isLoading={isBotTyping} />
    </div>
  );
}

interface MockLoginProps {
    onLogin: (identifier: string, password: string) => Promise<boolean>;
}

const MockCustomerLogin: React.FC<MockLoginProps> = ({ onLogin }) => {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
        resolver: zodResolver(loginSchema),
    });
    const [loginError, setLoginError] = React.useState('');

    const handleLoginSubmit = async (data: LoginForm) => {
        setLoginError('');
        const success = await onLogin(data.identifier, data.password);
        if (!success) {
            setLoginError('Login failed. Invalid phone number or password.');
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
            <div className="w-full max-w-sm p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-2xl">
                <h2 className="text-2xl font-bold text-center text-indigo-600 dark:text-indigo-400">Customer Login</h2>
                <p className="text-center text-gray-500 dark:text-gray-400">
                    Use sample phone: 9876543210 | Password: password123
                </p>
                <form onSubmit={handleSubmit(handleLoginSubmit)} className="space-y-4">
                    <div>
                        <input
                            {...register('identifier')}
                            type="text"
                            placeholder="Enter Phone Number (+91...)"
                            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        />
                        {errors.identifier && <p className="text-red-500 text-xs mt-1">{errors.identifier.message}</p>}
                    </div>
                    <div>
                        <input
                            {...register('password')}
                            type="password"
                            placeholder="Enter Password"
                            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        />
                        {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
                    </div>

                    {loginError && <p className="text-red-500 text-sm mt-1">{loginError}</p>}
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full p-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition duration-150 disabled:opacity-50"
                    >
                        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Start Chat'}
                    </button>
                </form>
            </div>
        </div>
    );
};