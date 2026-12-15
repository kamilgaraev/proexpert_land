import AiAssistantCitation, { isDocumentCitation } from './AiAssistantCitation';
import { useCallback, useContext, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Loader2, Paperclip, Plus, Send, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import AiAssistantCoveragePanel from './AiAssistantCoveragePanel';
import AiAssistantAttachmentImage from './AiAssistantAttachmentImage';
import AiAssistantPresentation from './AiAssistantPresentation';
import { assistantTypedFactsScope, assistantTypedFactsSnapshot, emptyAssistantTypedFacts, receiveAssistantTypedFacts } from './assistantTypedFacts';
import { readPendingAssistantRequests, updatePendingAssistantRequest, type PendingAssistantRequest } from './assistantPendingRequests';
import { AuthContext } from '@/contexts/AuthContext';
import { useCanAccess } from '@/hooks/usePermissions';
import { aiAssistantService, AssistantActionEndedError, AssistantApiError, createAiAssistantRequestId } from '@/services/aiAssistantService';
import { DOCUMENT_CELL_PREVIEW_KIND } from '@/services/assistantDocumentCellPreview';
import getEcho from '@/services/echo';
import { knowledgeArticlePath } from '@/utils/knowledgeArticleRoutes';
import type { AiAssistantAction, AiAssistantActionPreview, AiAssistantArtifact, AiAssistantAttachment, AiAssistantChatInput, AiAssistantChatResult, AiAssistantConversation, AiAssistantCreditsBalance, AiAssistantInterimResult, AiAssistantMemory, AiAssistantMessage, AiAssistantOutcome, AiAssistantPaginationMeta, AiAssistantParticipant, AiAssistantProgress, AiAssistantQuote, AiAssistantRequestStatus, AiAssistantSource, AiAssistantUsage } from '@/types/aiAssistant';
import type { OrganizationTeamMember } from '@/types/organization-team';

export const assistantUnits = (minor: number) => (minor / 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
const sourceProjectIdPattern = /^(?:[1-9]\d*|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9A-HJKMNP-TV-Z]{26})$/i;
export const assistantSourceUrl = (value?: string, projectId?: string | number | null): string | undefined => {
  let url: URL | undefined;
  if (value) {
    try { url = new URL(value, window.location.origin); } catch { return undefined; }
    if (!['http:', 'https:'].includes(url.protocol) || !(url.origin === window.location.origin || url.hostname === 'admin.1мост.рф' || url.hostname === 'admin.xn--1-ymb3c.xn--p1ai')) return undefined;
  }

  const projectPath = url?.pathname.match(/^\/(?:dashboard\/)?projects\/([^/]+)\/?$/)
    ?? url?.pathname.match(/^\/projects\/([^/]+)\/video-monitoring\/?$/);
  const candidate = projectPath?.[1] ?? (projectId == null ? undefined : String(projectId));
  if (!candidate || !sourceProjectIdPattern.test(candidate)) return undefined;

  return new URL(`/dashboard/projects/${encodeURIComponent(candidate)}`, window.location.origin).href;
};
const assistantSourceProjectId = (source: AiAssistantSource): string | number | null | undefined => source.project_id
  ?? (['project', 'projects'].includes(source.entity_type ?? source.source_type ?? '') ? source.entity_id : undefined);

const failureText = (error: unknown) => error instanceof AssistantApiError && error.status === 403 ? 'У вас нет прав для этого действия.' : error instanceof Error ? error.message : 'Не удалось выполнить запрос.';
const mergeMessages = (items: AiAssistantMessage[]) => [...new Map(items.map((item) => [item.id, item])).values()];
const stages: Record<string, string> = { queued: 'В очереди', reading: 'Анализирует данные', generating: 'Формирует ответ', tools: 'Проверяет данные', verifying: 'Проверяет ответ', completed: 'Ответ готов', cancel_requested: 'Останавливает обработку', cancelled: 'Запрос отменён', failed: 'Не удалось завершить', sending: 'Отправляет запрос', recovering: 'Проверяет состояние запроса' };
const progressLabels: Record<AiAssistantProgress['code'], { started: string; completed: string }> = {
  rag_search: { started: 'Ищу информацию', completed: 'Информация собрана' }, estimates: { started: 'Проверяю сметы', completed: 'Сметы проверены' }, warehouse: { started: 'Проверяю склад', completed: 'Склад проверен' }, projects: { started: 'Проверяю проекты', completed: 'Проекты проверены' }, contracts: { started: 'Проверяю договоры', completed: 'Договоры проверены' }, procurement: { started: 'Проверяю закупки', completed: 'Закупки проверены' }, schedule: { started: 'Проверяю график', completed: 'График проверен' }, work_volumes: { started: 'Проверяю объёмы работ', completed: 'Объёмы работ проверены' }, materials: { started: 'Проверяю материалы', completed: 'Материалы проверены' }, reports: { started: 'Проверяю отчёты', completed: 'Отчёты проверены' }, financial_data: { started: 'Проверяю финансовые данные', completed: 'Финансовые данные проверены' },
  record_check: { started: 'Проверяю записи', completed: 'Записи проверены' },
  composing: { started: 'Готовлю ответ', completed: 'Ответ подготовлен' },
  estimate_position_search: { started: 'Поиск позиций сметы', completed: 'Поиск позиций сметы завершён' },
  estimate_position_read: { started: 'Чтение позиции сметы', completed: 'Чтение позиции сметы завершено' },
};
const mergeProgress = (current: AiAssistantProgress[], incoming: AiAssistantProgress[]) => [...new Map([...current, ...incoming].map((item) => [item.id, item])).values()].sort((left, right) => left.id - right.id).slice(-24);
const progressKey = (step: AiAssistantProgress) => step.key ?? step.code;
const latestSteps = (progress: AiAssistantProgress[]) =>
  [...new Map(progress.map((step) => [progressKey(step), step])).values()].sort((left, right) => left.id - right.id);
const stepStateLabels = { started: 'Выполняется', completed: 'Завершён', failed: 'Не удалось завершить' };
const stepLabels: Record<AiAssistantProgress['code'], string> = {
  rag_search: 'Поиск информации', estimates: 'Сметы', warehouse: 'Склад', projects: 'Проекты',
  contracts: 'Договоры', procurement: 'Закупки', schedule: 'График', work_volumes: 'Объёмы работ',
  materials: 'Материалы', reports: 'Отчёты', financial_data: 'Финансовые данные',
  record_check: 'Проверка записей', composing: 'Подготовка ответа',
  estimate_position_search: 'Поиск позиций сметы', estimate_position_read: 'Чтение позиции сметы',
};
const currentActivity = (steps: AiAssistantProgress[], stage: string) => {
  if (['generating', 'verifying', 'cancel_requested', 'recovering'].includes(stage)) return stages[stage];
  const active = steps.filter((step) => step.state === 'started').at(-1);
  return active ? progressLabels[active.code].started : Object.prototype.hasOwnProperty.call(stages, stage) ? stages[stage] : 'Выполняет запрос';
};
const completedSources = (progress: AiAssistantProgress[]) => latestSteps(progress).filter((step) => step.state === 'completed');
const elapsedLabel = (seconds: number) => seconds < 60 ? `${seconds} сек.` : `${Math.floor(seconds / 60)} мин ${String(seconds % 60).padStart(2, '0')} сек.`;
function AssistantInterimCard({ result }: { result: AiAssistantInterimResult }) {
  return <article aria-label="Промежуточный результат" className="mr-4 space-y-2 rounded-lg bg-muted p-3">
    <h2 className="font-medium">Промежуточный результат</h2>
    <p className="text-xs text-muted-foreground">{result.scope.kind === 'project' ? 'Данные проекта' : 'Данные организации'}</p>
    <p className="whitespace-pre-wrap">{result.text}</p>
    {result.sources.length > 0 && <ul aria-label="Источники" className="list-disc pl-4 text-xs text-muted-foreground">
      {[...new Set(result.sources.map((source) => source.label))].map((label) => <li key={label}>{label}</li>)}
    </ul>}
    <p className="text-xs text-muted-foreground">Работа продолжается.</p>
  </article>;
}
const outcomeLabels = new Map<AiAssistantOutcome, string>([
  ['no_match', 'Совпадения не найдены'],
  ['ambiguous', 'Найдено несколько совпадений'],
  ['denied', 'Доступ ограничен'],
  ['unavailable', 'Данные недоступны'],
  ['conflict', 'Данные противоречат друг другу'],
  ['clarification', 'Нужно уточнение'],
  ['write_proposal', 'Предложено изменение'],
]);

const coverageLimitationLabels = new Map([
  ['document_search', 'Проверена только часть документов'],
  ['knowledge_search', 'Проверена только часть статей базы знаний'],
  ['schedule_window', 'Задачи проверены за ограниченный период'],
]);

const billingReasonLabels = new Map([
  ['charging_disabled', 'Списания выключены.'],
  ['no_billable_result', 'За этот ответ плата не взимается.'],
  ['no_model_usage', 'Запрос обработан без вызова модели.'],
]);
const unsupportedRevealTypes = new Set(['warehouse_balance', 'design_ifc_model_element', 'schedule_task', 'estimate_item']);
const maxSourcePreviewIndex = 31;
const expiredActionMessage = 'Подготовка истекла. Проверьте действие снова.';

function hasTurnSources(metadata: AiAssistantMessage['metadata']): boolean {
  return (metadata?.decision_contract === 2 || metadata?.decision_contract === 3) && !!metadata.source_refs?.length;
}

function AssistantResultDetails({ metadata }: { metadata: AiAssistantMessage['metadata'] }) {
  const presentation = <AiAssistantPresentation presentation={metadata?.presentation} />;
  if (metadata?.contract_version !== 1) return presentation;
  const outcome = metadata.outcome ? outcomeLabels.get(metadata.outcome) : undefined;
  const partial = metadata.coverage?.status === 'partial';
  const limitations = metadata.coverage?.limitations;
  const limitationLabels = partial && Array.isArray(limitations)
    ? [...coverageLimitationLabels].filter(([code]) => limitations.includes(code)).map(([, label]) => label)
    : [];
  const charges = metadata.billing?.charged_minor;
  const billingReason = billingReasonLabels.get(metadata.billing?.reason ?? '');
  const evidence = Array.isArray(metadata.evidence) ? metadata.evidence.flatMap((item) => item?.source_ref ? [item.source_ref] : []) : [];
  const hasLegacySources = !!(metadata.source_refs?.length || metadata.rag_context?.sources?.length || metadata.entity_references?.length);
  const canonicalSources = hasTurnSources(metadata);
  const evidenceTitles = [...new Set(evidence
    .filter((source) => !hasLegacySources || (!canonicalSources && unsupportedRevealTypes.has(source.entity_type ?? '')))
    .map((source) => source.display_label ?? source.title ?? source.name)
    .filter((title): title is string => typeof title === 'string' && !!title.trim()))];
  const canLinkArticle = metadata.validation_status === 'verified'
    || (metadata.validation_status === 'partial' && canonicalSources);
  const articleLinks = canLinkArticle && Array.isArray(metadata.source_refs)
    ? metadata.source_refs.flatMap((source) => {
      if (source?.preview_kind === DOCUMENT_CELL_PREVIEW_KIND || source?.source_type !== 'knowledge'
        || source.entity_type !== 'knowledge_article' || typeof source.display_label !== 'string') return [];
      const label = source.display_label.trim();
      const path = knowledgeArticlePath(source.navigation?.url);
      return label && path ? [{ label, path }] : [];
    })
    : [];
  const unsupportedReveal = (Array.isArray(metadata.ui_actions) && metadata.ui_actions.some((action) => action?.type === 'reveal_source'))
    || evidence.some((source) => unsupportedRevealTypes.has(source.entity_type ?? ''));
  return <>
    {(outcome || partial) && <div className="space-y-1 text-xs text-muted-foreground">
      {outcome && <p className="font-medium">{outcome}</p>}
      {partial && !limitationLabels.length && <p>Проверена часть доступных данных.</p>}
      {limitationLabels.map((label) => <p key={label}>{label}</p>)}
    </div>}
    {presentation}
    <div className="space-y-1 text-xs text-muted-foreground">
      {evidenceTitles.length > 0 && <ul aria-label="Источники" className="list-disc pl-4">{evidenceTitles.map((title) => <li key={title}>{title}</li>)}</ul>}
      {articleLinks.length > 0 && <ul aria-label="Статьи базы знаний" className="list-disc pl-4">
        {articleLinks.map(({ label, path }) => <li key={path}><Link to={path} className="underline">{label}</Link></li>)}
      </ul>}
      {typeof charges === 'number' && Number.isFinite(charges) && charges >= 0 && <p>Списано единиц МОСТ: {assistantUnits(charges)}</p>}
      {billingReason && <p>{billingReason}</p>}
      {unsupportedReveal && <p>Открытие записи из ответа недоступно в личном кабинете.</p>}
    </div>
  </>;
}

function assistantArtifacts(metadata: AiAssistantMessage['metadata']): AiAssistantArtifact[] {
  const artifacts = metadata?.artifacts ?? [];
  const task = metadata?.contract_version === 1 ? metadata.export_task : undefined;
  if (!task) return artifacts;
  return [...artifacts.filter((artifact) => !task.task_id || artifact.task_id !== task.task_id), { ...task, artifact_type: 'core_report_task' }];
}

function reportTaskStatus(status?: string | null) {
  switch (status) {
    case 'queued': return 'Отчёт ожидает подготовки.';
    case 'building_run':
    case 'building_export': return 'Отчёт готовится.';
    case 'failed': return 'Не удалось подготовить отчёт.';
    case 'ready': return 'Отчёт готов. Скачивание в личном кабинете недоступно.';
    default: return 'Статус подготовки отчёта недоступен.';
  }
}

class AiAssistantRequestTerminalError extends Error {}
type ApprovedQuote = { input: AiAssistantChatInput; quote: AiAssistantQuote; scope: string | null; typedFactsExpiresAt?: number };
type ObservedAssistantRequest = PendingAssistantRequest & { attachmentIds?: readonly string[]; submittedQuestionRevision?: number };
type ActiveRequest = PendingAssistantRequest & {
  controller: AbortController;
  cancelRequested: boolean;
  approved?: ApprovedQuote;
  deadline: number;
};
type DraftAttachment = { preview: string; metadata?: AiAssistantAttachment; progress: number; error?: string };
const attachmentError = (file: File) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? 'Поддерживаются JPEG, PNG и WebP.' : file.size > 5 * 1024 * 1024 ? 'Размер изображения не должен превышать 5 МБ.' : null;

const AiAssistantPage = () => {
  const { user } = useContext(AuthContext);
  const identity = JSON.stringify([user?.id, user?.current_organization_id]);
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const canManageBilling = useCanAccess({ permission: 'billing.manage' });
  const [conversations, setConversations] = useState<AiAssistantConversation[]>([]);
  const [listMeta, setListMeta] = useState<AiAssistantPaginationMeta | null>(null);
  const [conversation, setConversation] = useState<AiAssistantConversation | null>(null);
  const typedFacts = useRef(emptyAssistantTypedFacts(null));
  const scope = assistantTypedFactsScope(user?.id, user?.current_organization_id, conversation?.id);
  const [messages, setMessages] = useState<AiAssistantMessage[]>([]);
  const [historyMeta, setHistoryMeta] = useState<AiAssistantPaginationMeta | null>(null);
  const [participants, setParticipants] = useState<AiAssistantParticipant[]>([]);
  const [members, setMembers] = useState<OrganizationTeamMember[]>([]);
  const [memberMeta, setMemberMeta] = useState<AiAssistantPaginationMeta | null>(null);
  const [sharing, setSharing] = useState(false);
  const [memory, setMemory] = useState<AiAssistantMemory[]>([]);
  const [memoryText, setMemoryText] = useState('');
  const [editingMemory, setEditingMemory] = useState<string | null>(null);
  const [balance, setBalance] = useState<AiAssistantCreditsBalance | null>(null);
  const [usage, setUsage] = useState<AiAssistantUsage | null>(null);
  const [{ text: question, revision: questionRevision }, setQuestionDraft] = useState({ text: '', revision: 0 });
  const setQuestion = useCallback((text: string) => {
    setQuestionDraft((draft) => ({ text, revision: draft.revision + 1 }));
  }, []);
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const attachmentsRef = useRef(attachments);
  attachmentsRef.current = attachments;
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);
  const attachmentControllers = useRef(new Map<string, AbortController>());
  const uploadingAttachments = useRef<symbol | null>(null);
  const [allowActions, setAllowActions] = useState(false);
  const [approved, setApproved] = useState<ApprovedQuote | null>(null);
  const [preview, setPreview] = useState<AiAssistantActionPreview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('');
  const [requestStartedAt, setRequestStartedAt] = useState<number | null>(null);
  const [interimResult, setInterimResult] = useState<AiAssistantInterimResult | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeProgress, setActiveProgress] = useState<AiAssistantProgress[]>([]);
  const activeProgressRef = useRef<AiAssistantProgress[]>([]);
  const [completedProgress, setCompletedProgress] = useState<Record<string, AiAssistantProgress[]>>({});
  const epoch = useRef(0);
  const mounted = useRef(false);
  const busyRef = useRef(false);
  const busyOperation = useRef<symbol | null>(null);
  const historyController = useRef<AbortController | null>(null);
  const activeRequest = useRef<ActiveRequest | null>(null);
  const [pausedRequest, setPausedRequest] = useState<ObservedAssistantRequest | null>(null);
  const realtimePollWake = useRef<(() => void) | null>(null);
  const isOwner = conversation?.can_manage_participants ?? (conversation?.user_id === String(user?.id));
  const canEdit = !!conversation && (conversation.can_edit ?? (isOwner || participants.some((item) => item.user_id === String(user?.id) && item.role === 'editor')));
  const canPurchaseCredits = balance?.billing_mode !== 'shadow' && balance?.charging_enabled === true && balance?.pack_purchase_enabled !== false && (balance?.can_purchase ?? balance?.can_manage_billing ?? canManageBilling);
  const visibleSteps = latestSteps(activeProgress);
  const observingRequest = requestStartedAt !== null;
  const current = useCallback(
    (version: number) => mounted.current && version === epoch.current && identityRef.current === identity,
    [identity],
  );
  const advanceEpoch = useCallback(() => ++epoch.current, []);
  useEffect(() => {
    if (!preview || busy) return;
    const remaining = Date.parse(preview.expires_at) - Date.now();
    if (remaining > 2_147_483_647) return;
    const timer = setTimeout(() => {
      setPreview(null);
      setError(expiredActionMessage);
    }, Math.max(0, remaining));
    return () => clearTimeout(timer);
  }, [busy, preview]);
  useEffect(() => {
    if (requestStartedAt === null) return;
    const updateElapsed = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - requestStartedAt) / 1000)));
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [requestStartedAt]);
  useEffect(() => {
    const active = activeRequest.current;
    const userId = user?.id;
    const organizationId = user?.current_organization_id;
    if (!active || !userId || !organizationId || String(conversation?.id) !== active.conversationId) return;
    const channelName = `App.Models.User.${userId}.lk.org.${organizationId}`;
    let echo: ReturnType<typeof getEcho> = null;
    try {
      echo = getEcho(userId);
      if (!echo) return;
      const channel = echo.private(channelName);
      const handler = (payload: unknown) => {
        if (activeRequest.current !== active || active.controller.signal.aborted || String(conversation?.id) !== active.conversationId) return;
        if (!payload || typeof payload !== 'object' || !('request_id' in payload) || payload.request_id !== active.id) return;
        realtimePollWake.current?.();
      };
      channel.listen('.assistant.request.changed', handler);
      return () => {
        try { channel.stopListening('.assistant.request.changed', handler); } catch { }
      };
    } catch {
      return;
    }
  }, [conversation?.id, observingRequest, user?.current_organization_id, user?.id]);
  const run = async (operation: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError('');
    const operationId = Symbol(); busyOperation.current = operationId;
    const version = epoch.current;
    try { await operation(); } catch (reason) { if (current(version)) setError(failureText(reason)); }
    finally { if (busyOperation.current === operationId) { busyOperation.current = null; busyRef.current = false; if (mounted.current && identityRef.current === identity) setBusy(false); } }
  };
  const selectConversation = async (selected: AiAssistantConversation) => {
    if (activeRequest.current || busyRef.current) return;
    historyController.current?.abort();
    const controller = new AbortController(); historyController.current = controller;
    const version = advanceEpoch();
    const selectedScope = assistantTypedFactsScope(user?.id, user?.current_organization_id, selected.id);
    typedFacts.current = emptyAssistantTypedFacts(selectedScope);
    attachmentControllers.current.forEach((item) => item.abort()); attachmentControllers.current.clear(); uploadingAttachments.current = null; setIsUploadingAttachments(false); setAttachments((items) => { items.forEach((item) => URL.revokeObjectURL(item.preview)); return []; });
    setPausedRequest(null);
    setConversation(selected); setMessages([]); setParticipants([]); setHistoryMeta(null); setApproved(null); setPreview(null); setSharing(false); setQuestion(''); setError(''); setLoading(true); setStage(''); setRequestStartedAt(null); setInterimResult(null); setActiveProgress([]); activeProgressRef.current = []; setCompletedProgress({});
    try {
      const [history, people] = await Promise.all([aiAssistantService.getHistory(selected.id, 1, controller.signal), aiAssistantService.getParticipants(selected.id, controller.signal)]);
      if (!current(version)) return;
      typedFacts.current = receiveAssistantTypedFacts(typedFacts.current, selectedScope, history.items, Date.now());
      setMessages(history.items);
      setHistoryMeta(history.meta);
      setParticipants(people);
      const local = readPendingAssistantRequests(identity).find((item) => item.conversationId === selected.id);
      const remote = history.meta?.active_request;
      if (remote && typeof remote.request_id === 'string' && String(remote.conversation_id) === selected.id && remote.request_id !== local?.id) {
        void run(() => observeRequest({ id: remote.request_id, conversationId: selected.id, startedAt: Date.now() }));
      } else if (local) {
        void run(() => observeRequest(local));
      }
    } catch (reason) { if (current(version) && !controller.signal.aborted) setError(failureText(reason)); }
    finally { if (current(version)) setLoading(false); }
  };
  const selectConversationRef = useRef(selectConversation);
  useEffect(() => {
    selectConversationRef.current = selectConversation;
  });

  useEffect(() => {
    const attachmentUploads = attachmentControllers.current;
    mounted.current = true;
    busyOperation.current = null;
    typedFacts.current = emptyAssistantTypedFacts(null);
    setConversation(null); setConversations([]); setListMeta(null); setMessages([]); setHistoryMeta(null); setParticipants([]); setMembers([]); setMemberMeta(null); setSharing(false); setApproved(null); setPreview(null); setQuestion(''); setMemory([]); setMemoryText(''); setEditingMemory(null); setBalance(null); setUsage(null); setError(''); setLoading(true); setBusy(false); busyRef.current = false; activeRequest.current = null; setStage(''); setRequestStartedAt(null); setInterimResult(null); setActiveProgress([]); activeProgressRef.current = []; setCompletedProgress({});
    setAttachments([]); setIsUploadingAttachments(false); uploadingAttachments.current = null; setPausedRequest(null);
    const controller = new AbortController();
    void Promise.all([aiAssistantService.getConversations(1, controller.signal), aiAssistantService.getMemory(controller.signal), aiAssistantService.getBalance(controller.signal), aiAssistantService.getUsage(controller.signal).catch(() => null)]).then(async ([list, personalMemory, wallet, statistics]) => {
      if (controller.signal.aborted) return;
      setConversations(list.items); setListMeta(list.meta); setMemory(personalMemory); setBalance(wallet); setUsage(statistics);
      const pending = readPendingAssistantRequests(identity).at(-1);
      if (pending) {
        const version = epoch.current;
        try {
          const selected = list.items.find((item) => item.id === pending.conversationId)
            ?? await aiAssistantService.getConversation(pending.conversationId, controller.signal);
          if (!controller.signal.aborted && current(version)) await selectConversationRef.current(selected);
        } catch (reason) {
          if (controller.signal.aborted || !current(version)) return;
          if (reason instanceof AssistantApiError && [403, 404].includes(reason.status)) updatePendingAssistantRequest(identity, pending, false);
          setError(failureText(reason));
        }
      }
      if (!controller.signal.aborted) setLoading(false);
    }).catch((reason) => { if (!controller.signal.aborted) { setError(failureText(reason)); setLoading(false); } });
    return () => {
      mounted.current = false;
      advanceEpoch();
      controller.abort();
      historyController.current?.abort();
      attachmentUploads.forEach((item) => item.abort());
      attachmentUploads.clear();
      attachmentsRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
      activeRequest.current?.controller.abort();
    };
  }, [advanceEpoch, current, identity, setQuestion]);
  const addImages = async (files: FileList | null) => {
    if (!files || !conversation || uploadingAttachments.current || attachments.length >= 2) return;
    const batchId = Symbol(); uploadingAttachments.current = batchId; setIsUploadingAttachments(true); setApproved(null);
    const version = epoch.current; const targetConversationId: string = conversation.id;
    try {
      for (const file of Array.from(files).slice(0, 2 - attachments.length)) {
        if (!current(version)) break;
        const errorText = attachmentError(file); const preview = URL.createObjectURL(file); const entry: DraftAttachment = { preview, progress: 0, ...(errorText ? { error: errorText } : {}) };
        setAttachments((items) => [...items, entry]);
        if (errorText) continue;
        const controller = new AbortController(); attachmentControllers.current.set(preview, controller);
        try {
          const metadata = await aiAssistantService.uploadAttachment(file, targetConversationId, controller.signal, (progress) => { if (current(version)) setAttachments((items) => items.map((item) => item.preview === preview ? { ...item, progress } : item)); });
          if (!current(version) || controller.signal.aborted) { URL.revokeObjectURL(preview); continue; }
          setAttachments((items) => items.map((item) => item.preview === preview ? { ...item, metadata, progress: 100 } : item)); setApproved(null);
        } catch (reason) { if (!controller.signal.aborted && current(version)) setAttachments((items) => items.map((item) => item.preview === preview ? { ...item, error: failureText(reason) } : item)); }
        finally { attachmentControllers.current.delete(preview); }
      }
    } finally { if (uploadingAttachments.current === batchId) { uploadingAttachments.current = null; setIsUploadingAttachments(false); } }
  };
  const removeAttachment = (preview: string) => { attachmentControllers.current.get(preview)?.abort(); attachmentControllers.current.delete(preview); setAttachments((items) => { const item = items.find((entry) => entry.preview === preview); if (item) URL.revokeObjectURL(item.preview); return items.filter((entry) => entry.preview !== preview); }); setApproved(null); };
  async function requestQuote() {
    return run(async () => {
      const readyAttachments = attachments.filter((item) => item.metadata && !item.error);
      if (!conversation || !canEdit || pausedRequest || (!question.trim() && readyAttachments.length === 0) || attachments.some((item) => !item.metadata || item.error)) return;
      const snapshot = assistantTypedFactsSnapshot(typedFacts.current, scope, Date.now());
      const receipt = typedFacts.current.receipt;
      const input: AiAssistantChatInput = {
        conversation_id: conversation.id,
        message: question.trim() || 'Проанализируй прикреплённое изображение.',
        request_id: createAiAssistantRequestId(),
        allow_actions: allowActions,
        context: snapshot.context,
        supported_source_previews: ['source_document_cell_preview'],
        ...(readyAttachments.length ? { attachment_ids: readyAttachments.map((item) => item.metadata!.id) } : {}),
      };
      const version = epoch.current;
      const quote = await aiAssistantService.getQuote(input);
      if (!current(version)) return;
      if (typedFacts.current.receipt !== receipt || (snapshot.expiresAt !== undefined && snapshot.expiresAt <= Date.now())) { setApproved(null); throw new Error('Данные чата обновились. Рассчитайте стоимость снова.'); }
      const approvedQuote = { input, quote, scope, typedFactsExpiresAt: snapshot.expiresAt };
      if (current(version) && quote.min_units_minor === 0 && quote.max_units_minor === 0) {
        setApproved(null);
        await sendApproved(approvedQuote);
      } else if (current(version)) setApproved(approvedQuote);
    });
  }
  function throwIfRequestTerminated(status: string, errorCode?: string) {
    if (status !== 'failed' && status !== 'cancelled') return;
    setApproved(null);
    if (status === 'cancelled') throw new AiAssistantRequestTerminalError('Запрос отменён.');
    throw new AiAssistantRequestTerminalError(errorCode === 'insufficient_credits'
      ? 'Недостаточно единиц МОСТ для выполнения запроса.'
      : 'Не удалось завершить запрос. Попробуйте ещё раз.');
  }
  function applyStatusSnapshot(active: ActiveRequest, state: AiAssistantRequestStatus) {
    const progress = mergeProgress(activeProgressRef.current, state.progress ?? []);
    activeProgressRef.current = progress;
    setActiveProgress(progress);
    const status = state.status === 'cancel_requested' ? state.status : state.run_status ?? state.status;
    const running = status === 'queued' || status === 'running';
    setStage(status === 'cancel_requested' || (running && active.cancelRequested) ? 'cancel_requested' : state.stage ?? status);
    setInterimResult(running && !active.cancelRequested ? state.interim_result ?? null : null);

    const now = Date.now();
    const acceptedAt = state.accepted_at ? Date.parse(state.accepted_at) : NaN;
    const startedAt = typeof state.elapsed_seconds === 'number' ? now - state.elapsed_seconds * 1000 : acceptedAt;
    if (Number.isFinite(startedAt)) {
      setRequestStartedAt(Math.min(now, startedAt));
      setElapsedSeconds(Math.max(0, Math.floor((now - startedAt) / 1000)));
    }
    return status;
  }
  async function waitForRequest(active: ActiveRequest, version: number): Promise<AiAssistantChatResult> {
    const signal = active.controller.signal;
    const pause = () => new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', finish);
        if (realtimePollWake.current === finish) realtimePollWake.current = null;
        resolve();
      };
      const timer = setTimeout(finish, 1500);
      realtimePollWake.current = finish;
      signal.addEventListener('abort', finish, { once: true });
      if (signal.aborted) finish();
    });
    const submissionCheckUntil = Date.now() + 5_000;
    while (Date.now() < active.deadline && current(version) && !signal.aborted) {
      let state: AiAssistantRequestStatus;
      try {
        state = await aiAssistantService.getRequest(active.id, signal);
      } catch (reason) {
        if (!current(version) || signal.aborted) throw reason;
        if (reason instanceof AssistantApiError && [401, 403, 404, 422].includes(reason.status)) {
          if ([401, 403].includes(reason.status)) throw new AiAssistantRequestTerminalError(failureText(reason));
          setApproved(null);
          throw new AiAssistantRequestTerminalError('Запрос не принят или оценка истекла. Рассчитайте стоимость снова.');
        }
        await pause();
        continue;
      }
      if (!current(version) || signal.aborted) throw new Error();
      if (state.request_id !== active.id || (state.conversation_id != null && String(state.conversation_id) !== active.conversationId)) {
        throw new AiAssistantRequestTerminalError('Результат запроса не совпадает с выбранным чатом.');
      }
      if (state.status === 'not_submitted' && !active.cancelRequested) {
        const quote = active.approved;
        if (!quote && Date.now() < submissionCheckUntil) {
          await pause();
          continue;
        }
        if (!quote) {
          throw new AiAssistantRequestTerminalError('Запрос не принят. Отправьте его снова.');
        }
        if (Date.parse(quote.quote.expires_at) <= Date.now()) {
          setApproved(null);
          throw new AiAssistantRequestTerminalError('Оценка истекла. Рассчитайте стоимость снова.');
        }
        if (quote.typedFactsExpiresAt !== undefined && quote.typedFactsExpiresAt <= Date.now()) {
          setApproved(null);
          throw new AiAssistantRequestTerminalError('Срок использования предыдущего ответа истёк. Рассчитайте стоимость снова.');
        }
        const submitted = await aiAssistantService.chat({ ...quote.input, quote_id: quote.quote.quote_id }, signal);
        if (!current(version) || signal.aborted) throw new Error();
        if (submitted.request_id !== active.id || (submitted.conversation_id != null && String(submitted.conversation_id) !== active.conversationId)) {
          throw new AiAssistantRequestTerminalError('Результат запроса не совпадает с выбранным чатом.');
        }
        if ('message' in submitted) return submitted;
        state = submitted;
      }
      const status = applyStatusSnapshot(active, state);
      if (status === 'completed' && state.response) return state.response;
      if (status === 'completed') throw new AiAssistantRequestTerminalError('Сервер не вернул результат запроса.');
      throwIfRequestTerminated(status, state.error_code);
      await pause();
    }
    throw new Error('Запрос занимает больше обычного. Проверьте его состояние позже.');
  }
  async function sendApproved(quote: ApprovedQuote) {
    if (!canEdit || pausedRequest || quote.input.conversation_id !== conversation?.id || quote.scope !== scope || identityRef.current !== identity) return;
    if (Date.parse(quote.quote.expires_at) <= Date.now()) { setApproved(null); throw new Error('Оценка истекла. Рассчитайте стоимость снова.'); }
    if (quote.typedFactsExpiresAt !== undefined && quote.typedFactsExpiresAt <= Date.now()) { setApproved(null); throw new Error('Срок использования предыдущего ответа истёк. Рассчитайте стоимость снова.'); }
    await observeRequest({
      id: quote.input.request_id,
      conversationId: quote.input.conversation_id,
      startedAt: Date.now(),
      attachmentIds: quote.input.attachment_ids,
      submittedQuestionRevision: questionRevision,
    }, quote);
  }
  async function observeRequest({ attachmentIds, submittedQuestionRevision, ...pending }: ObservedAssistantRequest, approvedQuote?: ApprovedQuote) {
    const version = epoch.current;
    const active: ActiveRequest = {
      ...pending,
      approved: approvedQuote,
      controller: new AbortController(),
      cancelRequested: false,
      deadline: Date.now() + 9 * 60 * 1000,
    };
    const signal = active.controller.signal;
    const activeScope = assistantTypedFactsScope(user?.id, user?.current_organization_id, active.conversationId);
    activeRequest.current = active;
    setPausedRequest(null);
    updatePendingAssistantRequest(identity, pending, true);
    setRequestStartedAt(active.startedAt);
    setInterimResult(null);
    setElapsedSeconds(Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000)));
    setActiveProgress([]);
    activeProgressRef.current = [];
    setStage(approvedQuote ? 'sending' : 'recovering');
    try {
      let result: AiAssistantChatResult | undefined;
      if (approvedQuote) {
        try {
          const submitted = await aiAssistantService.chat({ ...approvedQuote.input, quote_id: approvedQuote.quote.quote_id }, signal);
          if (!current(version) || signal.aborted) return;
          if (submitted.request_id !== active.id || (submitted.conversation_id != null && String(submitted.conversation_id) !== active.conversationId)) {
            throw new AiAssistantRequestTerminalError('Результат запроса не совпадает с выбранным чатом.');
          }
          if ('message' in submitted) {
            result = submitted;
          } else {
            throwIfRequestTerminated(submitted.status, submitted.error_code);
            applyStatusSnapshot(active, submitted);
          }
        } catch (reason) {
          if (!current(version) || signal.aborted) return;
          if (reason instanceof AiAssistantRequestTerminalError || (reason instanceof AssistantApiError && reason.status >= 400 && reason.status < 500)) throw reason;
          setStage('recovering');
        }
      }
      result ??= await waitForRequest(active, version);
      if (!current(version) || signal.aborted) return;
      if (result.request_id !== active.id || String(result.conversation_id) !== active.conversationId) {
        throw new AiAssistantRequestTerminalError('Результат запроса не совпадает с выбранным чатом.');
      }
      updatePendingAssistantRequest(identity, pending, false);
      typedFacts.current = receiveAssistantTypedFacts(typedFacts.current, activeScope, [result.message], Date.now());
      const finalProgress = mergeProgress(activeProgressRef.current, result.progress ?? []);
      if (result.message.id && finalProgress.length) {
        const messageId = result.message.id;
        setCompletedProgress((items) => ({ ...items, [messageId]: finalProgress }));
      }
      const isSentAttachment = (item: DraftAttachment) => item.metadata && attachmentIds?.includes(item.metadata.id);
      if (approvedQuote) {
        const readyAttachments = attachments.filter(isSentAttachment);
        const questionMessage: AiAssistantMessage = {
          id: `user-${active.id}`, role: 'user', content: approvedQuote.input.message,
          metadata: { attachments: readyAttachments.flatMap((item) => item.metadata ? [item.metadata] : []) },
        };
        const message = result.message;
        setMessages((items) => mergeMessages([...items, questionMessage, message]));
      } else {
        const message = result.message;
        setMessages((items) => mergeMessages([...items, message]));
        void aiAssistantService.getHistory(active.conversationId, 1, signal).then((history) => {
          if (current(version) && !signal.aborted) {
            typedFacts.current = receiveAssistantTypedFacts(typedFacts.current, activeScope, history.items, Date.now());
            setMessages((items) => mergeMessages([...history.items, ...items]));
            setHistoryMeta(history.meta);
          }
        }).catch(() => undefined);
      }
      if (attachmentIds?.length) {
        setAttachments((items) => items.filter((item) => {
          if (!isSentAttachment(item)) return true;
          URL.revokeObjectURL(item.preview);
          return false;
        }));
      }
      if (submittedQuestionRevision !== undefined) {
        setQuestionDraft((draft) => draft.revision === submittedQuestionRevision ? { text: '', revision: draft.revision + 1 } : draft);
      }
      setApproved(null);
      if (approvedQuote) {
        const available = result.credit_usage.available_after_minor;
        setBalance((wallet) => wallet && available != null ? { ...wallet, available_minor: Number(available) } : wallet);
      } else {
        void aiAssistantService.getBalance(signal).then((wallet) => {
          if (current(version) && !signal.aborted) setBalance(wallet);
        }).catch(() => undefined);
      }
      void aiAssistantService.getUsage().then((statistics) => { if (current(version)) setUsage(statistics); }).catch(() => undefined);
      void refreshConversations(version);
    } catch (reason) {
      if (!current(version) || signal.aborted) return;
      if (reason instanceof AiAssistantRequestTerminalError || (reason instanceof AssistantApiError && reason.status >= 400 && reason.status < 500)) {
        updatePendingAssistantRequest(identity, pending, false);
        if (reason instanceof AssistantApiError && ([404, 422].includes(reason.status) || (reason.status === 409 && reason.code === 'quote_execution_changed'))) setApproved(null);
      } else {
        setPausedRequest({ ...pending, attachmentIds, submittedQuestionRevision });
      }
      throw reason;
    } finally {
      if (activeRequest.current === active) activeRequest.current = null;
      if (current(version)) {
        setStage('');
        setRequestStartedAt(null);
        setInterimResult(null);
        setActiveProgress([]);
        activeProgressRef.current = [];
      }
    }
  }
  const send = () => approved ? run(() => sendApproved(approved)) : undefined;
  const refreshConversations = async (version: number) => {
    try {
      const list = await aiAssistantService.getConversations(1);
      if (!current(version)) return;
      setConversations(list.items); setListMeta(list.meta);
      setConversation((selected) => selected ? list.items.find((item) => item.id === selected.id) ?? selected : null);
    } catch (reason) { if (current(version)) setError(failureText(reason)); }
  };
  const cancel = async () => {
    const active = activeRequest.current;
    if (!active || active.controller.signal.aborted || active.cancelRequested) return;
    active.cancelRequested = true;
    setInterimResult(null);
    setStage('cancel_requested');
    try {
      const state = await aiAssistantService.cancelRequest(active.id);
      if (activeRequest.current !== active || active.controller.signal.aborted || identityRef.current !== identity) return;
      if (state?.status === 'cancelled' || state?.run_status === 'cancelled') {
        if (state.request_id !== active.id || (state.conversation_id != null && String(state.conversation_id) !== active.conversationId)) {
          throw new Error('Не удалось подтвердить отмену запроса.');
        }
        updatePendingAssistantRequest(identity, active, false);
        active.controller.abort();
        setApproved(null);
        setError('Запрос отменён.');
      } else {
        realtimePollWake.current?.();
      }
    } catch (reason) {
      if (activeRequest.current !== active || active.controller.signal.aborted || identityRef.current !== identity) return;
      active.cancelRequested = false;
      setStage('recovering');
      setError(failureText(reason));
    }
  };
  const loadOlder = () => run(async () => {
    if (!conversation || !historyMeta || historyMeta.current_page >= historyMeta.last_page) return;
    const version = epoch.current;
    const history = await aiAssistantService.getHistory(conversation.id, historyMeta.current_page + 1);
    if (current(version)) { typedFacts.current = receiveAssistantTypedFacts(typedFacts.current, scope, history.items, Date.now()); setApproved(null); setMessages((items) => mergeMessages([...history.items, ...items])); setHistoryMeta(history.meta); }
  });
  const openSharing = () => run(async () => {
    if (!isOwner) return;
    const result = await aiAssistantService.getActiveMembers(1); setMembers(result.items); setMemberMeta(result.meta); setSharing(true);
  });
  const prepareAction = (action: AiAssistantAction) => run(async () => {
    if (!conversation || !canEdit) return;
    const version = epoch.current;
    setPreview(null);
    const prepared = await aiAssistantService.previewAction(conversation.id, action);
    if (current(version)) setPreview(prepared);
  });
  const resolvePreparedAction = (operation: 'execute' | 'cancel') => run(async () => {
    if (!conversation || !canEdit || !preview || (operation === 'execute' && preview.executable === false)) return;
    const version = epoch.current;
    if (!(Date.parse(preview.expires_at) > Date.now())) {
      setPreview(null);
      throw new Error(expiredActionMessage);
    }
    try {
      if (operation === 'execute') await aiAssistantService.executeAction(conversation.id, preview);
      else await aiAssistantService.cancelAction(conversation.id, preview);
    } catch (reason) {
      if (current(version) && (reason instanceof AssistantActionEndedError ||
        (reason instanceof AssistantApiError && [403, 409, 422].includes(reason.status)))) setPreview(null);
      throw reason;
    }
    if (!current(version)) return;
    setPreview(null);
    if (operation === 'cancel') return;
    const history = await aiAssistantService.getHistory(conversation.id);
    if (!current(version)) return;
    setMessages(history.items);
    setHistoryMeta(history.meta);
  });
  const downloadArtifact = (url: string, filename: string) => run(async () => {
    const blob = await aiAssistantService.downloadReport(url);
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl; link.download = filename.replace(/[\\/]/g, '_').split('').filter((character) => character.charCodeAt(0) > 31).join('');
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  });
  const submit = (event: FormEvent) => { event.preventDefault(); void (approved ? send() : requestQuote()); };
  return <div className="mx-auto grid max-w-6xl gap-6 pb-16 lg:grid-cols-[280px_minmax(0,1fr)]">
    <aside className="space-y-4"><AiAssistantCoveragePanel />
      <Card><CardContent className="space-y-3 p-4"><p className="font-medium">Ваши чаты</p><p className="text-xs text-muted-foreground">Новый чат виден только вам. Доступ другим сотрудникам предоставляется явно.</p>
        <Button className="w-full" variant="outline" disabled={busy} onClick={() => void run(async () => { const created = await aiAssistantService.createConversation(); setConversations((items) => [created, ...items]); busyRef.current = false; await selectConversation(created); })}><Plus className="mr-2 h-4 w-4" />Новый чат</Button>
        {conversations.map((item) => <Button key={item.id} variant={conversation?.id === item.id ? 'secondary' : 'ghost'} className="h-auto w-full justify-start whitespace-normal text-left" disabled={busy} onClick={() => void selectConversation(item)}>{item.title || 'Новый разговор'}</Button>)}
        {listMeta && listMeta.current_page < listMeta.last_page && <Button variant="ghost" disabled={busy} onClick={() => void run(async () => { const list = await aiAssistantService.getConversations(listMeta.current_page + 1); setConversations((items) => [...new Map([...items, ...list.items].map((item) => [item.id, item])).values()]); setListMeta(list.meta); })}>Ещё чаты</Button>}
      </CardContent></Card>
      <Card><CardContent className="space-y-3 p-4"><p className="font-medium">Статистика помощника</p><p>Запросов: {usage?.used ?? '—'}</p>{usage?.tokens_used !== undefined && <p className="text-xs text-muted-foreground">Токенов: {usage.tokens_used.toLocaleString('ru-RU')}{usage.cost_rub !== undefined ? ` · ${usage.cost_rub.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽` : ''}</p>}</CardContent></Card>
      <Card><CardContent className="space-y-3 p-4"><p className="font-medium">Единицы МОСТ</p><p>Доступно: {balance ? assistantUnits(balance.available_minor) : '—'} ед.</p><p className="text-xs text-muted-foreground">За период: {balance ? assistantUnits(balance.included_minor) : '—'} · куплено: {balance ? assistantUnits(balance.purchased_minor) : '—'} · зарезервировано: {balance ? assistantUnits(balance.reserved_minor) : '—'}</p>{balance?.base_period_expires_at && <p className="text-xs">Единицы периода действуют до {new Date(balance.base_period_expires_at).toLocaleDateString('ru-RU')}</p>}{balance?.billing_mode === 'shadow' ? <p className="text-xs text-muted-foreground">Списания выключены. Показана оценка расхода, фактическое списание — 0.</p> : balance && !balance.charging_enabled ? <p className="text-xs text-muted-foreground">Списания пока не включены.</p> : null}
        {canPurchaseCredits ? balance?.packs.map((pack) => <Button key={pack.id} className="w-full" variant="outline" disabled={busy} onClick={() => void run(async () => { const order = await aiAssistantService.purchase(pack.id); const url = new URL(order.confirmation_url); if (url.protocol !== 'https:') throw new Error('Некорректная платёжная ссылка.'); window.location.assign(url.href); })}>{assistantUnits(pack.units_minor)} ед. · {assistantUnits(pack.amount_minor)} ₽</Button>) : <p className="text-xs text-muted-foreground">Покупка единиц МОСТ сейчас недоступна.</p>}
      </CardContent></Card>
      <Card><CardContent className="space-y-2 p-4"><p className="font-medium">Личная память</p><p className="text-xs text-muted-foreground">Только для ваших ответов в текущей организации.</p><label htmlFor="assistant-memory" className="sr-only">Факт для памяти</label><textarea id="assistant-memory" value={memoryText} onChange={(event) => setMemoryText(event.target.value)} maxLength={1000} rows={3} className="w-full rounded-md border bg-background p-2 text-sm" /><Button size="sm" variant="outline" disabled={busy || !memoryText.trim()} onClick={() => void run(async () => { const saved = editingMemory ? await aiAssistantService.updateMemory(editingMemory, memoryText.trim()) : await aiAssistantService.createMemory(memoryText.trim(), conversation?.id); setMemory((items) => [saved, ...items.filter((item) => item.id !== saved.id)]); setMemoryText(''); setEditingMemory(null); })}>Подтверждаю, сохранить</Button>{editingMemory && <Button size="sm" variant="ghost" onClick={() => { setEditingMemory(null); setMemoryText(''); }}>Отмена редактирования</Button>}
        {memory.map((item) => <div key={item.id} className="rounded border p-2 text-xs"><p>{item.content}</p><Button variant="ghost" size="sm" disabled={busy} onClick={() => { setEditingMemory(item.id); setMemoryText(item.content); }}>Изменить</Button><Button variant="ghost" size="sm" disabled={busy} onClick={() => void run(async () => { await aiAssistantService.deleteMemory(item.id); setMemory((items) => items.filter((entry) => entry.id !== item.id)); })}>Удалить</Button></div>)}
      </CardContent></Card>
    </aside>
    <section className="min-w-0 space-y-5"><header><Bot className="mb-3 h-8 w-8 text-primary" /><h1 className="text-3xl font-bold">Помощник МОСТ</h1><p className="mt-2 text-muted-foreground">Помощник анализирует данные организации и помогает перейти к нужным разделам. Изменения выполняются после вашего подтверждения.</p></header>{error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <Card><CardContent className="space-y-5 p-5">{loading ? <p><Loader2 className="inline h-4 w-4 animate-spin" /> Загружаем…</p> : !conversation ? <p>Выберите или создайте чат.</p> : <>
        {isOwner && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => void openSharing()}>Настроить доступ</Button><Button variant="outline" disabled={busy} onClick={() => void run(async () => { await aiAssistantService.deleteConversation(conversation.id); epoch.current++; typedFacts.current = emptyAssistantTypedFacts(null); setConversations((items) => items.filter((item) => item.id !== conversation.id)); setConversation(null); setMessages([]); setApproved(null); setPreview(null); })}>Удалить чат</Button></div>}
        {sharing && <div className="space-y-3 rounded border p-3"><p>Доступ к чату не расширяет права на данные. Без участников чат личный.</p>{members.filter((member) => String(member.id) !== String(user?.id)).map((member) => <label key={member.id} className="flex items-center justify-between gap-3"><span>{member.name}</span><select aria-label={`Доступ: ${member.name}`} value={participants.find((item) => item.user_id === String(member.id))?.role ?? ''} onChange={(event) => { const role = event.target.value; setParticipants((items) => [...items.filter((item) => item.user_id !== String(member.id)), ...(role === 'viewer' || role === 'editor' ? [{ user_id: String(member.id), name: member.name, role } satisfies AiAssistantParticipant] : [])]); }}><option value="">Нет доступа</option><option value="viewer">Читатель</option><option value="editor">Участник</option></select></label>)}{memberMeta && memberMeta.current_page < memberMeta.last_page && <Button variant="ghost" disabled={busy} onClick={() => void run(async () => { const next = await aiAssistantService.getActiveMembers(memberMeta.current_page + 1); setMembers((items) => [...items, ...next.items]); setMemberMeta(next.meta); })}>Ещё сотрудники</Button>}<Button disabled={busy} onClick={() => void run(async () => { setParticipants(await aiAssistantService.setParticipants(conversation.id, participants)); setSharing(false); })}>Подтвердить доступ</Button><Button variant="ghost" disabled={busy} onClick={() => void run(async () => { setParticipants(await aiAssistantService.getParticipants(conversation.id)); setSharing(false); })}>Отмена</Button></div>}
        {historyMeta && historyMeta.current_page < historyMeta.last_page && <Button variant="outline" disabled={busy} onClick={() => void loadOlder()}>Предыдущие сообщения</Button>}
        <div className="max-h-[52vh] space-y-4 overflow-y-auto pr-1">{messages.length === 0 && attachments.length === 0 && !interimResult && <p className="text-sm text-muted-foreground">Задайте вопрос помощнику или прикрепите изображение.</p>}{messages.map((item) => <article key={item.id} className={item.role === 'user' ? 'ml-4 rounded-lg bg-primary p-3 text-primary-foreground' : 'mr-4 rounded-lg bg-muted p-3'}>
        {item.role === 'assistant' && item.metadata?.response_kind === 'general_information' && (
          <p className="mb-2 text-xs font-medium text-muted-foreground">Общая информация · данные МОСТ не проверялись</p>
        )}
        <p className="whitespace-pre-wrap">{item.content}</p>
        {item.role === 'assistant' && <AssistantResultDetails metadata={item.metadata} />}{completedSources(completedProgress[item.id] ?? []).length > 0 && <ol aria-label="Проверенные разделы" className="mt-3 space-y-1 border-t pt-2 text-xs text-muted-foreground">{completedSources(completedProgress[item.id] ?? []).map((step) => <li key={progressKey(step)}>{progressLabels[step.code].completed}</li>)}</ol>}{item.metadata?.attachments?.map((attachment) => <AiAssistantAttachmentImage key={attachment.id} attachment={attachment} />)}{[...(item.metadata?.source_refs ?? []), ...(item.metadata?.rag_context?.sources ?? []), ...(item.metadata?.entity_references ?? [])].map((source, index) => {
          if (!source || source.source_type === 'knowledge' || source.entity_type === 'knowledge_article') return null;
          const published = index < (item.metadata?.source_refs?.length ?? 0);
          const decisionContract = item.role === 'assistant' ? item.metadata?.decision_contract : undefined;
          const allowDocumentCell = published && index <= maxSourcePreviewIndex && decisionContract === 3 && item.metadata
            && !Object.prototype.hasOwnProperty.call(item.metadata, 'source_refs_version');
          if (conversation && published && isDocumentCitation(source, item.metadata?.source_refs_version, decisionContract, allowDocumentCell)) {
            return <AiAssistantCitation key={index} conversationId={conversation.id} messageId={item.id} sourceIndex={index}
              source={source} version={item.metadata?.source_refs_version} decisionContract={decisionContract} allowDocumentCell={allowDocumentCell} />;
          }
          if (source.preview_kind === DOCUMENT_CELL_PREVIEW_KIND) return null;
          const sourceUrl = source.navigation?.url ?? source.url;
          const reportUrl = sourceUrl?.includes('/api/v1/ai-assistant/reports/') ? sourceUrl : undefined;
          const href = reportUrl ? undefined : assistantSourceUrl(sourceUrl, assistantSourceProjectId(source));
          const turnSource = item.role === 'assistant' && published && hasTurnSources(item.metadata);
          const label = (turnSource ? source.display_label : undefined) ?? source.title ?? source.name;
          if (reportUrl) return <div key={index} className="mt-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => void downloadArtifact(reportUrl, source.title ?? 'Отчёт')}>Скачать отчёт: {source.title ?? 'Отчёт'}</Button></div>;
          if (href) return <div key={index} className="mt-2 text-xs"><a href={href} className="underline" target="_blank" rel="noreferrer">Открыть проект: {label ?? 'Источник'}</a></div>;
          return turnSource && label ? <p key={index} className="mt-2 break-words text-xs text-muted-foreground">{label}</p> : null;
        })}{assistantArtifacts(item.metadata).map((artifact, index) => {
          if (artifact.artifact_type === 'core_report_task') return <div key={artifact.task_id ?? index} className="mt-2 text-xs"><p className="font-medium">{artifact.title ?? 'Отчёт'}</p><p>{reportTaskStatus(artifact.status)}</p></div>;
          const url = artifact.download_url ?? artifact.url;
          return url ? <Button key={`artifact-${index}`} className="mt-2" variant="outline" disabled={busy} onClick={() => void downloadArtifact(url, artifact.filename ?? artifact.file_name ?? 'Отчёт')}>Скачать: {artifact.title ?? artifact.filename ?? 'Отчёт'}</Button> : null;
        })}{(item.metadata?.proposed_actions ?? item.metadata?.suggested_actions ?? item.metadata?.actions ?? item.metadata?.next_actions?.filter((action) => action.tool_name && action.type === 'act' && action.requires_confirmation) ?? []).map((action, index) => <Button key={index} className="mt-2" variant="outline" disabled={busy || !canEdit || action.allowed === false} onClick={() => void prepareAction({ ...action, origin_request_id: action.origin_request_id ?? item.metadata?.request_id })}>Проверить действие: {action.label ?? 'Предложенное изменение'}</Button>)}</article>)}{interimResult && <AssistantInterimCard key={interimResult.key} result={interimResult} />}</div>
        {pausedRequest && <Button type="button" variant="outline" disabled={busy} onClick={() => void run(() => observeRequest(pausedRequest))}>Проверить состояние запроса</Button>}
        {preview && <div className="space-y-2 rounded border border-amber-500 p-3">
          <p className="font-medium">{preview.title}</p>
          <p>{preview.description}</p>
          <details open>
            <summary>Изменения</summary>
            <pre className="overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify({ before: preview.before, after: preview.after }, null, 2)}</pre>
          </details>
          {preview.warnings?.map((warning) => <p key={warning}>{warning}</p>)}
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy || !canEdit || preview.executable === false} onClick={() => void resolvePreparedAction('execute')}>Подтверждаю изменение</Button>
            <Button type="button" variant="outline" disabled={busy || !canEdit} onClick={() => void resolvePreparedAction('cancel')}>Отменить действие</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setPreview(null)}>Закрыть предпросмотр</Button>
          </div>
        </div>}
        {busy && observingRequest && <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
          <div role="status" aria-live="polite">
            <p className="font-medium">{currentActivity(visibleSteps, stage)}</p>
            {stage !== 'sending' && <p className="text-muted-foreground">Прошло {elapsedLabel(elapsedSeconds)}</p>}
          </div>
          {visibleSteps.length > 0 && <details>
            <summary className="cursor-pointer font-medium">Этапы обработки</summary>
            <ol className="mt-2 space-y-1 pl-4 text-muted-foreground">
              {visibleSteps.map((step) => <li key={progressKey(step)}>{stepLabels[step.code]} · {stepStateLabels[step.state]}</li>)}
            </ol>
          </details>}
        </div>}
        {activeRequest.current && <Button type="button" variant="outline" disabled={stage === 'cancel_requested'} onClick={() => void cancel()}><Square className="mr-2 h-4 w-4" />Отменить запрос</Button>}
        {canEdit && <form onSubmit={submit} className="space-y-3">
          <label htmlFor="assistant-question" className="sr-only">Вопрос помощнику</label>
          <textarea id="assistant-question" value={question} onChange={(event) => { setQuestion(event.target.value); setApproved(null); }} disabled={busy} maxLength={4000} rows={4} className="w-full rounded-md border bg-background p-3" placeholder="Опишите задачу или задайте вопрос" />
          {attachments.map((item) => <AiAssistantAttachmentImage key={item.preview} preview={item.preview} progress={item.progress} error={item.error} attachment={item.metadata} onRemove={() => removeAttachment(item.preview)} />)}
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
            <Paperclip className="h-4 w-4" />Прикрепить изображение
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || isUploadingAttachments || attachments.length >= 2} onChange={(event) => { void addImages(event.target.files); event.currentTarget.value = ''; }} />
          </label>
          <span className="text-xs text-muted-foreground">До 2 изображений JPEG, PNG или WebP; каждое до 5 МБ, сторона до 2048 пикселей.</span>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm"><input type="checkbox" checked={allowActions} disabled={busy} onChange={(event) => { setAllowActions(event.target.checked); setApproved(null); }} /> Предлагать изменения с подтверждением</label>
          </div>
          {approved && <div className="rounded bg-amber-50 p-3 text-sm text-amber-950">
            Оценка расхода: от {assistantUnits(approved.quote.min_units_minor)} до {assistantUnits(approved.quote.max_units_minor)} ед. МОСТ. {balance?.billing_mode === 'shadow' ? 'Списания выключены, фактическое списание — 0. ' : ''}Подтвердите максимальную оценку. Оценка до {new Date(approved.quote.expires_at).toLocaleTimeString('ru-RU')}.
          </div>}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={busy || !!pausedRequest || (!question.trim() && attachments.length === 0) || attachments.some((item) => !item.metadata || item.error)}><Send className="mr-2 h-4 w-4" />{approved ? 'Подтвердить и отправить' : 'Рассчитать стоимость'}</Button>
          </div>
        </form>}
      </>}</CardContent></Card>
    </section>
  </div>;
};
export default AiAssistantPage;
