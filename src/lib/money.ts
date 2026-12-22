import type { Expense } from '../data/types'

const REGION: Record<string, string> = {
  IN: 'INR', US: 'USD', GB: 'GBP', CA: 'CAD', AU: 'AUD', NZ: 'NZD', JP: 'JPY', CN: 'CNY', SG: 'SGD', CH: 'CHF', AE: 'AED',
  BR: 'BRL', ZA: 'ZAR', MX: 'MXN', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN',
}
const EURO = 'DE FR ES IT NL BE AT IE PT FI GR SK SI EE LV LT LU MT CY HR'.split(' ')
export const CURRENCIES = [...new Set([...Object.values(REGION), 'EUR'])].sort()
export const currencyFor = (locale: string): string => {
  const region = new Intl.Locale(locale).maximize().region ?? 'US'
  return REGION[region] ?? (EURO.includes(region) ? 'EUR' : 'USD')
}
export const fmtMoney = (n: number, currency: string): string =>
  new Intl.NumberFormat(undefined, {
    style: 'currency', currency, currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2,
  }).format(n)

export interface MonthSummary { spent: number; byCategory: [string, number][]; other: number }
/** Amounts in another currency are listed but never added to the total: there is no exchange rate offline. */
export const summarise = (list: Expense[], currency: string): MonthSummary => {
  const real = list.filter(e => !e.noSpend)
  const mine = real.filter(e => e.currency === currency)
  const by = new Map<string, number>()
  for (const e of mine) by.set(e.category, (by.get(e.category) ?? 0) + e.amount)
  return {
    spent: Math.round(mine.reduce((n, e) => n + e.amount, 0) * 100) / 100,
    byCategory: [...by].sort((a, b) => b[1] - a[1]),
    other: real.length - mine.length,
  }
}
