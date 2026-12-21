import { useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Bot, Plus, Send, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthContext } from '@/contexts/AuthContext';
import { useMostAssistantAccess } from '@/hooks/useMostAssistantAccess';
import { getAuthSessionId, getAuthSessionVersion } from '@/utils/authTokenStorage';
import { createInputId, createMostAssistantApi, isAccessError, isActiveTurn, MostAssistantError, type Conversation, type Message, type MostAssistantApi, type Turn } from '@/services/mostAssistantApi';
import { readPendingInput, savePendingInput } from './mostAssistantInput';

const deniedText = 'У вас нет доступа к этой беседе.';
const unavailableText = 'Не удалось связаться с помощником. Проверьте подключение.';
const statusLabels: Record<Turn['state'], string> = {
  accepted: 'Вопрос принят', queued: 'В очереди', ready: 'Ожидает обработки', running: 'Готовит ответ', paused: 'Работа приостановлена',
  completed: 'Ответ готов', failed: 'Не удалось подготовить ответ.', denied: 'Доступ к обработке вопроса отозван.',
  expired: 'Время обработки истекло.', stopped: 'Запрос остановлен.',
};

const displayedText = (message: Message) => message.visibility === 'available' && typeof message.text === 'string' && message.text.length > 0;

function ChatMessage({ message, turn, stop }: { message: Message; turn?: Turn; stop: (turn: Turn) => void }) {
  const user = message.role === 'user';
  return <article data-message-id={message.id} className={`max-w-full space-y-2 rounded-xl p-4 ${user ? 'ml-auto bg-primary/10' : 'mr-auto bg-muted'}`}>
    <h3 className="text-xs font-medium text-muted-foreground">{user ? 'Вы' : 'Помощник МОСТ'}</h3>
    <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{displayedText(message) ? message.text : 'Сообщение недоступно.'}</p>
    {user && turn && turn.state !== 'completed' && <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>{statusLabels[turn.state]}</span>
      {isActiveTurn(turn) && <Button variant="outline" size="sm" onClick={() => stop(turn)}><Square className="mr-2 h-3 w-3" />Остановить</Button>}
    </div>}
  </article>;
}

