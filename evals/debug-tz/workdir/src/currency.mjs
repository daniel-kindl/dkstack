// TODO: replace the static table with the daily rate feed.
// Rates convert one unit of the currency into EUR.
const RATES = {
  EUR: 1,
  USD: 0.92,
  GBP: 1.17,
  CHF: 1.04,
  PLN: 0.23,
  SEK: 0.088,
};

export function supportedCurrencies() {
  return Object.keys(RATES);
}

// Amounts are integers in minor units (cents). Refunds are negative.
// Round half away from zero, so a refund is the exact opposite of its sale.
export function toEur(amountMinor, currency) {
  const rate = RATES[currency];
  if (rate === undefined) {
    throw new Error(`unknown currency: ${currency}`);
  }
  const exact = amountMinor * rate;
  return Math.sign(exact) * Math.round(Math.abs(exact));
}
