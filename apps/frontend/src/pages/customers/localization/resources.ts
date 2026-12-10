import type { SupportedLocale } from '@/shared/localization';

export const customerDirectoryResources = {
  en: {
    common: {
      customerDirectory: {
        actions: {
          create: 'Add customer',
        },
        list: {
          actions: {
            edit: 'Edit',
            editAriaLabel: 'Edit customer',
            menuLabel: 'Actions for {{name}}',
            openDetails: 'Open details',
            openMenu: 'Open actions for {{name}}',
          },
          columns: {
            actions: 'Action',
            code: 'Code',
            name: 'Customer',
            overdueAmount: 'Past due',
            phone: 'Phone',
            remainingDebt: 'Remaining balance',
          },
          emptyFinancial: {
            overdueAmount: 'No overdue',
            remainingDebt: 'No debt',
          },
          extraCurrencies: {
            count: '+{{count}} currencies',
            countSingular: '+{{count}} currency',
            overdueDialogLabel: 'Overdue amount currencies for {{name}}',
            overdueAriaLabel: 'Show {{count}} more overdue amount currency for {{name}}',
            overdueAriaLabelPlural: 'Show {{count}} more overdue amount currencies for {{name}}',
            remainingDialogLabel: 'Remaining debt currencies for {{name}}',
            remainingAriaLabel: 'Show {{count}} more remaining debt currency for {{name}}',
            remainingAriaLabelPlural: 'Show {{count}} more remaining debt currencies for {{name}}',
          },
          error: {
            title: 'Could not load customers',
          },
          loading: 'Loading customers',
          pagePosition: 'Page {{page}} of {{totalPages}}',
          range: '{{from}}–{{to}} of {{count}} customers',
          tableLabel: 'Customer directory',
          pagination: {
            label: 'Customer pages',
            nextPage: 'Next page',
            previousPage: 'Previous page',
          },
          settled: 'Settled',
        },
        page: {
          description: 'Know what is outstanding, and who needs your attention.',
          empty: 'Create your first customer to start tracking debts.',
          eyebrow: 'Ledger / Directory',
          title: 'Customers',
        },
        summary: {
          allAccounts: 'Across all accounts',
          byCurrency: 'By currency',
          customers: 'customers',
          label: 'Customer ledger summary',
          ledger: 'Customer ledger',
          loading: 'Loading customer summary',
          noBalance: 'No remaining balance',
          nonePastDue: 'No past due balance',
          pastDue: 'Past due',
          remaining: 'Remaining balance',
          retry: 'Could not load summary. Retry',
          unavailable: 'Summary unavailable',
        },
        search: {
          label: 'Search customers',
          placeholder: 'Search name, code, or phone',
        },
      },
    },
  },
  tr: {
    common: {
      customerDirectory: {
        actions: {
          create: 'Musteri ekle',
        },
        list: {
          actions: {
            edit: 'Duzenle',
            editAriaLabel: 'Musteriyi duzenle',
            menuLabel: '{{name}} icin islemler',
            openDetails: 'Detaylari ac',
            openMenu: '{{name}} icin islemleri ac',
          },
          columns: {
            actions: 'Islem',
            code: 'Kod',
            name: 'Musteri',
            overdueAmount: 'Geciken',
            phone: 'Telefon',
            remainingDebt: 'Kalan bakiye',
          },
          emptyFinancial: {
            overdueAmount: 'Geciken yok',
            remainingDebt: 'Borc yok',
          },
          extraCurrencies: {
            count: '+{{count}} para birimi',
            countSingular: '+{{count}} para birimi',
            overdueDialogLabel: '{{name}} icin geciken tutar para birimleri',
            overdueAriaLabel: '{{name}} icin {{count}} ek geciken tutar para birimini goster',
            overdueAriaLabelPlural: '{{name}} icin {{count}} ek geciken tutar para birimini goster',
            remainingDialogLabel: '{{name}} icin kalan borc para birimleri',
            remainingAriaLabel: '{{name}} icin {{count}} ek kalan borc para birimini goster',
            remainingAriaLabelPlural: '{{name}} icin {{count}} ek kalan borc para birimini goster',
          },
          error: {
            title: 'Musteriler yuklenemedi',
          },
          loading: 'Musteriler yukleniyor',
          pagePosition: 'Sayfa {{page}} / {{totalPages}}',
          range: '{{count}} musteriden {{from}}–{{to}} arasi',
          tableLabel: 'Musteri listesi',
          pagination: {
            label: 'Musteri sayfalari',
            nextPage: 'Sonraki sayfa',
            previousPage: 'Onceki sayfa',
          },
          settled: 'Odendi',
        },
        page: {
          description: 'Acik bakiyeleri ve ilgilenmeniz gereken musterileri gorun.',
          empty: 'Borc takibine baslamak icin ilk musteriyi olusturun.',
          eyebrow: 'Defter / Musteri listesi',
          title: 'Musteriler',
        },
        summary: {
          allAccounts: 'Tum hesaplarda',
          byCurrency: 'Para birimine gore',
          customers: 'musteri',
          label: 'Musteri hesap ozeti',
          ledger: 'Musteri hesabi',
          loading: 'Musteri ozeti yukleniyor',
          noBalance: 'Kalan bakiye yok',
          nonePastDue: 'Geciken bakiye yok',
          pastDue: 'Geciken',
          remaining: 'Kalan bakiye',
          retry: 'Ozet yuklenemedi. Yeniden dene',
          unavailable: 'Ozet kullanilamiyor',
        },
        search: {
          label: 'Musteri ara',
          placeholder: 'Ad, kod veya telefon ara',
        },
      },
    },
  },
  ar: {
    common: {
      customerDirectory: {
        actions: {
          create: 'أنشئ عميلًا',
        },
        list: {
          actions: {
            edit: 'تعديل',
            editAriaLabel: 'تعديل العميل',
            menuLabel: 'إجراءات {{name}}',
            openDetails: 'افتح التفاصيل',
            openMenu: 'فتح إجراءات {{name}}',
          },
          columns: {
            actions: 'الإجراء',
            code: 'الرمز',
            name: 'العميل',
            overdueAmount: 'المتأخر',
            phone: 'الهاتف',
            remainingDebt: 'الرصيد المتبقي',
          },
          emptyFinancial: {
            overdueAmount: 'لا يوجد متأخرات',
            remainingDebt: 'لا يوجد دين',
          },
          extraCurrencies: {
            count: '+{{count}} عملات',
            countSingular: '+{{count}} عملة',
            overdueDialogLabel: 'عملات المبلغ المتأخر لـ {{name}}',
            overdueAriaLabel: 'إظهار {{count}} عملة مبلغ متأخر إضافية لـ {{name}}',
            overdueAriaLabelPlural: 'إظهار {{count}} عملات مبلغ متأخر إضافية لـ {{name}}',
            remainingDialogLabel: 'عملات الدين المتبقي لـ {{name}}',
            remainingAriaLabel: 'إظهار {{count}} عملة دين متبق إضافية لـ {{name}}',
            remainingAriaLabelPlural: 'إظهار {{count}} عملات دين متبق إضافية لـ {{name}}',
          },
          error: {
            title: 'تعذر تحميل العملاء',
          },
          loading: 'جارٍ تحميل العملاء',
          pagePosition: 'الصفحة {{page}} من {{totalPages}}',
          range: '{{from}}–{{to}} من أصل {{count}} عميل',
          tableLabel: 'قائمة العملاء',
          pagination: {
            label: 'صفحات العملاء',
            nextPage: 'الصفحة التالية',
            previousPage: 'الصفحة السابقة',
          },
          settled: 'تم السداد',
        },
        page: {
          description: 'تعرّف على الأرصدة المستحقة والعملاء الذين يحتاجون إلى اهتمامك.',
          empty: 'أنشئ أول عميل لبدء متابعة الديون.',
          eyebrow: 'السجل / العملاء',
          title: 'العملاء',
        },
        summary: {
          allAccounts: 'عبر جميع الحسابات',
          byCurrency: 'حسب العملة',
          customers: 'عميل',
          label: 'ملخص حسابات العملاء',
          ledger: 'سجل العملاء',
          loading: 'جارٍ تحميل ملخص العملاء',
          noBalance: 'لا يوجد رصيد متبقٍ',
          nonePastDue: 'لا يوجد رصيد متأخر',
          pastDue: 'متأخر',
          remaining: 'الرصيد المتبقي',
          retry: 'تعذر تحميل الملخص. أعد المحاولة',
          unavailable: 'الملخص غير متاح',
        },
        search: {
          label: 'ابحث عن العملاء',
          placeholder: 'ابحث بالاسم أو الرمز أو الهاتف',
        },
      },
    },
  },
} satisfies Record<
  SupportedLocale,
  { common: { customerDirectory: Record<string, unknown> } }
>;
