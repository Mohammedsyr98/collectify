import type { SupportedLocale } from '@/shared/localization';

import { authApiErrorTranslations } from './authApiErrorTranslations';
import { authValidationTranslations } from './authValidationTranslations';

export const authResources = {
  en: {
    common: {
      auth: {
        errors: authApiErrorTranslations.en,
        entry: {
          createAccountTab: 'Create account',
          modeLabel: 'Account access',
          signIn: {
            subtitle: 'Use your owner credentials to enter Collectify.',
            title: 'Sign in',
          },
          signInTab: 'Sign in',
          signUp: {
            subtitle: 'Set up the owner profile for your Collectify workspace.',
            title: 'Create account',
          },
        },
        shell: {
          secureSession: 'Your data is protected with encrypted session cookies.',
        },
        signIn: {
          emailLabel: 'Email address',
          emailPlaceholder: 'owner@example.com',
          forgotPassword: 'Forgot password?',
          passwordLabel: 'Password',
          passwordPlaceholder: 'Your password',
          submit: 'Enter workspace',
          submitting: 'Signing in',
        },
        signUp: {
          currencyLabel: 'Default currency',
          emailLabel: 'Email address',
          emailPlaceholder: 'owner@example.com',
          languageLabel: 'Interface language',
          nameLabel: 'Name',
          namePlaceholder: 'Ada Lovelace',
          passwordLabel: 'Password',
          passwordPlaceholder: 'At least 8 characters',
          submit: 'Create account',
          submitting: 'Creating account',
        },
        passwordRecovery: {
          request: {
            title: 'Forgot password',
            subtitle: 'Enter your email and we’ll send a link if an account exists.',
            emailLabel: 'Email address',
            submit: 'Send reset link',
            submitting: 'Sending reset link…',
            success: 'If an account exists for this email, we sent a password reset link.',
            rateLimit: 'Too many requests. Please wait one minute before trying again.',
            error: 'We couldn’t send the reset email. Please try again.',
            backToSignIn: 'Back to sign in',
          },
          reset: {
            title: 'Set a new password',
            subtitle: 'Choose a new password for your Collectify account.',
            passwordLabel: 'New password',
            confirmationLabel: 'Confirm new password',
            submit: 'Reset password',
            submitting: 'Resetting password…',
            invalidTitle: 'Reset link expired or invalid',
            invalidDescription: 'This link may have expired or already been used. Request a new one to continue.',
            requestAnother: 'Request a new reset link',
            error: 'We couldn’t reset your password. Please try again.',
          },
          signInNotice: 'Password reset. Sign in with your new password.',
        },
        toast: {
          passwordRecovery: {
            request: {
              errorTitle: 'Could not send reset link',
              rateLimitTitle: 'Please wait before trying again',
            },
            reset: {
              errorTitle: 'Could not reset password',
              invalidTitle: 'Reset link invalid',
              successTitle: 'Password reset',
            },
          },
          signIn: {
            errorTitle: 'Could not sign in',
            successDescription: 'Welcome back to Collectify.',
            successTitle: 'Signed in',
          },
          signOut: {
            errorTitle: 'Could not sign out',
          },
          signUp: {
            errorTitle: 'Could not create account',
            successDescription: 'Your Collectify workspace is ready.',
            successTitle: 'Account created',
          },
        },
        togglePassword: {
          hide: 'Hide password',
          show: 'Show password',
        },
        validation: authValidationTranslations.en,
      },
    },
  },
  tr: {
    common: {
      auth: {
        errors: authApiErrorTranslations.tr,
        entry: {
          createAccountTab: 'Hesap olu\u015ftur',
          modeLabel: 'Hesap eri\u015fimi',
          signIn: {
            subtitle: 'Collectify\u2019a girmek i\u00e7in sahip bilgilerinizi kullan\u0131n.',
            title: 'Giri\u015f yap',
          },
          signInTab: 'Giri\u015f yap',
          signUp: {
            subtitle:
              'Collectify \u00e7al\u0131\u015fma alan\u0131n\u0131z i\u00e7in sahip profilini olu\u015fturun.',
            title: 'Hesap olu\u015ftur',
          },
        },
        shell: {
          secureSession: 'Verileriniz \u015fifreli oturum \u00e7erezleriyle korunur.',
        },
        signIn: {
          emailLabel: 'E-posta adresi',
          emailPlaceholder: 'sahip@example.com',
          forgotPassword: 'Şifrenizi mi unuttunuz?',
          passwordLabel: '\u015eifre',
          passwordPlaceholder: '\u015eifreniz',
          submit: '\u00c7al\u0131\u015fma alan\u0131na gir',
          submitting: 'Giri\u015f yap\u0131l\u0131yor',
        },
        signUp: {
          currencyLabel: 'Varsay\u0131lan para birimi',
          emailLabel: 'E-posta adresi',
          emailPlaceholder: 'sahip@example.com',
          languageLabel: 'Aray\u00fcz dili',
          nameLabel: 'Ad',
          namePlaceholder: 'Ada Lovelace',
          passwordLabel: '\u015eifre',
          passwordPlaceholder: 'En az 8 karakter',
          submit: 'Hesap olu\u015ftur',
          submitting: 'Hesap olu\u015fturuluyor',
        },
        passwordRecovery: {
          request: {
            title: 'Şifremi unuttum',
            subtitle: 'E-posta adresinizi girin; hesabınız varsa size bir bağlantı göndereceğiz.',
            emailLabel: 'E-posta adresi',
            submit: 'Sıfırlama bağlantısı gönder',
            submitting: 'Bağlantı gönderiliyor…',
            success: 'Bu e-posta için bir hesap varsa şifre sıfırlama bağlantısı gönderdik.',
            rateLimit: 'Çok fazla istek gönderildi. Tekrar denemeden önce bir dakika bekleyin.',
            error: 'Sıfırlama e-postasını gönderemedik. Lütfen tekrar deneyin.',
            backToSignIn: 'Giriş sayfasına dön',
          },
          reset: {
            title: 'Yeni şifre belirleyin',
            subtitle: 'Collectify hesabınız için yeni bir şifre seçin.',
            passwordLabel: 'Yeni şifre',
            confirmationLabel: 'Yeni şifreyi doğrulayın',
            submit: 'Şifreyi sıfırla',
            submitting: 'Şifre sıfırlanıyor…',
            invalidTitle: 'Sıfırlama bağlantısı geçersiz veya süresi dolmuş',
            invalidDescription: 'Bağlantının süresi dolmuş veya daha önce kullanılmış olabilir. Devam etmek için yeni bir bağlantı isteyin.',
            requestAnother: 'Yeni sıfırlama bağlantısı iste',
            error: 'Şifrenizi sıfırlayamadık. Lütfen tekrar deneyin.',
          },
          signInNotice: 'Şifreniz sıfırlandı. Yeni şifrenizle giriş yapın.',
        },
        toast: {
          passwordRecovery: {
            request: {
              errorTitle: 'S\u0131f\u0131rlama ba\u011flant\u0131s\u0131 g\u00f6nderilemedi',
              rateLimitTitle: 'L\u00fctfen yeniden denemeden \u00f6nce bekleyin',
            },
            reset: {
              errorTitle: 'S\u0131f\u0131rlama ba\u015far\u0131s\u0131z',
              invalidTitle: 'S\u0131f\u0131rlama ba\u011flant\u0131s\u0131 ge\u00e7ersiz',
              successTitle: '\u015eifre s\u0131f\u0131rland\u0131',
            },
          },
          signIn: {
            errorTitle: 'Giri\u015f yap\u0131lamad\u0131',
            successDescription: 'Collectify\u2019a tekrar ho\u015f geldiniz.',
            successTitle: 'Giri\u015f yap\u0131ld\u0131',
          },
          signOut: {
            errorTitle: 'Oturum kapat\u0131lamad\u0131',
          },
          signUp: {
            errorTitle: 'Hesap olu\u015fturulamad\u0131',
            successDescription: 'Collectify \u00e7al\u0131\u015fma alan\u0131n\u0131z haz\u0131r.',
            successTitle: 'Hesap olu\u015fturuldu',
          },
        },
        togglePassword: {
          hide: '\u015eifreyi gizle',
          show: '\u015eifreyi g\u00f6ster',
        },
        validation: authValidationTranslations.tr,
      },
    },
  },
  ar: {
    common: {
      auth: {
        errors: authApiErrorTranslations.ar,
        entry: {
          createAccountTab: 'إنشاء حساب',
          modeLabel: 'وضع الحساب',
          signIn: {
            subtitle: 'استخدم بيانات اعتماد المالك للدخول إلى Collectify.',
            title: 'تسجيل الدخول',
          },
          signInTab: 'تسجيل الدخول',
          signUp: {
            subtitle: 'أنشئ ملف المالك لمساحة عمل Collectify.',
            title: 'إنشاء حساب',
          },
        },
        shell: {
          secureSession: 'تتم حماية بياناتك باستخدام ملفات تعريف ارتباط جلسة مشفرة.',
        },
        signIn: {
          emailLabel: 'البريد الإلكتروني',
          emailPlaceholder: 'owner@example.com',
          forgotPassword: 'هل نسيت كلمة المرور؟',
          passwordLabel: 'كلمة المرور',
          passwordPlaceholder: 'كلمة المرور',
          submit: 'دخول مساحة العمل',
          submitting: 'جارٍ تسجيل الدخول',
        },
        signUp: {
          currencyLabel: 'العملة الافتراضية',
          emailLabel: 'البريد الإلكتروني',
          emailPlaceholder: 'owner@example.com',
          languageLabel: 'لغة الواجهة',
          nameLabel: 'الاسم',
          namePlaceholder: 'أحمد يمان',
          passwordLabel: 'كلمة المرور',
          passwordPlaceholder: '8 أحرف على الأقل',
          submit: 'إنشاء حساب',
          submitting: 'جارٍ إنشاء الحساب',
        },
        passwordRecovery: {
          request: {
            title: 'نسيت كلمة المرور',
            subtitle: 'أدخل بريدك الإلكتروني وسنرسل رابطًا إذا كان لديك حساب.',
            emailLabel: 'البريد الإلكتروني',
            submit: 'إرسال رابط إعادة التعيين',
            submitting: 'جارٍ إرسال الرابط…',
            success: 'إذا كان هناك حساب لهذا البريد، فقد أرسلنا رابط إعادة تعيين كلمة المرور.',
            rateLimit: 'طلبات كثيرة جدًا. انتظر دقيقة قبل المحاولة مجددًا.',
            error: 'تعذر إرسال رسالة إعادة التعيين. حاول مرة أخرى.',
            backToSignIn: 'العودة إلى تسجيل الدخول',
          },
          reset: {
            title: 'تعيين كلمة مرور جديدة',
            subtitle: 'اختر كلمة مرور جديدة لحساب Collectify.',
            passwordLabel: 'كلمة المرور الجديدة',
            confirmationLabel: 'تأكيد كلمة المرور الجديدة',
            submit: 'إعادة تعيين كلمة المرور',
            submitting: 'جارٍ إعادة تعيين كلمة المرور…',
            invalidTitle: 'رابط إعادة التعيين منتهي الصلاحية أو غير صالح',
            invalidDescription: 'ربما انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا للمتابعة.',
            requestAnother: 'طلب رابط إعادة تعيين جديد',
            error: 'تعذر إعادة تعيين كلمة المرور. حاول مرة أخرى.',
          },
          signInNotice: 'تمت إعادة تعيين كلمة المرور. سجّل الدخول باستخدام كلمة المرور الجديدة.',
        },
        toast: {
          passwordRecovery: {
            request: {
              errorTitle: '\u062A\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0631\u0627\u0628\u0637 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646',
              rateLimitTitle: '\u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0628\u0644 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629',
            },
            reset: {
              errorTitle: '\u062A\u0639\u0630\u0631 \u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631',
              invalidTitle: '\u0631\u0627\u0628\u0637 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D',
              successTitle: '\u062A\u0645\u062A \u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631',
            },
          },
          signIn: {
            errorTitle: 'تعذر تسجيل الدخول',
            successDescription: 'مرحبًا بعودتك إلى Collectify.',
            successTitle: 'تم تسجيل الدخول',
          },
          signOut: {
            errorTitle: 'تعذر تسجيل الخروج',
          },
          signUp: {
            errorTitle: 'تعذر إنشاء الحساب',
            successDescription: 'مساحة عمل Collectify جاهزة.',
            successTitle: 'تم إنشاء الحساب',
          },
        },
        togglePassword: {
          hide: 'إخفاء كلمة المرور',
          show: 'إظهار كلمة المرور',
        },
        validation: authValidationTranslations.ar,
      },
    },
  },
} satisfies Record<SupportedLocale, { common: { auth: Record<string, unknown> } }>;
