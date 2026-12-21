import { API_URL, authorizedFetch } from '@/utils/api';
import { getAuthSessionId, getAuthToken } from '@/utils/authTokenStorage';

export interface Conversation {
  id: string;
  last_sequence: number;
  created_at: string;
  updated_at: string;
}

export interface Turn {
  id: string;
  conversation_id: string;
  input_id: string;
  state: 'accepted' | 'queued' | 'ready' | 'running' | 'paused' | 'completed' | 'failed' | 'denied' | 'expired' | 'stopped';
  terminal_reason: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  turn_id: string;
  sequence: number;
  role: 'user' | 'assistant';
  text: string | null;
  visibility: string;
  delivery_ack_required: boolean;
}

interface LandingResponse<T> {
  success: boolean;
  data: T;
}

export class MostAssistantError extends Error {
  constructor(public readonly status: number) { super('Не удалось выполнить запрос к помощнику.'); }
}

export const isAccessError = (error: unknown) => error instanceof MostAssistantError && [401, 403, 404].includes(error.status);
export const isActiveTurn = (turn: Turn) => ['accepted', 'queued', 'ready', 'running', 'paused'].includes(turn.state);

export function createInputId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let timestamp = Date.now();
  for (let index = 5; index >= 0; index--) {
    bytes[index] = timestamp % 256;
    timestamp = Math.floor(timestamp / 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const isInputId = (id: unknown): id is string => typeof id === 'string'
  && /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

const isUuid = (id: unknown): id is string => typeof id === 'string'
  && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
const baseUrl = API_URL.replace(/\/landing$/, '') + '/most-assistant';
const turnStates = new Set<Turn['state']>(['accepted', 'queued', 'ready', 'running', 'paused', 'completed', 'failed', 'denied', 'expired', 'stopped']);

const validConversation = (conversation: Conversation) => Boolean(conversation && isUuid(conversation.id) && Number.isSafeInteger(conversation.last_sequence) && typeof conversation.created_at === 'string');
const validTurn = (turn: Turn, conversationId: string) => Boolean(turn && isUuid(turn.id) && turn.conversation_id === conversationId && isInputId(turn.input_id) && turnStates.has(turn.state));
const conversationPath = (id: string) => {
  if (!isUuid(id)) throw new MostAssistantError(404);
  return `/conversations/${id}`;
};

export const createMostAssistantApi = (token: string) => {
  const sessionId = getAuthSessionId(token);
  const request = async <T>(path: string, signal: AbortSignal, method = 'GET', body?: unknown): Promise<T> => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, 15_000);
    try {
      const currentToken = getAuthToken();
      if (!currentToken || (currentToken !== token && (!sessionId || getAuthSessionId(currentToken) !== sessionId))) throw new MostAssistantError(401);
      const response = await authorizedFetch(`${baseUrl}${path}`, {
        method, signal: controller.signal, redirect: 'error', cache: 'no-store',
        headers: { Accept: 'application/json', ...(body !== undefined && { 'Content-Type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!response.ok) throw new MostAssistantError(response.status);
      const payload: LandingResponse<T> = await response.json();
      if (payload.success !== true || payload.data === undefined || payload.data === null) throw new MostAssistantError(0);
      return payload.data;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  };

  const array = async <T>(path: string, signal: AbortSignal): Promise<T[]> => {
    const data = await request<T[]>(path, signal);
    if (!Array.isArray(data)) throw new MostAssistantError(0);
    return data;
  };

  return {
    conversations: async (signal: AbortSignal) => {
      const items = await array<Conversation>('/conversations', signal);
      if (!items.every(validConversation)) throw new MostAssistantError(0);
      return items;
    },
    create: async (signal: AbortSignal) => {
      const item = await request<Conversation>('/conversations', signal, 'POST', {});
      if (!validConversation(item)) throw new MostAssistantError(0);
      return item;
    },
    turns: async (id: string, signal: AbortSignal) => {
      const items = await array<Turn>(`${conversationPath(id)}/turns`, signal);
      if (!items.every((item) => validTurn(item, id))) throw new MostAssistantError(0);
      return items;
    },
    inputStatus: async (id: string, inputId: string, signal: AbortSignal) => {
      const item = await request<Turn>(`${conversationPath(id)}/inputs/${inputId}`, signal);
      if (!validTurn(item, id) || item.input_id !== inputId) throw new MostAssistantError(0);
      return item;
    },
    send: (id: string, inputId: string, text: string, signal: AbortSignal) => request<Turn>(`${conversationPath(id)}/turns`, signal, 'POST', { assistant_input: { input_id: inputId, text } }),
    stop: (id: string, turnId: string, signal: AbortSignal) => request<Turn>(`${conversationPath(id)}/turns/${turnId}/stop`, signal, 'POST', {}),
    acknowledge: (id: string, messageId: string, signal: AbortSignal) => request<{ acknowledged: boolean }>(`${conversationPath(id)}/messages/${messageId}/ack`, signal, 'POST', {}),
    messages: async (id: string, signal: AbortSignal) => {
      const messages: Message[] = [];
      let cursor = 0;
      for (;;) {
        const page = await array<Message>(`${conversationPath(id)}/messages?after_sequence=${cursor}&limit=100`, signal);
        for (const message of page) {
          if (!message || message.conversation_id !== id || !isUuid(message.id) || !isUuid(message.turn_id) || !['user', 'assistant'].includes(message.role) || !Number.isSafeInteger(message.sequence) || message.sequence <= cursor) throw new MostAssistantError(0);
          cursor = message.sequence;
          messages.push(message);
        }
        if (page.length < 100) return messages;
      }
    },
  };
};

export type MostAssistantApi = ReturnType<typeof createMostAssistantApi>;