function ConversationView({ api, id, scope, onDenied, pendingInputs }: { api: MostAssistantApi; id: string; scope: string; onDenied: () => void; pendingInputs: Map<string, { id: string; text: string }> }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState(() => pendingInputs.get(id)?.text ?? '');
  const [pendingId, setPendingId] = useState(() => pendingInputs.get(id)?.id ?? readPendingInput(scope, id));
  const [canRetry, setCanRetry] = useState(false);
  const [rejectedInput, setRejectedInput] = useState<{ id: string; status: 410 | 422 } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);
  const request = useRef<AbortController | null>(null);
  const polling = useRef<AbortController | null>(null);
  const acknowledged = useRef(new Set<string>());
  const transcript = useRef<HTMLDivElement>(null);
  const nearEnd = useRef(true);
  const sentText = useRef<string | null>(pendingInputs.get(id)?.text ?? null);
  const active = turns.some(isActiveTurn);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (busy || denied) return;
    const controller = new AbortController();
    polling.current = controller;
    let timer: ReturnType<typeof setTimeout>;
    let delay = 2500;
    const refresh = async () => {
      try {
        const nextTurns = await api.turns(id, controller.signal);

        let resolvedInput: Turn | null = null;
        if (pendingId) {
          try { resolvedInput = await api.inputStatus(id, pendingId, controller.signal); }
          catch (failure) {
            if (!(failure instanceof MostAssistantError && failure.status === 404)) throw failure;
            resolvedInput = nextTurns.find((turn) => turn.input_id === pendingId) ?? null;
          }
        }
        const nextMessages = await api.messages(id, controller.signal);
        if (controller.signal.aborted) return;
        const hydratedTurns = resolvedInput ? [resolvedInput, ...nextTurns.filter((turn) => turn.id !== resolvedInput?.id)] : nextTurns;
        delay = pendingId || hydratedTurns.some(isActiveTurn) ? 2500 : 15000;
        setTurns(hydratedTurns);
        setMessages(nextMessages);
        setLoaded(true);
        const rejected = pendingId && rejectedInput?.id === pendingId ? rejectedInput : null;
        setCanRetry(Boolean(pendingId && !resolvedInput && !rejected));
        if (resolvedInput || rejected) {
          savePendingInput(scope, id, null);
          setPendingId(null);
          setRejectedInput(null);
          sentText.current = null;
          pendingInputs.delete(id);
          if (resolvedInput) setDraft('');
          else setError(rejected?.status === 422 ? 'Проверьте текст вопроса и повторите отправку.' : 'Срок повторной отправки истёк. Сервер не принял вопрос. Вы можете отправить новый вопрос.');
        }
        setError((current) => current === unavailableText ? '' : current);
      } catch (failure) {
        if (controller.signal.aborted) return;
        if (isAccessError(failure)) {
          setMessages([]);
          setTurns([]);
          setDraft('');
          pendingInputs.delete(id);
          setDenied(true);
          onDenied();
          return;
        }
        setError(unavailableText);
        setCanRetry(false);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(() => void refresh(), delay);
      }
    };
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [api, id, scope, pendingId, rejectedInput, busy, denied, onDenied, pendingInputs]);

  useEffect(() => {
    const container = transcript.current;
    if (container && nearEnd.current) container.scrollTop = container.scrollHeight;
  }, [messages.length]);

  useEffect(() => {
    const container = transcript.current;
    if (denied || !container) return;
    const controller = new AbortController();
    const inFlight = new Set<string>();
    const pending = new Set(messages.filter((message) => message.role === 'assistant' && message.delivery_ack_required && displayedText(message) && !acknowledged.current.has(message.id)).map((message) => message.id));
    const visible = new Set<string>();
    const acknowledgeVisible = () => {
      if (controller.signal.aborted || document.visibilityState === 'hidden') return;
      for (const idToAck of visible) {
        if (!pending.has(idToAck) || acknowledged.current.has(idToAck) || inFlight.has(idToAck)) continue;
        inFlight.add(idToAck);
        void api.acknowledge(id, idToAck, controller.signal).then((result) => {
          if (!controller.signal.aborted && result.acknowledged) acknowledged.current.add(idToAck);
        }).catch(() => undefined).finally(() => inFlight.delete(idToAck));
      }
    };
    const articles = [...container.querySelectorAll<HTMLElement>('[data-message-id]')].filter((element) => pending.has(element.dataset.messageId ?? ''));
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const messageId = (entry.target as HTMLElement).dataset.messageId;
        if (!messageId) continue;
        if (entry.isIntersecting) visible.add(messageId);
        else visible.delete(messageId);
      }
      acknowledgeVisible();
    });
    for (const article of articles) {
      if (observer) observer.observe(article);
      else if (article.dataset.messageId) visible.add(article.dataset.messageId);
    }
    if (!observer) acknowledgeVisible();
    document.addEventListener('visibilitychange', acknowledgeVisible);
    return () => { controller.abort(); observer?.disconnect(); document.removeEventListener('visibilitychange', acknowledgeVisible); };
  }, [api, id, messages, denied]);

  const mutate = async (operation: (signal: AbortSignal) => Promise<void>) => {
    if (request.current || denied) return;
    polling.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    try { await operation(controller.signal); }
    catch (failure) {
      if (controller.signal.aborted) return;
      if (isAccessError(failure)) {
        setMessages([]); setTurns([]); setDraft(''); pendingInputs.delete(id); setDenied(true); onDenied();
      } else {
        setError(unavailableText);
      }
    } finally {
      if (!controller.signal.aborted) { request.current = null; setBusy(false); }
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!loaded || !draft.trim() || active || (pendingId && !canRetry) || request.current) return;
    void mutate(async (signal) => {
      const inputId = pendingId ?? createInputId();
      const text = sentText.current ?? draft;
      sentText.current = text;
      pendingInputs.set(id, { id: inputId, text });
      savePendingInput(scope, id, inputId);
      setPendingId(inputId);
      setCanRetry(false);
      try {
        await api.send(id, inputId, text, signal);
      } catch (failure) {
        if (signal.aborted) return;
        if (failure instanceof MostAssistantError && (failure.status === 410 || failure.status === 422)) {
          setRejectedInput({ id: inputId, status: failure.status });
          return;
        }
        throw failure;
      }
    });
  };

  const stop = (turn: Turn) => void mutate(async (signal) => {
    await api.stop(id, turn.id, signal);
  });

  const waiting = pendingId !== null && !canRetry;
  const inputLocked = busy || active || waiting || (pendingId !== null && sentText.current !== null);
  if (denied) return <p role="alert" className="p-4 text-destructive">{deniedText}</p>;
  return <section className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6" aria-label="Беседа">
    {!loaded && !error && <p role="status" className="text-muted-foreground">Загрузка беседы…</p>}
    {loaded && messages.length === 0 && <p className="text-muted-foreground">Введите вопрос, чтобы начать беседу.</p>}
    <div ref={transcript} className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto" aria-label="Сообщения" aria-live="polite" onScroll={(event) => {
      const container = event.currentTarget;
      nearEnd.current = container.scrollHeight - container.scrollTop - container.clientHeight < 80;
    }}>
      {messages.map((message) => <ChatMessage key={message.id} message={message} turn={turns.find((turn) => turn.id === message.turn_id)} stop={stop} />)}
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {waiting && <p role="status" className="text-sm text-muted-foreground">Проверяем, получен ли вопрос.</p>}
    {canRetry && <p role="status" className="text-sm text-muted-foreground">Сервер пока не подтвердил приём. {sentText.current === null ? 'Введите прежний текст вопроса и повторите отправку.' : 'Повторите отправку этого вопроса.'}</p>}
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="most-question" className="block text-sm font-medium">Вопрос помощнику</label>
      <textarea id="most-question" value={draft} onChange={(event) => setDraft(event.target.value)} disabled={!loaded || inputLocked}
        rows={3} className="w-full resize-y rounded-md border border-input bg-background p-3 text-foreground focus-visible:outline focus-visible:outline-primary" />
      <Button type="submit" disabled={!loaded || busy || active || waiting || !draft.trim()} className="gap-2"><Send className="h-4 w-4" />{canRetry ? 'Повторить отправку' : 'Отправить'}</Button>
    </form>
  </section>;
}

