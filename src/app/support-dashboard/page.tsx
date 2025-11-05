'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { LogIn, User, MessageSquare, Briefcase, ChevronRight, Hash, Clock, CircleAlert, Loader2, ArrowLeft } from 'lucide-react';
import { Ticket, TicketPriority, TicketStatus } from '@/lib/types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginForm, loginSchema } from '@/lib/types'; // Using mock login schema for agents
import Link from 'next/link';
import { ActiveChatPanel } from '../support-dashboard/ActiveChatPanel';

// --- Components ---

interface MockAgentLoginProps {
    onLogin: (data: LoginForm) => Promise<boolean>;
}

const MockAgentLogin: React.FC<MockAgentLoginProps> = ({ onLogin }) => {
    // MODIFIED: Use the correct LoginForm type
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
        resolver: zodResolver(loginSchema),
    });
    const [loginError, setLoginError] = useState('');

    // MODIFIED: Updated submit handler
    const handleLoginSubmit = async (data: LoginForm) => {
        setLoginError('');
        // Pass the entire form data (identifier and password)
        const success = await onLogin(data);
        if (!success) {
            setLoginError('Login failed. Invalid username or password.');
        }
        // Redirection/Re-render handled by the main component on successful auth
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
            <div className="w-full max-w-sm p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-2xl">
                <h2 className="text-2xl font-bold text-center text-indigo-600 dark:text-indigo-400">Agent Login</h2>
                <p className="text-center text-gray-500 dark:text-gray-400">
                    Use sample: amit.kumar | Password: agent123
                </p>
                <form onSubmit={handleSubmit(handleLoginSubmit)} className="space-y-4">
                    {/* Identifier Input */}
                    <div>
                        <input
                            {...register('identifier')}
                            type="text"
                            placeholder="Enter Username"
                            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        />
                        {errors.identifier && <p className="text-red-500 text-xs mt-1">{errors.identifier.message}</p>}
                    </div>
                    {/* ADDED Password Input */}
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
                        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Login'}
                    </button>
                </form>
                <Link href="/" className="text-sm text-center block text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                    <ArrowLeft className="w-4 h-4 inline mr-1" /> Back to Landing
                </Link>
            </div>
        </div>
    );
};

// Helper for priority display
const priorityStyles: Record<TicketPriority, string> = {
    high: 'bg-red-500 text-white',
    medium: 'bg-yellow-500 text-gray-900',
    low: 'bg-green-500 text-white',
};

interface TicketItemProps {
    ticket: Ticket;
    isActive: boolean;
    onClick: (id: string) => void;
}

const TicketItem: React.FC<TicketItemProps> = ({ ticket, isActive, onClick }) => {
    const lastMessage = ticket.messages[ticket.messages.length - 1]?.content || 'No messages.';

    return (
        <div
            onClick={() => onClick(ticket.id)}
            className={`p-4 border-b dark:border-gray-700 cursor-pointer transition duration-150 ${
                isActive ? 'bg-indigo-100 dark:bg-indigo-900 border-l-4 border-indigo-600' : 'hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
        >
            <div className="flex justify-between items-start mb-1">
                <span className="font-semibold text-gray-900 dark:text-white flex items-center">
                    <Hash className="w-4 h-4 mr-1 text-indigo-600" /> {ticket.id}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${priorityStyles[ticket.priority]}`}>
                    {ticket.priority}
                </span>
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-300 truncate">{lastMessage}</p>
            <div className="flex justify-between mt-1 text-xs text-gray-500 dark:text-gray-400">
                <span>{ticket.category}</span>
                <span><Clock className="w-3 h-3 inline mr-1" /></span>
            </div>
        </div>
    );
};

// --- Main Page Component ---

