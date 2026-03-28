export interface RegionInfo {
  currency: string;
  currencySymbol: string;
  locale: string;
  timezone: string;
  region: string;
}

export interface PriceMapping {
  USD: number;
  EUR: number;
  GBP: number;
  AUD: number;
  CAD: number;
  SGD: number;
  INR: number;
  JPY: number;
  CHF: number;
}

const PRICE_MAPPINGS: PriceMapping = {
  USD: 7.90,
  EUR: 7.50,
  GBP: 6.50,
  AUD: 11.90,
  CAD: 10.50,
  SGD: 10.50,
  INR: 650,
  JPY: 1150,
  CHF: 7.90,
};

const STRIPE_PRICE_IDS: Record<string, string> = {
  USD: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  EUR: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  GBP: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  AUD: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  CAD: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  SGD: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  INR: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  JPY: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
  CHF: 'price_1Sjj8MDPVaP1XVS5KaWuV0XS',
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  AUD: 'A$',
  CAD: 'C$',
  SGD: 'S$',
  INR: '₹',
  JPY: '¥',
  CHF: 'CHF',
};

const REGION_TO_CURRENCY: Record<string, string> = {
  US: 'USD',
  CA: 'CAD',
  GB: 'GBP',
  AU: 'AUD',
  SG: 'SGD',
  IN: 'INR',
  JP: 'JPY',
  CH: 'CHF',
  AT: 'EUR',
  BE: 'EUR',
  CY: 'EUR',
  EE: 'EUR',
  FI: 'EUR',
  FR: 'EUR',
  DE: 'EUR',
  GR: 'EUR',
  IE: 'EUR',
  IT: 'EUR',
  LV: 'EUR',
  LT: 'EUR',
  LU: 'EUR',
  MT: 'EUR',
  NL: 'EUR',
  PT: 'EUR',
  SK: 'EUR',
  SI: 'EUR',
  ES: 'EUR',
};

export async function detectRegion(): Promise<RegionInfo> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  let region = 'US';
  let currency = 'USD';

  try {
    const response = await fetch('https://ipapi.co/json/', {
      headers: { 'User-Agent': 'keyval' },
    });

    if (response.ok) {
      const data = await response.json();
      region = data.country_code || 'US';
      currency = REGION_TO_CURRENCY[region] || 'USD';
    }
  } catch (error) {
    const timezoneRegion = timezone.split('/')[0];
    if (timezoneRegion === 'Europe') currency = 'EUR';
    else if (timezoneRegion === 'Asia') {
      if (timezone.includes('Tokyo')) currency = 'JPY';
      else if (timezone.includes('Kolkata') || timezone.includes('Mumbai')) currency = 'INR';
      else if (timezone.includes('Singapore')) currency = 'SGD';
    } else if (timezoneRegion === 'Australia') currency = 'AUD';
  }

  const locale = `${navigator.language || 'en-US'}`;

  return {
    currency,
    currencySymbol: CURRENCY_SYMBOLS[currency] || '$',
    locale,
    timezone,
    region,
  };
}

export function getRegionalPrice(currency: string): number {
  return PRICE_MAPPINGS[currency as keyof PriceMapping] || PRICE_MAPPINGS.USD;
}

export function getStripePriceId(currency: string): string {
  return STRIPE_PRICE_IDS[currency] || STRIPE_PRICE_IDS.USD;
}

export function formatPrice(amount: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'JPY' || currency === 'INR' ? 0 : 2,
    }).format(amount);
  } catch {
    const symbol = CURRENCY_SYMBOLS[currency] || '$';
    if (currency === 'CHF') {
      return `${symbol} ${amount.toFixed(2)}`;
    }
    return `${symbol}${amount.toFixed(2)}`;
  }
}
