import { useEffect, useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  BookOpen,
  Bot,
  Building,
  Building2,
  HelpCircle,
  History,
  Handshake,
  LayoutDashboard,
  MailOpen,
  Puzzle,
  Users,
} from 'lucide-react';

import { useAuth } from '@hooks/useAuth';
import { useDashboardPageTitle } from '@/hooks/useDashboardPageTitle';
import { useBalance } from '@hooks/useBalance';
import { useActiveModules, useCanAccess } from '@/hooks/usePermissions';
import { useMostAssistantAccess } from '@/hooks/useMostAssistantAccess';
import { useContractorMarketplaceAccess } from '@/hooks/useContractorMarketplaceAccess';
import { useProfileOnboarding } from '@/hooks/useProfileOnboarding';
import { useOrganizationProfile } from '@/hooks/useOrganizationProfile';

import { Sidebar } from '@/components/dashboard-layout/sidebar';
import { Header } from '@/components/dashboard-layout/header';
import { PageWrapper } from '@/components/dashboard-layout/page-wrapper';
import { OrganizationProfileModal } from '@/components/dashboard/organization/OrganizationProfileModal';
import { EmailVerificationBanner } from '@/components/dashboard/EmailVerificationBanner';
import {
  buildWorkspaceSummary,
  getPreferredWorkspaceRoute,
  prioritizeWorkspaceNavigation,
} from '@/utils/workspaceOrchestration';

import '@/styles/workspace.css';

