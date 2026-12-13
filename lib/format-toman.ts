const nf = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 })

export const faNum = (n: number): string => nf.format(n)

export function toman(n: number): string {
  if (n >= 1_000_000) return `${nf.format(n / 1_000_000)} میلیون تومان`
  if (n >= 1_000) return `${nf.format(n / 1_000)} هزار تومان`
  return `${nf.format(n)} تومان`
}

export const surchargePercent = (coefficient: number): string =>
  `${nf.format(Math.round((coefficient - 1) * 100))}٪`
