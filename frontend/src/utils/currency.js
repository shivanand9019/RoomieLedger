const CURRENCY_LOCALE = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'en-IE',
};

const CURRENCY_SYMBOL = {
  INR: '₹',
  USD: '$',
  EUR: '€',
};

export function getCurrencySymbol(currency = 'INR') {
  return CURRENCY_SYMBOL[currency] || '₹';
}

/**
 * Converts a decimal currency input (e.g. "100.50") to integer paise/cents (10050).
 */
export function toPaise(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

/**
 * Formats integer paise/cents into a localized currency string.
 */
export function formatMoney(paise, currency = 'INR') {
  const locale = CURRENCY_LOCALE[currency] || 'en-IN';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);
}

export function formatDate(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
