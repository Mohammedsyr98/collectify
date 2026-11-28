import {
  debtPlanIssueCode,
  debtRequestValidationCode,
  type DebtValidationCode,
} from '@collectify/contracts';
import type { SupportedLocale } from '@/shared/localization';
type DebtValidationTranslationMessages = Record<DebtValidationCode, string>;
export const debtValidationTranslations = {
  en: {
    [debtRequestValidationCode.debtScheduleItemIdDuplicate]: 'Saved payment IDs must be unique.',
    [debtRequestValidationCode.debtDescriptionRequired]: 'Description is required.',
    [debtRequestValidationCode.debtDescriptionTooLong]: 'Description must be 200 characters or fewer.',
    [debtRequestValidationCode.debtDueDateInvalid]: 'Enter a valid due date.',
    [debtRequestValidationCode.debtDueDateRequired]: 'Due date is required.',
    [debtRequestValidationCode.debtScheduleItemAmountBelowPaid]:
      'This installment amount must be at least the amount already received.',
    [debtPlanIssueCode.scheduleItemAmountDoesNotMatchTotal]: 'Payment amount must match the debt total.',
    [debtRequestValidationCode.debtScheduleItemAmountInvalid]: 'Enter a valid payment amount.',
    [debtRequestValidationCode.debtScheduleItemAmountLocked]:
      'A fully paid installment amount cannot be changed.',
    [debtPlanIssueCode.scheduleItemAmountNotPositive]: 'Payment amount must be greater than zero.',
    [debtPlanIssueCode.scheduleItemCountInvalid]: 'The payment plan has an invalid number of payments.',
    [debtPlanIssueCode.scheduleItemDueDateInvalid]: 'Enter a valid due date.',
    [debtPlanIssueCode.scheduleTotalAmountMismatch]: 'Payment amounts must match the debt total.',
    [debtPlanIssueCode.scheduleItemDueDateNotAfterPrevious]: 'Payment dates must be in increasing order.',
    [debtRequestValidationCode.debtTotalAmountInvalid]: 'Enter a valid amount.',
    [debtRequestValidationCode.debtTotalAmountTooLarge]: 'Amount is too large.',
  },
  tr: {
    [debtRequestValidationCode.debtScheduleItemIdDuplicate]: 'Kayıtlı ödeme kimlikleri benzersiz olmalıdır.',
    [debtRequestValidationCode.debtDescriptionRequired]: 'Açıklama zorunludur.',
    [debtRequestValidationCode.debtDescriptionTooLong]: 'Açıklama en fazla 200 karakter olabilir.',
    [debtRequestValidationCode.debtDueDateInvalid]: 'Geçerli bir vade tarihi girin.',
    [debtRequestValidationCode.debtDueDateRequired]: 'Vade tarihi zorunludur.',
    [debtRequestValidationCode.debtScheduleItemAmountBelowPaid]:
      'Taksit tutarı, alınan ödeme tutarından düşük olamaz.',
    [debtPlanIssueCode.scheduleItemAmountDoesNotMatchTotal]: 'Ödeme tutarı borç toplamıyla eşleşmelidir.',
    [debtRequestValidationCode.debtScheduleItemAmountInvalid]: 'Geçerli bir ödeme tutarı girin.',
    [debtRequestValidationCode.debtScheduleItemAmountLocked]:
      'Tamamı ödenmiş bir taksidin tutarı değiştirilemez.',
    [debtPlanIssueCode.scheduleItemAmountNotPositive]: 'Ödeme tutarı sıfırdan büyük olmalıdır.',
    [debtPlanIssueCode.scheduleItemCountInvalid]: 'Ödeme planındaki ödeme sayısı geçersiz.',
    [debtPlanIssueCode.scheduleItemDueDateInvalid]: 'Geçerli bir vade tarihi girin.',
    [debtPlanIssueCode.scheduleTotalAmountMismatch]: 'Ödeme tutarları borç toplamıyla eşleşmelidir.',
    [debtPlanIssueCode.scheduleItemDueDateNotAfterPrevious]: 'Vade tarihleri artan sırada olmalıdır.',
    [debtRequestValidationCode.debtTotalAmountInvalid]: 'Geçerli bir tutar girin.',
    [debtRequestValidationCode.debtTotalAmountTooLarge]: 'Tutar çok büyük.',
  },
  ar: {
    [debtRequestValidationCode.debtScheduleItemIdDuplicate]: 'يجب أن تكون معرّفات الدفعات المحفوظة فريدة.',
    [debtRequestValidationCode.debtDescriptionRequired]: 'الوصف مطلوب.',
    [debtRequestValidationCode.debtDescriptionTooLong]: 'يجب ألا يتجاوز الوصف 200 حرف.',
    [debtRequestValidationCode.debtDueDateInvalid]: 'أدخل تاريخ استحقاق صالحًا.',
    [debtRequestValidationCode.debtDueDateRequired]: 'تاريخ الاستحقاق مطلوب.',
    [debtRequestValidationCode.debtScheduleItemAmountBelowPaid]:
      'يجب ألا يقل مبلغ القسط عن المبلغ المستلم بالفعل.',
    [debtPlanIssueCode.scheduleItemAmountDoesNotMatchTotal]: 'يجب أن يطابق مبلغ الدفعة إجمالي الدين.',
    [debtRequestValidationCode.debtScheduleItemAmountInvalid]: 'أدخل مبلغ دفعة صالحًا.',
    [debtRequestValidationCode.debtScheduleItemAmountLocked]:
      'لا يمكن تغيير مبلغ قسط تم سداده بالكامل.',
    [debtPlanIssueCode.scheduleItemAmountNotPositive]: 'يجب أن يكون مبلغ الدفعة أكبر من صفر.',
    [debtPlanIssueCode.scheduleItemCountInvalid]: 'عدد الدفعات في خطة الدفع غير صالح.',
    [debtPlanIssueCode.scheduleItemDueDateInvalid]: 'أدخل تاريخ استحقاق صالحًا.',
    [debtPlanIssueCode.scheduleTotalAmountMismatch]: 'يجب أن تتطابق مبالغ الدفعات مع إجمالي الدين.',
    [debtPlanIssueCode.scheduleItemDueDateNotAfterPrevious]: 'يجب أن تكون تواريخ الدفعات بترتيب تصاعدي.',
    [debtRequestValidationCode.debtTotalAmountInvalid]: 'أدخل مبلغًا صالحًا.',
    [debtRequestValidationCode.debtTotalAmountTooLarge]: 'المبلغ كبير جدًا.',
  },
} satisfies Record<SupportedLocale, DebtValidationTranslationMessages>;
