import api from './api';
import { encodeKnowledgeArticleSlug, isKnowledgeArticleSlug } from './knowledgeArticleRoutes';
import type {
  KnowledgeArticleDetail,
  KnowledgeArticleSummary,
  KnowledgeArticleTreeNode,
  KnowledgeContextHelp,
  KnowledgeFeedbackPayload,
  KnowledgeHubApiEnvelope,
  KnowledgeHubFilters,
  KnowledgeHubOverview,
  KnowledgeHubPaginatedResponse,
  KnowledgeSearchResult,
} from '@/types/knowledgeHub';

const KNOWLEDGE_HUB_PATH = '/knowledge-hub';
const ARTICLE_READ_TIMEOUT = 15_000;

const buildParams = (filters?: KnowledgeHubFilters): URLSearchParams => {
  const params = new URLSearchParams();

  if (!filters) {
    return params;
  }

  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    params.append(key, String(value));
  });

  return params;
};

const pathWithParams = (path: string, filters?: KnowledgeHubFilters): string => {
  const params = buildParams(filters);
  const query = params.toString();

  return query ? `${path}?${query}` : path;
};

const unwrap = <T>(response: { data: KnowledgeHubApiEnvelope<T> }): T => response.data.data;

const unwrapPaginated = <T>(response: {
  data: KnowledgeHubApiEnvelope<T[]>;
}): KnowledgeHubPaginatedResponse<T> => ({
  data: Array.isArray(response.data.data) ? response.data.data : [],
  meta: response.data.meta ?? {
    current_page: 1,
    per_page: Array.isArray(response.data.data) ? response.data.data.length : 0,
    last_page: 1,
    total: Array.isArray(response.data.data) ? response.data.data.length : 0,
  },
});

export const knowledgeHubApi = {
  getOverview: async (): Promise<KnowledgeHubOverview> => {
    const response = await api.get(`${KNOWLEDGE_HUB_PATH}/overview`);

    return unwrap<KnowledgeHubOverview>(response as { data: KnowledgeHubApiEnvelope<KnowledgeHubOverview> });
  },

  getArticles: async (
    filters?: KnowledgeHubFilters,
    signal?: AbortSignal,
  ): Promise<KnowledgeHubPaginatedResponse<KnowledgeArticleSummary>> => {
    const response = await api.get(pathWithParams(`${KNOWLEDGE_HUB_PATH}/articles`, filters), { signal, timeout: ARTICLE_READ_TIMEOUT });

    return unwrapPaginated<KnowledgeArticleSummary>(
      response as { data: KnowledgeHubApiEnvelope<KnowledgeArticleSummary[]> },
    );
  },

  getArticle: async (slug: string, signal?: AbortSignal): Promise<KnowledgeArticleDetail> => {
    if (!isKnowledgeArticleSlug(slug)) throw new Error('Материал недоступен.');
    const response = await api.get<KnowledgeHubApiEnvelope<KnowledgeArticleDetail>>(`${KNOWLEDGE_HUB_PATH}/articles/${encodeKnowledgeArticleSlug(slug)}`, { signal, timeout: ARTICLE_READ_TIMEOUT });
    if (!response.data.success || !response.data.data) throw new Error('Материал недоступен.');
    return response.data.data;
  },

  searchArticles: async (
    filters: KnowledgeHubFilters & { q: string },
    signal?: AbortSignal,
  ): Promise<KnowledgeHubPaginatedResponse<KnowledgeSearchResult>> => {
    const response = await api.get(pathWithParams(`${KNOWLEDGE_HUB_PATH}/search`, filters), { signal, timeout: ARTICLE_READ_TIMEOUT });

    return unwrapPaginated<KnowledgeSearchResult>(
      response as { data: KnowledgeHubApiEnvelope<KnowledgeSearchResult[]> },
    );
  },

  getTree: async (filters?: KnowledgeHubFilters): Promise<KnowledgeArticleTreeNode[]> => {
    const response = await api.get(pathWithParams(`${KNOWLEDGE_HUB_PATH}/tree`, filters));

    return unwrap<KnowledgeArticleTreeNode[]>(
      response as { data: KnowledgeHubApiEnvelope<KnowledgeArticleTreeNode[]> },
    );
  },

  getContextHelp: async (filters?: KnowledgeHubFilters, signal?: AbortSignal): Promise<KnowledgeContextHelp> => {
    const response = await api.get(pathWithParams(`${KNOWLEDGE_HUB_PATH}/context`, filters), { signal, timeout: ARTICLE_READ_TIMEOUT });

    return unwrap<KnowledgeContextHelp>(response as { data: KnowledgeHubApiEnvelope<KnowledgeContextHelp> });
  },

  sendFeedback: async (payload: KnowledgeFeedbackPayload): Promise<{ id: number }> => {
    const response = await api.post(`${KNOWLEDGE_HUB_PATH}/feedback`, payload);

    return unwrap<{ id: number }>(response as { data: KnowledgeHubApiEnvelope<{ id: number }> });
  },

  getChangelog: async (
    filters?: Omit<KnowledgeHubFilters, 'kind' | 'category'>,
  ): Promise<KnowledgeHubPaginatedResponse<KnowledgeArticleSummary>> => {
    const response = await api.get(pathWithParams(`${KNOWLEDGE_HUB_PATH}/changelog`, filters));

    return unwrapPaginated<KnowledgeArticleSummary>(
      response as { data: KnowledgeHubApiEnvelope<KnowledgeArticleSummary[]> },
    );
  },

  getChangelogEntry: async (slug: string): Promise<KnowledgeArticleDetail> => {
    const response = await api.get(`${KNOWLEDGE_HUB_PATH}/changelog/${encodeURIComponent(slug)}`);

    return unwrap<KnowledgeArticleDetail>(response as { data: KnowledgeHubApiEnvelope<KnowledgeArticleDetail> });
  },
};
