
export type CommercialAccountStatus = 'free' | 'active' | 'grace' | 'suspended' | 'corporate';
export type CommercialOrderStatus = 'pending_payment' | 'paid' | 'canceled' | 'refunded' | 'failed';
export type CommercialBillingPeriod = '30_days' | '6_months' | '12_months';

export interface CommercialPackageModule {
  slug: string;
  name: string;
  description: string;
}

export interface CommercialPackage {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  price: string;
  priceMinor: number;
  currency: string;
  billingPeriodDays: number;
  modules: CommercialPackageModule[];
  highlights: string[];
  businessOutcomes: string[];
  isActive: boolean;
  status: string | null;
  accessSource: string | null;
  currentPeriodStartAt: string | null;
  currentPeriodEndAt: string | null;
  trialEndsAt: string | null;
  trialAvailable: boolean;
  trialUsed: boolean;
}

export interface CommercialQuote {
  billingPeriod: CommercialBillingPeriod;
  periodTotalMinor: number;
  renewSubscription: boolean;
  periodDiscountPercent?: number;
  discountedPackageSlug?: string | null;
  periodSavingsMinor?: number;
  quoteVersion: number;
  currency: string;
  billingPeriodDays: number;
  offerType: 'packages' | 'full_suite';
  targetPackageSlugs: string[];
  currentPackageSlugs: string[];
  addedPackageSlugs: string[];
  removedPackageSlugs: string[];
  monthlyTotal: string;
  monthlyTotalMinor: number;
  amountDueNow: string;
  amountDueNowMinor: number;
  savingsAmount: string;
  savingsAmountMinor: number;
  savingsPercent: number;
  recommendation: 'full_suite' | null;
  periodStartAt: string;
  periodEndAt: string;
  resourceQuoteVersion: number;
  resourceAddonQuote: CommercialResourceAddonQuote | null;
}

export interface CommercialRenewalState {
  billingPeriod: CommercialBillingPeriod;
  offerType?: 'packages' | 'full_suite' | 'corporate';
  status: CommercialAccountStatus;
  autoRenewEnabled: boolean;
  savedMethodAvailable: boolean;
  bankAutoInvoice?: boolean;
  nextBillingAt: string | null;
  graceStartedAt: string | null;
  graceEndsAt: string | null;
  retryStatus: string | null;
  attemptCount: number;
  nextAttemptAt: string | null;
  scheduledChange: {
    status: 'scheduled';
    offerType: 'packages' | 'full_suite';
    targetPackageSlugs: string[];
    currentPackageSlugs: string[];
    applyAt: string;
    billingAnchorAt: string | null;
  } | null;
}

export interface CommercialOrder {
  billingPeriod?: CommercialBillingPeriod;
  renewSubscription?: boolean;
  orderId: string;
  kind: string | null;
  status: CommercialOrderStatus;
  paymentStatus: string | null;
  paymentSource: 'yookassa' | 'balance' | 'tochka' | null;
  amount: string;
  amountMinor: number;
  currency: string;
  selectedPackageSlugs: string[];
  targetPackageSlugs: string[];
  currentPackageSlugs: string[];
  paidPackageSlugs: string[];
  selectedResourceAddons: Array<{
    slug: string;
    limitKey: string;
    quantity: number;
    amountMinor: number;
    amount: string;
    currency: string;
    status: string;
    requiresPackage: string | null;
    requiresModule: string | null;
  }>;
  paidCompositionItems: Array<{
    type: 'package' | 'resource';
    slug: string;
    label: string;
    quantity: number | null;
  }>;
  offerType: 'packages' | 'full_suite';
  periodStartAt: string | null;
  periodEndAt: string | null;
  autoRenewConsent: boolean;
  testMode: boolean;
  confirmationUrl: string | null;
  createdAt: string | null;
  paidAt: string | null;
  canceledAt: string | null;
  refundsSummary: { count: number; amount: string; amountMinor: number; currency: string; fullyRefunded: boolean };
  payments?: Array<Record<string, unknown>>;
  refunds?: Array<Record<string, unknown>>;
}

export interface CommercialHistory {
  items: CommercialOrder[];
  meta: { currentPage: number; perPage: number; lastPage: number; total: number };
}

export type CommercialQuotaStatus = 'ok' | 'warning' | 'critical' | 'exceeded';
export type CommercialQuotaEnforcement = 'hard' | 'soft';

export interface CommercialLimitItem {
  key: string;
  name: string;
  unit: string;
  used: number;
  limit: number | null;
  remaining: number | null;
  percent: number;
  status: CommercialQuotaStatus;
  enforcement: CommercialQuotaEnforcement;
  sources: {
    freeBase: number;
    packages: number;
    paidAddons: number;
    corporateOverride: number | null;
  };
}

export interface CommercialResourceAddon {
  slug: string;
  limitKey: string;
  name: string;
  unit: string;
  currentQuantity: number;
  step: number;
  min: number;
  maxSelfService: number;
  requiresPackage: string | null;
  requiresModule: string | null;
  available: boolean;
  pricing: {
    model: string;
    currency: string;
    priceMinor: number;
    amount: string;
  };
}

export interface CommercialLimitsSummary {
  accountStatus: CommercialAccountStatus;
  offerType: 'packages' | 'full_suite' | 'corporate';
  monthlyPackageAmountMinor: number;
  monthlyPackageAmount: string;
  monthlyResourceAmountMinor: number;
  monthlyResourceAmount: string;
  currency: string;
  period: { startAt: string | null; endAt: string | null };
  limits: CommercialLimitItem[];
  resourceAddons: CommercialResourceAddon[];
}

export interface CommercialResourceAddonQuote {
  amountMinor: number;
  amount: string;
  currency: string;
  requiresManager: boolean;
  quoteVersion: number;
  items: Array<{
    slug: string;
    limitKey: string;
    quantity: number;
    amountMinor: number;
    amount: string;
    currency: string;
    status: 'ok' | 'package_required' | 'module_required' | 'requires_manager';
    requiresPackage: string | null;
    requiresModule: string | null;
  }>;
}

export class CommercialApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly errors?: unknown) {
    super(message);
    this.name = 'CommercialApiError';
  }
}
