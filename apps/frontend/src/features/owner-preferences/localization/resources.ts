import type { SupportedLocale } from '@/shared/localization';

export const ownerPreferencesResources = {
  en: {
    common: {
      ownerPreferences: {
        currency: {
          helper:
            'Used for new debts and summary ordering. Existing debts and payments keep their saved currencies.',
          label: 'Default currency',
        },
        language: {
          helper: 'Applies across your signed-in devices after saving.',
          label: 'Interface language',
        },
        page: {
          subtitle: 'Choose the defaults for your workspace.',
          title: 'Settings',
        },
        save: {
          button: 'Save changes',
          error: 'Could not save your settings. Try again.',
          saving: 'Saving changes',
          successDescription: 'Your preferences have been updated.',
          successTitle: 'Settings saved',
        },
        sectionTitle: 'Regional preferences',
      },
    },
  },
  tr: {
    common: {
      ownerPreferences: {
        currency: {
          helper:
            'Yeni borçlar ve özet sıralaması için kullanılır. Mevcut borçlar ve ödemeler kayıtlı para birimlerini korur.',
          label: 'Varsayılan para birimi',
        },
        language: {
          helper: 'Kaydettikten sonra oturum açtığınız cihazlarda uygulanır.',
          label: 'Arayüz dili',
        },
        page: {
          subtitle: 'Çalışma alanınızın varsayılanlarını seçin.',
          title: 'Ayarlar',
        },
        save: {
          button: 'Değişiklikleri kaydet',
          error: 'Ayarlar kaydedilemedi. Tekrar deneyin.',
          saving: 'Değişiklikler kaydediliyor',
          successDescription: 'Tercihleriniz güncellendi.',
          successTitle: 'Ayarlar kaydedildi',
        },
        sectionTitle: 'Bölgesel tercihler',
      },
    },
  },
  ar: {
    common: {
      ownerPreferences: {
        currency: {
          helper:
            'تُستخدم للديون الجديدة وترتيب الملخصات حسب العملة. تحتفظ الديون والمدفوعات الحالية بعملاتها المحفوظة.',
          label: 'العملة الافتراضية',
        },
        language: {
          helper: 'تُطبّق على أجهزتك بعد تسجيل الدخول وحفظ التغييرات.',
          label: 'لغة الواجهة',
        },
        page: {
          subtitle: 'اختر الإعدادات الافتراضية لمساحة عملك.',
          title: 'الإعدادات',
        },
        save: {
          button: 'حفظ التغييرات',
          error: 'تعذر حفظ الإعدادات. حاول مرة أخرى.',
          saving: 'جارٍ حفظ التغييرات',
          successDescription: 'تم تحديث تفضيلاتك.',
          successTitle: 'تم حفظ الإعدادات',
        },
        sectionTitle: 'التفضيلات الإقليمية',
      },
    },
  },
} satisfies Record<SupportedLocale, { common: { ownerPreferences: Record<string, unknown> } }>;
