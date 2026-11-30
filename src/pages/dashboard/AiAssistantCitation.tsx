import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { aiAssistantService } from '@/services/aiAssistantService';
import { DOCUMENT_CELL_PREVIEW_KIND, readDocumentCellSourceLocator } from '@/services/assistantDocumentCellPreview';
import type { AiAssistantDocumentCellPreview, AiAssistantSource, AiAssistantSourcePreview } from '@/types/aiAssistant';

const isTurnDocumentCitation = (source: AiAssistantSource, decisionContract?: number): boolean =>
  decisionContract === 3 && source.preview_kind === 'source_chunk_preview';

export function isDocumentCitation(source: AiAssistantSource, version?: string, decisionContract?: number, allowDocumentCell = false): boolean {
  if (source.preview_kind === DOCUMENT_CELL_PREVIEW_KIND) {
    return allowDocumentCell && version === undefined && decisionContract === 3 && !!readDocumentCellSourceLocator(source);
  }
  return isTurnDocumentCitation(source, decisionContract) || (
    version === 'ordinary-publication-locator/1' && source.entity_type === 'assistant_document'
    && [source.document_id, source.unit_id, source.chunk_id, source.project_id].every((id) => typeof id === 'number' && Number.isSafeInteger(id) && id > 0)
    && source.entity_id === source.document_id
  );
}

function DocumentCellPreview({ cell }: { cell: AiAssistantDocumentCellPreview['cell'] }) {
  const fields = [
    { label: 'Лист', value: cell.address.sheet },
    { label: 'Ячейка', value: cell.address.cell },
    { label: 'Значение', value: cell.value.value },
    ...(cell.unit === null ? [] : [{ label: 'Единица измерения', value: cell.unit }]),
  ];
  return <dl className="space-y-2">
    {fields.map(({ label, value }) => <div key={label}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap break-words">{value}</dd>
    </div>)}
  </dl>;
}

type PreviewState = { key: string; loading: boolean; preview?: AiAssistantSourcePreview; error?: string };

export default function AiAssistantCitation({ conversationId, messageId, sourceIndex, source, version, decisionContract, allowDocumentCell = false }: {
  conversationId: string; messageId: string; sourceIndex: number; source: AiAssistantSource; version?: string; decisionContract?: number;
  allowDocumentCell?: boolean;
}) {
  const [state, setState] = useState<PreviewState | null>(null);
  const controller = useRef<AbortController | null>(null);
  const regionId = useId();
  const cellSource = allowDocumentCell && version === undefined && decisionContract === 3 ? readDocumentCellSourceLocator(source) : undefined;
  const key = JSON.stringify([conversationId, messageId, sourceIndex, source, version, decisionContract, allowDocumentCell]);
  const active = state?.key === key ? state : null;
  useEffect(() => () => { controller.current?.abort(); }, [key]);

  const load = async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ key, loading: true });
    try {
      const preview = cellSource
        ? await aiAssistantService.getSourcePreview(conversationId, messageId, sourceIndex, current.signal, cellSource)
        : await aiAssistantService.getSourcePreview(conversationId, messageId, sourceIndex, current.signal);
      if (!current.signal.aborted) setState({ key, loading: false, preview });
    } catch {
      if (!current.signal.aborted) setState({ key, loading: false, error: 'Источник недоступен. Возможно, права доступа или документ изменились.' });
    }
  };

  if (!cellSource && !isDocumentCitation(source, version, decisionContract)) return null;
  const label = cellSource?.display_label ?? (isTurnDocumentCitation(source, decisionContract) ? source.display_label ?? source.title : undefined);

  return <div className="mt-3 space-y-2 text-sm">
    {label && <p className="break-words text-xs text-muted-foreground">{label}</p>}
    <Button size="sm" variant="outline" aria-expanded={active !== null} aria-controls={regionId} onClick={() => {
      if (active) { controller.current?.abort(); setState(null); } else { void load(); }
    }}>{active ? 'Закрыть источник' : 'Открыть источник'}</Button>
    {active && <section id={regionId} aria-label={cellSource ? 'Ячейка источника' : 'Фрагмент источника'} className="space-y-2 rounded-md border bg-background p-3">
      {active.loading && <p role="status">Загружаем источник…</p>}
      {active.error && <><p role="alert">{active.error}</p><Button size="sm" variant="outline" onClick={() => void load()}>Повторить загрузку</Button></>}
      {active.preview && <><h4 className="break-words font-medium">{active.preview.title || 'Фрагмент документа'}</h4>
        {active.preview.kind === DOCUMENT_CELL_PREVIEW_KIND ? <DocumentCellPreview cell={active.preview.cell} /> : <>
          <p className="whitespace-pre-wrap break-words">{active.preview.content}</p>
          {active.preview.content_range.truncated && <p className="text-xs text-muted-foreground">Показано начало фрагмента.</p>}
        </>}
      </>}
    </section>}
  </div>;
}
