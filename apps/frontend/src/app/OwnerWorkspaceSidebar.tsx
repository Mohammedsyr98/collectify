import {
  CreditCard,
  LogOut,
  ReceiptText,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

import type { SessionResponse } from '@collectify/contracts';

import { useOwnerSignOut } from '@/features/auth';

type AuthenticatedSession = Extract<SessionResponse, { authenticated: true }>;

export type OwnerWorkspaceSession = AuthenticatedSession & {
  ownerProfile: NonNullable<AuthenticatedSession['ownerProfile']>;
};

type NavigationItem = {
  Icon: LucideIcon;
  label: string;
  to?: '/customers' | '/payment-schedule' | '/settings';
};

export function OwnerWorkspaceSidebar({ session }: { session: OwnerWorkspaceSession }) {
  const { t } = useTranslation();
  const { isSigningOut, signOut } = useOwnerSignOut();

  const ownerDisplayName = session.user.name ?? session.user.email;
  const signOutLabel = isSigningOut ? t('app.workspace.signingOut') : t('app.workspace.signOut');
  const navigationItems: NavigationItem[] = [
    {
      Icon: Users,
      label: t('app.workspace.navigation.customers'),
      to: '/customers',
    },
    {
      Icon: ReceiptText,
      label: t('app.workspace.navigation.debts'),
    },
    {
      Icon: CreditCard,
      label: t('app.workspace.navigation.payments'),
      to: '/payment-schedule',
    },
    {
      Icon: Settings,
      label: t('app.workspace.navigation.settings'),
      to: '/settings',
    },
  ];

  return (
    <aside
      aria-label={t('app.workspace.sidebarLabel')}
      className="flex w-[232px] shrink-0 flex-col border-e border-border bg-secondary px-[15px] pb-[14px] pt-6 max-[640px]:w-14 max-[640px]:items-center max-[640px]:px-1.5"
    >
      <div className="flex items-center gap-2.5 px-[7px] pb-8 max-[640px]:px-0 max-[640px]:pb-4">
        <span
          aria-hidden="true"
          className="grid size-[31px] shrink-0 place-items-center rounded-[4px] bg-primary font-display text-[1.3rem] font-bold leading-none text-primary-foreground"
        >
          C
        </span>
        <p className="m-0 text-[0.82rem] font-bold tracking-tight text-foreground max-[640px]:sr-only">
          Collectify
        </p>
      </div>

      <nav
        className="grid gap-[5px]"
        aria-label={t('app.workspace.navigationLabel')}
      >
        {navigationItems.map(({ Icon, label, to }) =>
          to ? (
            <NavLink
              className={({ isActive }) => workspaceNavigationButtonClassName(isActive)}
              key={label}
              to={to}
              title={label}
            >
              <Icon aria-hidden="true" className="shrink-0" size={15} strokeWidth={2.4} />
              <span className="min-w-0 flex-1 truncate max-[640px]:sr-only">{label}</span>
            </NavLink>
          ) : (
            <button
              aria-disabled="true"
              className={workspaceNavigationButtonClassName(false)}
              key={label}
              title={label}
              type="button"
            >
              <Icon aria-hidden="true" className="shrink-0" size={15} strokeWidth={2.4} />
              <span className="min-w-0 flex-1 truncate max-[640px]:sr-only">{label}</span>
            </button>
          ),
        )}
      </nav>

      <div className="mt-auto flex items-center gap-2.5 border-t border-border px-[7px] pt-[15px] max-[640px]:grid max-[640px]:justify-items-center max-[640px]:gap-1 max-[640px]:border-0 max-[640px]:p-0">
        <div
          className="grid size-[29px] shrink-0 place-items-center rounded-full border border-primary/25 bg-accent font-display text-[0.7rem] font-bold text-accent-foreground max-[640px]:hidden"
          aria-hidden="true"
        >
          {session.user.name?.charAt(0) ?? session.user.email.charAt(0)}
        </div>
        <div className="min-w-0 flex-1 max-[640px]:hidden">
          <p
            className="m-0 truncate text-[0.72rem] font-semibold leading-tight text-foreground"
            title={ownerDisplayName}
          >
            {ownerDisplayName}
          </p>
          <p className="mb-0 mt-[3px] text-[0.62rem] leading-tight text-muted-foreground">
            {t('ownerPreferences.currency.label')}: {session.ownerProfile.defaultCurrency}
          </p>
        </div>
        <button
          aria-label={signOutLabel}
          className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-[5px] border-0 bg-transparent text-muted-foreground transition duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-70"
          disabled={isSigningOut}
          onClick={signOut}
          type="button"
        >
          <LogOut aria-hidden="true" size={14} strokeWidth={2.4} />
        </button>
      </div>
    </aside>
  );
}

function workspaceNavigationButtonClassName(isCurrent: boolean) {
  return [
    'inline-flex min-h-[39px] w-full cursor-pointer items-center gap-[11px] overflow-hidden rounded-[6px] border-0 px-[11px] text-start text-[0.75rem] font-medium tracking-normal text-muted-foreground transition-colors duration-150 hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'max-[640px]:w-10 max-[640px]:justify-center max-[640px]:px-1',
    isCurrent
      ? 'relative bg-accent font-bold text-accent-foreground before:absolute before:inset-y-2 before:start-0 before:w-0.5 before:rounded-full before:bg-primary'
      : 'bg-transparent',
  ].join(' ');
}
