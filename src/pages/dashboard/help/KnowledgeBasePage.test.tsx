import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { AuthContext, type AuthContextType } from '@/contexts/AuthContext';
import type { KnowledgeArticleSummary } from '@/types/knowledgeHub';
import { clearAuthToken, saveAuthToken } from '@/utils/authTokenStorage';
import KnowledgeBasePage from './KnowledgeBasePage';

const assistantAccess = vi.hoisted(() => ({ allowed: true }));
vi.mock('@/hooks/useMostAssistantAccess', () => ({ useMostAssistantAccess: () => ({ ready: true, allowed: assistantAccess.allowed }) }));

const summary: KnowledgeArticleSummary = { id: 1, title: 'Как пригласить сотрудника', slug: 'invite-user', kind: 'article', kind_label: 'Статья', status: 'published', excerpt: 'Инструкция', parent_id: null, depth: 0, audiences: [], surfaces: ['lk'], module_slugs: [], context_keys: [], category: null, tags: [], release_version: null, release_date: null, published_at: null, reading_time: 1, is_featured: false, is_pinned: false };
const response = (data: unknown) => HttpResponse.json({ success: true, data });
const auth: AuthContextType = { user: { id: 7, current_organization_id: 44 } as AuthContextType['user'], token: 'token', isAuthenticated: true, isLoading: false, login: vi.fn(), logout: vi.fn(), register: vi.fn(), fetchUser: vi.fn() };
const server = setupServer(http.options('*', () => new HttpResponse(null, { status: 204 })));
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => { assistantAccess.allowed = true; });
afterEach(() => { cleanup(); server.resetHandlers(); clearAuthToken(); });
afterAll(() => server.close());
const renderPage = (path = '/dashboard/help/knowledge') => {
  saveAuthToken(auth.token);
  return render(<AuthContext.Provider value={auth}><MemoryRouter initialEntries={[path]}><KnowledgeBasePage /></MemoryRouter></AuthContext.Provider>);
};

describe('Инструкции', () => {
  it('uses the article catalog, search and stable links without a generation endpoint', async () => {
    server.use(http.get('*/knowledge-hub/articles', ({ request }) => {
      expect(request.headers.get('authorization')).toBe('Bearer token');
      return response([summary]);
    }), http.get('*/knowledge-hub/search', ({ request }) => {
      expect(request.headers.get('authorization')).toBe('Bearer token');
      expect(new URL(request.url).searchParams.get('q')).toBe('сотрудники'); return response([{ ...summary, title: 'Сотрудники' }]);
    }));
    renderPage();
    const article = await screen.findByRole('link', { name: 'Открыть' });
    expect(article).toHaveAttribute('href', '/dashboard/help/knowledge/invite-user');
    const search = screen.getByRole('textbox', { name: 'Поиск по инструкциям' });
    expect(screen.getByRole('heading', { name: 'Инструкции', level: 1 }).compareDocumentPosition(search)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(search.compareDocumentPosition(article)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole('link', { name: 'Открыть помощника МОСТ' })).toHaveAttribute('href', '/dashboard/assistant');
    fireEvent.change(screen.getByRole('textbox', { name: 'Поиск по инструкциям' }), { target: { value: 'сотрудники' } });
    fireEvent.click(screen.getByRole('button', { name: 'Найти' }));
    await screen.findByRole('heading', { name: 'Сотрудники' });
  });

  it('uses the existing context key to retrieve applicable articles', async () => {
    server.use(http.get('*/knowledge-hub/context', ({ request }) => {
      expect(request.headers.get('authorization')).toBe('Bearer token');
      expect(new URL(request.url).searchParams.get('context_key')).toBe('team'); return response({ primary: summary, suggested: [summary] });
    }));
    renderPage('/dashboard/help/knowledge?context_key=team');
    expect(await screen.findAllByRole('heading', { name: 'Как пригласить сотрудника' })).toHaveLength(1);
  });

  it('keeps the search draft when the same JWT session refreshes', async () => {
    const token = (revision: number) => `header.${btoa(JSON.stringify({ session_uuid: 'knowledge-lk', revision }))}.signature`;
    const first = token(1);
    const second = token(2);
    const tree = (authToken: string) => <AuthContext.Provider value={{ ...auth, token: authToken }}><MemoryRouter><KnowledgeBasePage /></MemoryRouter></AuthContext.Provider>;
    server.use(http.get('*/knowledge-hub/articles', () => response([summary])));
    saveAuthToken(first);
    const page = render(tree(first));
    await screen.findByRole('heading', { name: summary.title });
    fireEvent.change(screen.getByRole('textbox', { name: 'Поиск по инструкциям' }), { target: { value: 'Сотрудники' } });
    saveAuthToken(second);
    page.rerender(tree(second));
    expect(screen.getByRole('textbox', { name: 'Поиск по инструкциям' })).toHaveValue('Сотрудники');
  });

  it.each([403, 404])('shows access refusal %s without calling a generation API', async (status) => {
    assistantAccess.allowed = false;
    server.use(http.get('*/knowledge-hub/articles', () => HttpResponse.json({ success: false }, { status })));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Инструкции недоступны для вашей организации.');
    expect(screen.queryByText('Инструкции не найдены.')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Открыть помощника МОСТ' })).not.toBeInTheDocument();
  });

  it('keeps the catalog available when the user has no chat permission', async () => {
    assistantAccess.allowed = false;
    server.use(http.get('*/knowledge-hub/articles', () => response([summary])));
    renderPage();
    expect(await screen.findByRole('heading', { name: summary.title })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Открыть помощника МОСТ' })).not.toBeInTheDocument();
  });
});
