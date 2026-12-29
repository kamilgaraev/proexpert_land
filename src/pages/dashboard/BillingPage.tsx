import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Building2, Check, CreditCard, Headphones, History, Loader2, LockKeyhole, Minus, PackageCheck, Plus, RefreshCw, ShieldCheck, SlidersHorizontal, Sparkles, WalletCards } from 'lucide-react';
import { CommercialPackageCard } from '@/components/billing/CommercialPackageCard';
import { CommercialPackageDetailsSheet } from '@/components/billing/CommercialPackageDetailsSheet';
import { EnterpriseInquiryDialog } from '@/components/billing/EnterpriseInquiryDialog';
import { Badge } from '@/components/ui/badge';
import { legalProvider } from '@/data/marketing/legal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCanAccess, usePermissions } from '@/hooks/usePermissions';
import { useBalance } from '@/hooks/useBalance';
import { consumeCommercialIntent } from '@/utils/commercialIntent';
import { trackPaidOrder } from '@/utils/conversionTracking';
import { preloadFunnelTracking, trackFunnelEvent, trackFunnelEventBeforeLeave } from '@/utils/funnelTracking';
import {
  commercialBillingService,
  createCheckoutIntentKey,
  forgetCheckoutIntentKey,
  pollCommercialOrder,
  CommercialPollingTimeoutError,
} from '@/services/commercialBillingService';
import type { CommercialBillingPeriod, CommercialHistory as CommercialHistoryData, CommercialLimitsSummary, CommercialOrder, CommercialPackage, CommercialQuote, CommercialRenewalState } from '@/types/commercialBilling';
import { CommercialApiError } from '@/types/commercialBilling';
import { bankBillingService } from '@/services/bankBillingService';
import { BankInvoicesPanel } from '@/components/billing/BankInvoicesPanel';
import type { BankBillingCapabilities } from '@/types/bankBilling';

const billingPeriodLabels: Record<CommercialBillingPeriod, string> = { '30_days': '30 дней', '6_months': '6 месяцев', '12_months': '12 месяцев' };

const pendingOrderStorageKey = 'most:pending-commercial-order';

const formatMoney = (minor: number, currency = 'RUB') => new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency, maximumFractionDigits: 0,
}).format(minor / 100);

const compactMoney = (minor: number, currency = 'RUB') => `${formatMoney(minor, currency)}/мес`;

const formatDateTime = (value: string | null) => value
  ? new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' }).format(new Date(value))
  : '—';

