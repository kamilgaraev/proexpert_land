import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import BillingPage from './BillingPage';
import DashboardPage from './DashboardPage';
import { saveAuthToken } from '@/utils/authTokenStorage';
import { PermissionsProvider } from '@/contexts/PermissionsContext';
import { permissionsManager } from '@/services/permissionsManager';
import { usePermissions } from '@/hooks/usePermissions';
import { legalFixture } from '@/test/legalFixture';
import DashboardProtectedRoute from '@/components/DashboardProtectedRoute';

const { access, trackPaidOrder } = vi.hoisted(() => ({ access: { manage: true, view: true }, trackPaidOrder: vi.fn() }));
vi.mock('@/utils/conversionTracking', () => ({ trackPaidOrder }));
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: true, isLoading: false, token: 'test-token' }),
}));
vi.mock('@/hooks/usePermissions', async (importOriginal) => {
  const permissions = await importOriginal<typeof import('@/hooks/usePermissions')>();
  return {
    ...permissions,
    useCanAccess: (options: Parameters<typeof permissions.useCanAccess>[0]) => {
      const allowed = permissions.useCanAccess(options);
      if (options.permission === 'billing.manage') return access.manage;
      if (options.permission === 'billing.view') return access.view;
      return allowed;
    },
  };
});

const baseUrl = 'https://api.xn--1-xtbgmf.xn--p1ai/api/v1/landing';
const packageSlugs = ['working-entry', 'supply-warehouse', 'finance-contracts', 'quality-safety', 'workforce-output', 'machinery', 'sales-contractors'];
const packages = Array.from({ length: 7 }, (_, index) => ({
  slug: packageSlugs[index],
  name: `Пакет ${index + 1}`,
  description: `Описание ${index + 1}`,
  sort_order: index + 1,
  price: `${index + 1}000.00`,
  price_minor: (index + 1) * 100000,
  currency: 'RUB',
  billing_period_days: 30,
  modules: [{
    slug: `module-${index + 1}`,
    name: `Возможность ${index + 1}`,
    description: `Краткое описание возможности ${index + 1}`,
  }],
  highlights: [`Возможность ${index + 1}`],
  business_outcomes: [`Результат ${index + 1}`],
  is_active: index === 0,
  status: index === 0 ? 'active' : null,
  access_source: index === 0 ? 'paid_package' : null,
  current_period_start_at: index === 0 ? '2026-07-01T09:00:00Z' : null,
  current_period_end_at: index === 0 ? '2026-07-31T09:00:00Z' : null,
  trial_ends_at: null,
  trial_available: index !== 1,
  trial_used: index === 1,
}));

let accountStatus = 'active';
let activeModules: string[] = [];
let projectCreationAllowed = false;
let permissionsRequests = 0;
let permissionsUnavailable = false;
const server = setupServer(
  http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: { provider: 'yookassa', ready: true, buyer_ready: true, card_payments_enabled: true, auto_invoice_enabled: false } })),
  http.get(`${baseUrl}/billing/bank/invoices`, () => HttpResponse.json({ success: true, data: { items: [], meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 } } })),
  http.get('https://api.xn--1-xtbgmf.xn--p1ai/api/public/legal', () => HttpResponse.json({ success: true, data: legalFixture })),
  http.get('https://api.xn--1-xtbgmf.xn--p1ai/api/lk/v1/permissions', () => {
    permissionsRequests += 1;
    if (permissionsUnavailable) return HttpResponse.json({ success: false }, { status: 503 });
    return HttpResponse.json({ success: true, data: {
      user_id: 1, organization_id: 1, roles: [], active_modules: activeModules,
      permissions_flat: projectCreationAllowed ? ['admin.projects.edit'] : [],
      interfaces: projectCreationAllowed ? ['lk', 'admin'] : ['lk'],
    } });
  }),
  http.get(`${baseUrl}/packages`, () => HttpResponse.json({ success: true, data: packages })),
  http.get(`${baseUrl}/billing/commercial/renewal`, () => HttpResponse.json({ success: true, data: {
    status: accountStatus,
    auto_renew_enabled: true,
    saved_method_available: true,
    next_billing_at: '2026-07-31T09:00:00Z',
    grace_started_at: accountStatus === 'grace' ? '2026-07-31T09:00:00Z' : null,
    grace_ends_at: accountStatus === 'grace' ? '2026-08-07T09:00:00Z' : null,
    retry_status: accountStatus === 'grace' ? 'grace' : null,
    attempt_count: accountStatus === 'grace' ? 2 : 0,
    next_attempt_at: accountStatus === 'grace' ? '2026-08-01T00:00:00Z' : null,
    scheduled_change: null,
  } })),
  http.get(`${baseUrl}/billing/commercial/history`, () => HttpResponse.json({ success: true, data: [], meta: { current_page: 1, per_page: 20, last_page: 1, total: 0 } })),
  http.get(`${baseUrl}/billing/limits`, () => HttpResponse.json({ success: true, data: {
    account_status: accountStatus,
    offer_type: 'packages',
    monthly_package_amount_minor: 100000,
    monthly_package_amount: '1000.00',
    monthly_resource_amount_minor: 0,
    monthly_resource_amount: '0.00',
    currency: 'RUB',
    period: { start_at: '2026-07-01T09:00:00Z', end_at: '2026-07-31T09:00:00Z' },
    limits: [
      { key: 'users', name: 'Пользователи', unit: 'user', used: 2, limit: 3, remaining: 1, percent: 67, status: 'warning', enforcement: 'hard', sources: { free_base: 3, packages: 0, paid_addons: 0, corporate_override: null } },
      { key: 'projects', name: 'Проекты', unit: 'project', used: 8, limit: 12, remaining: 4, percent: 67, status: 'warning', enforcement: 'hard', sources: { free_base: 2, packages: 10, paid_addons: 0, corporate_override: null } },
      { key: 'storage_gb', name: 'Хранилище', unit: 'gb', used: 11.4, limit: 22, remaining: 10.6, percent: 52, status: 'warning', enforcement: 'hard', sources: { free_base: 2, packages: 20, paid_addons: 0, corporate_override: null } },
    ],
    resource_addons: [
      { slug: 'extra_users', limit_key: 'users', name: 'Дополнительные пользователи', unit: 'user', current_quantity: 0, step: 1, min: 0, max_self_service: 200, requires_package: null, available: true, pricing: { model: 'linear', currency: 'RUB', price_minor: 30000, amount: '300.00' } },
      { slug: 'extra_projects', limit_key: 'projects', name: 'Дополнительные проекты', unit: 'project', current_quantity: 1, step: 1, min: 0, max_self_service: 100, requires_package: null, available: true, pricing: { model: 'linear', currency: 'RUB', price_minor: 50000, amount: '500.00' } },
      { slug: 'extra_document_pages', limit_key: 'document_pages_month', name: 'Дополнительные страницы распознавания', unit: 'page', current_quantity: 0, step: 100, min: 0, max_self_service: 5000, requires_package: 'finance-contracts', available: false, pricing: { model: 'linear', currency: 'RUB', price_minor: 1000, amount: '10.00' } },
    ],
  } })),
  http.get(`${baseUrl}/billing/balance`, () => HttpResponse.json({
    organization_id: 1,
    balance_cents: 5000000,
    balance_formatted: '50 000 ₽',
    currency: 'RUB',
    updated_at: '2026-07-15T09:00:00Z',
  })),
  http.post(`${baseUrl}/billing/commercial/quote`, async ({ request }) => {
    const body = await request.json() as { target_package_slugs: string[]; full_suite: boolean; resources?: Array<{ slug: string; quantity: number }> };
    if (body.target_package_slugs.includes(packageSlugs[1]) && !body.target_package_slugs.includes(packageSlugs[2])) await delay(300);
    if (body.target_package_slugs.includes(packageSlugs[2])) await delay(10);
    const extraUsers = body.resources?.find((item) => item.slug === 'extra_users')?.quantity ?? 0;
    const extraProjects = body.resources?.find((item) => item.slug === 'extra_projects')?.quantity ?? 0;
    const documentPages = body.resources?.find((item) => item.slug === 'extra_document_pages')?.quantity ?? 0;
    if (extraUsers === 13) return HttpResponse.json({ success: false, message: 'Не удалось рассчитать дополнительный объём.' }, { status: 422 });
    const resourceItems = [
      ...(extraUsers > 0 ? [{ slug: 'extra_users', limit_key: 'users', quantity: extraUsers, amount_minor: extraUsers * 30000, amount: (extraUsers * 300).toFixed(2), currency: 'RUB', status: extraUsers > 200 ? 'requires_manager' : 'ok', requires_package: null }] : []),
      ...(extraProjects > 0 ? [{ slug: 'extra_projects', limit_key: 'projects', quantity: extraProjects, amount_minor: extraProjects * 50000, amount: (extraProjects * 500).toFixed(2), currency: 'RUB', status: extraProjects > 100 ? 'requires_manager' : 'ok', requires_package: null }] : []),
      ...(documentPages > 0 ? [{ slug: 'extra_document_pages', limit_key: 'document_pages_month', quantity: documentPages, amount_minor: documentPages * 1000, amount: (documentPages * 10).toFixed(2), currency: 'RUB', status: body.target_package_slugs.includes(packageSlugs[2]) ? 'ok' : 'package_required', requires_package: packageSlugs[2] }] : []),
    ];
    const resourceTotal = resourceItems.reduce((sum, item) => sum + item.amount_minor, 0);
    const packageTotal = body.full_suite ? 7990000 : body.target_package_slugs.length * 100000;
    const total = packageTotal + resourceTotal;
    return HttpResponse.json({ success: true, data: {
      quote_version: 1, currency: 'RUB', billing_period_days: 30,
      offer_type: body.full_suite ? 'full_suite' : 'packages',
      target_package_slugs: body.full_suite ? packages.map((item) => item.slug) : body.target_package_slugs,
      current_package_slugs: [packageSlugs[0]], added_package_slugs: body.target_package_slugs.filter((slug) => slug !== packageSlugs[0]),
      removed_package_slugs: body.target_package_slugs.includes(packageSlugs[0]) ? [] : [packageSlugs[0]],
      monthly_total: (total / 100).toFixed(2), monthly_total_minor: total,
      amount_due_now: (total / 100).toFixed(2), amount_due_now_minor: total,
      savings_amount: '0.00', savings_amount_minor: 0, savings_percent: 0,
      recommendation: body.target_package_slugs.length >= 8 ? 'full_suite' : null,
      period_start_at: '2026-07-01T09:00:00Z', period_end_at: '2026-07-31T09:00:00Z',
      resource_quote_version: 1,
      resource_addons_quote: resourceItems.length > 0 ? {
        amount_minor: resourceTotal,
        amount: (resourceTotal / 100).toFixed(2),
        currency: 'RUB',
        requires_manager: resourceItems.some((item) => item.status !== 'ok'),
        quote_version: 1,
        items: resourceItems,
      } : null,
    } });
  }),
  http.post(`${baseUrl}/billing/resource-addons/quote`, async ({ request }) => {
    const body = await request.json() as { resources: Array<{ slug: string; quantity: number }> };
    const extraUsers = body.resources.find((item) => item.slug === 'extra_users')?.quantity ?? 0;
    if (extraUsers === 13) return HttpResponse.json({ success: false, message: 'Не удалось рассчитать дополнительный объём.' }, { status: 422 });
    return HttpResponse.json({ success: true, data: {
      amount_minor: extraUsers * 30000,
      amount: (extraUsers * 300).toFixed(2),
      currency: 'RUB',
      requires_manager: extraUsers > 200,
      quote_version: 1,
      items: [{ slug: 'extra_users', limit_key: 'users', quantity: extraUsers, amount_minor: extraUsers * 30000, amount: (extraUsers * 300).toFixed(2), currency: 'RUB', status: extraUsers > 200 ? 'requires_manager' : 'ok', requires_package: null }],
    } });
  }),
  http.post(`${baseUrl}/billing/commercial/enterprise-inquiries`, () => HttpResponse.json({
    success: true,
    data: { request_id: 101 },
    message: 'Заявка отправлена.',
  }, { status: 201 })),
);