function AssistantWorkspace({ token, scope }: { token: string; scope: string }) {
  const api = useMemo(() => createMostAssistantApi(token), [token]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const creation = useRef<AbortController | null>(null);
  const pendingInputs = useRef(new Map<string, { id: string; text: string }>());
  const onDenied = useMemo(() => () => {
    setConversations((items) => items.filter((item) => item.id !== selected));
  }, [selected]);

  useEffect(() => () => creation.current?.abort(), []);
  useEffect(() => {
    const controller = new AbortController();
    void api.conversations(controller.signal).then((items) => {
      if (!controller.signal.aborted) { setConversations(items); setError(''); }
    }).catch((failure) => {
      if (!controller.signal.aborted) {
        setConversations([]); setSelected(null);
        setError(isAccessError(failure) ? 'Помощник недоступен для вашей организации.' : unavailableText);
      }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [api, revision]);

  const create = async () => {
    if (creation.current || loading) return;
    const controller = new AbortController();
    creation.current = controller;
    setLoading(true);
    setError('');
    try {
      const conversation = await api.create(controller.signal);
      if (!controller.signal.aborted) {
        setConversations((items) => [conversation, ...items]);
        setSelected(conversation.id);
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(isAccessError(failure) ? 'Помощник недоступен для вашей организации.' : unavailableText);
      }
    } finally {
      if (!controller.signal.aborted) { creation.current = null; setLoading(false); }
    }
  };

  return <div className="mx-auto max-w-6xl space-y-6 pb-16">
    <header className="flex items-center gap-3"><Bot className="h-8 w-8 text-primary" aria-hidden="true" /><h1 className="text-3xl font-bold">Помощник МОСТ</h1></header>
    <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="space-y-3 rounded-xl border border-border bg-card p-4" aria-label="Беседы">
        <Button className="w-full gap-2" disabled={loading || Boolean(error)} onClick={() => void create()}><Plus className="h-4 w-4" />Новая беседа</Button>
        {loading && <p role="status" className="text-sm text-muted-foreground">Загрузка…</p>}
        {error && <><p role="alert" className="text-sm text-destructive">{error}</p><Button variant="outline" onClick={() => { setLoading(true); setRevision((value) => value + 1); }}>Повторить загрузку</Button></>}
        {!loading && !error && conversations.length === 0 && <p className="text-sm text-muted-foreground">У вас пока нет бесед.</p>}
        {conversations.map((conversation) => <Button key={conversation.id} type="button" variant={selected === conversation.id ? 'secondary' : 'ghost'} aria-pressed={selected === conversation.id}
          className="h-auto w-full justify-start whitespace-normal text-left" onClick={() => setSelected(conversation.id)}>
          Беседа · {new Date(conversation.created_at).toLocaleString('ru-RU')}</Button>)}
      </aside>
      {selected ? <ConversationView key={selected} api={api} id={selected} scope={scope} onDenied={onDenied} pendingInputs={pendingInputs.current} /> : <section className="rounded-xl border border-border bg-card p-6 text-muted-foreground">Выберите беседу или начните новую.</section>}
    </div>
  </div>;
}

export default function AiAssistantPage() {
  const { user, token } = useContext(AuthContext);
  const access = useMostAssistantAccess();
  if (!user?.id || !user.current_organization_id || !token) return <p role="alert">Помощник доступен после входа и выбора организации.</p>;
  if (!access.ready) return <p role="status">Проверяем доступ…</p>;
  if (!access.allowed) return <p role="alert">Помощник недоступен для вашей организации.</p>;
  const scope = JSON.stringify([user.id, user.current_organization_id, getAuthSessionId(token) ?? getAuthSessionVersion()]);
  return <AssistantWorkspace key={scope} token={token} scope={scope} />;
}
