'use client';

import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { Ticket, Message, TicketStatus, TicketPriority } from '@/lib/types'; // (Ensure these are correct)
import { loadFromLocalStorage, saveToLocalStorage } from '@/lib/utils'; // (Ensure these are correct)

const getBotResponse = (lastMessage: string, ticketCategory: string): { response: string; category: string } => {
  const lowerCaseMessage = lastMessage.toLowerCase();
  let botResponse = "I'm sorry, I didn't quite catch that. Can you rephrase or select an option like 'Loan Help', 'Documents', or 'Status Check'?";
  let newCategory = ticketCategory;

  if (lowerCaseMessage.includes('loan') || lowerCaseMessage.includes('apply')) {
    botResponse = "I can certainly help with loans! Are you interested in Business Personal, or MSME loans? Please specify.";
    newCategory = 'Loan Application Help';
  } else if (lowerCaseMessage.includes('document') || lowerCaseMessage.includes('require')) {
    botResponse = "For Document Requirements, please tell me the type of loan you are applying for (e.g., Business or Personal).";
    newCategory = 'Document Requirements';
  } else if (lowerCaseMessage.includes('status') || lowerCaseMessage.includes('check')) {
    botResponse = 'To check your Application Status, please provide your 10-digit Application ID.';
    newCategory = 'Application Status';
  } else if (lowerCaseMessage.includes('human') || lowerCaseMessage.includes('agent') || lowerCaseMessage.includes('speak')) {
    botResponse = 'I understand. I am creating a support ticket for you. An agent will take over this chat shortly.';
    newCategory = 'Escalation Request';
  }

  if (newCategory === 'Application Status' && lastMessage.match(/\d{10}/)) {
    botResponse = `Thanks! I see application ID ${lastMessage.match(/\d{10}/)?.[0]} is currently Under Review. Timeline: 2-3 business days.`;
  }

  return { response: botResponse, category: newCategory };
};

interface ChatState {
  tickets: Ticket[];
  activeTicketId: string | null;
}

// MODIFIED: Added UPDATE_INTERNAL_NOTES action
type ChatAction =
  | { type: 'LOAD_STATE'; payload: ChatState }
  | {
    type: 'CREATE_NEW_TICKET';
    payload: Omit<Ticket, 'id' | 'messages' | 'lastUpdated'> & {
      initialMessage: Omit<Message, 'id' | 'ticketId'>;
    };
  }
  | { type: 'ADD_MESSAGE'; payload: { ticketId: string; message: Omit<Message, 'id'> } }
  | { type: 'SET_ACTIVE_TICKET'; payload: string | null }
  | { type: 'UPDATE_TICKET_CATEGORY'; payload: { ticketId: string; category: string } }
  | { type: 'UPDATE_INTERNAL_NOTES'; payload: { ticketId: string; notes: string } } // <-- NEW ACTION TYPE
  | {
    type: 'UPDATE_TICKET_STATUS';
    payload: { ticketId: string; status: TicketStatus; agentId?: string | null };
  };

const CHAT_STORAGE_KEY = 'krux_chat_state';

const initialState: ChatState = {
  tickets: [],
  activeTicketId: null,
};

const chatReducer = (state: ChatState, action: ChatAction): ChatState => {
  switch (action.type) {
    case 'LOAD_STATE':
      return action.payload;

    // ... (Existing CREATE_NEW_TICKET, ADD_MESSAGE, SET_ACTIVE_TICKET, UPDATE_TICKET_CATEGORY)

    case 'CREATE_NEW_TICKET': {
      const newTicketId = `TICKET-${Date.now()}`;
      const newMessageId = `MSG-${Date.now()}-1`;
      const initialMessage: Message = {
        ...action.payload.initialMessage,
        id: newMessageId,
        ticketId: newTicketId,
      };
      const newTicket: Ticket = {
        // NOTE: Assuming Ticket interface now includes internalNotes
        ...action.payload,
        id: newTicketId,
        messages: [initialMessage],
        lastUpdated: Date.now(),
        agentId: null,
        priority: 'low',
        internalNotes: '', // Initialize notes as empty string
      };
      return {
        ...state,
        tickets: [...state.tickets, newTicket],
        activeTicketId: newTicketId,
      };
    }

    case 'ADD_MESSAGE': {
      const { ticketId, message: newMessagePayload } = action.payload;
      const ticketIndex = state.tickets.findIndex((t) => t.id === ticketId);
      if (ticketIndex === -1) return state;

      const newMessage: Message = {
        ...newMessagePayload,
        id: `MSG-${Date.now()}-${Math.random()}`,
        ticketId,
      };

      const updatedTickets = [...state.tickets];
      const updatedTicket = {
        ...updatedTickets[ticketIndex],
        messages: [...updatedTickets[ticketIndex].messages, newMessage],
        lastUpdated: Date.now(),
      };
      updatedTickets[ticketIndex] = updatedTicket;

      return { ...state, tickets: updatedTickets };
    }

    case 'SET_ACTIVE_TICKET':
      return { ...state, activeTicketId: action.payload };

    case 'UPDATE_TICKET_CATEGORY': {
      const { ticketId, category } = action.payload;
      const idx = state.tickets.findIndex((t) => t.id === ticketId);
      if (idx === -1) return state;

      const updatedTickets = [...state.tickets];
      updatedTickets[idx] = {
        ...updatedTickets[idx],
        category,
        lastUpdated: Date.now(),
      };
      return { ...state, tickets: updatedTickets };
    }

    // <-- NEW ACTION LOGIC -->
    case 'UPDATE_INTERNAL_NOTES': {
      const { ticketId, notes } = action.payload;
      const idx = state.tickets.findIndex((t) => t.id === ticketId);
      if (idx === -1) return state;

      const updatedTickets = [...state.tickets];
      updatedTickets[idx] = {
        ...updatedTickets[idx],
        internalNotes: notes, // Update the notes content
        // Note: We don't necessarily update lastUpdated here as it's an internal change
      };
      return { ...state, tickets: updatedTickets };
    }
    // <-- END NEW ACTION LOGIC -->

    case 'UPDATE_TICKET_STATUS': {
      const { ticketId, status, agentId } = action.payload;
      const idx = state.tickets.findIndex((t) => t.id === ticketId);
      if (idx === -1) return state;

      const updatedTickets = [...state.tickets];
      updatedTickets[idx] = {
        ...updatedTickets[idx],
        status,
        agentId: agentId !== undefined ? agentId : updatedTickets[idx].agentId,
        lastUpdated: Date.now(),
      };
      return { ...state, tickets: updatedTickets };
    }

    default:
      return state;
  }
};