const ModuleAccess = () => {
  const { hasModule } = usePermissions();
  return hasModule('basic-warehouse') ? <a href="/dashboard/warehouse">Открыть склад</a> : null;
};
const renderPage = (showModuleAccess = false, showDashboard = false) => render(
  <MemoryRouter>
    <PermissionsProvider>
      <DashboardProtectedRoute>
        <BillingPage />
        {showModuleAccess && <ModuleAccess />}
        {showDashboard && <DashboardPage />}
      </DashboardProtectedRoute>
    </PermissionsProvider>
  </MemoryRouter>,
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  saveAuthToken('test-token');
  permissionsManager.clear();
  activeModules = [];
  projectCreationAllowed = false;
  permissionsRequests = 0;
  permissionsUnavailable = false;
});
afterEach(() => {
  server.resetHandlers();
  accountStatus = 'active';
  access.manage = true;
  access.view = true;
  sessionStorage.clear();
});
afterAll(() => server.close());

describe('BillingPage commercial packages', () => {
  it('показывает выданный контур без оплаты и добавляет его в заказ только по действию пользователя', async () => {
    server.use(http.get(`${baseUrl}/packages`, () => HttpResponse.json({
      success: true,
      data: packages.map((item) => item.slug === packageSlugs[0] ? { ...item, access_source: 'manual_grant' } : item),
    })));

    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Пакет 1' })).closest('article');
    expect(card).not.toBeNull();
    if (!card) throw new Error('Не найдена карточка подключённого контура');

    expect(within(card).getByText('Временный доступ')).toBeInTheDocument();
    expect(within(card).getByText('Без оплаты')).toBeInTheDocument();
    expect(within(card).getByText(/^Доступ до /)).toBeInTheDocument();
    expect(within(card).queryByText('Будет отключён')).not.toBeInTheDocument();
    fireEvent.click(within(card).getByRole('button', { name: 'Добавить в заказ' }));
    expect(within(card).getByRole('button', { name: 'Убрать из заказа' })).toBeInTheDocument();
  });

  it('не называет временный доступ подтверждённой оплатой при ошибке обновления прав', async () => {
    await permissionsManager.load('lk');
    permissionsUnavailable = true;
    const now = new Date().toISOString();
    server.use(http.get(`${baseUrl}/billing/bank/invoices`, () => HttpResponse.json({ success: true, data: {
      items: [{ id: '11111111-1111-4111-8111-111111111111', number: 'MOST-0000000001', order_id: 'proof-order',
        status: 'awaiting_payment', amount_minor: 10000, paid_minor: 0, remaining_minor: 10000, overpayment_minor: 0, refunded_minor: 0,
        currency: 'RUB', purpose: 'Оплата по счёту', description: 'Доступ к МОСТ',
        bank: { account: '40802810000000000001', bik: '044525104', name: 'Точка', correspondent_account: '30101810000000000001' },
        seller: { name: 'ИП Продавец', inn: '500100732259' }, buyer: { name: 'ООО Покупатель', inn: '7707083893' },
        expires_at: new Date(Date.now() + 86_400_000).toISOString(), paid_at: null, activated_at: null, created_at: now,
        documents: [], refunds: [], payment_proof_available: false,
        payment_proof: { id: 'proof-1', status: 'pending', submitted_at: now,
          temporary_expires_at: new Date(Date.now() + 86_400_000).toISOString(), temporary_access_active: true, resolved_at: null, mime: 'application/pdf' },
      }], meta: { current_page: 1, last_page: 1, per_page: 20, total: 1 },
    } })));
    renderPage();
    expect(await screen.findByText('Не удалось обновить данные доступа. Нажмите «Проверить оплату» ещё раз.')).toBeInTheDocument();
    expect(screen.getByText('Ожидаем поступление денег')).toBeInTheDocument();
    expect(screen.getByText('Ожидает оплаты')).toBeInTheDocument();
    expect(screen.queryByText(/^Оплата подтверждена/)).not.toBeInTheDocument();
  });

  it.each([['6_months', 5, 570000, 4], ['12_months', 10, 1080000, 4], ['12_months', 14, 1032000, 6]] as const)('передаёт срок %s и показывает серверную скидку %i процентов перед оплатой', async (period, discount, total, version) => {
    let checkoutBody: Record<string, unknown> | null = null;
    let expired = false;
    server.use(
      http.post(baseUrl + '/billing/commercial/quote', async ({ request }) => {
        const body = await request.json() as Record<string, unknown>;
        const selectedPeriod = body.billing_period as string;
        const amount = selectedPeriod === period ? (expired ? 1080000 : total) : 100000;
        return HttpResponse.json({ success: true, data: {
          quote_version: expired ? 4 : version, currency: 'RUB', billing_period: selectedPeriod, renew_subscription: body.renew_subscription,
          billing_period_days: selectedPeriod === '6_months' ? 184 : 365,
          offer_type: 'packages', target_package_slugs: [packageSlugs[0]], current_package_slugs: [packageSlugs[0]], added_package_slugs: [], removed_package_slugs: [],
          monthly_total_minor: 100000, monthly_total: '1000.00', period_total_minor: amount,
          amount_due_now_minor: amount, amount_due_now: String(amount / 100), period_discount_percent: expired ? 10 : discount, period_savings_minor: 10000,
          savings_amount_minor: 0, savings_percent: 0, period_start_at: '2026-07-31T09:00:00Z', period_end_at: '2027-07-31T09:00:00Z',
        } });
      }),
      http.post(baseUrl + '/billing/commercial/checkout', async ({ request }) => {
        checkoutBody = await request.json() as Record<string, unknown>;
        expired = version === 6;
        return HttpResponse.json({ success: false }, { status: expired ? 409 : 503 });
      }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Продлить подписку' }));
    fireEvent.change(screen.getByLabelText('Период оплаты'), { target: { value: period } });
    expect(await screen.findByText(new RegExp('Скидка за .*' + discount + '%'))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Согласен на автоматическое списание' }));
    fireEvent.click(screen.getByRole('button', { name: 'Перейти к оплате' }));
    await waitFor(() => expect(checkoutBody).toMatchObject({ billing_period: period, renew_subscription: true, quote_version: version }));
    if (version === 6) {
      expect(await screen.findByText(/Скидка за 12 месяцев · 10%/)).toBeInTheDocument();
      expect(screen.getByText(/Проверьте новый расчёт/)).toBeInTheDocument();
      expect(checkoutBody).toMatchObject({ quote_version: 6 });
    }
    expect(screen.getByText(/Оплаченный остаток сохранится/)).toBeInTheDocument();
    expect(screen.getByText(/Новый срок начнётся после окончания текущего оплаченного периода/)).toBeInTheDocument();
    expect(screen.queryByText(/Срок нового подключения отсчитывается после подтверждения оплаты/)).not.toBeInTheDocument();
  });

  it('уточняет, что скидка на 30 дней относится только к рабочему входу', async () => {
    server.use(http.post(baseUrl + '/billing/commercial/quote', async ({ request }) => {
      const body = await request.json() as Record<string, unknown>;
      const renew = Boolean(body.renew_subscription);
      return HttpResponse.json({ success: true, data: {
        quote_version: renew ? 6 : 4, currency: 'RUB', billing_period: '30_days', renew_subscription: renew,
        billing_period_days: 30, offer_type: 'packages', target_package_slugs: [packageSlugs[0]],
        current_package_slugs: [packageSlugs[0]], monthly_total_minor: 3990000,
        period_total_minor: renew ? 3790500 : 3990000, amount_due_now_minor: renew ? 3790500 : 0,
        discounted_package_slug: renew ? 'working-entry' : null,
        period_discount_percent: renew ? 5 : 0, period_savings_minor: renew ? 199500 : 0,
        period_start_at: '2026-12-24T09:00:00Z', period_end_at: '2027-01-23T09:00:00Z',
      } });
    }));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Продлить подписку' }));
    expect(await screen.findByText('Скидка на «Рабочий вход» · 5%')).toBeInTheDocument();
    expect(screen.getByTestId('monthly-total')).toHaveTextContent('37 905');
    expect(screen.queryByText(/30 дней — без скидки/)).not.toBeInTheDocument();
  });

  it('сохраняет полный комплект при продлении и блокирует изменение типа предложения', async () => {
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(
      http.get(baseUrl + '/packages', () => HttpResponse.json({ success: true, data: packages.map((item) => ({ ...item, is_active: true, status: 'active', access_source: 'full_suite' })) })),
      http.get(baseUrl + '/billing/commercial/renewal', () => HttpResponse.json({ success: true, data: {
        status: 'active', offer_type: 'full_suite', billing_period: '30_days', auto_renew_enabled: true, saved_method_available: true,
      } })),
      http.post(baseUrl + '/billing/commercial/quote', async ({ request }) => {
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({ success: true, data: {
          quote_version: 4, currency: 'RUB', billing_period: body.billing_period, renew_subscription: body.renew_subscription,
          billing_period_days: 30, offer_type: body.full_suite ? 'full_suite' : 'packages', target_package_slugs: packageSlugs, current_package_slugs: packageSlugs,
          added_package_slugs: [], removed_package_slugs: [], monthly_total_minor: 7990000, monthly_total: '79900.00',
          period_total_minor: 7990000, amount_due_now_minor: 7990000, amount_due_now: '79900.00', savings_amount_minor: 0, savings_percent: 0,
          period_start_at: '2026-07-31T09:00:00Z', period_end_at: '2026-08-30T09:00:00Z',
        } });
      }),
      http.post(baseUrl + '/billing/commercial/checkout', async ({ request }) => {
        checkoutBody = await request.json() as Record<string, unknown>;
        return HttpResponse.json({ success: false }, { status: 503 });
      }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Продлить подписку' }));
    const fullSuiteToggle = screen.getByRole('button', { name: 'Оставить текущий состав' });
    expect(fullSuiteToggle).toBeDisabled();
    fireEvent.click(fullSuiteToggle);
    fireEvent.click(await screen.findByRole('button', { name: 'Перейти к оплате' }));
    await waitFor(() => expect(checkoutBody).toMatchObject({ full_suite: true, renew_subscription: true }));
  });

  it.each(['period', 'mode'])('сохраняет согласие при возврате к текущему сроку через %s', async (returnVia) => {
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(
      http.post(baseUrl + '/billing/commercial/quote', async ({ request }) => {
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({ success: true, data: {
          quote_version: 4, currency: 'RUB', billing_period: body.billing_period, renew_subscription: body.renew_subscription,
          billing_period_days: 30, offer_type: 'packages', target_package_slugs: [packageSlugs[0]], current_package_slugs: [packageSlugs[0]],
          added_package_slugs: [], removed_package_slugs: [], monthly_total_minor: 100000, monthly_total: '1000.00',
          period_total_minor: 100000, amount_due_now_minor: 100000, amount_due_now: '1000.00',
          savings_amount_minor: 0, savings_percent: 0, period_start_at: '2026-07-31T09:00:00Z', period_end_at: '2026-08-30T09:00:00Z',
        } });
      }),
      http.post(baseUrl + '/billing/commercial/checkout', async ({ request }) => {
        checkoutBody = await request.json() as Record<string, unknown>;
        return HttpResponse.json({ success: false }, { status: 503 });
      }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Продлить подписку' }));
    fireEvent.change(screen.getByLabelText('Период оплаты'), { target: { value: '12_months' } });
    expect(await screen.findByRole('checkbox', { name: 'Согласен на автоматическое списание' })).not.toBeChecked();
    if (returnVia === 'period') {
      fireEvent.change(screen.getByLabelText('Период оплаты'), { target: { value: '30_days' } });
    } else {
      fireEvent.click(screen.getByRole('button', { name: 'Изменить пакеты' }));
      fireEvent.click(screen.getByRole('button', { name: 'Продлить подписку' }));
    }
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Согласен на автоматическое списание' })).not.toBeInTheDocument());
    fireEvent.click(await screen.findByRole('button', { name: 'Перейти к оплате' }));
    await waitFor(() => expect(checkoutBody).toMatchObject({ billing_period: '30_days', renew_subscription: true, auto_renew_consent: true }));
  });

  it('не показывает технический текст ошибки авторизации при загрузке пакетов', async () => {
    server.use(
      http.get(`${baseUrl}/packages`, () => HttpResponse.json({
        success: false,
        message: 'Token Signature could not be verified.',
      }, { status: 401 })),
    );

    renderPage();

    expect(await screen.findByText('Сервис временно недоступен. Попробуйте ещё раз.')).toBeInTheDocument();
    expect(screen.queryByText('Token Signature could not be verified.')).not.toBeInTheDocument();
  });

  it('разделяет подключённые и доступные пакеты и применяет intent один раз', async () => {
    sessionStorage.setItem('most:commercial-package-intent', packageSlugs[1]);
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Пакеты для вашей команды' })).toBeInTheDocument();
    expect(screen.getAllByText('МОСТ без оплаты').length).toBeGreaterThan(0);
    const connectedHeading = screen.getByRole('heading', { name: 'Подключённые пакеты' });
    const availableHeading = screen.getByRole('heading', { name: 'Добавить возможности' });
    const connectedSection = connectedHeading.closest('section');
    const availableSection = availableHeading.closest('section');
    expect(connectedSection).not.toBeNull();
    expect(availableSection).not.toBeNull();
    expect(within(connectedSection as HTMLElement).getByText('Пакет 1')).toBeInTheDocument();
    expect(within(availableSection as HTMLElement).queryByText('Пакет 1')).not.toBeInTheDocument();
    expect(within(connectedSection as HTMLElement).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(availableSection as HTMLElement).getByText('Будет подключён')).toBeInTheDocument();
    expect(screen.getByText('Ваши изменения')).toBeInTheDocument();
    expect(screen.queryByText('Коммерческий контур')).not.toBeInTheDocument();
    expect(screen.queryByText('Расчёт сервера')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Пакет/ })).not.toBeInTheDocument();
    expect(sessionStorage.getItem('most:commercial-package-intent')).toBeNull();
  });

  it('показывает состав ресурсов в истории и не выдумывает состав старых платежей', async () => {
    server.use(http.get(`${baseUrl}/billing/commercial/history`, () => HttpResponse.json({
      success: true,
      data: [
        { order_id: 'resource-history', status: 'paid', amount_minor: 60000, currency: 'RUB', selected_package_slugs: [], paid_package_slugs: [], offer_type: 'packages', paid_composition_items: [{ type: 'resource', slug: 'extra_users', label: 'Дополнительные пользователи', quantity: 2 }] },
        { order_id: 'old-history', status: 'paid', amount_minor: 100000, currency: 'RUB', selected_package_slugs: [], offer_type: 'packages' },
      ],
      meta: { current_page: 1, last_page: 1, total: 2, per_page: 20 },
    })));
    renderPage();
    expect(await screen.findByRole('cell', { name: 'Дополнительные пользователи: +2' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Состав не указан' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: '0 пак.' })).not.toBeInTheDocument();
  });

  it('использует спокойные карточки личного кабинета вместо промо-блоков', async () => {
    renderPage();

    const pageTitle = await screen.findByRole('heading', { name: 'Пакеты для вашей команды' });
    const pageHeader = pageTitle.closest('header');
    const fullSuiteSection = screen.getByRole('heading', { name: 'Полный комплект' }).closest('section');

    expect(screen.queryByText('Пакеты и оплата')).not.toBeInTheDocument();
    expect(pageHeader).not.toHaveClass('bg-slate-950');
    expect(fullSuiteSection).toHaveClass('bg-white');
    expect(fullSuiteSection).not.toHaveClass('bg-slate-950');
  });

  it('не показывает действия пользователю только с billing.view', async () => {
    access.manage = false;
    renderPage();
    await screen.findByText('Пакет 1');
    expect(screen.queryByRole('button', { name: /Перейти к оплате/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Доступен просмотр без изменения состава/)).toBeInTheDocument();
  });

  it('показывает отсутствие изменений и не предлагает повторную оплату', async () => {
    renderPage();
    expect(await screen.findByText('Изменений нет')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Перейти к оплате/ })).not.toBeInTheDocument();
  });

  it('показывает лимиты и дополнительный объём без слова тариф', async () => {
    renderPage();

    await screen.findByText('Изменений нет');
    const summary = screen.getByLabelText('Лимиты организации');
    expect(within(summary).getByText('Пользователи')).toBeInTheDocument();
    expect(within(summary).getByText('2 из 3')).toBeInTheDocument();
    expect(within(summary).getByText('Проекты')).toBeInTheDocument();
    expect(within(summary).getByText('8 из 12')).toBeInTheDocument();
    expect(screen.getByText('Дополнительные пользователи')).toBeInTheDocument();
    expect(screen.queryByText(/тариф/i)).not.toBeInTheDocument();
  });

  it('размещает покупку дополнительного объёма перед историей оплат', async () => {
    renderPage();

    const historySection = (await screen.findByRole('heading', { name: 'История оплат' })).closest('section');
    const resourcePurchaseSection = screen.getByRole('heading', { name: 'Купить дополнительный объём' }).closest('section');

    expect(historySection).not.toBeNull();
    expect(resourcePurchaseSection).not.toBeNull();
    expect(
      resourcePurchaseSection?.compareDocumentPosition(historySection as HTMLElement),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('не показывает пустой каталог пакетов перед дополнительными ресурсами', async () => {
    server.use(
      http.get(`${baseUrl}/packages`, () => HttpResponse.json({
        success: true,
        data: packages.map((item) => ({
          ...item,
          is_active: true,
          status: 'active',
          access_source: 'paid_package',
          current_period_start_at: '2026-07-01T09:00:00Z',
          current_period_end_at: '2026-07-31T09:00:00Z',
        })),
      })),
    );

    renderPage();

    expect(await screen.findByRole('heading', { name: 'Купить дополнительный объём' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Добавить возможности' })).not.toBeInTheDocument();
    expect(screen.queryByText('Все пакеты уже подключены.')).not.toBeInTheDocument();
    expect(screen.getByText('Каталог · дополнительные ресурсы')).toBeInTheDocument();
  });
  it('пересчитывает стоимость дополнительных пользователей через stepper', async () => {
    renderPage();

    const usersResource = await screen.findByRole('group', { name: 'Дополнительные пользователи' });
    fireEvent.click(within(usersResource).getByRole('button', { name: 'Увеличить Дополнительные пользователи' }));

    expect(await screen.findByText('300 ₽/мес')).toBeInTheDocument();
  });

  it('показывает, что ресурс требует подключенный пакет', async () => {
    renderPage();

    const pagesResource = await screen.findByRole('group', { name: 'Дополнительные страницы распознавания' });
    expect(within(pagesResource).getAllByText(/Нужен пакет/).length).toBeGreaterThan(0);
    expect(within(pagesResource).getByRole('button', { name: 'Увеличить Дополнительные страницы распознавания' })).toBeDisabled();
  });

  it('переводит большой дополнительный объём в обращение к менеджеру', async () => {
    renderPage();

    const usersResource = await screen.findByRole('group', { name: 'Дополнительные пользователи' });
    const input = within(usersResource).getByLabelText('Количество Дополнительные пользователи');
    fireEvent.change(input, { target: { value: '201' } });

    expect(await screen.findByText(/индивидуальные условия/)).toBeInTheDocument();
  });

  it('открывает состав пакета с названиями и описаниями возможностей', async () => {
    renderPage();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 1' });
    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Подробнее' }));
    expect(await screen.findByText('Краткое описание возможности 1')).toBeInTheDocument();
  });

  it('для корпоративного уровня оставляет только персональное сопровождение без самостоятельных действий', async () => {
    accountStatus = 'corporate';
    let quoteCalls = 0;
    server.use(http.post(`${baseUrl}/billing/commercial/quote`, () => {
      quoteCalls += 1;
      return HttpResponse.json({ success: false }, { status: 500 });
    }));

    renderPage();

    expect(await screen.findByText(/Персональное сопровождение/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Перейти к оплате/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Попробовать 3 дня/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Отключить автопродление/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Пакет/ })).not.toBeInTheDocument();
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(quoteCalls).toBe(0);
  });

  it.each(['paid', 'refunded'] as const)('после terminal статуса %s обновляет историю оплаты', async (status) => {
    let historyCalls = 0;
    sessionStorage.setItem('most:pending-commercial-order', 'order-terminal');
    server.use(
      http.get(`${baseUrl}/billing/commercial/history`, () => {
        historyCalls += 1;
        return HttpResponse.json({ success: true, data: [], meta: { current_page: 1, per_page: 20, last_page: 1, total: 0 } });
      }),
      http.get(`${baseUrl}/billing/commercial/orders/order-terminal`, () => HttpResponse.json({ success: true, data: {
        order_id: 'order-terminal', kind: 'renewal', status,
        payment_status: status === 'paid' ? 'succeeded' : 'refunded', amount: '1000.00', amount_minor: 100000,
        currency: 'RUB',
        selected_package_slugs: [packageSlugs[0], packageSlugs[1]],
        current_package_slugs: [packageSlugs[0]],
        paid_package_slugs: [packageSlugs[1]],
        offer_type: 'packages',
        period_start_at: null, period_end_at: null, auto_renew_consent: false, test_mode: false,
        confirmation_url: null, created_at: '2026-07-15T10:00:00Z', paid_at: status === 'paid' ? '2026-07-15T10:01:00Z' : null,
        canceled_at: null, refunds_summary: { count: status === 'refunded' ? 1 : 0, amount: status === 'refunded' ? '1000.00' : '0.00', amount_minor: status === 'refunded' ? 100000 : 0, currency: 'RUB', fully_refunded: status === 'refunded' },
      } })),
    );

    renderPage();

    await waitFor(() => expect(historyCalls).toBeGreaterThanOrEqual(2));
    if (status === 'paid') {
      expect(trackPaidOrder).toHaveBeenCalledWith(expect.objectContaining({ orderId: 'order-terminal', status: 'paid', amountMinor: 100000, testMode: false }));
      expect(screen.getByText(/Состав: Пакет 2\./)).toBeInTheDocument();
      expect(screen.queryByText(/Состав: Пакет 1, Пакет 2/)).not.toBeInTheDocument();
    } else {
      expect(trackPaidOrder).not.toHaveBeenCalled();
    }
  });

  it('после оплаты дополнительного ресурса показывает ресурс вместо всего списка пакетов', async () => {
    sessionStorage.setItem('most:pending-commercial-order', 'order-resource-only');
    server.use(
      http.get(`${baseUrl}/billing/commercial/orders/order-resource-only`, () => HttpResponse.json({ success: true, data: {
        order_id: 'order-resource-only', kind: 'initial', status: 'paid',
        payment_status: 'succeeded', amount: '200.00', amount_minor: 20000,
        currency: 'RUB',
        selected_package_slugs: [],
        target_package_slugs: [packageSlugs[0], packageSlugs[1], packageSlugs[2]],
        current_package_slugs: [packageSlugs[0], packageSlugs[1], packageSlugs[2]],
        paid_package_slugs: [],
        selected_resource_addons: [{ slug: 'storage_gb', limit_key: 'storage_gb', quantity: 10, amount_minor: 20000, amount: '200.00', currency: 'RUB', status: 'ok', requires_package: null }],
        paid_composition_items: [{ type: 'resource', slug: 'storage_gb', label: '', quantity: 10 }],
        offer_type: 'packages',
        period_start_at: null, period_end_at: '2026-08-22T16:56:00Z', auto_renew_consent: true, test_mode: false,
        confirmation_url: null, created_at: '2026-07-23T16:56:00Z', paid_at: '2026-07-23T16:57:00Z',
        canceled_at: null, refunds_summary: { count: 0, amount: '0.00', amount_minor: 0, currency: 'RUB', fully_refunded: false },
      } })),
    );

    renderPage();

    expect(await screen.findByText((content) => content.includes('Состав: Дополнительное хранилище: +10.'))).toBeInTheDocument();
    expect(screen.queryByText(/Состав: Пакет 1, Пакет 2, Пакет 3/)).not.toBeInTheDocument();
  });

  it('не показывает view-only пользователю CTA ручной оплаты в grace', async () => {
    accountStatus = 'grace';
    access.manage = false;
    renderPage();
    await screen.findByRole('heading', { name: 'Льготный период' });
    expect(screen.queryByRole('button', { name: 'Оплатить сейчас' })).not.toBeInTheDocument();
  });

  it.each([['30_days', '30 дней'], ['6_months', '6 месяцев'], ['12_months', '12 месяцев']])('блокирует изменение в grace и объясняет оплачиваемый срок %s', async (period, label) => {
    accountStatus = 'grace';
    server.use(http.get(baseUrl + '/billing/commercial/renewal', () => HttpResponse.json({ success: true, data: {
      status: 'grace', billing_period: period, auto_renew_enabled: true, saved_method_available: true,
      next_billing_at: '2026-07-31T09:00:00Z', grace_started_at: '2026-07-31T09:00:00Z', grace_ends_at: '2026-08-07T09:00:00Z',
      retry_status: 'grace', attempt_count: 2, next_attempt_at: '2026-08-01T00:00:00Z', scheduled_change: null,
    } })));
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Льготный период' })).toBeInTheDocument();
    expect(screen.getByText(/7 августа 2026/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp('пропущенный период подписки \\(' + label + '\\)'))).toBeInTheDocument();
    expect(screen.queryByText(/останется около 24 дней/)).not.toBeInTheDocument();
    expect(within(screen.getByRole('heading', { name: 'Пакет 2' }).closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Оплатить сейчас' })).toBeInTheDocument();
  });

  it('запускает реальную ручную оплату grace с одним UUID intent', async () => {
    accountStatus = 'grace';
    let body: Record<string, unknown> | null = null;
    server.use(http.post(`${baseUrl}/billing/commercial/renewal/manual-payment`, async ({ request }) => {
      body = await request.json() as Record<string, unknown>;
      return HttpResponse.json({ success: true, data: {
        order_id: 'renewal-order', status: 'pending_payment', payment_status: 'pending', amount: '1000.00', amount_minor: 100000,
        currency: 'RUB', confirmation_url: 'https://yookassa.ru/confirm/manual', selected_package_slugs: [packageSlugs[0]],
        period_start_at: '2026-07-31T09:00:00Z', period_end_at: '2026-08-30T09:00:00Z', grace_deadline_at: '2026-08-07T09:00:00Z', test_mode: false,
      } }, { status: 201 });
    }));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Оплатить сейчас' }));
    await waitFor(() => expect(body).not.toBeNull());
    expect(String((body as unknown as Record<string, unknown>).client_idempotency_key)).toMatch(/^[0-9a-f-]{36}$/i);
    expect(sessionStorage.getItem('most:pending-commercial-order')).toBe('renewal-order');
  });

  it('игнорирует запоздавший quote и оставляет итог последнего выбора', async () => {
    renderPage();
    await screen.findByText('Пакет 2');
    fireEvent.click(within(screen.getByRole('heading', { name: 'Пакет 2' }).closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 280)));
    fireEvent.click(within(screen.getByRole('heading', { name: 'Пакет 3' }).closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(screen.getByTestId('monthly-total')).toHaveTextContent('3 000 ₽'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
    expect(screen.getByTestId('monthly-total')).toHaveTextContent('3 000 ₽');
  });

  it('не требует повторного согласия при уже настроенном автоплатеже', async () => {
    renderPage();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    const pay = await screen.findByRole('button', { name: /Перейти к оплате/ }, { timeout: 3000 });
    expect(pay).toBeEnabled();
    expect(screen.queryByRole('checkbox', { name: /Согласен на автоматическое списание/ })).not.toBeInTheDocument();
  });

  it.each([true, false])('оплачивает полную сумму с баланса при card_payments_enabled=%s', async (cardPaymentsEnabled) => {
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: {
      provider: 'yookassa', ready: true, buyer_ready: true, card_payments_enabled: cardPaymentsEnabled, auto_invoice_enabled: false,
    } })));
    server.use(http.post(`${baseUrl}/billing/commercial/checkout`, async ({ request }) => {
      checkoutBody = await request.json() as Record<string, unknown>;
      activeModules = ['basic-warehouse'];
      return HttpResponse.json({ success: true, data: {
        order_id: 'balance-order', status: 'paid', amount: '2000.00', amount_minor: 200000,
        currency: 'RUB', confirmation_url: null, payment_status: 'succeeded', payment_source: 'balance',
        auto_renew_consent: true, test_mode: false,
      } }, { status: 201 });
    }));

    await permissionsManager.load('lk');
    renderPage(true);
    expect(screen.queryByRole('link', { name: 'Открыть склад' })).not.toBeInTheDocument();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    const balanceOption = await screen.findByRole('checkbox', { name: 'Оплатить с баланса' });
    expect(balanceOption).toBeEnabled();
    fireEvent.click(balanceOption);
    fireEvent.click(screen.getByRole('button', { name: 'Оплатить с баланса' }));

    expect(await screen.findByText(/Средства списаны с баланса организации/)).toBeInTheDocument();
    expect(checkoutBody).toMatchObject({ use_balance: true, auto_renew_consent: true });
    expect(sessionStorage.getItem('most:pending-commercial-order')).toBeNull();
    expect(await screen.findByRole('link', { name: 'Открыть склад' })).toBeInTheDocument();
    expect(permissionsRequests).toBe(2);
  });

  it('выставляет банковский счёт без согласия на списания и перехода в ЮKassa', async () => {
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: { provider: 'tochka', ready: true, buyer_ready: true, card_payments_enabled: false, auto_invoice_enabled: true } })),
      http.post(`${baseUrl}/billing/commercial/checkout`, async ({ request }) => {
        checkoutBody = await request.json() as Record<string, unknown>;
        return HttpResponse.json({ success: true, data: {
          order_id: 'bank-order', status: 'pending_payment', amount: '2000.00', amount_minor: 200000,
          currency: 'RUB', confirmation_url: null, payment_status: 'created', payment_source: 'tochka',
          auto_renew_consent: false, test_mode: false, bank_invoice: { id: '11111111-1111-4111-8111-111111111111' },
        } });
      }),
    );
    renderPage();
    const heading = await screen.findByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(heading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    const button = await screen.findByRole('button', { name: 'Получить счёт' });
    expect(screen.queryByRole('checkbox', { name: /Согласен на автоматическое списание/ })).not.toBeInTheDocument();
    fireEvent.click(button);
    await waitFor(() => expect(checkoutBody).toMatchObject({ auto_renew_consent: false, use_balance: false }));
    expect(sessionStorage.getItem('most:pending-commercial-order')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Счета и документы' })).toBeInTheDocument();
  });

  it('сохраняет созданный банковский счёт при ошибке обновления и повторяет только GET', async () => {
    let checkoutRequests = 0;
    let recovered = false;
    server.use(
      http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: { provider: 'tochka', ready: true, buyer_ready: true, card_payments_enabled: false, auto_invoice_enabled: true } })),
      http.get(`${baseUrl}/packages`, () => checkoutRequests > 0 && !recovered
        ? HttpResponse.text('Bad Gateway', { status: 502 })
        : HttpResponse.json({ success: true, data: packages })),
      http.post(`${baseUrl}/billing/commercial/checkout`, () => {
        checkoutRequests++;
        return HttpResponse.json({ success: true, data: { order_id: 'bank-created', status: 'pending_payment', payment_source: 'tochka', bank_invoice: { id: '11111111-1111-4111-8111-111111111111' } } });
      }),
    );
    renderPage();
    const heading = await screen.findByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(heading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Получить счёт' }));
    expect(await screen.findByText(/Счёт создан. Его можно скачать/)).toBeInTheDocument();
    await screen.findByText(/Не удалось обновить данные тарифов. Счёт уже создан/);
    const another = screen.getByRole('heading', { name: 'Пакет 3' });
    fireEvent.click(within(another.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    const payment = await screen.findByRole('button', { name: 'Получить счёт' });
    expect(payment).toBeDisabled();
    fireEvent.click(payment);
    expect(checkoutRequests).toBe(1);
    recovered = true;
    fireEvent.click(screen.getByRole('button', { name: 'Обновить данные после создания счёта' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Обновить данные после создания счёта' })).not.toBeInTheDocument());
    expect(screen.queryByText(/Не удалось обновить данные тарифов/)).not.toBeInTheDocument();
    expect(checkoutRequests).toBe(1);
  });

  it('открывает модули сразу после подтверждения оплаты в платёжном сервисе', async () => {
    await permissionsManager.load('lk');
    sessionStorage.setItem('most:pending-commercial-order', 'paid-access-order');
    server.use(http.get(`${baseUrl}/billing/commercial/orders/paid-access-order`, () => {
      activeModules = ['basic-warehouse'];
      return HttpResponse.json({ success: true, data: {
        order_id: 'paid-access-order', status: 'paid', payment_status: 'succeeded',
        payment_source: 'yookassa', amount_minor: 200000, amount: '2000.00', currency: 'RUB',
        selected_package_slugs: [packageSlugs[0], packageSlugs[1]], confirmation_url: null,
      } });
    }));

    renderPage(true);

    expect(await screen.findByRole('link', { name: 'Открыть склад' })).toBeInTheDocument();
    expect(permissionsRequests).toBe(2);
    expect(sessionStorage.getItem('most:pending-commercial-order')).toBeNull();
  });

  it.each(['failed', 'canceled', 'refunded'])('не открывает модули после статуса %s', async (status) => {
    await permissionsManager.load('lk');
    sessionStorage.setItem('most:pending-commercial-order', 'unpaid-access-order');
    server.use(http.get(`${baseUrl}/billing/commercial/orders/unpaid-access-order`, () => {
      activeModules = ['basic-warehouse'];
      return HttpResponse.json({ success: true, data: {
        order_id: 'unpaid-access-order', status, amount_minor: 200000, amount: '2000.00', currency: 'RUB',
        selected_package_slugs: [packageSlugs[0], packageSlugs[1]], confirmation_url: null,
      } });
    }));

    renderPage(true);

    await waitFor(() => expect(sessionStorage.getItem('most:pending-commercial-order')).toBeNull());
    expect(screen.queryByRole('link', { name: 'Открыть склад' })).not.toBeInTheDocument();
    expect(permissionsRequests).toBe(1);
  });

  it('сохраняет резервное обновление доступа через 15 минут', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    try {
      await permissionsManager.load('lk');
      renderPage(true);
      await screen.findByRole('heading', { name: 'Пакеты для вашей команды' });
      activeModules = ['basic-warehouse'];

      await act(() => vi.advanceTimersByTimeAsync(14 * 60 * 1000));
      expect(permissionsRequests).toBe(1);
      expect(screen.queryByRole('link', { name: 'Открыть склад' })).not.toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(60 * 1000));
      expect(await screen.findByRole('link', { name: 'Открыть склад' })).toBeInTheDocument();
      expect(permissionsRequests).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('сохраняет страницу оплаты и резервное обновление при ошибке загрузки новых прав', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    try {
      await permissionsManager.load('lk');
      server.use(http.post(`${baseUrl}/billing/commercial/checkout`, () => {
        activeModules = ['basic-warehouse'];
        permissionsUnavailable = true;
        return HttpResponse.json({ success: true, data: {
          order_id: 'balance-access-retry', status: 'paid', amount: '2000.00', amount_minor: 200000,
          currency: 'RUB', confirmation_url: null, payment_status: 'succeeded', payment_source: 'balance',
        } }, { status: 201 });
      }));

      renderPage(true);
      const packageHeading = await screen.findByRole('heading', { name: 'Пакет 2' });
      fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
      fireEvent.click(await screen.findByRole('checkbox', { name: 'Оплатить с баланса' }));
      fireEvent.click(screen.getByRole('button', { name: 'Оплатить с баланса' }));

      await waitFor(() => expect(permissionsRequests).toBe(2));
      expect(await screen.findByText(/Средства списаны с баланса организации/)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Пакеты для вашей команды' })).toBeInTheDocument();
      expect(screen.queryByText('Ошибка загрузки')).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Открыть склад' })).not.toBeInTheDocument();

      permissionsUnavailable = false;
      await act(() => vi.advanceTimersByTimeAsync(15 * 60 * 1000));
      expect(await screen.findByRole('link', { name: 'Открыть склад' })).toBeInTheDocument();
      expect(permissionsRequests).toBe(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('отправляет пакет и дополнительный объём в один checkout', async () => {
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(http.post(`${baseUrl}/billing/commercial/checkout`, async ({ request }) => {
      checkoutBody = await request.json() as Record<string, unknown>;

      return HttpResponse.json({ success: true, data: {
        order_id: 'combined-order', status: 'pending_payment', amount: '5200.00', amount_minor: 520000,
        currency: 'RUB', confirmation_url: 'https://yookassa.ru/confirm/combined', payment_status: 'pending',
        payment_source: 'yookassa', auto_renew_consent: true, test_mode: false,
      } }, { status: 201 });
    }));

    renderPage();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    const usersResource = await screen.findByRole('group', { name: 'Дополнительные пользователи' });
    fireEvent.change(within(usersResource).getByLabelText('Количество Дополнительные пользователи'), { target: { value: '10' } });
    expect(await screen.findByText('3 000 ₽/мес')).toBeInTheDocument();
    const pay = screen.getAllByRole('button', { name: /Перейти к оплате/ }).find((button) => !button.hasAttribute('disabled'));
    expect(pay).toBeDefined();
    fireEvent.click(pay as HTMLElement);

    await waitFor(() => expect(checkoutBody).not.toBeNull());
    expect(checkoutBody).toMatchObject({
      target_package_slugs: [packageSlugs[0], packageSlugs[1]],
      current_package_slugs: [packageSlugs[0]],
      resources: [{ slug: 'extra_users', quantity: 10 }],
      resource_quote_version: 1,
    });
  });

  it('оплачивает только прирост дополнительного объёма, а не итоговое значение поля', async () => {
    let quoteBody: Record<string, unknown> | null = null;
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(
      http.post(`${baseUrl}/billing/commercial/quote`, async ({ request }) => {
        quoteBody = await request.json() as Record<string, unknown>;
        const resources = (quoteBody.resources ?? []) as Array<{ slug: string; quantity: number }>;
        const extraProjects = resources.find((item) => item.slug === 'extra_projects')?.quantity ?? 0;

        return HttpResponse.json({ success: true, data: {
          quote_version: 1, currency: 'RUB', billing_period_days: 30,
          offer_type: 'packages',
          target_package_slugs: [packageSlugs[0]],
          current_package_slugs: [packageSlugs[0]], added_package_slugs: [], removed_package_slugs: [],
          monthly_total: (extraProjects * 500).toFixed(2), monthly_total_minor: extraProjects * 50000,
          amount_due_now: (extraProjects * 500).toFixed(2), amount_due_now_minor: extraProjects * 50000,
          savings_amount: '0.00', savings_amount_minor: 0, savings_percent: 0,
          recommendation: null,
          period_start_at: '2026-07-01T09:00:00Z', period_end_at: '2026-07-31T09:00:00Z',
          resource_quote_version: 1,
          resource_addons_quote: {
            amount_minor: extraProjects * 50000,
            amount: (extraProjects * 500).toFixed(2),
            currency: 'RUB',
            requires_manager: false,
            quote_version: 1,
            items: [{ slug: 'extra_projects', limit_key: 'projects', quantity: extraProjects, amount_minor: extraProjects * 50000, amount: (extraProjects * 500).toFixed(2), currency: 'RUB', status: 'ok', requires_package: null }],
          },
        } });
      }),
      http.post(`${baseUrl}/billing/commercial/checkout`, async ({ request }) => {
        checkoutBody = await request.json() as Record<string, unknown>;

        return HttpResponse.json({ success: true, data: {
          order_id: 'extra-projects-order', status: 'pending_payment', amount: '1000.00', amount_minor: 100000,
          currency: 'RUB', confirmation_url: 'https://yookassa.ru/confirm/extra-projects', payment_status: 'pending',
          payment_source: 'yookassa', auto_renew_consent: true, test_mode: false,
        } }, { status: 201 });
      }),
    );

    renderPage();
    const projectsResource = await screen.findByRole('group', { name: 'Дополнительные проекты' });
    fireEvent.change(within(projectsResource).getByLabelText('Количество Дополнительные проекты'), { target: { value: '3' } });

    expect(await screen.findByText('1 000 ₽/мес')).toBeInTheDocument();
    expect(quoteBody).toMatchObject({
      resources: [{ slug: 'extra_projects', quantity: 2 }],
    });

    const pay = screen.getAllByRole('button', { name: /Перейти к оплате/ }).find((button) => !button.hasAttribute('disabled'));
    expect(pay).toBeDefined();
    fireEvent.click(pay as HTMLElement);

    await waitFor(() => expect(checkoutBody).not.toBeNull());
    expect(checkoutBody).toMatchObject({
      resources: [{ slug: 'extra_projects', quantity: 2 }],
    });
  });

  it('разрешает купить ресурс, который открывается выбранным пакетом', async () => {
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(http.post(`${baseUrl}/billing/commercial/checkout`, async ({ request }) => {
      checkoutBody = await request.json() as Record<string, unknown>;

      return HttpResponse.json({ success: true, data: {
        order_id: 'package-resource-order', status: 'pending_payment', amount: '4000.00', amount_minor: 400000,
        currency: 'RUB', confirmation_url: 'https://yookassa.ru/confirm/package-resource', payment_status: 'pending',
        payment_source: 'yookassa', auto_renew_consent: true, test_mode: false,
      } }, { status: 201 });
    }));

    renderPage();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 3' });
    const resource = await screen.findByRole('group', { name: 'Дополнительные страницы распознавания' });
    expect(within(resource).getByLabelText('Количество Дополнительные страницы распознавания')).toBeDisabled();

    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(within(resource).getByLabelText('Количество Дополнительные страницы распознавания')).not.toBeDisabled());
    fireEvent.change(within(resource).getByLabelText('Количество Дополнительные страницы распознавания'), { target: { value: '100' } });
    expect(await screen.findByText('1 000 ₽/мес')).toBeInTheDocument();
    const pay = screen.getAllByRole('button', { name: /Перейти к оплате/ }).find((button) => !button.hasAttribute('disabled'));
    expect(pay).toBeDefined();
    fireEvent.click(pay as HTMLElement);

    await waitFor(() => expect(checkoutBody).not.toBeNull());
    expect(checkoutBody).toMatchObject({
      target_package_slugs: [packageSlugs[0], packageSlugs[2]],
      resources: [{ slug: 'extra_document_pages', quantity: 100 }],
      resource_quote_version: 1,
    });
  });

  it('после успешного банковского счёта использует новый ключ следующего запроса продления', async () => {
    const keys: string[] = [];
    server.use(
      http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: { provider: 'tochka', ready: true, buyer_ready: true, card_payments_enabled: false, auto_invoice_enabled: true } })),
      http.post(`${baseUrl}/billing/commercial/renewal/manual-payment`, async ({ request }) => {
        const body = await request.json() as { client_idempotency_key: string };
        keys.push(body.client_idempotency_key);
        return HttpResponse.json({ success: true, data: { order_id: 'bank-renewal', status: 'pending_payment',
          amount: '1000.00', amount_minor: 100000, currency: 'RUB', payment_source: 'tochka',
          bank_invoice: { id: '11111111-1111-4111-8111-111111111111' } } });
      }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Получить счёт на продление' }));
    await waitFor(() => expect(keys).toHaveLength(1));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Получить счёт на продление' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Получить счёт на продление' }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('всегда показывает крупной компании способ обсудить подключение', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Корпоративный уровень' })).toBeInTheDocument();
    const openForm = screen.getByRole('button', { name: /Обсудить подключение/ });
    fireEvent.click(openForm);
    expect(await screen.findByRole('dialog', { name: 'Обсудить корпоративное подключение' })).toBeInTheDocument();
    expect(screen.getByLabelText('Телефон для связи')).toBeInTheDocument();
    expect(screen.getByText('Что важно для вашей компании')).toBeInTheDocument();
  });

  it('отправляет корпоративную заявку в рабочее пространство поддержки', async () => {
    let requestBody: Record<string, unknown> | null = null;
    server.use(http.post(`${baseUrl}/billing/commercial/enterprise-inquiries`, async ({ request }) => {
      requestBody = await request.json() as Record<string, unknown>;
      return HttpResponse.json({ success: true, data: { request_id: 102 }, message: 'Заявка отправлена.' }, { status: 201 });
    }));

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /Обсудить подключение/ }));
    fireEvent.change(screen.getByLabelText('Телефон для связи'), { target: { value: '+7 999 123-45-67' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Несколько организаций и филиалов' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /отдельное согласие на обработку данных обращения/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Отправить заявку' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Отправить заявку' }));

    expect(await screen.findByText('Заявка отправлена')).toBeInTheDocument();
    expect(requestBody).toMatchObject({
      contact_phone: '+7 999 123-45-67',
      company_size: '51_200',
      preferred_contact: 'phone',
      needs: ['multi_organization'],
    });
    expect(String((requestBody as unknown as Record<string, unknown>).client_request_id)).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('требует согласие на автоплатёж перед первой покупкой', async () => {
    server.use(http.get(`${baseUrl}/billing/commercial/renewal`, () => HttpResponse.json({ success: true, data: {
      status: 'free', auto_renew_enabled: false, saved_method_available: false,
      next_billing_at: null, grace_started_at: null, grace_ends_at: null,
      retry_status: null, attempt_count: 0, next_attempt_at: null, scheduled_change: null,
    } })));
    renderPage();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    const pay = await screen.findByRole('button', { name: /Перейти к оплате/ }, { timeout: 4000 });
    expect(pay).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Согласен на автоматическое списание' }));
    expect(pay).toBeEnabled();
  });

  it('показывает authoritative использованный trial сразу после reload', async () => {
    renderPage();
    expect(await screen.findByRole('button', { name: 'Пробный доступ уже использован' })).toBeDisabled();
  });

  describe('подключение пробного пакета', () => {
    let trialResponseStatus: number;
    let trialRequests: number;
    let trialStarted: boolean;
    let packagesUnavailable: boolean;

    beforeEach(() => {
      trialResponseStatus = 201;
      trialRequests = 0;
      trialStarted = false;
      packagesUnavailable = false;
      server.use(
        http.get(`${baseUrl}/dashboard`, () => HttpResponse.json({ success: true, data: { projects: { total: 0 } } })),
        http.get(`${baseUrl}/packages`, () => {
          if (packagesUnavailable) return HttpResponse.json({ success: false }, { status: 503 });
          return HttpResponse.json({ success: true, data: packages.map((item) => item.slug === 'working-entry' ? {
            ...item,
            is_active: trialStarted,
            status: trialStarted ? 'trialing' : null,
            access_source: trialStarted ? 'trial' : null,
            trial_ends_at: trialStarted ? '2030-07-04T09:00:00Z' : null,
            trial_available: !trialStarted,
            trial_used: trialStarted,
          } : item) });
        }),
        http.post(`${baseUrl}/packages/working-entry/trial`, async () => {
          trialRequests += 1;
          await delay(50);
          if (trialResponseStatus === 403) return HttpResponse.json({ success: false }, { status: 403 });
          trialStarted = true;
          projectCreationAllowed = true;
          activeModules = ['basic-warehouse'];
          return HttpResponse.json({ success: trialResponseStatus === 201, data: {} }, { status: trialResponseStatus });
        }),
      );
    });

    const renderTrial = async () => {
      await permissionsManager.load('lk');
      renderPage(true, true);
      const heading = await screen.findByRole('heading', { name: 'Пакет 1' });
      return within(heading.closest('article') as HTMLElement).getByRole('button', { name: 'Попробовать 3 дня' });
    };

    it.each([201, 409])('обновляет доступ и ссылку на первый проект для активного пробного пакета после HTTP %s', async (status) => {
      trialResponseStatus = status;
      const button = await renderTrial();
      expect(screen.queryByRole('link', { name: 'Новый проект' })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Открыть склад' })).not.toBeInTheDocument();

      fireEvent.click(button);
      expect(button).toBeDisabled();
      fireEvent.click(button);

      const connected = within(screen.getByRole('region', { name: 'Подключённые пакеты' }));
      const heading = await connected.findByRole('heading', { name: 'Пакет 1' });
      const card = within(heading.closest('article') as HTMLElement);
      expect(card.getByText('Пробный доступ')).toBeInTheDocument();
      expect(card.getByText(/^Пробный доступ: /)).toBeInTheDocument();
      expect(card.queryByRole('button', { name: 'Попробовать 3 дня' })).not.toBeInTheDocument();
      expect(await screen.findByRole('link', { name: 'Новый проект' })).toHaveAttribute('href', 'https://admin.1мост.рф/projects/create');
      expect(await screen.findByRole('link', { name: /Создать проект/ })).toHaveAttribute('href', 'https://admin.1мост.рф/projects/create');
      expect(screen.getByRole('link', { name: 'Открыть склад' })).toBeInTheDocument();
      expect(permissionsRequests).toBe(2);
      expect(trialRequests).toBe(1);
    });

    it('показывает отказ в подключении пробного пакета и сохраняет действующие права', async () => {
      trialResponseStatus = 403;
      const button = await renderTrial();

      fireEvent.click(button);

      expect(await screen.findByText('У вас нет права подключать пробный доступ для этой организации.')).toBeInTheDocument();
      expect(button).toBeEnabled();
      expect(screen.queryByRole('link', { name: 'Новый проект' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Обновить данные доступа' })).not.toBeInTheDocument();
      expect(permissionsRequests).toBe(1);
      expect(trialRequests).toBe(1);
    });

    it.each(['права', 'каталог'])('повторяет только чтение после ошибки обновления данных «%s»', async (failedResource) => {
      const button = await renderTrial();
      permissionsUnavailable = failedResource === 'права';
      packagesUnavailable = failedResource === 'каталог';

      fireEvent.click(button);

      expect(await screen.findByText('Пробный доступ подключён. Не удалось обновить данные о пакетах или правах доступа.')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Пакеты для вашей команды' })).toBeInTheDocument();
      if (permissionsUnavailable) {
        expect(screen.queryByRole('link', { name: 'Новый проект' })).not.toBeInTheDocument();
        expect(screen.getByText(/^Пробный доступ: /)).toBeInTheDocument();
      } else {
        expect(screen.getByRole('link', { name: 'Новый проект' })).toBeInTheDocument();
        expect(button).toBeDisabled();
      }

      permissionsUnavailable = false;
      packagesUnavailable = false;
      fireEvent.click(screen.getByRole('button', { name: 'Обновить данные доступа' }));

      await waitFor(() => expect(screen.queryByRole('button', { name: 'Обновить данные доступа' })).not.toBeInTheDocument());
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Новый проект' })).toBeInTheDocument();
      expect(screen.getByText(/^Пробный доступ: /)).toBeInTheDocument();
      expect(permissionsRequests).toBe(3);
      expect(trialRequests).toBe(1);
    });
  });

  it('восстанавливает после reload запланированное сокращение с точными пакетами и датой', async () => {
    server.use(http.get(`${baseUrl}/billing/commercial/renewal`, () => HttpResponse.json({ success: true, data: {
      status: 'active', auto_renew_enabled: true, saved_method_available: true,
      next_billing_at: '2026-07-31T09:00:00Z', grace_started_at: null, grace_ends_at: null,
      retry_status: null, attempt_count: 0, next_attempt_at: null,
      scheduled_change: { status: 'scheduled', offer_type: 'packages', target_package_slugs: [packageSlugs[0]], current_package_slugs: [packageSlugs[0], packageSlugs[1]], apply_at: '2026-07-31T09:00:00Z', billing_anchor_at: '2026-07-31T09:00:00Z' },
    } })));
    renderPage();
    expect(await screen.findByText(/После 31 июля 2026/)).toBeInTheDocument();
    expect(screen.getByText(/останется Пакет 1/)).toBeInTheDocument();
    expect(screen.getByText(/будет отключён Пакет 2/)).toBeInTheDocument();
  });

  it('планирует сокращение с UUID и не отбирает уже оплаченный период', async () => {
    let scheduledBody: Record<string, unknown> | null = null;
    server.use(http.post(`${baseUrl}/billing/commercial/contour/schedule`, async ({ request }) => {
      scheduledBody = await request.json() as Record<string, unknown>;
      return HttpResponse.json({ success: true, data: { change_id: 'change-1', status: 'scheduled', offer_type: 'packages', target_package_slugs: [], current_package_slugs: [packageSlugs[0]], apply_at: '2026-07-31T09:00:00Z' } }, { status: 201 });
    }));
    renderPage();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 1' });
    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Отключить со следующего периода' }));
    const schedule = await screen.findByRole('button', { name: 'Запланировать сокращение' });
    expect(screen.getByText(/Уже оплаченный доступ сохранится/)).toBeInTheDocument();
    fireEvent.click(schedule);
    await screen.findByText(/Сокращение состава запланировано/);
    expect(scheduledBody).toMatchObject({ target_package_slugs: [], full_suite: false, quote_version: 1 });
    const scheduledKey = (scheduledBody as unknown as Record<string, unknown>).client_idempotency_key;
    expect(String(scheduledKey)).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it.each([{ ready: false, buyer_ready: true }, { ready: true, buyer_ready: false }])('планирует сокращение без банковского счёта при готовности %j', async (readiness) => {
    let requested = false;
    server.use(
      http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: {
        provider: 'tochka', ...readiness, card_payments_enabled: false, auto_invoice_enabled: true,
      } })),
      http.post(`${baseUrl}/billing/commercial/contour/schedule`, () => {
        requested = true;
        return HttpResponse.json({ success: true, data: { change_id: 'bank-reduction', status: 'scheduled', offer_type: 'packages', target_package_slugs: [], current_package_slugs: [packageSlugs[0]], apply_at: '2026-07-31T09:00:00Z' } });
      }),
    );
    renderPage();
    const packageHeading = await screen.findByRole('heading', { name: 'Пакет 1' });
    fireEvent.click(within(packageHeading.closest('article') as HTMLElement).getByRole('button', { name: 'Отключить со следующего периода' }));
    const schedule = await screen.findByRole('button', { name: 'Запланировать сокращение' });
    expect(schedule).toBeEnabled();
    fireEvent.click(schedule);
    await waitFor(() => expect(requested).toBe(true));
  });

  it('сохраняет пакеты, историю и оплату с баланса при сбое банковского статуса', async () => {
    server.use(http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.text('Bad Gateway', { status: 502 })));
    renderPage();
    const heading = await screen.findByRole('heading', { name: 'Пакет 2' });
    expect(screen.getByRole('heading', { name: 'История оплат' })).toBeInTheDocument();
    fireEvent.click(within(heading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    const balance = await screen.findByRole('checkbox', { name: 'Оплатить с баланса' });
    fireEvent.click(balance);
    expect(screen.getByRole('button', { name: 'Оплатить с баланса' })).toBeEnabled();
    expect(screen.getByText(/Статус банковской оплаты временно недоступен/)).toBeInTheDocument();
  });

  it('показывает полную стоимость годового периода и передаёт период из расчёта в банковский checkout', async () => {
    let checkoutBody: Record<string, unknown> | null = null;
    server.use(
      http.get(`${baseUrl}/billing/commercial/renewal`, () => HttpResponse.json({ success: true, data: {
        status: 'active', billing_period: '12_months', next_billing_at: '2027-07-01T09:00:00Z',
      } })),
      http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: {
        provider: 'tochka', ready: true, buyer_ready: true, card_payments_enabled: false, auto_invoice_enabled: true,
      } })),
      http.post(`${baseUrl}/billing/commercial/quote`, async ({ request }) => {
        const body = await request.json() as { target_package_slugs: string[] };
        return HttpResponse.json({ success: true, data: {
          quote_version: 4, currency: 'RUB', billing_period: '12_months', billing_period_days: 365,
          period_total_minor: 2160000, monthly_total_minor: 200000, amount_due_now_minor: 100000,
          target_package_slugs: body.target_package_slugs, current_package_slugs: [packageSlugs[0]],
          added_package_slugs: body.target_package_slugs.filter((slug) => slug !== packageSlugs[0]), removed_package_slugs: [],
          savings_amount_minor: 0, period_start_at: '2026-07-01T09:00:00Z', period_end_at: '2027-07-01T09:00:00Z',
        } });
      }),
      http.post(`${baseUrl}/billing/commercial/checkout`, async ({ request }) => {
        checkoutBody = await request.json() as Record<string, unknown>;
        return HttpResponse.json({ success: true, data: { order_id: 'year-invoice', status: 'pending_payment', payment_source: 'tochka', bank_invoice: { id: 'year-invoice' } } });
      }),
    );
    renderPage();
    const heading = await screen.findByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(heading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    await screen.findByText('Следующий период · 12 месяцев');
    expect(screen.getByTestId('monthly-total')).toHaveTextContent('21 600 ₽');
    fireEvent.click(await screen.findByRole('button', { name: 'Получить счёт' }));
    await waitFor(() => expect(checkoutBody).toMatchObject({ billing_period: '12_months', renew_subscription: false }));
  });

  it('повторяет проверку возможностей после временного сбоя и разрешает выставить счёт', async () => {
    let requests = 0;
    server.use(http.get(`${baseUrl}/billing/bank/capabilities`, () => {
      requests++;
      return requests === 1 ? HttpResponse.text('Bad Gateway', { status: 502 }) : HttpResponse.json({ success: true, data: {
        provider: 'tochka', ready: true, buyer_ready: true, card_payments_enabled: false, auto_invoice_enabled: true,
      } });
    }));
    renderPage();
    await screen.findByText(/Статус банковской оплаты временно недоступен/);
    const retry = await screen.findByRole('button', { name: 'Повторить проверку' });
    fireEvent.click(retry);
    await waitFor(() => expect(requests).toBe(2));
    await waitFor(() => expect(screen.queryByText(/Статус банковской оплаты временно недоступен/)).not.toBeInTheDocument());
    const heading = screen.getByRole('heading', { name: 'Пакет 2' });
    fireEvent.click(within(heading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    expect(await screen.findByRole('button', { name: 'Получить счёт' })).toBeEnabled();
  });

  it.each([{ ready: false, buyer_ready: true }, { ready: true, buyer_ready: false }])('блокирует новую оплату grace до готовности %j', async (readiness) => {
    accountStatus = 'grace';
    let requested = false;
    server.use(
      http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: {
        provider: 'tochka', ...readiness, card_payments_enabled: false, auto_invoice_enabled: true,
      } })),
      http.post(`${baseUrl}/billing/commercial/renewal/manual-payment`, () => { requested = true; return HttpResponse.json({ success: true, data: {} }); }),
    );
    renderPage();
    const payment = await screen.findByRole('button', { name: 'Оплатить сейчас' });
    expect(payment).toBeDisabled();
    fireEvent.click(payment);
    expect(requested).toBe(false);
  });

  it.each(['active', 'grace'])('не отправляет оплату отключённой ЮKassa при статусе %s', async (status) => {
    accountStatus = status;
    let requested = false;
    server.use(
      http.get(`${baseUrl}/billing/bank/capabilities`, () => HttpResponse.json({ success: true, data: {
        provider: 'yookassa', ready: true, buyer_ready: true, card_payments_enabled: false, auto_invoice_enabled: false,
      } })),
      http.post(`${baseUrl}/billing/commercial/checkout`, () => { requested = true; return HttpResponse.json({ success: true, data: {} }); }),
      http.post(`${baseUrl}/billing/commercial/renewal/manual-payment`, () => { requested = true; return HttpResponse.json({ success: true, data: {} }); }),
    );
    renderPage();
    await screen.findByText('Оплата через ЮKassa отключена. Обратитесь в поддержку МОСТ.');
    if (status === 'active') {
      const heading = screen.getByRole('heading', { name: 'Пакет 2' });
      fireEvent.click(within(heading.closest('article') as HTMLElement).getByRole('button', { name: 'Добавить' }));
    }
    const payment = await screen.findByRole('button', { name: status === 'grace' ? 'Оплатить сейчас' : /Перейти к оплате/ });
    expect(payment).toBeDisabled();
    fireEvent.click(payment);
    expect(requested).toBe(false);
    expect(sessionStorage.getItem('most:pending-commercial-order')).toBeNull();
  });

  it('отключает будущие списания без обещания досрочного прекращения доступа', async () => {
    server.use(http.post(`${baseUrl}/billing/commercial/renewal/disable`, () => HttpResponse.json({ success: true, data: {
      status: 'active', auto_renew_enabled: false, saved_method_available: false,
      next_billing_at: '2026-07-31T09:00:00Z', grace_started_at: null, grace_ends_at: null,
      retry_status: null, attempt_count: 0, next_attempt_at: null,
    } })));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Отключить автопродление' }));
    expect(await screen.findByText('Автопродление отключено')).toBeInTheDocument();
    expect(screen.getByText(/Оплачено до/)).toBeInTheDocument();
  });
});