const remaining = (value: string | null, now: number) => {
  if (!value) return null;
  const seconds = Math.max(0, Math.floor((new Date(value).getTime() - now) / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return days > 0 ? `${days} дн. ${hours} ч.` : `${hours} ч. ${minutes} мин.`;
};

const errorText = (error: unknown) => {
  if (!(error instanceof CommercialApiError)) return 'Сервис временно недоступен. Попробуйте ещё раз.';
  if (error.status === 403) return 'У вас нет права просматривать коммерческий контур этой организации.';
  if (error.status === 409) return 'Состав пакетов уже изменился или сейчас действует льготный период. Обновите данные.';
  if (error.status === 422) return 'Проверьте выбранные пакеты и повторите действие.';
  if (error.status === 502) return 'Платёжный сервис временно недоступен. Повторите оплату позже.';
  return 'Сервис временно недоступен. Попробуйте ещё раз.';
};

const orderStatusLabel: Record<string, string> = {
  pending_payment: 'Ожидает оплаты', paid: 'Оплачен', canceled: 'Отменён', refunded: 'Возврат', failed: 'Ошибка оплаты',
};

const resourceFallbackNames: Record<string, string> = {
  extra_users: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u0442\u0435\u043b\u0438',
  extra_projects: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u0440\u043e\u0435\u043a\u0442\u044b',
  storage_gb: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u043e\u0435 \u0445\u0440\u0430\u043d\u0438\u043b\u0438\u0449\u0435',
  extra_holding_organizations: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043e\u0440\u0433\u0430\u043d\u0438\u0437\u0430\u0446\u0438\u0438 \u0445\u043e\u043b\u0434\u0438\u043d\u0433\u0430',
  extra_contractors: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043f\u043e\u0434\u0440\u044f\u0434\u0447\u0438\u043a\u0438',
  extra_ai_requests: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 AI-\u0437\u0430\u043f\u0440\u043e\u0441\u044b',
  extra_ai_estimates: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 AI-\u0441\u043c\u0435\u0442\u044b',
  extra_document_pages: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u044b \u0440\u0430\u0441\u043f\u043e\u0437\u043d\u0430\u0432\u0430\u043d\u0438\u044f',
  extra_exports: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u044d\u043a\u0441\u043f\u043e\u0440\u0442\u044b',
  extra_commercial_proposals: '\u0414\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u0435\u043b\u044c\u043d\u044b\u0435 \u043a\u043e\u043c\u043c\u0435\u0440\u0447\u0435\u0441\u043a\u0438\u0435 \u043f\u0440\u0435\u0434\u043b\u043e\u0436\u0435\u043d\u0438\u044f',
};

const quotaValue = (value: number | null, unit?: string) => {
  if (value === null) return 'без ограничения';
  const formatted = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(value);
  return unit === 'gb' ? `${formatted} ГБ` : formatted;
};

const BillingPage = () => {
  const { reload: reloadPermissions } = usePermissions();
  const canManage = useCanAccess({ permission: 'billing.manage' });
  const { balance, error: balanceError, isLoading: balanceLoading, refresh: refreshBalance } = useBalance();
  const [packages, setPackages] = useState<CommercialPackage[]>([]);
  const [renewal, setRenewal] = useState<CommercialRenewalState | null>(null);
  const [limitsSummary, setLimitsSummary] = useState<CommercialLimitsSummary | null>(null);
  const [history, setHistory] = useState<CommercialHistoryData | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [fullSuite, setFullSuite] = useState(false);
  const [billingPeriod, setBillingPeriod] = useState<CommercialBillingPeriod>('30_days');
  const [renewSubscription, setRenewSubscription] = useState(false);
  const [quote, setQuote] = useState<CommercialQuote | null>(null);
  const [quoteRevision, setQuoteRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [resourceQuantities, setResourceQuantities] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [trialBusy, setTrialBusy] = useState(false);
  const [trialRefreshFailed, setTrialRefreshFailed] = useState(false);
  const [bankCheckoutNotice, setBankCheckoutNotice] = useState<string | null>(null);
  const [bankCheckoutRefresh, setBankCheckoutRefresh] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [autoRenewConsent, setAutoRenewConsent] = useState(false);
  const [bankCapabilities, setBankCapabilities] = useState<BankBillingCapabilities | null>(null);
  const [bankCapabilitiesRevision, setBankCapabilitiesRevision] = useState(0);
  const [bankCapabilitiesLoading, setBankCapabilitiesLoading] = useState(true);
  const [invoiceRevision, setInvoiceRevision] = useState(0);
  const bankPayment = bankCapabilities?.provider !== 'yookassa';
  const bankInvoiceReady = bankCapabilities?.ready === true && bankCapabilities.buyer_ready === true;
  const externalPaymentReady = bankPayment ? bankInvoiceReady : bankCapabilities?.card_payments_enabled === true;
  const [payFromBalance, setPayFromBalance] = useState(false);
  const [detailsPackage, setDetailsPackage] = useState<CommercialPackage | null>(null);
  const [enterpriseInquiryOpen, setEnterpriseInquiryOpen] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState<CommercialOrder | null>(null);
  const [paymentState, setPaymentState] = useState<'idle' | 'waiting' | 'success' | 'failed' | 'canceled' | 'refunded' | 'timeout' | 'error'>('idle');
  const [now, setNow] = useState(() => Date.now());
  const quoteSequence = useRef(0);
  const isCorporate = renewal?.status === 'corporate';

  const currentPaidSlugs = useMemo(() => packages
    .filter((item) => item.isActive && ['paid_package', 'full_suite', 'corporate'].includes(item.accessSource ?? ''))
    .map((item) => item.slug)
    .sort(), [packages]);
  const connectedPackages = useMemo(() => packages.filter((item) => item.isActive), [packages]);
  const availablePackages = useMemo(() => packages.filter((item) => !item.isActive), [packages]);
  const currentMonthlyMinor = useMemo(() => packages
    .filter((item) => currentPaidSlugs.includes(item.slug))
    .reduce((total, item) => total + item.priceMinor, 0), [currentPaidSlugs, packages]);
  const balanceMinor = balance?.balance_cents ?? 0;
  const canPayFromBalance = Boolean(quote && quote.amountDueNowMinor > 0 && balanceMinor >= quote.amountDueNowMinor);
  const useBalanceForCheckout = payFromBalance && canPayFromBalance;

  const packageNames = useMemo(() => new Map(packages.map((item) => [item.slug, item.name])), [packages]);
  const namesFor = useCallback((slugs: string[]) => slugs.map((slug) => packageNames.get(slug) ?? slug).join(', '), [packageNames]);
  const resourceNames = useMemo(() => new Map(limitsSummary?.resourceAddons.map((item) => [item.slug, item.name]) ?? []), [limitsSummary]);
  const quantityFor = useCallback((value: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(value), []);
  const orderComposition = useCallback((order: CommercialOrder) => {
    if (order.paidCompositionItems.length > 0) {
      const paidComposition = order.paidCompositionItems
        .map((item) => {
          const rawLabel = item.label.trim();
          const label = item.type === 'resource'
            ? (rawLabel && rawLabel !== item.slug ? rawLabel : resourceNames.get(item.slug) ?? resourceFallbackNames[item.slug] ?? rawLabel)
            : (rawLabel || packageNames.get(item.slug) || item.slug);

          if (!label) return null;

          return item.type === 'resource' && item.quantity !== null
            ? `${label}: +${quantityFor(item.quantity)}`
            : label;
        })
        .filter((item): item is string => Boolean(item))
        .join(', ');

      if (paidComposition) return paidComposition;
    }

    const paidPackages = namesFor(order.paidPackageSlugs);
    const resources = order.selectedResourceAddons
      .filter((resource) => resource.quantity > 0)
      .map((resource) => `${resourceNames.get(resource.slug) ?? resourceFallbackNames[resource.slug] ?? resource.slug}: +${quantityFor(resource.quantity)}`)
      .join(', ');

    return [paidPackages, resources].filter(Boolean).join(', ') || 'оплаченные возможности';
  }, [namesFor, packageNames, quantityFor, resourceNames]);
  const targetPackageSlugs = useMemo(() => fullSuite ? packages.map((item) => item.slug) : selected, [fullSuite, packages, selected]);
  const targetPackageSlugSet = useMemo(() => new Set(targetPackageSlugs), [targetPackageSlugs]);
  const resourceAvailableForCheckout = useCallback((resource: { available: boolean; requiresPackage: string | null }) => (
    resource.available || (resource.requiresPackage !== null && targetPackageSlugSet.has(resource.requiresPackage))
  ), [targetPackageSlugSet]);
  const scheduledRemoved = renewal?.scheduledChange?.currentPackageSlugs.filter(
    (slug) => !renewal.scheduledChange?.targetPackageSlugs.includes(slug),
  ) ?? [];
  const accessSourceLabel = useMemo(() => {
    const sources = packages.filter((item) => item.isActive).map((item) => item.accessSource);
    if (sources.includes('corporate')) return 'Корпоративный доступ';
    if (sources.includes('full_suite')) return 'Полный комплект';
    if (sources.includes('trial')) return 'Пробный доступ';
    if (sources.includes('paid_package')) return 'Оплаченные пакеты';
    if (sources.includes('manual_grant')) return 'Временный доступ без оплаты';
    return 'МОСТ без оплаты';
  }, [packages]);
  const selectedResourceAddons = useMemo(() => renewSubscription ? [] : limitsSummary?.resourceAddons
    .map((resource) => ({
      slug: resource.slug,
      quantity: Math.max(0, (resourceQuantities[resource.slug] ?? resource.currentQuantity) - resource.currentQuantity),
      available: resourceAvailableForCheckout(resource),
    }))
    .filter((resource) => resource.available && resource.quantity > 0)
    .map(({ slug, quantity }) => ({ slug, quantity })) ?? [], [limitsSummary, renewSubscription, resourceAvailableForCheckout, resourceQuantities]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [packageItems, renewalState, historyData, limitsData] = await Promise.all([
        commercialBillingService.getPackages(),
        commercialBillingService.getRenewal(),
        commercialBillingService.getHistory(1),
        commercialBillingService.getLimits(),
      ]);
      if (packageItems.length !== 7) throw new Error('Каталог пакетов временно недоступен.');
      setPackages(packageItems);
      setRenewal(renewalState);
      setBillingPeriod(renewalState.billingPeriod ?? '30_days');
      setRenewSubscription(false);
      setLimitsSummary(limitsData);
      setResourceQuantities(Object.fromEntries(limitsData.resourceAddons.map((item) => [item.slug, item.currentQuantity])));
      setAutoRenewConsent(renewalState.autoRenewEnabled && renewalState.savedMethodAvailable);
      setHistory(historyData);
      setHistoryPage(1);
      const active = packageItems.filter((item) => item.isActive && ['paid_package', 'full_suite', 'corporate'].includes(item.accessSource ?? '')).map((item) => item.slug);
      const intent = consumeCommercialIntent();
      if (intent.includes('full-suite')) {
        setFullSuite(true);
        setSelected(packageItems.map((item) => item.slug));
      } else {
        const allowed = new Set(packageItems.map((item) => item.slug));
        setSelected(Array.from(new Set([...active, ...intent.filter((slug) => allowed.has(slug))])));
      }
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setBankCapabilitiesLoading(true);
    void bankBillingService.capabilities(controller.signal).then((capabilities) => {
      if (!controller.signal.aborted) setBankCapabilities(capabilities);
    }).catch(() => { if (!controller.signal.aborted) setBankCapabilities(null); })
      .finally(() => { if (!controller.signal.aborted) setBankCapabilitiesLoading(false); });
    return () => controller.abort();
  }, [bankCapabilitiesRevision]);

  const refreshCommercialState = useCallback(async (refreshHistory = false) => {
    const [packageItems, renewalState, limitsData, historyData] = await Promise.all([
      commercialBillingService.getPackages(),
      commercialBillingService.getRenewal(),
      commercialBillingService.getLimits(),
      refreshHistory ? commercialBillingService.getHistory(1) : Promise.resolve(null),
    ]);
    setPackages(packageItems);
    setRenewal(renewalState);
    setBillingPeriod(renewalState.billingPeriod ?? '30_days');
    setRenewSubscription(false);
    setQuote(null);
    setLimitsSummary(limitsData);
    setResourceQuantities(Object.fromEntries(limitsData.resourceAddons.map((item) => [item.slug, item.currentQuantity])));
    setAutoRenewConsent(renewalState.autoRenewEnabled && renewalState.savedMethodAvailable);
    setSelected(packageItems.filter((item) => item.isActive && ['paid_package', 'full_suite', 'corporate'].includes(item.accessSource ?? '')).map((item) => item.slug));
    setFullSuite(false);
    if (historyData) {
      setHistory(historyData);
      setHistoryPage(1);
    }
  }, []);

  useEffect(() => { void loadOverview(); }, [loadOverview]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (payFromBalance && quote && !canPayFromBalance) setPayFromBalance(false);
  }, [canPayFromBalance, payFromBalance, quote]);

  useEffect(() => {
    if (loading || packages.length === 0 || renewal?.status === 'grace' || isCorporate) return;
    const controller = new AbortController();
    const sequence = ++quoteSequence.current;
    setQuoteLoading(true);
    const timer = window.setTimeout(async () => {
      setQuoteError(null);
      try {
        const result = await commercialBillingService.quote({
          targetPackageSlugs: fullSuite ? [] : selected,
          fullSuite,
          billingPeriod,
          renewSubscription,
          resources: selectedResourceAddons,
        }, controller.signal);
        if (sequence === quoteSequence.current) setQuote(result);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        if (sequence === quoteSequence.current) {
          setQuote(null);
          setQuoteError(errorText(requestError));
        }
      } finally {
        if (sequence === quoteSequence.current) setQuoteLoading(false);
      }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [billingPeriod, fullSuite, isCorporate, loading, packages.length, quoteRevision, renewSubscription, renewal?.status, renewal?.billingPeriod, selected, selectedResourceAddons]);

  const verifyOrder = useCallback(async (orderId: string, signal?: AbortSignal) => {
    setPaymentState('waiting');
    try {
      const order = await pollCommercialOrder(orderId, { signal });
      setPaymentOrder(order);
      if (order.status === 'paid') {
        trackPaidOrder(order);
        setPaymentState('success');
        window.sessionStorage.removeItem(pendingOrderStorageKey);
        await Promise.all([refreshCommercialState(true), reloadPermissions({ force: true })]);
      } else if (order.status === 'refunded') {
        setPaymentState('refunded');
        window.sessionStorage.removeItem(pendingOrderStorageKey);
        await refreshCommercialState(true);
      } else if (order.status === 'failed') {
        setPaymentState('failed');
        window.sessionStorage.removeItem(pendingOrderStorageKey);
        await refreshCommercialState(true);
      } else if (order.status === 'canceled') {
        setPaymentState('canceled');
        window.sessionStorage.removeItem(pendingOrderStorageKey);
        await refreshCommercialState(true);
      }
    } catch (requestError) {
      if (signal?.aborted) return;
      if (requestError instanceof CommercialPollingTimeoutError) {
        setPaymentOrder(requestError.latest);
        setPaymentState('timeout');
      } else {
        setPaymentState('error');
        setActionError(errorText(requestError));
      }
    }
  }, [refreshCommercialState, reloadPermissions]);

  useEffect(() => {
    const orderId = window.sessionStorage.getItem(pendingOrderStorageKey);
    if (!orderId) return;
    const controller = new AbortController();
    void verifyOrder(orderId, controller.signal);
    return () => controller.abort();
  }, [verifyOrder]);

  const togglePackage = (slug: string) => {
    if (isCorporate || renewSubscription) return;
    setFullSuite(false);
    setSelected((current) => {
      if (slug === 'working-entry' && current.includes(slug)) return [];
      if (current.includes(slug)) return current.filter((item) => item !== slug);
      return slug === 'working-entry' ? [...current, slug] : Array.from(new Set([...current, 'working-entry', slug]));
    });
    if (!renewal?.autoRenewEnabled || !renewal.savedMethodAvailable) setAutoRenewConsent(false);
    setActionError(null);
  };

  const selectFullSuite = () => {
    if (isCorporate || renewSubscription) return;
    setFullSuite(true);
    setSelected(packages.map((item) => item.slug));
    if (!renewal?.autoRenewEnabled || !renewal.savedMethodAvailable) setAutoRenewConsent(false);
  };

  useEffect(() => {
    preloadFunnelTracking();
  }, []);

  const refreshTrialAccess = async (packageItems?: CommercialPackage[]) => {
    const [catalog, access] = await Promise.allSettled([
      packageItems ?? commercialBillingService.getPackages(),
      reloadPermissions({ force: true }),
    ]);
    if (catalog.status === 'fulfilled') setPackages(catalog.value);
    setTrialRefreshFailed(catalog.status === 'rejected' || access.status === 'rejected' || !access.value);
  };

  const retryTrialAccess = async () => {
    setTrialBusy(true);
    try {
      await refreshTrialAccess();
    } finally {
      setTrialBusy(false);
    }
  };

  const startTrial = async (packageSlug: string) => {
    if (!canManage || isCorporate || trialBusy || trialRefreshFailed) return;
    setTrialBusy(true);
    setActionError(null);
    try {
      await commercialBillingService.startTrial(packageSlug);
      trackFunnelEvent('trial_started', { package: packageSlug });
      await refreshTrialAccess();
    } catch (requestError) {
      if (requestError instanceof CommercialApiError && requestError.status === 409) {
        const updated = await commercialBillingService.getPackages().catch(() => null);
        if (updated?.some((item) => item.slug === packageSlug && item.isActive && item.accessSource === 'trial')) {
          await refreshTrialAccess(updated);
          return;
        }
        if (updated) setPackages(updated);
      }
      setActionError(requestError instanceof CommercialApiError && requestError.status === 403
        ? 'У вас нет права подключать пробный доступ для этой организации.'
        : errorText(requestError));
    } finally {
      setTrialBusy(false);
    }
  };

  const refreshCreatedBankCheckout = async (fingerprint: string) => {
    setActionBusy('bank-refresh');
    setActionError(null);
    try {
      await refreshCommercialState(true);
      forgetCheckoutIntentKey(fingerprint);
      setBankCheckoutRefresh(null);
    } catch {
      setActionError('Не удалось обновить данные тарифов. Счёт уже создан. Повторите обновление данных.');
    } finally {
      setActionBusy(null);
    }
  };

  const submitContour = async () => {
    if (!quote || quoteLoading || bankCheckoutRefresh !== null || !canManage || isCorporate || quote.billingPeriod !== billingPeriod || Boolean(quote.renewSubscription) !== renewSubscription) return;
    if (!useBalanceForCheckout && quote.amountDueNowMinor > 0 && !externalPaymentReady) return;
    setActionBusy('checkout');
    setActionError(null);
    setBankCheckoutNotice(null);
    const effectiveAutoRenewConsent = bankPayment ? false : useBalanceForCheckout
      ? Boolean(renewal?.autoRenewEnabled && renewal.savedMethodAvailable && billingPeriod === (renewal.billingPeriod ?? '30_days'))
      : autoRenewConsent;
    const fingerprint = JSON.stringify({ target: quote.targetPackageSlugs, current: quote.currentPackageSlugs, fullSuite, resources: selectedResourceAddons, quoteVersion: quote.quoteVersion, billingPeriod: quote.billingPeriod, renewSubscription: quote.renewSubscription, resourceQuoteVersion: quote.resourceQuoteVersion, autoRenewConsent: effectiveAutoRenewConsent, payFromBalance: useBalanceForCheckout });
    const key = createCheckoutIntentKey(fingerprint);
    try {
      if (quote.amountDueNowMinor === 0 && quote.removedPackageSlugs.length > 0) {
        await commercialBillingService.scheduleContour({ targetPackageSlugs: quote.targetPackageSlugs, quoteVersion: quote.quoteVersion, clientIdempotencyKey: key });
        forgetCheckoutIntentKey(fingerprint);
        await refreshCommercialState();
        setActionError('Сокращение состава запланировано на конец уже оплаченного периода.');
        return;
      }
      if (!bankPayment && !useBalanceForCheckout && (!renewal?.autoRenewEnabled || !renewal.savedMethodAvailable || billingPeriod !== (renewal?.billingPeriod ?? '30_days')) && !autoRenewConsent) {
        setActionError('Подтвердите условия автопродления перед оплатой.');
        return;
      }
      const checkout = await commercialBillingService.checkout({
        targetPackageSlugs: quote.targetPackageSlugs,
        currentPackageSlugs: quote.currentPackageSlugs,
        fullSuite,
        quoteVersion: quote.quoteVersion,
        billingPeriod: quote.billingPeriod,
        renewSubscription: quote.renewSubscription,
        resourceQuoteVersion: quote.resourceQuoteVersion,
        clientIdempotencyKey: key,
        autoRenewConsent: effectiveAutoRenewConsent,
        useBalance: useBalanceForCheckout,
        resources: selectedResourceAddons,
      });
      if (checkout.status === 'paid' && checkout.paymentSource === 'balance') {
        trackPaidOrder(checkout);
        forgetCheckoutIntentKey(fingerprint);
        setPayFromBalance(false);
        setPaymentOrder(null);
        setPaymentState('success');
        await Promise.all([refreshCommercialState(true), refreshBalance(), reloadPermissions({ force: true })]);
        return;
      }
      if (checkout.paymentSource === 'tochka' && checkout.bankInvoice) {
        trackFunnelEvent('invoice_created', { kind: 'checkout', billing_period: quote.billingPeriod });
        quoteSequence.current += 1;
        setQuote(null);
        setQuoteLoading(false);
        setBankCheckoutRefresh(fingerprint);
        setBankCheckoutNotice('Счёт создан. Его можно скачать в разделе «Счета и документы».');
        setInvoiceRevision((value) => value + 1);
        await refreshCreatedBankCheckout(fingerprint);
        document.getElementById('bank-invoices')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (!checkout.confirmationUrl || bankCapabilities?.card_payments_enabled !== true) throw new Error('Платёжная ссылка ещё не готова. Повторите действие.');
      window.sessionStorage.setItem(pendingOrderStorageKey, checkout.orderId);
      await trackFunnelEventBeforeLeave('payment_started', { kind: 'checkout', billing_period: quote.billingPeriod });
      window.location.assign(checkout.confirmationUrl);
    } catch (requestError) {
      if (requestError instanceof CommercialApiError && requestError.status === 409) {
        setQuote(null);
        setQuoteRevision((revision) => revision + 1);
        setActionError('Не удалось оформить заказ. Проверьте новый расчёт и статус предыдущих счетов перед повторной оплатой.');
      } else {
        setActionError(errorText(requestError));
      }
    } finally {
      setActionBusy(null);
    }
  };

  const payGrace = async () => {
    if (!canManage || !renewal || (!bankPayment && renewal.status !== 'grace') || isCorporate) return;
    if (!externalPaymentReady) return;
    setActionBusy('manual-payment');
    setActionError(null);
    const fingerprint = `manual:${renewal.graceStartedAt ?? ''}:${renewal.graceEndsAt ?? ''}`;
    const key = createCheckoutIntentKey(fingerprint);
    try {
      const payment = await commercialBillingService.createManualPayment(key);
      if (payment.bankInvoice) { trackFunnelEvent('invoice_created', { kind: 'renewal' }); forgetCheckoutIntentKey(fingerprint); setInvoiceRevision((value) => value + 1); return; }
      if (!payment.confirmationUrl || bankCapabilities?.card_payments_enabled !== true) throw new Error('Платёжная ссылка ещё не готова. Повторите действие.');
      window.sessionStorage.setItem(pendingOrderStorageKey, payment.orderId);
      await trackFunnelEventBeforeLeave('payment_started', { kind: 'renewal' });
      window.location.assign(payment.confirmationUrl);
    } catch (requestError) {
      setActionError(errorText(requestError));
    } finally {
      setActionBusy(null);
    }
  };

  const disableRenewal = async () => {
    if (isCorporate) return;
    setActionBusy('renewal');
    setActionError(null);
    try {
      setRenewal(await commercialBillingService.disableRenewal());
    } catch (requestError) {
      setActionError(errorText(requestError));
    } finally {
      setActionBusy(null);
    }
  };

  const setResourceQuantity = (slug: string, value: number, min: number) => {
    setResourceQuantities((current) => ({ ...current, [slug]: Math.max(min, Number.isFinite(value) ? value : min) }));
    setQuoteError(null);
  };

  const loadHistoryPage = async (page: number) => {
    setActionBusy('history');
    try {
      setHistory(await commercialBillingService.getHistory(page));
      setHistoryPage(page);
    } catch (requestError) {
      setActionError(errorText(requestError));
    } finally {
      setActionBusy(null);
    }
  };

  if (loading) return <div className="flex min-h-[420px] items-center justify-center" role="status"><Loader2 className="h-8 w-8 animate-spin text-primary" /><span className="sr-only">Загрузка пакетов и оплаты</span></div>;
  if (error) return <Card className="border-red-200 bg-red-50"><CardContent className="flex flex-col items-start gap-4 p-6"><AlertCircle className="h-7 w-7 text-red-600" /><p className="font-medium text-red-900">{error}</p><Button variant="outline" onClick={() => void loadOverview()}><RefreshCw className="mr-2 h-4 w-4" />Повторить</Button></CardContent></Card>;

  const isGrace = renewal?.status === 'grace';
  const currentPeriodStart = packages.find((item) => item.currentPeriodStartAt)?.currentPeriodStartAt ?? null;
  const currentPeriodEnd = packages.find((item) => item.currentPeriodEndAt)?.currentPeriodEndAt ?? renewal?.nextBillingAt ?? null;
  const resourceQuote = quote?.resourceAddonQuote ?? null;
  const hasResourceChanges = selectedResourceAddons.length > 0;
  const hasChanges = Boolean(quote && (quote.addedPackageSlugs.length > 0 || quote.removedPackageSlugs.length > 0 || hasResourceChanges || renewSubscription));
  const hasReduction = Boolean(quote && quote.amountDueNowMinor === 0 && quote.removedPackageSlugs.length > 0 && quote.addedPackageSlugs.length === 0);
  const requiresAutoRenewConsent = !bankPayment && (!renewal?.autoRenewEnabled || !renewal.savedMethodAvailable || billingPeriod !== (renewal?.billingPeriod ?? '30_days'));
  const changedResourceCount = limitsSummary?.resourceAddons.filter((resource) => (
    resourceAvailableForCheckout(resource)
    && (resourceQuantities[resource.slug] ?? resource.currentQuantity) !== resource.currentQuantity
  )).length ?? 0;

  return (
    <div className="min-w-0 space-y-6 pb-8">
      <header className="border-b border-border pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            
            <h1 className="text-3xl font-bold tracking-tight text-slate-950">Пакеты для вашей команды</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Подключайте только нужные возможности. МОСТ без оплаты остаётся доступен всегда, а стоимость и дата следующей оплаты обновляются автоматически.</p>
          </div>
          <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div className="rounded border border-border bg-card px-4 py-3"><span className="block text-xs text-slate-500">Состояние</span><strong className="mt-1 block text-slate-950">{isCorporate ? 'Корпоративный уровень' : isGrace ? 'Льготный период' : currentPaidSlugs.length ? 'Оплачено' : 'МОСТ без оплаты'}</strong></div>
            <div className="rounded border border-border bg-card px-4 py-3"><span className="block text-xs text-slate-500">Следующая дата</span><strong className="mt-1 block text-slate-950">{formatDateTime(renewal?.nextBillingAt ?? null)}</strong></div>
          </div>
        </div>
      </header>
      <aside className="rounded-lg border border-border p-4 text-sm leading-6" aria-label="Поставщик доступа к МОСТ">
        <p>Поставщик и получатель платежей — {legalProvider.short_name}, ИНН {legalProvider.inn}, ОГРНИП {legalProvider.registration_number}. При предоставлении доступа НДС не предъявляется в связи с применением АУСН.</p>
        <p className="mt-2 flex flex-wrap gap-4"><a href="https://1мост.рф/contact#requisites" target="_blank" rel="noreferrer" className="underline">Реквизиты</a><a href="https://1мост.рф/offer" target="_blank" rel="noreferrer" className="underline">Лицензионный договор</a><a href="https://1мост.рф/auto-renewal" target="_blank" rel="noreferrer" className="underline">Условия автопродления</a></p>
      </aside>

      {bankPayment && !bankInvoiceReady ? <div role="status" className="rounded border border-amber-200 bg-amber-50 p-4 text-sm"><p>{!bankCapabilities ? 'Статус банковской оплаты временно недоступен. Уже подключённые пакеты, история и баланс доступны.' : !bankCapabilities.ready ? 'Приём оплаты по счёту пока настраивается. Обратитесь в поддержку МОСТ.' : 'Для выставления счёта заполните юридическое наименование, ИНН, ОГРН или ОГРНИП и адрес в настройках организации.'}</p><Button className="mt-3" variant="outline" disabled={bankCapabilitiesLoading} onClick={() => setBankCapabilitiesRevision((value) => value + 1)}>{bankCapabilitiesLoading ? 'Проверяем…' : 'Повторить проверку'}</Button></div> : null}
      {!bankPayment && !externalPaymentReady ? <p role="status" className="rounded border border-amber-200 bg-amber-50 p-4 text-sm">Оплата через ЮKassa отключена. Обратитесь в поддержку МОСТ.</p> : null}
      <BankInvoicesPanel canManage={canManage} sbpEnabled={bankCapabilities?.sbp_b2b_enabled === true} revision={invoiceRevision} onPaid={async () => {
        try {
          await refreshCommercialState(true);
          if (!await reloadPermissions({ force: true })) throw new Error('permissions_refresh_failed');
        } catch { throw new Error('Не удалось обновить данные доступа. Нажмите «Проверить оплату» ещё раз.'); }
      }} />
      {bankPayment && !isCorporate && ['active', 'grace', 'suspended'].includes(renewal?.status ?? '') ? <section className="flex flex-wrap items-center gap-3 rounded border p-4 text-sm"><p>Автоматическое выставление следующего счёта: {renewal?.bankAutoInvoice ? 'включено' : 'отключено'}. Деньги автоматически не списываются.</p>{canManage && <><Button variant="outline" disabled={actionBusy !== null || !bankCapabilities?.ready || !bankCapabilities.buyer_ready} onClick={() => void payGrace()}>Получить счёт на продление</Button>{renewal?.bankAutoInvoice && <Button variant="outline" disabled={actionBusy !== null} onClick={() => void disableRenewal()}>Отключить выставление счетов</Button>}</>}</section> : null}

      {isGrace ? <section className="rounded-[24px] border-2 border-orange-300 bg-orange-50 p-6" aria-labelledby="grace-title">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="max-w-3xl"><Badge className="mb-3 bg-orange-600">Требуется действие</Badge><h2 id="grace-title" className="text-2xl font-semibold text-orange-950">Льготный период</h2><p className="mt-2 text-orange-900">{bankPayment ? 'Поступление оплаты пока не подтверждено.' : 'Автоматическая оплата не прошла.'} Доступ сохранён до <strong>{formatDateTime(renewal?.graceEndsAt ?? null)}</strong> — осталось {remaining(renewal?.graceEndsAt ?? null, now)}. Изменение состава временно заблокировано.</p><p className="mt-3 text-sm leading-6 text-orange-800">Расчётная дата не переносится: поздняя оплата закрывает пропущенный период подписки ({billingPeriodLabels[renewal?.billingPeriod ?? '30_days']}). Срок следующего периода указан в счёте; льготные дни входят в этот период.</p></div>
          {canManage ? <Button size="lg" disabled={actionBusy === 'manual-payment' || !externalPaymentReady} onClick={() => void payGrace()}>Оплатить сейчас<ArrowRight className="ml-2 h-4 w-4" /></Button> : null}
        </div>
      </section> : null}

      {isCorporate ? <section className="rounded border border-border bg-secondary/50 p-6" aria-labelledby="corporate-title">
        <Badge className="mb-3 rounded bg-foreground text-background">Корпоративный уровень</Badge>
        <h2 id="corporate-title" className="text-2xl font-semibold text-foreground">Персональное сопровождение</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-foreground">Состав, условия оплаты и изменения корпоративного контура согласуются с персональным менеджером МОСТ. Самостоятельное подключение, пробный доступ и изменение пакетов для этой организации недоступны.</p>
      </section> : null}

      {renewal?.scheduledChange ? <section className="rounded border border-border border-l-2 border-l-foreground/60 bg-secondary/50 p-5 text-sm text-foreground">
        <strong>Запланировано сокращение состава</strong>
        <p className="mt-2">После {formatDateTime(renewal.scheduledChange.applyAt)} останется {namesFor(renewal.scheduledChange.targetPackageSlugs) || 'МОСТ без оплаты'}; будет отключён {namesFor(scheduledRemoved)}. До этой даты текущий доступ сохраняется.</p>
      </section> : null}

      {paymentState !== 'idle' ? <section className="rounded-lg border bg-white p-5" role="status">
        <div className="flex items-center gap-3">{paymentState === 'waiting' ? <Loader2 className="h-5 w-5 animate-spin" /> : paymentState === 'success' ? <Check className="h-5 w-5 text-emerald-600" /> : <AlertCircle className="h-5 w-5 text-orange-600" />}<strong>{paymentState === 'waiting' ? 'Проверяем оплату' : paymentState === 'success' ? 'Оплата подтверждена' : paymentState === 'failed' ? 'Оплата не прошла' : paymentState === 'canceled' ? 'Оплата отменена' : paymentState === 'refunded' ? 'Оплата возвращена' : paymentState === 'timeout' ? 'Подтверждение ещё не получено' : 'Не удалось проверить оплату'}</strong></div>
        {paymentState === 'success' && paymentOrder ? <p className="mt-2 text-sm text-muted-foreground">Оплачено {formatMoney(paymentOrder.amountMinor, paymentOrder.currency)}. Состав: {orderComposition(paymentOrder)}. Следующая дата оплаты: {formatDateTime(paymentOrder.periodEndAt)}. Доступ обновлён.</p> : paymentState === 'success' ? <p className="mt-2 text-sm text-muted-foreground">Средства списаны с баланса организации. Пакеты уже доступны команде.</p> : null}
        {paymentState === 'refunded' ? <p className="mt-2 text-sm text-muted-foreground">Возврат подтверждён. Оплата не считается успешной.</p> : null}
        {paymentState === 'timeout' && paymentOrder ? <Button className="mt-3" variant="outline" onClick={() => void verifyOrder(paymentOrder.orderId)}>Проверить ещё раз</Button> : null}
      </section> : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-1"><CardContent className="p-6"><ShieldCheck className="h-7 w-7 text-emerald-600" /><h2 className="mt-4 text-xl font-semibold">МОСТ без оплаты</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Организация, сотрудники, проекты и основные рабочие данные доступны без оплаты.</p><Badge variant="secondary" className="mt-4">Доступен всегда</Badge></CardContent></Card>
        <Card className="md:col-span-2"><CardContent className="grid gap-5 p-6 sm:grid-cols-3"><div><span className="text-sm text-muted-foreground">Ваш доступ</span><p className="mt-2 font-semibold">{accessSourceLabel}</p></div><div><span className="text-sm text-muted-foreground">Оплачено до</span><p className="mt-2 font-semibold">{formatDateTime(currentPeriodStart)} — {formatDateTime(currentPeriodEnd)}</p></div><div><span className="text-sm text-muted-foreground">Автоплатёж</span><p className="mt-2 font-semibold">{renewal?.savedMethodAvailable ? 'Настроен' : 'Не настроен'}</p></div><div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><p className="text-sm text-muted-foreground">Баланс организации можно использовать, когда на нём достаточно средств для полной оплаты.</p>{!isCorporate && renewal?.autoRenewEnabled && canManage ? <Button variant="outline" onClick={() => void disableRenewal()} disabled={actionBusy === 'renewal'}>Отключить автопродление</Button> : !isCorporate ? <Badge variant="outline">Автопродление отключено</Badge> : null}</div></CardContent></Card>
      </section>

      <section className="rounded-lg border border-orange-200 bg-white p-6 shadow-none" aria-labelledby="full-suite-title">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-orange-600"><Sparkles className="h-4 w-4" />Все возможности МОСТ</div>
            <h2 id="full-suite-title" className="text-2xl font-semibold text-slate-950">Полный комплект</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Рабочий вход и шесть контуров в одном составе. Подходит командам, которым нужен единый рабочий контур без выбора отдельных направлений.</p>
          </div>
          {!isCorporate && canManage ? <Button
            size="lg"
            variant={fullSuite ? 'outline' : 'default'}
            className={fullSuite ? 'border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100 hover:text-orange-900' : 'bg-primary text-primary-foreground hover:bg-primary/90'}
            disabled={isGrace || renewSubscription}
            onClick={() => {
              if (fullSuite) {
                setFullSuite(false);
                setSelected(currentPaidSlugs);
              } else {
                selectFullSuite();
              }
            }}
          >{fullSuite ? 'Оставить текущий состав' : 'Выбрать полный комплект'}</Button> : null}
        </div>
      </section>

      <section className="overflow-hidden rounded border border-border border-l-[3px] border-l-foreground/60 bg-card p-6 text-foreground shadow-none" aria-labelledby="enterprise-offer-title">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground"><Building2 aria-hidden="true" className="h-5 w-5 shrink-0" />Для крупных компаний</div>
            <h2 id="enterprise-offer-title" className="text-2xl font-semibold text-foreground">Корпоративный уровень</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Настроим МОСТ под структуру компании, подключим нужные интеграции и поможем командам перейти на единую систему работы.</p>
            <ul className="mt-4 grid gap-x-8 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground sm:grid-cols-2">
              {['Персональная настройка', 'Приоритетная поддержка', 'Обучение и запуск', 'Особые условия оплаты'].map((benefit) => (
                <li key={benefit} className="flex items-start gap-2">
                  <Check aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
          <Button type="button" variant="outline" size="lg" className="w-full lg:w-auto" onClick={() => setEnterpriseInquiryOpen(true)}>
            <Headphones aria-hidden="true" className="mr-2 h-5 w-5 shrink-0" />Обсудить подключение
          </Button>
        </div>
      </section>

      <EnterpriseInquiryDialog open={enterpriseInquiryOpen} onOpenChange={setEnterpriseInquiryOpen} />

      <section className="grid min-w-0 grid-cols-1 items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-10">
          <section className="space-y-4" aria-labelledby="connected-packages-title">
            <div>
              
              <h2 id="connected-packages-title" className="mt-2 text-2xl font-semibold">Подключённые пакеты</h2>
              <p className="mt-1 text-sm text-muted-foreground">Эти возможности уже доступны вашей команде.</p>
            </div>
            {trialRefreshFailed ? (
              <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
                <p role="alert">Пробный доступ подключён. Не удалось обновить данные о пакетах или правах доступа.</p>
                <Button variant="outline" disabled={trialBusy} onClick={() => void retryTrialAccess()}>
                  {trialBusy ? 'Обновляем…' : 'Обновить данные доступа'}
                </Button>
              </div>
            ) : null}
            {connectedPackages.length > 0 ? <div className="grid gap-4 md:grid-cols-2">
              {connectedPackages.map((item) => {
                const manualGrant = item.accessSource === 'manual_grant';
                const scheduledForRemoval = scheduledRemoved.includes(item.slug);
                const pendingRemoval = !manualGrant && item.accessSource !== 'trial' && (scheduledForRemoval || (!fullSuite && !selected.includes(item.slug)));
                const canDisconnect = !isCorporate && item.accessSource === 'paid_package' && !scheduledForRemoval;
                const grantPurchaseLabel = selected.includes(item.slug) ? 'Убрать из заказа' : 'Добавить в заказ';
                const effectiveDateLabel = manualGrant
                  ? `Доступ до ${formatDateTime(item.currentPeriodEndAt)}`
                  : pendingRemoval
                    ? `Доступ сохранится до ${formatDateTime(scheduledForRemoval ? renewal?.scheduledChange?.applyAt ?? null : item.currentPeriodEndAt)}`
                    : item.status === 'trialing' ? `Пробный доступ: ${remaining(item.trialEndsAt, now) ?? 'завершён'}` : null;
                return <CommercialPackageCard
                  key={item.slug}
                  packageItem={item}
                  featured={item.slug === 'working-entry'}
                  variant="connected"
                  pendingAction={pendingRemoval ? 'remove' : null}
                  primaryActionLabel={manualGrant && !isCorporate && !fullSuite
                    ? grantPurchaseLabel
                    : canDisconnect ? (pendingRemoval ? 'Оставить подключённым' : 'Отключить со следующего периода') : null}
                  effectiveDateLabel={effectiveDateLabel}
                  disabled={!canManage || isGrace || isCorporate || renewSubscription}
                  onPrimaryAction={() => togglePackage(item.slug)}
                  onDetails={() => setDetailsPackage(item)}
                />;
              })}
            </div> : <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">Платные пакеты пока не подключены. Все основные возможности МОСТ остаются доступны без оплаты.</div>}
          </section>

          {availablePackages.length > 0 || !limitsSummary ? <section className="space-y-4" aria-labelledby="available-packages-title">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                
                <h2 id="available-packages-title" className="mt-2 text-2xl font-semibold">Добавить возможности</h2>
                <p className="mt-1 text-sm text-muted-foreground">Выберите направления, которые нужны команде сейчас.</p>
              </div>
              {!canManage ? <Badge variant="outline">Доступен просмотр без изменения состава</Badge> : null}
            </div>
            {availablePackages.length > 0 ? <div className="grid gap-4 md:grid-cols-2">
              {availablePackages.map((item) => {
                const pendingAdd = fullSuite || selected.includes(item.slug);
                return <CommercialPackageCard
                  key={item.slug}
                  packageItem={item}
                  featured={item.slug === 'working-entry'}
                  variant="available"
                  pendingAction={pendingAdd ? 'add' : null}
                  primaryActionLabel={isCorporate ? null : pendingAdd ? 'Убрать из изменений' : 'Добавить'}
                  secondaryActionLabel={isCorporate ? null : item.trialUsed ? 'Пробный доступ уже использован' : item.slug === 'working-entry' || item.trialAvailable ? 'Попробовать 3 дня' : 'После оплаты рабочего входа'}
                  secondaryActionDisabled={!item.trialAvailable || item.trialUsed || trialBusy || trialRefreshFailed}
                  disabled={!canManage || isGrace || isCorporate || renewSubscription}
                  onPrimaryAction={() => togglePackage(item.slug)}
                  onSecondaryAction={() => void startTrial(item.slug)}
                  onDetails={() => setDetailsPackage(item)}
                />;
              })}
            </div> : <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">Все пакеты уже подключены.</div>}
          </section> : null}
        </div>

        {!isCorporate ? <aside id="order-summary" className="space-y-4 min-w-0 xl:sticky xl:top-24">
          <Card className="overflow-hidden border-slate-200 shadow-none"><div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-950">Ваши изменения</div><CardContent className="space-y-5 p-5">
            {currentPaidSlugs.length > 0 && !isGrace ? <div className="flex flex-wrap gap-2" aria-label="Действие с подпиской">
              {[false, true].map((renew) => <button key={String(renew)} type="button" aria-pressed={renewSubscription === renew} disabled={!canManage || Boolean(actionBusy)} className={'rounded-lg border px-3 py-2 text-sm ' + (renewSubscription === renew ? 'border-orange-500 bg-orange-50 text-orange-950' : 'border-slate-200')} onClick={() => {
                setRenewSubscription(renew);
                setSelected(currentPaidSlugs);
                setFullSuite(renewal?.offerType === 'full_suite');
                setBillingPeriod(renewal?.billingPeriod ?? '30_days');
                setAutoRenewConsent(Boolean(renewal?.autoRenewEnabled && renewal.savedMethodAvailable));
                setQuote(null);
                setActionError(null);
              }}>{renew ? 'Продлить подписку' : 'Изменить пакеты'}</button>)}
            </div> : null}
            <div className="space-y-2">
              <label htmlFor="billing-period" className="block text-sm font-semibold text-slate-950">Период оплаты</label>
              <select id="billing-period" value={billingPeriod} disabled={!canManage || isGrace || Boolean(actionBusy) || (currentPaidSlugs.length > 0 && !renewSubscription)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" onChange={(event) => {
                const nextPeriod = event.target.value as CommercialBillingPeriod;
                setBillingPeriod(nextPeriod);
                setAutoRenewConsent(Boolean(renewal?.autoRenewEnabled && renewal.savedMethodAvailable && nextPeriod === (renewal.billingPeriod ?? '30_days')));
                setQuote(null);
                setActionError(null);
              }}>
                <option value="30_days">30 дней</option>
                <option value="6_months">6 месяцев</option>
                <option value="12_months">12 месяцев</option>
              </select>
              <p className="text-xs leading-5 text-slate-500">{renewSubscription ? 'Оплаченный остаток сохранится. Новый срок добавится к дате окончания подписки. Продлеваются текущие пакеты. Дополнительные ресурсы оплачиваются отдельно.' : currentPaidSlugs.length > 0 ? 'Новые пакеты подключаются до конца оплаченного периода. Чтобы выбрать другой срок, нажмите «Продлить подписку».' : 'Оплата за весь срок сразу. Дополнительные ресурсы оплачиваются без скидки.'}</p>
            </div>
            {quote?.recommendation === 'full_suite' && !fullSuite ? <button type="button" onClick={selectFullSuite} disabled={!canManage || isGrace || renewSubscription} className="w-full rounded-lg border border-orange-300 bg-orange-50 p-4 text-left text-sm text-orange-950"><Sparkles className="mb-2 h-5 w-5 text-orange-600" /><strong>Полный комплект выгоднее</strong><span className="mt-1 block text-xs">Рекомендация не меняет выбор автоматически.</span></button> : null}
            {quoteLoading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Обновляем стоимость</div> : quoteError ? <p className="text-sm text-red-700">{quoteError}</p> : quote ? <>
              {!hasChanges ? <div className="rounded-lg bg-emerald-50 p-4"><strong className="text-emerald-900">Изменений нет</strong><p className="mt-1 text-xs leading-5 text-emerald-800">Текущий состав останется без изменений.</p></div> : null}
              <div className="space-y-3 border-y py-4">
                <div className="flex justify-between text-sm"><span>Сейчас подключено</span><strong>{formatMoney(currentMonthlyMinor, quote.currency)}</strong></div>
                {hasChanges ? <><div className="flex justify-between text-sm"><span>Следующий период · {billingPeriodLabels[quote.billingPeriod]}</span><strong data-testid="monthly-total">{formatMoney(quote.periodTotalMinor, quote.currency)}</strong></div><div className="flex justify-between text-sm"><span>К оплате сейчас</span><strong className="text-lg">{formatMoney(quote.amountDueNowMinor, quote.currency)}</strong></div></> : <div className="flex justify-between text-sm"><span>Следующий период · {billingPeriodLabels[quote.billingPeriod]}</span><strong data-testid="monthly-total">{formatMoney(quote.periodTotalMinor, quote.currency)}</strong></div>}
                {(quote.periodSavingsMinor ?? 0) > 0 ? <div className="flex justify-between text-sm text-emerald-700">
                  <span>{quote.discountedPackageSlug === 'working-entry' ? 'Скидка на «Рабочий вход»' : `Скидка за ${billingPeriodLabels[quote.billingPeriod]}`} · {quote.periodDiscountPercent}%</span>
                  <strong>{formatMoney(quote.periodSavingsMinor ?? 0, quote.currency)}</strong>
                </div> : null}
                {renewSubscription || currentPaidSlugs.length === 0 ? <p className="text-xs text-slate-600">Оплата за {billingPeriodLabels[billingPeriod]} сразу. Доступ до {formatDateTime(quote.periodEndAt)}. {renewSubscription ? 'Новый срок начнётся после окончания текущего оплаченного периода.' : 'Срок нового подключения отсчитывается после подтверждения оплаты.'}</p> : null}
                {quote.savingsAmountMinor > 0 ? <div className="flex justify-between text-sm text-emerald-700"><span>Экономия</span><strong>{formatMoney(quote.savingsAmountMinor, quote.currency)} · {quote.savingsPercent}%</strong></div> : null}
              </div>
              {limitsSummary ? <div className="space-y-3 border-b pb-4" aria-label="Лимиты организации">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-950">Лимиты</h3>
                  <span className="text-xs text-slate-500">сейчас</span>
                </div>
                <div className="space-y-3">
                  {limitsSummary.limits.map((limit) => <div key={limit.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-slate-700">{limit.name}</span>
                      <strong className={limit.status === 'exceeded' || limit.status === 'critical' ? 'text-red-600' : 'text-slate-950'}>{quotaValue(limit.used, limit.unit)} из {quotaValue(limit.limit, limit.unit)}</strong>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full ${limit.status === 'exceeded' || limit.status === 'critical' ? 'bg-red-500' : limit.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, limit.percent)}%` }} />
                    </div>
                    <p className="text-xs leading-5 text-slate-500">База: {quotaValue(limit.sources.freeBase, limit.unit)} · пакеты: {quotaValue(limit.sources.packages, limit.unit)} · сверх: {quotaValue(limit.sources.paidAddons, limit.unit)}</p>
                  </div>)}
                </div>
              </div> : null}
              {hasChanges ? <div className="space-y-2 text-xs text-muted-foreground"><p>Подключаем: {namesFor(quote.addedPackageSlugs) || 'нет'}</p><p>Отключаем со следующего периода: {namesFor(quote.removedPackageSlugs) || 'нет'}</p><p>Дата изменения: {formatDateTime(quote.periodEndAt)}</p></div> : null}
              {hasReduction ? <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-foreground">Уже оплаченный доступ сохранится до конца периода. Затем выбранные пакеты отключатся.</p> : null}
              {hasChanges && canManage && !isGrace && !hasReduction ? <label className={`flex items-start gap-3 rounded-xl border p-3 text-xs leading-5 ${canPayFromBalance ? 'cursor-pointer border-blue-200 bg-blue-50/60' : 'bg-slate-50 text-muted-foreground'}`}><input type="checkbox" className="mt-1 h-4 w-4" checked={payFromBalance} disabled={!canPayFromBalance || balanceLoading || Boolean(balanceError)} onChange={(event) => setPayFromBalance(event.target.checked)} aria-label="Оплатить с баланса" /><span><strong className="flex items-center gap-1 text-foreground"><WalletCards className="h-4 w-4" />Оплатить с баланса организации</strong><span className="mt-1 block">{balanceLoading ? 'Проверяем доступную сумму…' : balanceError ? 'Баланс временно недоступен.' : canPayFromBalance ? `Доступно ${formatMoney(balanceMinor, quote.currency)}. После оплаты останется ${formatMoney(balanceMinor - quote.amountDueNowMinor, quote.currency)}.` : `Доступно ${formatMoney(balanceMinor, quote.currency)}. Для полной оплаты не хватает ${formatMoney(Math.max(0, quote.amountDueNowMinor - balanceMinor), quote.currency)}.`}</span></span></label> : null}
              {hasChanges && canManage && !isGrace && !hasReduction && requiresAutoRenewConsent && !useBalanceForCheckout ? <label className="flex items-start gap-3 rounded-xl border p-3 text-xs leading-5"><input type="checkbox" className="mt-1 h-4 w-4" checked={autoRenewConsent} onChange={(event) => setAutoRenewConsent(event.target.checked)} aria-label="Согласен на автоматическое списание" /><span>Согласен на автоматическое списание <strong>{formatMoney(quote.periodTotalMinor, quote.currency)}</strong> за каждый период ({billingPeriodLabels[quote.billingPeriod]}). Отключить можно здесь же.</span></label> : null}
              {hasChanges && canManage ? <Button className="w-full" size="lg" onClick={() => void submitContour()} disabled={isGrace || bankCheckoutRefresh !== null || quoteLoading || (!hasReduction && !useBalanceForCheckout && !externalPaymentReady) || actionBusy === 'checkout' || (!hasReduction && !useBalanceForCheckout && requiresAutoRenewConsent && !autoRenewConsent)}>{isGrace ? <><LockKeyhole className="mr-2 h-4 w-4" />Изменение заблокировано</> : hasReduction ? 'Запланировать сокращение' : useBalanceForCheckout ? <><WalletCards className="mr-2 h-4 w-4" />Оплатить с баланса</> : <><CreditCard className="mr-2 h-4 w-4" />{bankPayment ? 'Получить счёт' : 'Перейти к оплате'}</>}</Button> : null}
            </> : <p className="text-sm text-muted-foreground">Выберите пакет, чтобы увидеть итог.</p>}
            {bankCheckoutNotice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{bankCheckoutNotice}</p>}
            {bankCheckoutRefresh !== null && <Button variant="outline" disabled={actionBusy !== null} onClick={() => void refreshCreatedBankCheckout(bankCheckoutRefresh)}>Обновить данные после создания счёта</Button>}
            {actionError ? <p className={`rounded-xl p-3 text-sm ${actionError.startsWith('Сокращение') ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{actionError}</p> : null}
          </CardContent></Card>
        </aside> : null}
      </section>

      <CommercialPackageDetailsSheet
        packageItem={detailsPackage}
        open={detailsPackage !== null}
        onOpenChange={(open) => { if (!open) setDetailsPackage(null); }}
      />

      {limitsSummary && !renewSubscription ? <section className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-none" aria-labelledby="resource-purchase-title">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><SlidersHorizontal className="h-4 w-4" />{availablePackages.length === 0 ? 'Каталог · дополнительные ресурсы' : 'Дополнительные ресурсы'}</div>
            <h2 id="resource-purchase-title" className="text-2xl font-semibold text-slate-950">Купить дополнительный объём</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Выберите только тот объём, который нужен сверх подключённых пакетов. Стоимость обновляется автоматически.</p>
          </div>
          <div className="rounded border border-border bg-card px-4 py-3 text-sm">
            <span className="block text-xs text-slate-500">Сейчас оплачено сверх пакетов</span>
            <strong className="mt-1 block text-slate-950">{formatMoney(limitsSummary.monthlyResourceAmountMinor, limitsSummary.currency)}</strong>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="divide-y overflow-hidden rounded-xl border border-slate-200">
            {limitsSummary.resourceAddons.map((resource) => {
              const quantity = resourceQuantities[resource.slug] ?? resource.currentQuantity;
              const quoteItem = resourceQuote?.items.find((item) => item.slug === resource.slug);
              const needsManager = quantity > resource.maxSelfService || quoteItem?.status === 'requires_manager';
              const availableForCheckout = resourceAvailableForCheckout(resource);
              const unlockedBySelection = !resource.available && availableForCheckout;
              const changed = availableForCheckout && quantity !== resource.currentQuantity;

              return <article key={resource.slug} role="group" aria-label={resource.name} className={`grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center ${availableForCheckout ? 'bg-white' : 'bg-slate-50'}`}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-950">{resource.name}</h3>
                    {!availableForCheckout ? <Badge variant="outline">Нужен пакет</Badge> : unlockedBySelection ? <Badge variant="secondary">Будет доступен</Badge> : changed ? <Badge variant="secondary">Изменено</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Сейчас дополнительно: +{quotaValue(resource.currentQuantity, resource.unit)} · {compactMoney(resource.pricing.priceMinor, resource.pricing.currency)} за единицу</p>
                  {resource.requiresPackage && !availableForCheckout ? <p className="mt-2 text-xs leading-5 text-slate-600">Нужен пакет: {packageNames.get(resource.requiresPackage) ?? resource.requiresPackage}</p> : null}
                  {needsManager ? <p className="mt-3 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-foreground">Для такого объёма менеджер подготовит индивидуальные условия.</p> : null}
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="icon" disabled={!availableForCheckout || quantity <= resource.min} aria-label={`Уменьшить ${resource.name}`} onClick={() => setResourceQuantity(resource.slug, quantity - resource.step, resource.min)}><Minus className="h-4 w-4" /></Button>
                  <input
                    aria-label={`Количество ${resource.name}`}
                    className="h-11 w-24 rounded-md border border-slate-200 px-3 text-center text-base font-semibold"
                    type="number"
                    min={resource.min}
                    step={resource.step}
                    value={quantity}
                    disabled={!availableForCheckout}
                    onChange={(event) => setResourceQuantity(resource.slug, Number(event.target.value), resource.min)}
                  />
                  <Button type="button" variant="outline" size="icon" disabled={!availableForCheckout} aria-label={`Увеличить ${resource.name}`} onClick={() => setResourceQuantity(resource.slug, quantity + resource.step, resource.min)}><Plus className="h-4 w-4" /></Button>
                </div>
              </article>;
            })}
          </div>

          <aside className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="font-semibold text-slate-950">Расчёт ресурсов</h3>
            <p className="mt-1 text-xs text-slate-500">Позиций изменено: {changedResourceCount}</p>
            {quoteLoading && hasResourceChanges ? <p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" />Обновляем стоимость</p> : quoteError && hasResourceChanges ? <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{quoteError}</p> : resourceQuote ? <>
              <p className="mt-4 text-3xl font-semibold text-slate-950">{compactMoney(resourceQuote.amountMinor, resourceQuote.currency)}</p>
              {resourceQuote.requiresManager ? <p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm leading-5 text-foreground">Для такого объёма менеджер подготовит индивидуальные условия.</p> : <p className="mt-3 text-sm leading-6 text-slate-600">Стоимость рассчитана по выбранному дополнительному объёму.</p>}
              <Button className="mt-4 w-full" onClick={() => void submitContour()} disabled={!canManage || isGrace || bankCheckoutRefresh !== null || quoteLoading || (!useBalanceForCheckout && !externalPaymentReady) || actionBusy === 'checkout' || resourceQuote.requiresManager || (!useBalanceForCheckout && requiresAutoRenewConsent && !autoRenewConsent)}>{resourceQuote.requiresManager ? 'Обсудить условия' : useBalanceForCheckout ? <><WalletCards className="mr-2 h-4 w-4" />Оплатить с баланса</> : <><CreditCard className="mr-2 h-4 w-4" />{bankPayment ? 'Получить счёт' : 'Перейти к оплате'}</>}</Button>
            </> : <p className="mt-3 text-sm leading-6 text-slate-600">Измените дополнительный объём, чтобы увидеть стоимость за оплачиваемый срок.</p>}
          </aside>
        </div>
      </section> : null}

      <section className="space-y-4" aria-labelledby="history-title">
        <div className="flex items-center gap-3"><History className="h-6 w-6" /><div><h2 id="history-title" className="text-2xl font-semibold">История оплат</h2><p className="text-sm text-muted-foreground">Заказы, платежи и возвраты вашей организации.</p></div></div>
        {!history?.items.length ? <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground"><PackageCheck className="mx-auto mb-3 h-7 w-7" />Операций пока нет</div> : <div className="min-w-0 overflow-x-auto rounded-lg border"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-sm text-muted-foreground"><tr><th className="p-4">Дата</th><th className="p-4">Состав</th><th className="p-4">Сумма</th><th className="p-4">Состояние</th><th className="p-4">Возвраты</th></tr></thead><tbody>{history.items.map((order) => <tr key={order.orderId} className="border-t"><td className="p-4">{formatDateTime(order.createdAt)}</td><td className="p-4">{order.offerType === 'full_suite' ? 'Полный комплект' : order.paidCompositionItems.length || order.paidPackageSlugs.length || order.selectedResourceAddons.some((resource) => resource.quantity > 0) ? orderComposition(order) : 'Состав не указан'}</td><td className="p-4 font-medium">{formatMoney(order.amountMinor, order.currency)}</td><td className="p-4"><Badge variant="outline">{orderStatusLabel[order.status] ?? order.status}</Badge></td><td className="p-4">{order.refundsSummary.count ? formatMoney(order.refundsSummary.amountMinor, order.currency) : '—'}</td></tr>)}</tbody></table></div>}
        {history && history.meta.lastPage > 1 ? <div className="flex justify-end gap-2"><Button variant="outline" disabled={historyPage <= 1 || actionBusy === 'history'} onClick={() => void loadHistoryPage(historyPage - 1)}>Назад</Button><Button variant="outline" disabled={historyPage >= history.meta.lastPage || actionBusy === 'history'} onClick={() => void loadHistoryPage(historyPage + 1)}>Далее</Button></div> : null}
      </section>
    </div>
  );
};

export default BillingPage;
