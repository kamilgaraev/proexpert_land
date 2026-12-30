import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BlogArticlePage from './BlogArticlePage';
import { useSEO } from '@/hooks/useSEO';
import type { BlogArticle } from '@/types/blog';
import UmamiAnalytics from '@/components/analytics/UmamiAnalytics';
import { trackYandexEvent } from '@/components/analytics/YandexMetrika';

vi.mock('@/utils/marketingConsent', () => ({ hasAnalyticsConsent: () => true, getCookieConsent: () => ({ analytics: true }), COOKIE_CONSENT_EVENT: 'prohelper:cookie-consent-change', BLOG_READING_VISITOR_KEY: 'most.blog.visitor.v1' }));

vi.mock('@/components/analytics/UmamiAnalytics', () => ({ default: vi.fn(() => null) }));
vi.mock('@/components/analytics/YandexMetrika', () => ({ trackYandexEvent: vi.fn() }));

const blogApiMocks = vi.hoisted(() => ({
  getArticle: vi.fn(),
  recordReading: vi.fn(),
  getPreviewArticle: vi.fn(),
  getRelatedArticles: vi.fn(),
}));

vi.mock('@/utils/blogPublicApi', () => ({
  blogPublicApi: blogApiMocks,
}));

vi.mock('./BlogPublicLayout', () => ({
  default: ({ children, title }: { children: ReactNode; title: string }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}));

vi.mock('./BlogSidebar', () => ({ default: () => <aside /> }));
vi.mock('./BlogArticleCard', () => ({ default: () => <article /> }));

const BlogIndex = () => {
  useSEO({
    title: 'Блог МОСТ',
    description: 'Материалы МОСТ.',
  });

  return <Link to="/blog/missing-article">Открыть отсутствующую статью</Link>;
};

const renderRoutes = (articleElement: ReactNode, initialEntry = '/blog/missing-article') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/blog" element={<BlogIndex />} />
        <Route path="/blog/:slug" element={articleElement} />
      </Routes>
    </MemoryRouter>,
  );

