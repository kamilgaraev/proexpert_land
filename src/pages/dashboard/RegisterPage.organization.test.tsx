import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from '@/contexts/AuthContext';
import { legalFixture } from '@/test/legalFixture';
import RegisterPage from './RegisterPage';

vi.mock('@/hooks/useLegalManifest', () => ({
  useLegalManifest: () => ({ manifest: legalFixture, error: null, refresh: vi.fn() }),
}));
vi.mock('@/services/echo', () => ({ disconnectEcho: vi.fn() }));
vi.mock('@/utils/conversionTracking', () => ({ trackConversionOnce: vi.fn() }));
vi.mock('@/utils/funnelTracking', () => ({ preloadFunnelTracking: vi.fn(), trackFunnelEvent: vi.fn() }));

vi.mock('framer-motion', async () => {
  const { createElement, Fragment } = await import('react');
  return {
    motion: { div: (props: Record<string, unknown>) => createElement('div', Object.fromEntries(
      Object.entries(props).filter(([key]) => !['initial', 'animate', 'exit', 'transition'].includes(key)),
    )) },
    AnimatePresence: ({ children }: { children: import('react').ReactNode }) => createElement(Fragment, null, children),
  };
});

const api = '*/api/v1/landing';
const shortName = 'ООО «Тестовый Атлас»';
const first = {
  value: shortName,
  data: {
    name: { short: shortName, full: 'Общество с ограниченной ответственностью «Тестовый Атлас»' },
    inn: '0000000001',
    ogrn: '0000000000001',
    address: { unrestricted_value: 'г. Тестовый, ул. Первая, д. 1' },
  },
};
const second = {
  value: shortName,
  data: { name: { short: shortName }, inn: '0000000002' },
};
const suggestions = new Map<string, (typeof first | typeof second)[]>([
  ['Первый Атлас', [first]],
  ['Второй Атлас', [second]],
  [shortName, [first, second]],
]);
const firstAddress = {
  value: 'г. Тестовый, ул. Первая, д. 1',
  data: { city: 'Тестовый', postal_code: '000001' },
};
const secondAddress = { value: 'Тестовая область, ул. Вторая, д. 2', data: {} };
const addresses = new Map<string, (typeof firstAddress | typeof secondAddress)[]>([
  ['Первый адрес', [firstAddress]],
  ['Второй адрес', [secondAddress]],
]);

const server = setupServer(
  http.post(`${api}/dadata/suggest/organizations`, async ({ request }) => {
    const { query } = await request.json() as { query: string };
    return HttpResponse.json({ success: true, data: suggestions.get(query) ?? [] });
  }),
  http.post(`${api}/dadata/suggest/addresses`, async ({ request }) => {
    const { query } = await request.json() as { query: string };
    return HttpResponse.json({ success: true, data: addresses.get(query) ?? [] });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  window.history.replaceState(null, '', '/register');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  window.history.replaceState(null, '', '/');
});
afterAll(() => server.close());

const changeField = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
};

const openOrganizationStep = async () => {
  render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/email-sent" element={<h1>Подтвердите email</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
  changeField('Полное имя', 'Тестовый Пользователь');
  changeField('Email', 'registration@example.com');
  changeField('Пароль', 'Example123');
  changeField('Подтверждение пароля', 'Example123');
  fireEvent.click(screen.getByRole('button', { name: 'Далее' }));
  await screen.findByRole('combobox', { name: 'Название организации' });
};

const chooseOrganization = async (query: string) => {
  changeField('Название организации', query);
  fireEvent.click(await screen.findByRole('option'));
};

const submitRegistration = () => fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

const acceptLegalDocuments = () => {
  screen.getAllByRole('checkbox').forEach((checkbox) => fireEvent.click(checkbox));
};

const registrationRequests = (firstErrors?: Record<string, string[]>) => {
  const requests: { body: Record<string, FormDataEntryValue>; key: string | null }[] = [];
  server.use(http.post(`${api}/auth/register`, async ({ request }) => {
    requests.push({
      body: Object.fromEntries(await request.formData()),
      key: request.headers.get('Idempotency-Key'),
    });
    if (firstErrors && requests.length === 1) {
      return HttpResponse.json({ message: 'Проверьте реквизиты.', errors: firstErrors }, { status: 422 });
    }
    return HttpResponse.json({ success: true, data: { status: 'verification_required' } }, { status: 201 });
  }));
  return requests;
};

const organizationFields = (body: Record<string, FormDataEntryValue>) =>
  Object.fromEntries(Object.entries(body).filter(([key]) => key.startsWith('organization_')));

