import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { AuthContext, type AuthContextType } from '@/contexts/AuthContext';
import { createInputId, createMostAssistantApi, isInputId, type Conversation, type Message, type Turn } from '@/services/mostAssistantApi';
import { getAuthSessionVersion, saveAuthToken } from '@/utils/authTokenStorage';
import { readPendingInput, savePendingInput } from './mostAssistantInput';
import AiAssistantPage from './AiAssistantPage';

vi.mock('@/utils/api', async (importOriginal) => ({ ...await importOriginal<typeof import('@/utils/api')>(), API_URL: 'https://api.example/api/v1/landing' }));
const permissions = vi.hoisted(() => ({ organizationId: 44, allowed: true }));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({
  permissions: { user_id: 7, organization_id: permissions.organizationId }, isLoaded: true, error: null,
  canAccess: (options: unknown) => {
    expect(options).toEqual({ permission: 'ai_assistant.chat', module: 'ai-assistant', interface: 'lk', requireAll: true });
    return permissions.allowed;
  },
}) }));
const base = 'https://api.example/api/v1/most-assistant';
const id = 'a1111111-1111-4111-8111-111111111111';
const turnId = 'b1111111-1111-4111-8111-111111111111';
const userMessageId = 'c1111111-1111-4111-8111-111111111111';
const answerId = 'd1111111-1111-4111-8111-111111111111';
const conversation: Conversation = { id, last_sequence: 0, created_at: '2026-12-20T08:00:00Z', updated_at: '2026-12-20T08:00:00Z' };
const message = (role: Message['role'], text: string, visibility = 'available'): Message => ({ id: role === 'user' ? userMessageId : answerId, conversation_id: id, turn_id: turnId, sequence: role === 'user' ? 1 : 2, role, text, visibility, delivery_ack_required: role === 'assistant' });
const auth = (organization = 44, token = 'token-lk'): AuthContextType => ({ user: { id: 7, current_organization_id: organization } as AuthContextType['user'], token, isAuthenticated: true, isLoading: false, login: vi.fn(), logout: vi.fn(), register: vi.fn(), fetchUser: vi.fn() });
const tree = (organization = 44, token = 'token-lk') => <AuthContext.Provider value={auth(organization, token)}><AiAssistantPage /></AuthContext.Provider>;
const ok = (data: unknown, status = 200) => HttpResponse.json({ success: true, data }, { status });
const server = setupServer();
let turns: Turn[];
let messages: Message[];
const createTurn = (inputId: string, state: Turn['state'] = 'running'): Turn => ({ id: turnId, conversation_id: id, input_id: inputId, state, terminal_reason: null });
const selectChat = async () => { fireEvent.click(await screen.findByRole('button', { name: /Беседа ·/ })); await screen.findByText('Введите вопрос, чтобы начать беседу.'); };
const fill = (text: string) => fireEvent.change(screen.getByLabelText('Вопрос помощнику'), { target: { value: text } });
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
  permissions.organizationId = 44;
  permissions.allowed = true;
  saveAuthToken('token-lk');
  turns = []; messages = [];
  server.use(
    http.get(`${base}/conversations`, ({ request }) => { expect(request.headers.get('authorization')).toBe('Bearer token-lk'); return ok([conversation]); }),
    http.get(`${base}/conversations/${id}/turns`, () => ok(turns)),
    http.get(`${base}/conversations/${id}/messages`, ({ request }) => { expect(new URL(request.url).searchParams.get('after_sequence')).toBe('0'); return ok(messages); }),
    http.get(`${base}/conversations/${id}/inputs/:inputId`, ({ params }) => { const turn = turns.find((item) => item.input_id === params.inputId); return turn ? ok(turn) : HttpResponse.json({}, { status: 404 }); }),
  );
});
afterEach(() => { cleanup(); sessionStorage.clear(); server.resetHandlers(); vi.unstubAllGlobals(); });
afterAll(() => server.close());

