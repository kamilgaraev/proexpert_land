import { isInputId } from '@/services/mostAssistantApi';

const key = (scope: string, conversationId: string) => `most.chat.input:${scope}:${conversationId}`;

export function readPendingInput(scope: string, conversationId: string): string | null {
  try {
    const value = sessionStorage.getItem(key(scope, conversationId));
    return isInputId(value) ? value : null;
  } catch { return null; }
}

export function savePendingInput(scope: string, conversationId: string, inputId: string | null) {
  try {
    if (inputId === null) sessionStorage.removeItem(key(scope, conversationId));
    else sessionStorage.setItem(key(scope, conversationId), inputId);
  } catch {}
}