interface ChatContextType extends ChatState {
  dispatch: React.Dispatch<ChatAction>;
  sendCustomerMessage: (userId: string, content: string, ticketId?: string) => void;
  sendAgentMessage: (agentId: string, ticketId: string, content: string) => void;
  updateInternalNotes: (ticketId: string, notes: string) => void; // <-- NEW EXPOSED FUNCTION
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {

  const [state, dispatch] = useReducer(chatReducer, initialState, (init) => {
    const saved = loadFromLocalStorage<ChatState>(CHAT_STORAGE_KEY, init);
    if (!saved.tickets) saved.tickets = [];
    return saved;
  });

  useEffect(() => {
    saveToLocalStorage(CHAT_STORAGE_KEY, state);
  }, [state]);

  useEffect(() => {
    const saved = loadFromLocalStorage<ChatState>(CHAT_STORAGE_KEY, initialState);
    dispatch({ type: 'LOAD_STATE', payload: saved });
  }, []);

  // <-- NEW FUNCTIONALITY -->
  const updateInternalNotes = useCallback((ticketId: string, notes: string) => {
    dispatch({ type: 'UPDATE_INTERNAL_NOTES', payload: { ticketId, notes } });
  }, []);
  // <-- END NEW FUNCTIONALITY -->

  const sendCustomerMessage = useCallback(
    (customerId: string, content: string, existingTicketId?: string) => {
      let currentTicketId = existingTicketId;
      const customerMessage = {
        content,
        source: 'customer' as const,
      };

      // 1. Determine if a new ticket needs to be created or if we use an existing one
      if (!currentTicketId) {
        const existing = state.tickets.find(
          (t) => t.customerId === customerId && t.status !== 'resolved'
        );

        if (existing) {
          currentTicketId = existing.id;
        } else {
          // Case: NEW TICKET
          // NOTE: We need a unique ID we can rely on immediately.
          // For this mock, we predict the ID generated in the reducer.
          const predictedNewTicketId = `TICKET-${Date.now()}`;

          const newTicketBase = {
            customerId,
            category: 'General Inquiry',
            status: 'open' as TicketStatus,
            priority: 'low' as TicketPriority,
            agentId: null as string | null,
          };

          dispatch({
            type: 'CREATE_NEW_TICKET',
            payload: {
              ...newTicketBase,
              initialMessage: customerMessage, // Customer message is part of ticket creation
            },
          });

          // Set currentTicketId to the predicted ID for the bot logic below
          currentTicketId = predictedNewTicketId;
        }
      }

      // 2. If it's an existing ticket, dispatch the customer's message
      if (currentTicketId && currentTicketId !== `TICKET-${Date.now()}`) { // Avoid double-dispatch on new ticket
        dispatch({
          type: 'ADD_MESSAGE',
          payload: {
            ticketId: currentTicketId!,
            message: customerMessage,
          },
        });
      }

      const currentTicket = state.tickets.find((t) => t.id === currentTicketId);

      // Handle the case where the ticket was brand new, and we need default category for bot response
      const ticketCategory = currentTicket ? currentTicket.category : 'General Inquiry';
      const isAgentAssigned = currentTicket ? currentTicket.agentId : false;

      // 3. If an agent is assigned, don't send bot responses
      if (isAgentAssigned) {
        return;
      }

      // 4. Bot Logic and Dispatch
      const { response: botResponse, category: newCategory } = getBotResponse(
        content,
        ticketCategory
      );

      if (newCategory !== ticketCategory && currentTicket) {
        dispatch({
          type: 'UPDATE_TICKET_CATEGORY',
          payload: { ticketId: currentTicketId!, category: newCategory },
        });
      }

      // Schedule the bot's reply
      setTimeout(() => {
        dispatch({
          type: 'ADD_MESSAGE',
          payload: {
            ticketId: currentTicketId!,
            message: {
              content: botResponse,
              source: 'bot',
            },
          },
        });
      }, 1000 + Math.random() * 500);
    },
  );

  const sendAgentMessage = useCallback(
    (agentId: string, ticketId: string, content: string) => {
      dispatch({
        type: 'ADD_MESSAGE',
        payload: {
          ticketId,
          message: {
            content,
            source: 'agent',
          },
        },
      });

      const ticket = state.tickets.find((t) => t.id === ticketId);
      if (ticket && ticket.status !== 'resolved' && ticket.agentId !== agentId) {
        dispatch({
          type: 'UPDATE_TICKET_STATUS',
          payload: { ticketId, status: 'pending', agentId },
        });
      }
    },
    [state.tickets]
  );

  const value: ChatContextType = {
    tickets: state.tickets,
    activeTicketId: state.activeTicketId,
    dispatch,
    sendCustomerMessage,
    sendAgentMessage,
    updateInternalNotes, // <-- EXPOSED
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChat = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};