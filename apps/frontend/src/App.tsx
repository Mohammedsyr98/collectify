import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes, useLocation } from 'react-router';

import { useAppSessionState } from './app/model/useAppSessionState';
import { CustomerDetailsPage } from '@/pages/customer-details';
import { CustomersPage } from '@/pages/customers';
import { PaymentSchedulePage } from '@/pages/payment-schedule';
import { SettingsPage } from '@/pages/settings';
import {
  AuthEntryPage,
  PasswordRecoveryRequestPage,
  ResetOwnerPasswordPage,
} from '@/pages/auth-entry';
import { OwnerWorkspaceSidebar } from './app/OwnerWorkspaceSidebar';
import { ErrorStatePage } from './shared/ui/error/ErrorStatePage';
import { LoadingScreen } from './shared/ui/loading/LoadingScreen';

function App() {
  const { pathname } = useLocation();

  if (pathname === '/forgot-password') {
    return <PasswordRecoveryRequestPage />;
  }

  if (pathname === '/reset-password') {
    return <ResetOwnerPasswordPage />;
  }

  return <SessionAwareApp />;
}

function SessionAwareApp() {
  const { t } = useTranslation();
  const appSession = useAppSessionState();

  if (appSession.status === 'loading') {
    return <LoadingScreen ariaLabel={t('app.loading.ariaLabel')} />;
  }

  if (appSession.status === 'sessionUnavailable') {
    return (
      <ErrorStatePage
        actionLabel={t('errors.retry')}
        detail={t('app.error.sessionUnavailable.detail')}
        isActionPending={appSession.isRetrying}
        onAction={appSession.retry}
        title={t('app.error.sessionUnavailable.title')}
      />
    );
  }

  if (appSession.status === 'ownerWorkspace') {
    return (
      <div className="flex min-h-screen bg-background">
        <OwnerWorkspaceSidebar session={appSession.session} />
        <Routes>
          <Route element={<Navigate replace to="/customers" />} path="/" />
          <Route element={<Navigate replace to="/customers" />} path="/panel" />
          <Route element={<CustomersPage />} path="/customers" />
          <Route element={<PaymentSchedulePage />} path="/payment-schedule" />
          <Route
            element={
              <SettingsPage ownerProfile={appSession.session.ownerProfile} />
            }
            path="/settings"
          />
          <Route
            element={
              <CustomerDetailsPage
                defaultCurrency={appSession.session.ownerProfile.defaultCurrency}
              />
            }
            path="/customers/:customerId"
          />
          <Route element={<Navigate replace to="/customers" />} path="*" />
        </Routes>
      </div>
    );
  }

  if (appSession.status === 'ownerSetupIncomplete') {
    return (
      <OwnerSetupNoticePage
        detail={t('app.status.ownerSetupIncomplete.detail')}
        title={t('app.status.ownerSetupIncomplete.title')}
      />
    );
  }

  return <AuthEntryPage />;
}

function OwnerSetupNoticePage({ detail, title }: { detail: string; title: string }) {
  return (
    <main className="flex min-h-screen items-center bg-background p-7">
      <section
        className="mx-auto grid w-full max-w-[460px] gap-3.5 rounded-md border border-border bg-card p-7 shadow-[var(--shadow-sm)]"
        aria-labelledby="owner-setup-notice-title"
      >
        <p className="m-0 text-[0.76rem] font-[850] tracking-normal text-primary">Collectify</p>
        <h1
          className="m-0 text-[1.6rem] leading-[1.15] tracking-normal"
          id="owner-setup-notice-title"
        >
          {title}
        </h1>
        <p className="m-0 text-muted-foreground">{detail}</p>
        <span className="h-2.5 w-2.5 rounded-full bg-status-due-border" aria-hidden="true" />
      </section>
    </main>
  );
}

export default App;
