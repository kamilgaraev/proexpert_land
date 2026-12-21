import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { createFallbackBlock } from '@/constants/holdingSiteBuilder';
import { useHoldingSiteBuilder } from '@/hooks/useHoldingSiteBuilder';
import { createWorkspaceFixture } from '@/test/fixtures/holdingSiteBuilder';
import LandingEditorPage from './LandingEditorPage';

vi.mock('@/hooks/useHoldingSiteBuilder', () => ({
  useHoldingSiteBuilder: vi.fn(),
}));
vi.mock('@/contexts/PermissionsContext', () => ({
  usePermissionsContext: () => ({ can: () => true, isLoaded: true, isLoading: false }),
}));

afterEach(cleanup);

it('показывает русские подписи редактора и сохраняет названия и ссылки сайта', () => {
  const workspace = createWorkspaceFixture();
  const homePage = workspace.pages[0];
  const projects = createFallbackBlock('projects', 11);
  projects.content.projects = [{ id: 8, title: 'Bridge project', location: 'Иркутск', completed_at: '2026-03-21' }];
  const aboutPage = {
    ...homePage,
    id: 101,
    page_type: 'about',
    slug: '/about',
    title: 'About the team',
    navigation_label: 'About the team',
    is_home: false,
    sections: [...homePage.sections, projects],
  };
  vi.mocked(useHoldingSiteBuilder, { partial: true }).mockReturnValue({
    ...workspace,
    workspace,
    pages: [homePage, aboutPage],
    pageTemplates: [],
    blogArticles: [],
    selectedPage: aboutPage,
    selectedSection: projects,
    collaborators: [{ id: 1, role: 'owner', user: { name: 'Site owner' } }],
    revisions: [
      { id: 1, kind: 'published', label: 'Published 2026-03-21 10:00' },
      { id: 2, kind: 'published', label: 'Launch release' },
    ],
  });

  render(<MemoryRouter><LandingEditorPage /></MemoryRouter>);

  expect(screen.getByText('В предпросмотре — текущий черновик')).toBeInTheDocument();
  expect(screen.getByText('На сайте — опубликованная версия')).toBeInTheDocument();
  expect(screen.getByText('Вид на компьютере')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Предпросмотр' })).toHaveAttribute(
    'href',
    `${workspace.site.preview_url}&path=%2Fabout`,
  );
  expect(screen.getByRole('link', { name: 'Публичный сайт' })).toHaveAttribute('href', workspace.site.url);
  expect(screen.getByRole('button', { name: 'Home / Главная' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'About the team /about О компании' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Hero Главный баннер 1' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Название секции' })).toHaveValue('Проекты и кейсы');
  expect(screen.getByRole('textbox', { name: 'Местоположение' })).toHaveValue('Иркутск');
  expect(screen.getByRole('textbox', { name: 'Дата завершения' })).toHaveValue('2026-03-21');

  fireEvent.click(screen.getByRole('button', { name: 'Страница' }));
  expect(screen.getByDisplayValue('/about')).toHaveAccessibleName('Адрес страницы');
  expect(screen.getByRole('textbox', { name: 'Заголовок для поисковых систем' })).toHaveValue('Alpha Holding');

  fireEvent.click(screen.getByRole('button', { name: 'Ревизии' }));
  expect(screen.getByText('Владелец')).toBeInTheDocument();
  expect(screen.getByText('Site owner')).toBeInTheDocument();
  expect(screen.getByText('Публикация 2026-03-21 10:00')).toBeInTheDocument();
  expect(screen.getByText('Launch release')).toBeInTheDocument();
});
