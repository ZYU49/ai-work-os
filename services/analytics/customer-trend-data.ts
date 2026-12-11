export type SalesTotals = { revenue: number; quantity: number };
export type CustomerTrendRow = SalesTotals & {
  year: number;
  month: number;
  sku: string;
  category: string;
  description: string;
};
export type MonthCoverage = { year: number; months: number[] };
export type CustomerTrendData = {
  customerName: string;
  customers: string[];
  coverage: MonthCoverage[];
  rows: CustomerTrendRow[];
};

export const salesMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function findCustomerTrendItems(rows: CustomerTrendRow[], category: string, query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (category && row.category !== category) return false;
    const text = [row.sku, row.description, row.category].join(" ").toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

export function sumSales(rows: SalesTotals[]): SalesTotals {
  return rows.reduce((sum, row) => ({
    revenue: sum.revenue + row.revenue,
    quantity: sum.quantity + row.quantity,
  }), { revenue: 0, quantity: 0 });
}

export function buildCustomerTrend(rows: CustomerTrendRow[], coverage: MonthCoverage[], years: number[]) {
  const groups = new Map<string, SalesTotals[]>();
  for (const row of rows) {
    const key = `${row.year}-${row.month}`;
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  const available = new Map(coverage.map((entry) => [entry.year, new Set(entry.months)]));
  return salesMonths.map((month, index) => ({
    month,
    byYear: Object.fromEntries(years.map((year) => [
      year,
      available.get(year)?.has(index + 1)
        ? sumSales(groups.get(`${year}-${index + 1}`) ?? [])
        : null,
    ])),
  }));
}

export function getPriorYtdTotals(
  trend: ReturnType<typeof buildCustomerTrend>,
  currentYear: number,
  lastMonth: number,
  priorYear = currentYear - 1,
): SalesTotals | null {
  const period = trend.slice(0, lastMonth);
  if (lastMonth < 1 || period.length !== lastMonth) return null;
  const prior: SalesTotals[] = [];
  for (const { byYear } of period) {
    const previous = byYear[priorYear];
    if (!previous || !byYear[currentYear]) return null;
    prior.push(previous);
  }
  return sumSales(prior);
}
