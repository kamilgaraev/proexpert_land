import { useContext, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { isAxiosError } from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KnowledgeArticleCard } from '@/components/support/KnowledgeArticleCard';
import { AuthContext } from '@/contexts/AuthContext';
import { useMostAssistantAccess } from '@/hooks/useMostAssistantAccess';
import { getAuthSessionId, getAuthSessionVersion } from '@/utils/authTokenStorage';
import { knowledgeHubApi } from '@/utils/knowledgeHubApi';
import { encodeKnowledgeArticleSlug, isKnowledgeArticleSlug, KNOWLEDGE_ARTICLES_PATH } from '@/utils/knowledgeArticleRoutes';
import type { KnowledgeArticleSummary } from '@/types/knowledgeHub';

function KnowledgeCatalog({ contextKey, canChat }: { contextKey?: string; canChat: boolean }) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [items, setItems] = useState<KnowledgeArticleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (contextKey && !search) {
          const result = await knowledgeHubApi.getContextHelp({ context_key: contextKey }, controller.signal);
          if (!controller.signal.aborted) {
            setItems([...new Map([...(result.primary ? [result.primary] : []), ...result.suggested].map((item) => [item.id, item])).values()]);
            setLastPage(1);
          }
        } else {
          const filters = { page, per_page: 20 };
          const result = search ? await knowledgeHubApi.searchArticles({ ...filters, q: search }, controller.signal) : await knowledgeHubApi.getArticles(filters, controller.signal);
          if (!controller.signal.aborted) { setItems(result.data); setLastPage(result.meta.last_page); }
        }
      } catch (failure) {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(isAxiosError(failure) && [401, 403, 404].includes(failure.response?.status ?? 0)
            ? 'Инструкции недоступны для вашей организации.'
            : 'Не удалось загрузить инструкции.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [contextKey, search, page, revision]);

  const submit = (event: FormEvent) => { event.preventDefault(); setSearch(query.trim()); setPage(1); };
  return <div className="mx-auto max-w-5xl space-y-6 pb-16">
    <header className="space-y-3">
      <BookOpen className="h-8 w-8 text-primary" aria-hidden="true" />
      <h1 className="text-3xl font-bold">Инструкции</h1>
      <p className="text-muted-foreground">Найдите руководство по работе в МОСТ.</p>
      {canChat && <Button variant="outline" asChild><Link to="/dashboard/assistant">Открыть помощника МОСТ</Link></Button>}
      {contextKey && <p><Link className="text-primary underline" to={KNOWLEDGE_ARTICLES_PATH}>Все инструкции</Link></p>}
    </header>
    <form className="flex gap-3" onSubmit={submit}>
      <Input aria-label="Поиск по инструкциям" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Поиск по базе знаний" />
      <Button type="submit" className="gap-2"><Search className="h-4 w-4" />Найти</Button>
    </form>
    {loading ? <p role="status">Загрузка инструкций…</p> : error ? <div className="space-y-3"><p role="alert">{error}</p><Button variant="outline" onClick={() => setRevision((value) => value + 1)}>Повторить загрузку</Button></div> : <>
      {items.length === 0 && <p className="text-muted-foreground">Инструкции не найдены.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {items.filter((item) => isKnowledgeArticleSlug(item.slug)).map((item) => <KnowledgeArticleCard key={item.id} article={item} to={`${KNOWLEDGE_ARTICLES_PATH}/${encodeKnowledgeArticleSlug(item.slug)}`} />)}
      </div>
      {lastPage > 1 && <div className="flex items-center gap-3"><Button disabled={page <= 1} variant="outline" onClick={() => setPage((value) => value - 1)}>Назад</Button><span>Страница {page} из {lastPage}</span><Button disabled={page >= lastPage} variant="outline" onClick={() => setPage((value) => value + 1)}>Далее</Button></div>}
    </>}
  </div>;
}

export default function KnowledgeBasePage() {
  const [params] = useSearchParams();
  const contextKey = params.get('context_key')?.slice(0, 120) || undefined;
  const { user, token } = useContext(AuthContext);
  const access = useMostAssistantAccess();
  if (!user?.id || !user.current_organization_id || !token) return <p role="alert">Инструкции доступны после входа и выбора организации.</p>;
  return <KnowledgeCatalog key={JSON.stringify([user.id, user.current_organization_id, getAuthSessionId(token) ?? getAuthSessionVersion(), contextKey])} contextKey={contextKey} canChat={access.allowed} />;
}
