'use client';
// src/components/support-dashboard/ActiveChatPanel.tsx

import React, { useRef, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send, User, Bot, Loader2, MessageSquare, Tag, CheckCheck, XCircle } from 'lucide-react';
import { Message, Ticket, customerChatSchema, CustomerChatForm } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';

interface ActiveChatPanelProps {
    ticket: Ticket;
}

const ChatBubble: React.FC<{ message: Message }> = ({ message }) => {
    const isCustomer = message.source === 'customer';
    const isBot = message.source === 'bot';
    const isAgent = message.source === 'agent';

    return (
        <div className={`flex w-full ${isCustomer ? 'justify-end' : 'justify-start'} mb-3`}>
            <div
                className={`max-w-[75%] p-3 rounded-xl shadow-sm ${
                    isCustomer
                        ? 'bg-indigo-500 text-white rounded-br-none'
                        : isBot
                        ? 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200 rounded-tl-none'
                        : isAgent
                        ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100 rounded-tl-none border border-green-300' // Agent style
                        : 'bg-gray-100 dark:bg-gray-700 rounded-tl-none'
                }`}
            >
                {!isCustomer && <p className={`text-xs font-semibold mb-1 ${isAgent ? 'text-green-900 dark:text-green-100' : 'text-gray-600 dark:text-gray-400'}`}>{isAgent ? 'Agent' : 'Bot'}</p>}
                <p className="text-sm break-words whitespace-pre-wrap">{message.content}</p>
                <span className={`text-[10px] block mt-1 ${isCustomer ? 'text-indigo-200' : 'text-gray-500 dark:text-gray-400'}`}>
                </span>
            </div>
        </div>
    );
};

// Agent's Input Form
const AgentChatInput: React.FC<{ onSend: (content: string) => void; ticketStatus: Ticket['status'] }> = ({ onSend, ticketStatus }) => {
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CustomerChatForm>({
        resolver: zodResolver(customerChatSchema),
    });

    const isDisabled = isSubmitting || ticketStatus === 'resolved';

    const handleFormSubmit = (data: CustomerChatForm) => {
        if (!isDisabled) {
            onSend(data.message);
            reset();
        }
    };

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="flex">
            <input
                {...register('message')}
                type="text"
                placeholder={isDisabled ? 'Ticket is resolved.' : 'Reply to customer...'}
                disabled={isDisabled}
                className="flex-grow p-3 border border-gray-300 dark:border-gray-600 rounded-l-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white disabled:opacity-60"
            />
            <button
                type="submit"
                disabled={isDisabled}
                className="px-4 py-3 bg-indigo-600 text-white rounded-r-lg hover:bg-indigo-700 transition duration-150 disabled:bg-indigo-400 flex items-center justify-center"
            >
                {isSubmitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <Send className="w-5 h-5" />
                )}
            </button>
            {errors.message && <p className="text-red-500 text-xs mt-1 absolute bottom-1 left-4">{errors.message.message}</p>}
        </form>
    );
};


export const ActiveChatPanel: React.FC<ActiveChatPanelProps> = ({ ticket }) => {
    const { user } = useAuth();
    const { dispatch, sendAgentMessage } = useChat();
    const messagesEndRef = useRef<HTMLDivElement>(null);


    // Scroll to bottom on new message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [ticket.messages.length]);

    const handleSend = (content: string) => {
        if (user?.id) {
            sendAgentMessage(user.id, ticket.id, content);
        }
    };
    
    const handleResolveTicket = () => {
        if(confirm(`Are you sure you want to resolve ticket ${ticket.id}?`)) {
            dispatch({
                type: 'UPDATE_TICKET_STATUS',
                payload: { ticketId: ticket.id, status: 'resolved' },
            });
            dispatch({ type: 'SET_ACTIVE_TICKET', payload: null }); // Clear active ticket
        }
    };

    // Placeholder for Quick Reply Logic
    const quickReplies = ['Thanks for reaching out! How can I help?', 'Please provide your application ID.', 'I need to check that with a senior agent.'];




    return (
        <div className="flex flex-col h-full">
            {/* Header / Top Bar */}
            <header className="p-4 border-b dark:border-gray-700 flex justify-between items-center bg-gray-100 dark:bg-gray-800">
                <div className="text-lg font-semibold dark:text-white">
                    Conversation: <span className="font-normal text-indigo-600 dark:text-indigo-400">{ticket.category}</span>
                </div>
                <div className="flex space-x-2">
                    <span className={`text-sm font-medium px-3 py-1 rounded-full capitalize ${ticket.status === 'resolved' ? 'bg-gray-300 text-gray-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {ticket.status}
                    </span>
                    {ticket.status !== 'resolved' && (
                        <button 
                            onClick={handleResolveTicket} 
                            className="text-sm px-3 py-1 rounded bg-red-500 text-white hover:bg-red-600 transition flex items-center"
                        >
                            <CheckCheck className="w-4 h-4 mr-1" /> Resolve
                        </button>
                    )}
                </div>
            </header>

            {/* Conversation Area */}
            <div className="flex-grow overflow-y-auto p-4 space-y-2 custom-scrollbar bg-gray-50 dark:bg-gray-900">
                {ticket.messages.map((msg, index) => (
                    <ChatBubble key={index} message={msg} />
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Bottom: Message Input & Agent Tools */}
            <div className="p-4 border-t dark:border-gray-700 bg-white dark:bg-gray-800">
                {/* Quick Reply Templates (Bonus 1) */}
                <div className="flex flex-wrap gap-2 mb-3">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center mr-1"><Tag className="w-3 h-3 mr-1"/>Quick Replies:</span>
                    {quickReplies.map((reply, index) => (
                        <button
                            key={index}
                            onClick={() => handleSend(reply)} // Sends the quick reply directly
                            className="text-xs px-2 py-1 rounded bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-800 dark:text-indigo-200 dark:hover:bg-indigo-700 transition"
                        >
                            {reply.substring(0, 20)}...
                        </button>
                    ))}
                </div>

                <AgentChatInput onSend={handleSend} ticketStatus={ticket.status} />
            </div>
        </div>
    );
};