const createArticle = (slug: string, title = 'Старая статья'): BlogArticle => ({
  id: 1,
  title,
  slug,
  excerpt: 'Описание старой статьи.',
  content: '<p>Материал</p>',
  status: 'published',
  published_at: '2026-01-01T00:00:00Z',
  views_count: 10,
  likes_count: 0,
  comments_count: 0,
  reading_time: 1,
  estimated_reading_time: 1,
  is_featured: false,
  allow_comments: true,
  is_published_in_rss: true,
  noindex: false,
  sort_order: 1,
  url: `/blog/${slug}`,
  is_published: true,
  category: {
    id: 1,
    name: 'Управление',
    slug: 'management',
    color: '#000000',
    sort_order: 1,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  author: {
    id: 1,
    name: 'МОСТ',
    email: null,
  },
  tags: [],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

const expectMissingArticleSeo = async () => {
  await waitFor(() => {
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow, noarchive',
    );
    expect(document.querySelector('meta[name="googlebot"]')?.getAttribute('content')).toBe(
      'noindex, nofollow',
    );
    expect(document.querySelector('#ld-json')).toBeNull();
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://1мост.рф/blog',
    );
  });
};

describe('BlogArticlePage SEO for unavailable articles', () => {
  beforeEach(() => {
    vi.mocked(UmamiAnalytics).mockClear();
    vi.mocked(trackYandexEvent).mockClear();
    blogApiMocks.getArticle.mockReset();
    blogApiMocks.getPreviewArticle.mockReset();
    blogApiMocks.getRelatedArticles.mockReset();
    document.head.innerHTML = [
      '<script id="ld-json" type="application/ld+json">{"@context":"https://schema.org","@graph":[]}</script>',
      '<meta name="robots" content="index, follow">',
      '<meta name="googlebot" content="index, follow">',
    ].join('');
  });

  it('подключает собственную аналитику только для найденной опубликованной статьи', () => {
    blogApiMocks.getRelatedArticles.mockResolvedValue([]);
    renderRoutes(<BlogArticlePage initialArticle={createArticle('published-article')} />, '/blog/published-article');
    expect(vi.mocked(UmamiAnalytics).mock.calls.some(([props]) => props.publishedBlogPath === '/blog/published-article')).toBe(true);
    expect(blogApiMocks.recordReading).toHaveBeenCalledWith('published-article', expect.objectContaining({ active_seconds: 0 }));
  });

  it('не подключает собственную аналитику для неопубликованной статьи', () => {
    blogApiMocks.getRelatedArticles.mockResolvedValue([]);
    renderRoutes(<BlogArticlePage initialArticle={{ ...createArticle('draft-article'), status: 'draft', is_published: false }} />, '/blog/draft-article');
    expect(UmamiAnalytics).not.toHaveBeenCalled();
    expect(blogApiMocks.recordReading).not.toHaveBeenCalled();
  });

  it.each([
    ['obshchiy-zhurnal-rabot-v-stroitelstve', '/general-work-journal#workflow'],
    ['akt-osvidetelstvovaniya-skrytyh-rabot', '/construction-documents#workflow'],
    ['programma-dlya-snabzheniya-v-stroitelstve', '/construction-procurement#workflow'],
    ['snabzhenie-v-stroitelstve', '/construction-procurement#process-comparison'],
  ])('отправляет по одному событию на ссылку шаблона и CTA в %s', async (slug, productLink) => {
    blogApiMocks.getRelatedArticles.mockResolvedValue([]);
    const article = {
      ...createArticle(slug),
      content: [
        '<a href="https://files.example.test/example.xlsx?private=example" class="blog-material__download" download="example.xlsx">Шаблон <span>Excel</span></a>',
        `<a href="${productLink}" ${slug.includes('snabzhen') ? '' : 'class="blog-cta-link"'}>Процесс в МОСТ</a>`,
        '<a href="/contact" class="blog-cta-link">Обсудить</a>',
      ].join(''),
    };
    const view = renderRoutes(<BlogArticlePage initialArticle={article} />, `/blog/${slug}`);
    view.container.addEventListener('click', (event) => event.preventDefault());
    await waitFor(() => expect(blogApiMocks.getRelatedArticles).toHaveBeenCalled());
    fireEvent.click(screen.getByText('Excel'));
    fireEvent.click(screen.getByRole('link', { name: 'Процесс в МОСТ' }));
    fireEvent.click(screen.getByRole('link', { name: 'Обсудить' }));

    expect(vi.mocked(trackYandexEvent).mock.calls).toEqual([
      ['blog_template_click', { article_slug: slug }],
      ['blog_product_click', { article_slug: slug, product: productLink }],
    ]);
  });

  it('показывает переход к сравнению с доставкой и измеряет только разрешённые ссылки', async () => {
    const slug = 'konkurentnyy-list-v-stroitelstve';
    const product = '/construction-procurement#compare-offers';
    blogApiMocks.getRelatedArticles.mockResolvedValue([]);
    const article = {
      ...createArticle(slug),
      content: '<a href="/construction-procurement?private=1">Другая ссылка</a><a href="/file" download class="blog-material__download">Шаблон</a>',
    };
    const view = renderRoutes(<BlogArticlePage initialArticle={article} />, `/blog/${slug}`);
    view.container.addEventListener('click', (event) => event.preventDefault());
    const link = await screen.findByRole('link', { name: /Сравнить два предложения с доставкой/ });
    expect(link).toHaveAttribute('href', product);
    fireEvent.click(link);
    fireEvent.click(screen.getByText('Другая ссылка'));
    fireEvent.click(screen.getByText('Шаблон'));
    expect(vi.mocked(trackYandexEvent).mock.calls).toEqual([
      ['blog_product_click', { article_slug: slug, product }],
      ['blog_template_click', { article_slug: slug }],
    ]);
  });

  it('не показывает ссылку и не учитывает переход для черновика', async () => {
    const slug = 'konkurentnyy-list-v-stroitelstve';
    const article = {
      ...createArticle(slug), status: 'draft' as const, is_published: false,
      content: '<a href="/file" download class="blog-material__download">Шаблон</a>',
    };
    blogApiMocks.getRelatedArticles.mockResolvedValue([]);
    const view = renderRoutes(<BlogArticlePage initialArticle={article} />, `/blog/${slug}`);
    view.container.addEventListener('click', (event) => event.preventDefault());
    await waitFor(() => expect(blogApiMocks.getRelatedArticles).toHaveBeenCalled());
    fireEvent.click(screen.getByText('Шаблон'));
    expect(screen.queryByRole('link', { name: /Сравнить два предложения/ })).toBeNull();
    expect(trackYandexEvent).not.toHaveBeenCalled();
  });

  it('preserves the server 404 SEO state during hydration', async () => {
    renderRoutes(
      <BlogArticlePage
        initialArticleNotFound
        initialArticleNotFoundSlug="missing-article"
      />,
    );

    await screen.findByText('Статья не найдена');

    expect(blogApiMocks.getArticle).not.toHaveBeenCalled();
    await expectMissingArticleSeo();
  });

  it('switches from the blog graph to noindex after a client 404', async () => {
    blogApiMocks.getArticle.mockRejectedValue({ response: { status: 404 } });
    renderRoutes(<BlogArticlePage />, '/blog');

    await waitFor(() => {
      expect(document.querySelector('#ld-json')).not.toBeNull();
      expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('index, follow');
    });

    fireEvent.click(screen.getByRole('link', { name: 'Открыть отсутствующую статью' }));
    await screen.findByText('Статья не найдена');

    expect(blogApiMocks.getArticle).toHaveBeenCalledWith('missing-article');
    await expectMissingArticleSeo();
  });

  it('does not retain previous article SEO while the next slug is loading', async () => {
    let resolveNextArticle!: (value: { data: { data: BlogArticle } }) => void;
    const nextArticleRequest = new Promise<{ data: { data: BlogArticle } }>((resolve) => {
      resolveNextArticle = resolve;
    });
    blogApiMocks.getArticle.mockImplementation((slug: string) => (
      slug === 'old-article'
        ? Promise.resolve({ data: { data: createArticle(slug) } })
        : nextArticleRequest
    ));
    blogApiMocks.getRelatedArticles.mockResolvedValue({ data: { data: [] } });

    renderRoutes(
      <>
        <Link to="/blog/new-article">Открыть новую статью</Link>
        <BlogArticlePage />
      </>,
      '/blog/old-article',
    );

    await waitFor(() => {
      expect(document.title).toBe('Старая статья | МОСТ');
    });

    fireEvent.click(screen.getByRole('link', { name: 'Открыть новую статью' }));

    await waitFor(() => {
      expect(document.title).toBe('Блог МОСТ');
      expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        'https://1мост.рф/blog/new-article',
      );
      expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
        'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
      );
    });

    expect(document.title).not.toContain('Старая статья');

    resolveNextArticle({ data: { data: createArticle('new-article', 'Новая статья') } });
    await waitFor(() => {
      expect(document.title).toBe('Новая статья | МОСТ');
    });
  });
});
