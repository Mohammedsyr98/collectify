export function formatCustomerDetailsAmount(amount: string, currency: string, locale: string) {
  const formattedAmount = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount as unknown as number);

  return `${currency} ${formattedAmount}`;
}