describe('Помощник МОСТ', () => {
  it('creates a UUIDv7 with the current timestamp', () => {
    const inputId = createInputId();
    expect(isInputId(inputId)).toBe(true);
    expect(Math.abs(parseInt(inputId.replace(/-/g, '').slice(0, 12), 16) - Date.now())).toBeLessThan(1000);
    expect(createInputId()).not.toBe(inputId);
  });

  it('creates a conversation through the LK API, displays text unchanged and sends ack after display', async () => {
    const question = '  Привет, МОСТ!\nКак дела?  ';
    const answer = 'Ответ модели.\n\nЕщё строка.';
    let acknowledged = false;
    server.use(
      http.get(`${base}/conversations`, () => ok([])),
      http.post(`${base}/conversations`, () => ok(conversation, 201)),
      http.post(`${base}/conversations/${id}/turns`, async ({ request }) => {
        expect(request.headers.get('authorization')).toBe('Bearer token-lk');
        const body = await request.json() as { assistant_input: { input_id: string; text: string } };
        expect(Object.keys(body.assistant_input).sort()).toEqual(['input_id', 'text']);
        expect(isInputId(body.assistant_input.input_id)).toBe(true);
        expect(body.assistant_input.text).toBe(question);
        const turn = createTurn(body.assistant_input.input_id, 'completed');
        turns = [turn]; messages = [message('user', question), message('assistant', answer)];
        return ok(turn, 201);
      }),
      http.post(`${base}/conversations/${id}/messages/${answerId}/ack`, () => {
        expect(screen.getByText('Ответ модели. Ещё строка.').textContent).toBe(answer);
        acknowledged = true;
        return ok({ acknowledged: true });
      }),
    );
    render(tree());
    await screen.findByText('У вас пока нет бесед.');
    fireEvent.click(screen.getByRole('button', { name: 'Новая беседа' }));
    await screen.findByText('Введите вопрос, чтобы начать беседу.');
    fill(question); send();
    expect((await screen.findByText('Ответ модели. Ещё строка.')).textContent).toBe(answer);
    await waitFor(() => expect(acknowledged).toBe(true));
  });

  it('recovers a lost accept response and does not send the same question twice', async () => {
    let sends = 0;
    server.use(http.post(`${base}/conversations/${id}/turns`, async ({ request }) => {
      sends++;
      const { assistant_input } = await request.json() as { assistant_input: { input_id: string; text: string } };
      turns = [createTurn(assistant_input.input_id, 'completed')];
      messages = [message('user', assistant_input.text), message('assistant', 'Получено')];
      return HttpResponse.error();
    }), http.post(`${base}/conversations/${id}/messages/${answerId}/ack`, () => ok({ acknowledged: true })));
    render(tree()); await selectChat(); fill('Вопрос'); send();
    await screen.findByText('Получено');
    expect(sends).toBe(1);
    await waitFor(() => expect(screen.getByLabelText('Вопрос помощнику')).toHaveValue(''));
  });

  it('reuses the exact input id and text after a transient network failure, then stops the turn', async () => {
    const received: Array<{ input_id: string; text: string }> = [];
    server.use(http.post(`${base}/conversations/${id}/turns`, async ({ request }) => {
      const { assistant_input } = await request.json() as { assistant_input: { input_id: string; text: string } };
      received.push(assistant_input);
      if (received.length === 1) return HttpResponse.error();
      turns = [createTurn(assistant_input.input_id)]; messages = [message('user', assistant_input.text)]; return ok(turns[0], 201);
    }), http.post(`${base}/conversations/${id}/turns/${turnId}/stop`, () => { turns = [{ ...turns[0], state: 'stopped' }]; return ok(turns[0]); }));
    render(tree()); await selectChat(); fill('Повторяемый вопрос'); send();
    const retry = await screen.findByRole('button', { name: 'Повторить отправку' });
    expect(screen.getByLabelText('Вопрос помощнику')).toHaveValue('Повторяемый вопрос');
    expect(Object.values(sessionStorage).join(' ')).not.toContain('Повторяемый вопрос');
    fireEvent.click(retry);
    fireEvent.click(await screen.findByRole('button', { name: 'Остановить' }));
    expect(await screen.findByText('Запрос остановлен.')).toBeInTheDocument();
    expect(received).toHaveLength(2); expect(received[1]).toEqual(received[0]);
  });

  it('recovers a pending input from its stored id on reentry without storing text or submitting', async () => {
    const inputId = createInputId();
    const scope = JSON.stringify([7, 44, getAuthSessionVersion()]);
    savePendingInput(scope, id, inputId);
    turns = [createTurn(inputId, 'completed')]; messages = [message('user', 'Сохранённый сервером вопрос')];
    render(tree());
    fireEvent.click(await screen.findByRole('button', { name: /Беседа ·/ }));
    await screen.findByText('Сохранённый сервером вопрос');
    expect(screen.queryByRole('button', { name: 'Повторить отправку' })).not.toBeInTheDocument();
    expect(sessionStorage.length).toBe(0);
  });

  it('hides revoked content, does not acknowledge it, and clears messages when access is denied', async () => {
    messages = [message('assistant', 'Недоступный секрет', 'revoked')];
    const view = render(tree());
    fireEvent.click(await screen.findByRole('button', { name: /Беседа ·/ }));
    await screen.findByText('Сообщение недоступно.');
    expect(screen.queryByText('Недоступный секрет')).not.toBeInTheDocument();
    server.use(http.get(`${base}/conversations`, () => HttpResponse.json({}, { status: 403 })));
    permissions.organizationId = 55;
    view.rerender(tree(55));
    expect(screen.queryByText('Сообщение недоступно.')).not.toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Помощник недоступен для вашей организации.');
  });

  it('rejects direct access without LK chat permission', async () => {
    permissions.allowed = false;
    server.use(http.get(`${base}/conversations`, () => { throw new Error('Forbidden page called API'); }));
    render(tree());
    expect(await screen.findByRole('alert')).toHaveTextContent('Помощник недоступен для вашей организации.');
  });

  it('drops a late reply from the previous organization', async () => {
    let release!: () => void;
    const responseGate = new Promise<void>((resolve) => { release = resolve; });
    let received = false;
    server.use(http.get(`${base}/conversations/${id}/messages`, async () => {
      received = true;
      await responseGate;
      return ok([message('assistant', 'Ответ предыдущей организации')]);
    }));
    const view = render(tree());
    fireEvent.click(await screen.findByRole('button', { name: /Беседа ·/ }));
    await waitFor(() => expect(received).toBe(true));
    server.use(http.get(`${base}/conversations`, () => ok([])));
    permissions.organizationId = 55;
    view.rerender(tree(55));
    await screen.findByText('У вас пока нет бесед.');
    await act(async () => release());
    expect(screen.queryByText('Ответ предыдущей организации')).not.toBeInTheDocument();
  });

  it('loads history through the sequence cursor without truncation', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ ...message('user', `Вопрос ${index}`), id: `c1111111-1111-4111-8111-${String(index).padStart(12, '0')}`, sequence: index + 1 }));
    const last = { ...message('assistant', 'Последний ответ'), sequence: 101 };
    const cursors: string[] = [];
    server.use(http.get(`${base}/conversations/${id}/messages`, ({ request }) => {
      const cursor = new URL(request.url).searchParams.get('after_sequence')!;
      cursors.push(cursor);
      return ok(cursor === '0' ? firstPage : [last]);
    }));
    const result = await createMostAssistantApi('token-lk').messages(id, new AbortController().signal);
    expect(cursors).toEqual(['0', '100']);
    expect(result).toHaveLength(101);
    expect(result[result.length - 1]?.text).toBe('Последний ответ');
  });

  it('aborts an unresponsive request at the transport deadline', async () => {
    vi.useFakeTimers();
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    }));
    try {
      const result = createMostAssistantApi('token-lk').conversations(new AbortController().signal).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(15_000);
      expect(await result).toMatchObject({ name: 'AbortError' });
    } finally {
      fetch.mockRestore();
      vi.useRealTimers();
    }
  });

  it('acknowledges only text that entered the visible viewport', async () => {
    let show: (() => void) | undefined;
    vi.stubGlobal('IntersectionObserver', class {
      constructor(private readonly callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        show = () => this.callback([{ target, isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      disconnect() {}
    });
    messages = [message('assistant', 'Показанный ответ')];
    let count = 0;
    server.use(http.post(`${base}/conversations/${id}/messages/${answerId}/ack`, () => { count++; return ok({ acknowledged: true }); }));
    render(tree());
    fireEvent.click(await screen.findByRole('button', { name: /Беседа ·/ }));
    await screen.findByText('Показанный ответ');
    await waitFor(() => expect(show).toBeTypeOf('function'));
    expect(count).toBe(0);
    act(() => show?.());
    await waitFor(() => expect(count).toBe(1));
  });

  it('keeps the selected chat and pending text when the JWT refreshes within the same session', async () => {
    const token = (revision: number) => `header.${btoa(JSON.stringify({ session_uuid: 'session-lk', revision }))}.signature`;
    const first = token(1);
    const second = token(2);
    saveAuthToken(first);
    const inputIds: string[] = [];
    server.use(http.get(`${base}/conversations`, () => ok([conversation])), http.post(`${base}/conversations/${id}/turns`, async ({ request }) => {
      const { assistant_input } = await request.json() as { assistant_input: { input_id: string; text: string } };
      expect(assistant_input.text).toBe('Вопрос из этой сессии');
      inputIds.push(assistant_input.input_id);
      if (inputIds.length === 1) return HttpResponse.error();
      expect(request.headers.get('authorization')).toBe(`Bearer ${second}`);
      turns = [createTurn(assistant_input.input_id, 'completed')];
      messages = [message('user', assistant_input.text)];
      return ok(turns[0], 201);
    }));
    const page = render(tree(44, first));
    await selectChat();
    fill('Вопрос из этой сессии'); send();
    await screen.findByRole('button', { name: 'Повторить отправку' });
    saveAuthToken(second);
    page.rerender(tree(44, first));
    expect(screen.getByLabelText('Вопрос помощнику')).toHaveValue('Вопрос из этой сессии');
    expect(screen.getByRole('button', { name: /Беседа ·/ })).toHaveAttribute('aria-pressed', 'true');
    page.rerender(tree(44, second));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Повторить отправку' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Повторить отправку' }));
    await screen.findByText('Вопрос из этой сессии');
    expect(inputIds).toHaveLength(2);
    expect(inputIds[1]).toBe(inputIds[0]);
  });

  const expiredPendingId = () => {
    const oldTime = Date.now() - 25 * 60 * 60 * 1000;
    const hex = oldTime.toString(16).padStart(12, '0');
    const expiredId = `${hex.slice(0, 8)}-${hex.slice(8)}-7111-8111-111111111111`;
    savePendingInput(JSON.stringify([7, 44, getAuthSessionVersion()]), id, expiredId);
    return expiredId;
  };

  it('restores an accepted turn when replay returns 410 and the input status returns 200', async () => {
    const expiredId = expiredPendingId();
    let posted = false;
    let checked = false;
    let resolveStatus!: () => void;
    const statusGate = new Promise<void>((resolve) => { resolveStatus = resolve; });
    const sent: string[] = [];
    server.use(
      http.post(`${base}/conversations/${id}/turns`, async ({ request }) => {
        const { assistant_input } = await request.json() as { assistant_input: { input_id: string; text: string } };
        sent.push(assistant_input.input_id);
        posted = true;
        return HttpResponse.json({}, { status: 410 });
      }),
      http.get(`${base}/conversations/${id}/inputs/${expiredId}`, async () => {
        if (!posted) return HttpResponse.json({}, { status: 404 });
        checked = true;
        await statusGate;
        turns = [createTurn(expiredId, 'completed')];
        messages = [message('user', 'Прежний вопрос'), message('assistant', 'Уже готовый ответ')];
        return ok(turns[0]);
      }),
      http.post(`${base}/conversations/${id}/messages/${answerId}/ack`, () => ok({ acknowledged: true })),
    );
    render(tree()); await selectChat();
    await screen.findByRole('button', { name: 'Повторить отправку' });
    fill('Прежний вопрос');
    fireEvent.click(screen.getByRole('button', { name: 'Повторить отправку' }));
    await waitFor(() => expect(checked).toBe(true));
    expect(screen.getByLabelText('Вопрос помощнику')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Отправить' })).toBeDisabled();
    expect(readPendingInput(JSON.stringify([7, 44, getAuthSessionVersion()]), id)).toBe(expiredId);
    await act(async () => resolveStatus());
    await screen.findByText('Уже готовый ответ');
    expect(sent).toEqual([expiredId]);
    expect(screen.getByLabelText('Вопрос помощнику')).toHaveValue('');
    expect(sessionStorage.length).toBe(0);
    expect(screen.queryByText(/Срок повторной отправки истёк/)).not.toBeInTheDocument();
  });

  it('keeps the input id and disables new submissions when status is unavailable after 410', async () => {
    const expiredId = expiredPendingId();
    let posted = false;
    const sent: string[] = [];
    server.use(
      http.post(`${base}/conversations/${id}/turns`, async ({ request }) => {
        const { assistant_input } = await request.json() as { assistant_input: { input_id: string; text: string } };
        sent.push(assistant_input.input_id);
        posted = true;
        return HttpResponse.json({}, { status: 410 });
      }),
      http.get(`${base}/conversations/${id}/inputs/${expiredId}`, () => HttpResponse.json({}, { status: posted ? 503 : 404 })),
    );
    render(tree()); await selectChat();
    await screen.findByRole('button', { name: 'Повторить отправку' });
    fill('Прежний вопрос');
    fireEvent.click(screen.getByRole('button', { name: 'Повторить отправку' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось связаться с помощником.');
    expect(sent).toEqual([expiredId]);
    expect(screen.getByLabelText('Вопрос помощнику')).toHaveValue('Прежний вопрос');
    expect(screen.getByLabelText('Вопрос помощнику')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Отправить' })).toBeDisabled();
    expect(readPendingInput(JSON.stringify([7, 44, getAuthSessionVersion()]), id)).toBe(expiredId);
  });

  it('clears an expired pending id only after a status 404 and lets the user explicitly submit a new question', async () => {
    const expiredId = expiredPendingId();
    const received: Array<{ input_id: string; text: string }> = [];
    let checkedAfterPost = false;
    let resolveStatus!: () => void;
    const statusGate = new Promise<void>((resolve) => { resolveStatus = resolve; });
    server.use(
      http.post(`${base}/conversations/${id}/turns`, async ({ request }) => {
        const { assistant_input } = await request.json() as { assistant_input: { input_id: string; text: string } };
        received.push(assistant_input);
        if (assistant_input.input_id === expiredId) return HttpResponse.json({}, { status: 410 });
        turns = [createTurn(assistant_input.input_id, 'completed')]; messages = [message('user', assistant_input.text)];
        return ok(turns[0], 201);
      }),
      http.get(`${base}/conversations/${id}/inputs/${expiredId}`, async () => {
        if (received.length > 0) {
          checkedAfterPost = true;
          await statusGate;
        }
        return HttpResponse.json({}, { status: 404 });
      }),
    );
    render(tree()); await selectChat();
    await screen.findByRole('button', { name: 'Повторить отправку' });
    fill('Прежний вопрос');
    fireEvent.click(screen.getByRole('button', { name: 'Повторить отправку' }));
    await waitFor(() => expect(checkedAfterPost).toBe(true));
    expect(screen.getByLabelText('Вопрос помощнику')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Отправить' })).toBeDisabled();
    expect(readPendingInput(JSON.stringify([7, 44, getAuthSessionVersion()]), id)).toBe(expiredId);
    await act(async () => resolveStatus());
    expect(await screen.findByRole('alert')).toHaveTextContent('Срок повторной отправки истёк.');
    expect(received).toEqual([{ input_id: expiredId, text: 'Прежний вопрос' }]);
    expect(screen.getByLabelText('Вопрос помощнику')).toHaveValue('Прежний вопрос');
    expect(screen.getByLabelText('Вопрос помощнику')).toBeEnabled();
    expect(sessionStorage.length).toBe(0);
    fill('Новый вопрос'); send();
    await screen.findByText('Новый вопрос');
    expect(received).toHaveLength(2);
    expect(received[1].input_id).not.toBe(expiredId);
    expect(isInputId(received[1].input_id)).toBe(true);
    expect(received[1].text).toBe('Новый вопрос');
  });
});