describe('Реквизиты организации при регистрации', () => {
  it('различает одноимённые организации и показывает выбранные реквизиты до отправки', async () => {
    await openOrganizationStep();
    changeField('Название организации', shortName);
    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveAccessibleName(new RegExp(first.data.inn));
    expect(options[1]).toHaveAccessibleName(new RegExp(second.data.inn));
    fireEvent.click(options[0]);

    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
    fireEvent.click(screen.getByRole('button', { name: 'Далее' }));
    expect(screen.getByRole('combobox', { name: 'Название организации' })).toHaveValue(shortName);
    expect(screen.getByLabelText('Полное юридическое наименование')).toHaveValue(first.data.name.full);
    expect(screen.getByLabelText('ИНН')).toHaveValue(first.data.inn);
    expect(screen.getByLabelText('ОГРН')).toHaveValue(first.data.ogrn);
    expect(screen.getByLabelText('Адрес')).toHaveValue(first.data.address.unrestricted_value);
  });

  it('отправляет только реквизиты последней подсказки, даже если у неё заполнен только ИНН', async () => {
    const requests = registrationRequests();
    await openOrganizationStep();
    await chooseOrganization('Первый Атлас');
    changeField('Город', 'Тестовый');
    changeField('Индекс', '000001');
    await chooseOrganization('Второй Атлас');
    acceptLegalDocuments();
    submitRegistration();

    expect(await screen.findByRole('heading', { name: 'Подтвердите email' })).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(organizationFields(requests[0].body)).toEqual({
      organization_name: shortName,
      organization_tax_number: second.data.inn,
      organization_country: 'Россия',
    });
  });

  it('отправляет только вручную введённые реквизиты после смены названия', async () => {
    const requests = registrationRequests();
    await openOrganizationStep();
    await chooseOrganization('Первый Атлас');
    changeField('Название организации', 'ООО «Ручная организация»');
    changeField('Город', 'Тестовый');
    acceptLegalDocuments();
    submitRegistration();

    expect(await screen.findByRole('heading', { name: 'Подтвердите email' })).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(organizationFields(requests[0].body)).toEqual({
      organization_name: 'ООО «Ручная организация»',
      organization_city: 'Тестовый',
      organization_country: 'Россия',
    });
  });

  it('отправляет новый адрес без города и индекса прежней подсказки', async () => {
    const requests = registrationRequests();
    await openOrganizationStep();
    changeField('Название организации', shortName);
    changeField('Адрес', 'Первый адрес');
    fireEvent.click(await screen.findByRole('option', { name: firstAddress.value }));
    expect(screen.getByLabelText('Город')).toHaveValue(firstAddress.data.city);
    expect(screen.getByLabelText('Индекс')).toHaveValue(firstAddress.data.postal_code);

    changeField('Адрес', 'Второй адрес');
    fireEvent.click(await screen.findByRole('option', { name: secondAddress.value }));
    acceptLegalDocuments();
    submitRegistration();

    expect(await screen.findByRole('heading', { name: 'Подтвердите email' })).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(organizationFields(requests[0].body)).toEqual({
      organization_name: shortName,
      organization_address: secondAddress.value,
      organization_country: 'Россия',
    });
  });

  it('привязывает ошибки 422 к реквизитам и отправляет исправленные значения при повторе', async () => {
    const corrected = {
      organization_name: 'ООО «Исправленная организация»',
      organization_legal_name: 'Общество «Исправленная организация»',
      organization_tax_number: '0000000003',
      organization_registration_number: '0000000000003',
      organization_address: 'г. Тестовый, ул. Вторая, д. 2',
    };
    const requests = registrationRequests({
      organization_name: ['Уточните краткое название.'],
      organization_legal_name: ['Уточните полное наименование.'],
      organization_tax_number: ['Уточните ИНН.'],
      organization_registration_number: ['Уточните ОГРН.'],
      organization_address: ['Уточните адрес.'],
    });
    await openOrganizationStep();
    await chooseOrganization('Первый Атлас');
    acceptLegalDocuments();
    submitRegistration();

    expect(await screen.findByRole('alert')).toHaveTextContent('Проверьте реквизиты.');
    const fields = [
      ['Название организации', 'Уточните краткое название.', 'organization_name'],
      ['Полное юридическое наименование', 'Уточните полное наименование.', 'organization_legal_name'],
      ['ИНН', 'Уточните ИНН.', 'organization_tax_number'],
      ['ОГРН', 'Уточните ОГРН.', 'organization_registration_number'],
      ['Адрес', 'Уточните адрес.', 'organization_address'],
    ] as const;
    for (const [label, error] of fields) {
      const field = screen.getByLabelText(label, { exact: true });
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveAccessibleDescription(error);
    }
    fields.forEach(([label, , key]) => changeField(label, corrected[key]));
    submitRegistration();

    expect(await screen.findByRole('heading', { name: 'Подтвердите email' })).toBeVisible();
    expect(requests).toHaveLength(2);
    expect(organizationFields(requests[0].body)).toEqual({
      organization_name: shortName,
      organization_legal_name: first.data.name.full,
      organization_tax_number: first.data.inn,
      organization_registration_number: first.data.ogrn,
      organization_address: first.data.address.unrestricted_value,
      organization_country: 'Россия',
    });
    expect(organizationFields(requests[1].body)).toEqual({
      ...corrected,
      organization_country: 'Россия',
    });
    expect(requests[0].key).toBeTruthy();
    expect(requests[1].key).toBeTruthy();
    expect(requests[1].key).not.toBe(requests[0].key);
  });
});
