import { z } from 'zod';

export type UserRole = 'customer' | 'agent';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  phone?: string;
  username?: string;
  password?: string;
}

export type MessageSource = 'bot' | 'customer' | 'agent' | 'system';
export type TicketStatus = 'open' | 'pending' | 'resolved' | 'escalated';
export type TicketPriority = 'low' | 'medium' | 'high';
export type LoanType = 'Business' | 'Personal' | 'MSME';

export interface Message {
  id: string;
  ticketId: string;
  content: string;
  source: MessageSource;
  timestamp: number;
}

export interface Ticket {
  id: string;
  customerId: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  messages: Message[];
  agentId: string | null;
  lastUpdated: number;
  internalNotes: string;
}

export const customerChatSchema = z.object({
  message: z.string().min(1, { message: 'Message cannot be empty.' }),
});

export type CustomerChatForm = z.infer<typeof customerChatSchema>;

export const loginSchema = z.object({
  identifier: z.string().min(1, { message: 'Phone or username is required' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

export type LoginForm = z.infer<typeof loginSchema>;