export default function SupportDashboardPage() {
    const router = useRouter();
    const { user, isAuthenticated, login, logout } = useAuth();
    const { tickets, activeTicketId, dispatch } = useChat();


    // Filter and sort tickets for the queue (Open and Pending)
    const ticketQueue = useMemo(() => {
        return (tickets || [])
            .filter(t => t.status === 'open' || t.status === 'pending')
            .sort((a, b) => {
                // Prioritize based on priority (High > Medium > Low)
                const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
                if (priorityOrder[b.priority] !== priorityOrder[a.priority]) {
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                }
                // Then sort by last update time (oldest first)
                return a.lastUpdated - b.lastUpdated; 
            });
    }, [tickets]);

    const activeTicket = (tickets || []).find(t => t.id === activeTicketId);

    const handleMockLogin = async (data: LoginForm) => {
        const success = await login(data.identifier, data.password);
        
        if (success && user?.role === 'customer') {
             logout();
             alert('Error: You logged in as a customer. Please use an agent account.');
             return false;
        }

        if (!success) {
            return false;
        }
        return true; 
    };

    const handleTicketSelect = (ticketId: string) => {
        dispatch({ type: 'SET_ACTIVE_TICKET', payload: ticketId });
    };

    // --- Render Logic ---



    if (!isAuthenticated || user?.role !== 'agent') {
        return <MockAgentLogin onLogin={handleMockLogin} />;
    }

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
            
            {/* 1. Left Panel: Ticket Queue */}
            <div className="w-80 border-r dark:border-gray-700 flex flex-col bg-white dark:bg-gray-800 shadow-lg">
                <header className="p-4 border-b dark:border-gray-700 flex justify-between items-center bg-indigo-600 text-white">
                    <h2 className="text-xl font-bold flex items-center">
                        <MessageSquare className="w-5 h-5 mr-2" /> Ticket Queue ({ticketQueue.length})
                    </h2>
                </header>
                <div className="overflow-y-auto flex-grow">
                    {ticketQueue.length === 0 ? (
                        <p className="p-4 text-center text-gray-500 dark:text-gray-400">No active tickets.</p>
                    ) : (
                        ticketQueue.map(ticket => (
                            <TicketItem 
                                key={ticket.id} 
                                ticket={ticket} 
                                isActive={ticket.id === activeTicketId}
                                onClick={handleTicketSelect}
                            />
                        ))
                    )}
                </div>
                <div className="p-2 border-t dark:border-gray-700 text-center text-sm text-gray-600 dark:text-gray-400">
                    Agent: {user.name} 
                    <button onClick={logout} className="ml-3 text-indigo-600 dark:text-indigo-400 hover:underline">
                        Logout
                    </button>
                </div>
            </div>

            {/* 2. Center Panel: Active Conversation (Main Area) */}
            <div className="flex-grow flex flex-col">
                {/* Header is now inside ActiveChatPanel for dynamic content */}
                
                {activeTicket ? (
                    // RENDER THE NEW CHAT PANEL
                    <ActiveChatPanel ticket={activeTicket} /> 
                ) : (
                    <>
                        <header className="p-4 border-b dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
                            <div className="text-lg font-semibold dark:text-white">
                                Support Console
                            </div>
                        </header>
                        <div className="flex-grow flex items-center justify-center p-4">
                            <p className="text-center text-gray-500 dark:text-gray-400">
                                <MessageSquare className="w-8 h-8 mx-auto mb-2" />
                                Select a ticket from the left panel to begin chatting.
                            </p>
                        </div>
                    </>
                )}
            </div>

            {/* 3. Right Panel: Customer Info & History */}
            <div className="w-80 border-l dark:border-gray-700 flex flex-col bg-white dark:bg-gray-800 shadow-lg">
                <header className="p-4 border-b dark:border-gray-700 flex items-center bg-gray-100 dark:bg-gray-800">
                    <Briefcase className="w-5 h-5 mr-2 text-indigo-600" />
                    <h2 className="text-lg font-semibold dark:text-white">Customer & Loan Info</h2>
                </header>
                <div className="p-4 overflow-y-auto flex-grow space-y-4">
                    {activeTicket ? (
                        <>
                            <div className="space-y-1">
                                <h3 className="font-bold text-gray-900 dark:text-white">Customer Details</h3>
                                {/* NOTE: In a real app, you'd fetch customer data using ticket.customerId */}
                                <p className="text-sm text-gray-700 dark:text-gray-300">Name: Rahul Sharma (Mock)</p>
                                <p className="text-sm text-gray-700 dark:text-gray-300">Phone: +919876543210 (Mock)</p>
                            </div>
                            <hr className="dark:border-gray-700" />
                            <div className="space-y-1">
                                <h3 className="font-bold text-gray-900 dark:text-white">Loan History (Mock)</h3>
                                <p className="text-sm text-gray-700 dark:text-gray-300">Loan 1: Personal (Approved)</p>
                                <p className="text-sm text-gray-700 dark:text-gray-300">Loan 2: MSME (Pending)</p>
                            </div>
                            <hr className="dark:border-gray-700" />
                            <div className="space-y-1">
                                <h3 className="font-bold text-gray-900 dark:text-white">Internal Notes</h3>
                                {/* TODO: Area for saving and displaying internal notes (localStorage) */}
                                <textarea 
                                    placeholder="Add internal notes (not visible to customer)..."
                                    className="w-full p-2 border dark:border-gray-600 rounded-lg text-sm dark:bg-gray-700 dark:text-white"
                                    rows={4}
                                ></textarea>
                            </div>
                        </>
                    ) : (
                        <p className="text-center text-gray-500 dark:text-gray-400">Select a ticket to view customer information.</p>
                    )}
                </div>
            </div>
        </div>
    );
}