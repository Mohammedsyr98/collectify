import type { SupportedLocale } from '@/shared/localization';

export const appShellResources = {
  en: {
    common: {
      app: {
        loading: {
          ariaLabel: 'Loading Collectify',
        },
        error: {
          sessionUnavailable: {
            detail: 'Try again in a moment.',
            title: "We couldn't load Collectify",
          },
        },
        status: {
          ownerSetupIncomplete: {
            detail: 'Complete owner setup before entering the workspace.',
            title: 'Owner setup incomplete',
          },
        },
        workspace: {
          navigation: {
            customers: 'Customers',
            debts: 'Debts',
            payments: 'Payment schedule',
            settings: 'Settings',
          },
          navigationLabel: 'Workspace sections',
          signOut: 'Sign out',
          signingOut: 'Signing out',
          sidebarLabel: 'Workspace navigation',
          userLabel: 'User',
        },
      },
    },
  },
  tr: {
    common: {
      app: {
        loading: {
          ariaLabel: 'Collectify y\u00fckleniyor',
        },
        error: {
          sessionUnavailable: {
            detail: 'Birazdan tekrar deneyin.',
            title: 'Collectify y\u00fcklenemedi',
          },
        },
        status: {
          ownerSetupIncomplete: {
            detail:
              '\u00c7al\u0131\u015fma alan\u0131na girmeden \u00f6nce sahip kurulumunu tamamlay\u0131n.',
            title: 'Sahip kurulumu eksik',
          },
        },
        workspace: {
          navigation: {
            customers: 'Müşteriler',
            debts: 'Borçlar',
            payments: 'Ödeme takvimi',
            settings: 'Ayarlar',
          },
          navigationLabel: 'Çalışma alanı bölümleri',
          signOut: 'Oturumu kapat',
          signingOut: 'Oturum kapat\u0131l\u0131yor',
          sidebarLabel: 'Çalışma alanı gezinmesi',
          userLabel: 'Kullanıcı',
        },
      },
    },
  },
  ar: {
    common: {
      app: {
        loading: {
          ariaLabel: 'جارٍ تحميل Collectify',
        },
        error: {
          sessionUnavailable: {
            detail: 'حاول مرة أخرى بعد قليل.',
            title: 'تعذر تحميل Collectify',
          },
        },
        status: {
          ownerSetupIncomplete: {
            detail: 'أكمل إعداد المالك قبل الدخول إلى مساحة العمل.',
            title: 'إعداد المالك غير مكتمل',
          },
        },
        workspace: {
          navigation: {
            customers: 'العملاء',
            debts: 'الديون',
            payments: 'جدول الدفعات',
            settings: 'الإعدادات',
          },
          navigationLabel: 'أقسام مساحة العمل',
          signOut: 'تسجيل الخروج',
          signingOut: 'جارٍ تسجيل الخروج',
          sidebarLabel: 'تنقل مساحة العمل',
          userLabel: 'المستخدم',
        },
      },
    },
  },
} satisfies Record<
  SupportedLocale,
  { common: { app: Record<string, unknown> } }
>;
