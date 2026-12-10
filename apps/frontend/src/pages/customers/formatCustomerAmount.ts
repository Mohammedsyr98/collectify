export function formatCustomerAmount(amount: string, locale: string): string {
  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });

  // Intl preserves decimal strings, while the TypeScript lib exposes only number and bigint here.
  return formatter.format(amount as unknown as number);
}