const DashboardLayout = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  useDashboardPageTitle(location.pathname);

  const { shouldShowOnboarding, hideOnboarding, skipOnboarding } = useProfileOnboarding();
  const { profile, fetchProfile } = useOrganizationProfile();

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const isOrganizationOwner = useCanAccess({ role: 'organization_owner' });
  const isOrganizationAdmin = useCanAccess({ role: 'organization_admin' });
  const isAccountant = useCanAccess({ role: 'accountant' });
  const hasOrganizationViewPermission = useCanAccess({ permission: 'organization.view' });
  const hasUserManagementPermission = useCanAccess({ permission: 'users.manage' });
  const hasAdminManagementPermission = useCanAccess({ permission: 'users.manage_admin' });
  const hasUserInvitationPermission = useCanAccess({ permission: 'users.invite' });
  const hasBillingManagementPermission = useCanAccess({ permission: 'billing.manage' });
  const hasBillingViewPermission = useCanAccess({ permission: 'billing.view' });
  const hasMultiOrgManagementPermission = useCanAccess({ permission: 'multi-organization.manage' });
  const hasLegacyMultiOrgManagementPermission = useCanAccess({ permission: 'multi_organization.manage' });
  const hasAllMultiOrgPermissions = useCanAccess({ permission: 'multi-organization.*' });
  const hasMultiOrgModule = useCanAccess({ module: 'multi-organization' });

  const canViewOrganization = hasOrganizationViewPermission || isOrganizationOwner || isOrganizationAdmin;
  const canManageUsers = hasUserManagementPermission || hasAdminManagementPermission || isOrganizationOwner || isOrganizationAdmin;
  const canManageProjectInvitations = isOrganizationOwner;
  const canInviteUsers = hasUserInvitationPermission || isOrganizationOwner || isOrganizationAdmin;
  const canViewBilling = hasBillingManagementPermission || hasBillingViewPermission || isOrganizationOwner || isAccountant;
  const canManageMultiOrg = hasMultiOrgManagementPermission || hasLegacyMultiOrgManagementPermission || hasAllMultiOrgPermissions;

  const { balance: actualBalance, error: balanceError, refresh: refreshBalance } = useBalance({
    enabled: canViewBilling,
  });

  const activeModules = useActiveModules();

  const { canUseMarketplace: canViewContractorMarketplace } = useContractorMarketplaceAccess();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const workspaceSummary = useMemo(
    () => buildWorkspaceSummary(profile?.workspace_profile),
    [profile?.workspace_profile]
  );

  const activeModuleSlugs = useMemo(
    () => activeModules,
    [activeModules]
  );

  const mainNavigation = useMemo(() => {
    const hasMultiOrgAccess = hasMultiOrgModule;
    const allNavigationItems = [
      {
        name: 'Главная',
        href: '/dashboard',
        icon: LayoutDashboard,
        description: 'Сводная статистика и стартовые сценарии',
        visible: true,
      },
      {
        name: 'Проекты',
        href: '/dashboard/projects',
        icon: Briefcase,
        description: 'Проекты вашей организации',
        visible: true,
      },
      {
        name: 'Приглашения в проекты',
        href: '/dashboard/project-invitations',
        icon: MailOpen,
        description: 'Входящие приглашения вашей организации',
        aliases: ['входящие', 'приглашения', 'участие в проектах'],
        visible: canManageProjectInvitations,
      },
      {
        name: 'Данные компании',
        href: '/dashboard/organization',
        icon: Building2,
        description: 'Реквизиты, верификация и направления работы',
        aliases: ['компания', 'организация', 'направления работы', 'профиль организации', 'специализации'],
        visible: canViewOrganization,
      },
      {
        name: 'Сотрудники и доступ',
        href: '/dashboard/admins',
        icon: Users,
        description: 'Сотрудники, роли и доступ к кабинету',
        aliases: ['команда', 'сотрудники', 'права доступа', 'роли', 'пользователи', 'доступ'],
        activeHrefs: ['/dashboard/custom-roles'],
        visible: canManageUsers,
      },
      {
        name: 'Пакеты и оплата',
        href: '/dashboard/billing',
        icon: Puzzle,
        description: 'Подключенные разделы, тариф и оплата',
        aliases: ['разделы системы', 'модули', 'оплата', 'тариф', 'баланс', 'лимиты'],
        activeHrefs: [
          '/dashboard/billing',
        ],
        visible: canViewBilling,
      },
      {
        name: 'Подрядчики',
        href: canViewContractorMarketplace
          ? '/dashboard/contractor-marketplace'
          : '/dashboard/contractor-invitations',
        icon: Handshake,
        description: 'Каталог, приглашения и офферы подрядчиков',
        aliases: ['каталог подрядчиков', 'приглашения подрядчиков', 'офферы подрядчиков', 'партнеры'],
        activeHrefs: [
          '/dashboard/contractor-marketplace',
          '/dashboard/contractor-invitations',
          '/dashboard/contractor-referral-program',
        ],
        visible: canInviteUsers || canViewContractorMarketplace,
      },
    ];

    const baseNavigation = allNavigationItems.filter((item) => item.visible);

    if (hasMultiOrgAccess && canManageMultiOrg) {
      const userOrg = user && 'organization' in user ? (user.organization as any) : null;
      const isHoldingOrg = userOrg?.organization_type === 'parent' || userOrg?.is_holding === true;

      baseNavigation.push({
        name: isHoldingOrg ? 'Холдинг' : 'Группа компаний',
        href: isHoldingOrg
          ? '/landing/multi-organization/dashboard'
          : '/dashboard/multi-organization',
        icon: Building,
        description: isHoldingOrg ? 'Управление группой компаний' : 'Настройка группы компаний',
        visible: true,
      });
    }

    return prioritizeWorkspaceNavigation(
      baseNavigation,
      profile?.workspace_profile,
      activeModuleSlugs
    );
  }, [
    activeModuleSlugs,
    canInviteUsers,
    canManageMultiOrg,
    canManageUsers,
    canManageProjectInvitations,
    canViewBilling,
    canViewContractorMarketplace,
    canViewOrganization,
    hasMultiOrgModule,
    profile?.workspace_profile,
    user,
  ]);

  const preferredWorkspaceRoute = useMemo(
    () =>
      getPreferredWorkspaceRoute(
        mainNavigation,
        profile?.workspace_profile,
        activeModuleSlugs
      ),
    [activeModuleSlugs, mainNavigation, profile?.workspace_profile]
  );

  useEffect(() => {
    if (
      shouldShowOnboarding ||
      location.pathname !== '/dashboard' ||
      preferredWorkspaceRoute === '/dashboard' ||
      !profile?.organization_id
    ) {
      return;
    }

    const redirectKey = `workspace-redirect:${profile.organization_id}:${profile.primary_business_type ?? 'none'}`;

    if (sessionStorage.getItem(redirectKey) === 'done') {
      return;
    }

    sessionStorage.setItem(redirectKey, 'done');
    navigate(preferredWorkspaceRoute, { replace: true });
  }, [
    location.pathname,
    navigate,
    preferredWorkspaceRoute,
    profile?.organization_id,
    profile?.primary_business_type,
    shouldShowOnboarding,
  ]);

  const assistantAccess = useMostAssistantAccess();
  const supportNavigation = [
    ...(assistantAccess.allowed ? [{
      name: 'Помощник МОСТ',
      href: '/dashboard/assistant',
      icon: Bot,
      description: 'Личные беседы с помощником',
    }] : []),
    {
      name: 'Помощь',
      href: '/dashboard/help',
      icon: HelpCircle,
      description: 'Вопросы и поддержка',
    },
    { name: 'Инструкции', href: '/dashboard/help/knowledge', icon: BookOpen, description: 'Подсказки по работе в системе' },
    {
      name: 'Что изменилось',
      href: '/dashboard/help/changelog',
      icon: History,
      description: 'Что изменилось',
    },
  ];

  const userNavigation = [
    { name: 'Мой профиль', href: '/dashboard/profile', onClick: () => {} },
    { name: 'Настройки кабинета', href: '/dashboard/settings', onClick: () => {} },
    { name: 'Выйти', href: '/login', onClick: handleLogout },
  ];

  const sidebarProps = {
    navigation: mainNavigation,
    supportNavigation,
    userNavigation,
    onLogout: handleLogout,
    workspaceSummary,
  };

  return (
    <div className="most-workspace flex min-h-screen flex-col">
      <Sidebar {...sidebarProps} />
      <div className="most-workspace-main flex min-w-0 flex-1 flex-col">
        <Header
          user={user}
          showBalance={canViewBilling}
          balance={actualBalance}
          balanceError={balanceError}
          refreshBalance={refreshBalance}
          onLogout={handleLogout}
          sidebarProps={sidebarProps}
          navigation={mainNavigation}
        />
        <EmailVerificationBanner />
        <main className="flex-1">
          <PageWrapper>
            <Outlet />
          </PageWrapper>
        </main>
      </div>

      <OrganizationProfileModal
        isOpen={shouldShowOnboarding}
        onClose={skipOnboarding}
        onComplete={(defaultRoute) => {
          hideOnboarding();
          navigate(defaultRoute || '/dashboard');
        }}
      />
    </div>
  );
};

export default DashboardLayout;
