import type { AiAssistantDocumentCellPreview, AiAssistantDocumentCellSource } from '@/types/aiAssistant';

export const DOCUMENT_CELL_PREVIEW_KIND = 'source_document_cell_preview';

const encoder = new TextEncoder();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

const isSheet = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && encoder.encode(value).length <= 124;

const isCellAddress = (value: unknown): value is string => {
  const address = typeof value === 'string' ? /^([A-Z]{1,3})([1-9][0-9]{0,6})$/.exec(value) : null;
  if (!address || address[0] !== value) return false;
  const [, column, row] = address;
  return (column.length < 3 || column <= 'XFD') && Number(row) <= 1048576;
};

const isText = (value: unknown, maxBytes: number): value is string =>
  typeof value === 'string' && value.trim() !== '' && encoder.encode(value).length <= maxBytes;

export function readDocumentCellSourceLocator(value: unknown): AiAssistantDocumentCellSource | undefined {
  if (!isRecord(value) || Object.keys(value).length !== 9) return undefined;
  const { entity_type, entity_id, project_id, document_id, unit_id, chunk_id, chunk_index, preview_kind, display_label } = value;
  if (entity_type !== 'assistant_document' || preview_kind !== DOCUMENT_CELL_PREVIEW_KIND
    || !isId(entity_id) || entity_id !== document_id || !isId(project_id) || !isId(unit_id) || !isId(chunk_id)
    || typeof chunk_index !== 'number' || !Number.isSafeInteger(chunk_index) || chunk_index < 0
    || typeof display_label !== 'string') return undefined;
  const separator = display_label.lastIndexOf('!');
  if (separator <= 0 || !isSheet(display_label.slice(0, separator)) || !isCellAddress(display_label.slice(separator + 1))) return undefined;

  return { entity_type, entity_id, project_id, document_id, unit_id, chunk_id, chunk_index, preview_kind, display_label };
}

export function readDocumentCellPreview(
  payload: unknown,
  messageId: string,
  sourceIndex: number,
  expectedSource: AiAssistantDocumentCellSource,
): AiAssistantDocumentCellPreview {
  const errorMessage = 'Не удалось проверить источник.';
  if (!isRecord(payload) || Object.keys(payload).length !== 6 || payload.kind !== DOCUMENT_CELL_PREVIEW_KIND
    || payload.message_id !== messageId || payload.source_index !== sourceIndex
    || !isRecord(payload.cell) || Object.keys(payload.cell).length !== 4) throw new Error(errorMessage);

  const source = readDocumentCellSourceLocator(payload.source);
  const { address, value, label, unit } = payload.cell;
  if (!source || (Object.keys(source) as (keyof AiAssistantDocumentCellSource)[]).some((field) => source[field] !== expectedSource[field])
    || !isRecord(address) || Object.keys(address).length !== 2 || !isSheet(address.sheet) || !isCellAddress(address.cell)
    || source.display_label !== `${address.sheet}!${address.cell}`
    || !isRecord(value) || Object.keys(value).length !== 2 || value.kind !== 'text' || !isText(value.value, 8000)
    || !isText(label, 200) || payload.title !== label
    || (unit !== null && (!isText(unit, 128) || Array.from(unit).length > 32))) throw new Error(errorMessage);

  return {
    kind: DOCUMENT_CELL_PREVIEW_KIND, message_id: messageId, source_index: sourceIndex, title: label, source,
    cell: { address: { sheet: address.sheet, cell: address.cell }, value: { kind: value.kind, value: value.value }, label, unit },
  };
}
