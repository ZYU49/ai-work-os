import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { analyticsCustomerName } from "./customer-groups";
import type { CustomerTrendData, CustomerTrendRow } from "./customer-trend-data";

type CustomerMonth = { customerName: string; year: number; month: number };
type AggregatedRow = Omit<CustomerTrendRow, "quantity" | "revenue"> & {
  quantity: Prisma.Decimal;
  revenue: Prisma.Decimal;
};

export async function getCustomerTrends(requestedCustomer?: string): Promise<CustomerTrendData | null> {
  return prisma.$transaction(async (db) => {
    // Source coverage is independent of whether the selected customer bought anything.
    const activity = await db.$queryRaw<CustomerMonth[]>`
      SELECT DISTINCT "customerName", EXTRACT(YEAR FROM "orderDate")::int AS year,
        EXTRACT(MONTH FROM "orderDate")::int AS month
      FROM "SalesRecord"
      ORDER BY year DESC, month DESC
    `;
    const latestYear = activity[0]?.year;
    if (!latestYear) return { customerName: "", customers: [], coverage: [], rows: [] };
    const window = activity.filter((row) => row.year >= latestYear - 2);
    const names = new Map<string, Set<string>>();
    const months = new Map<number, Set<number>>();
    for (const row of window) {
      const name = analyticsCustomerName(row.customerName);
      if (!names.has(name)) names.set(name, new Set());
      names.get(name)?.add(row.customerName);
      if (!months.has(row.year)) months.set(row.year, new Set());
      months.get(row.year)?.add(row.month);
    }
    const customers = [...names.keys()].sort((a, b) => a.localeCompare(b));
    const customerName = requestedCustomer ?? customers[0];
    const sourceNames = names.get(customerName);
    if (!sourceNames) return null;
    const start = new Date(Date.UTC(latestYear - 2, 0, 1));
    const rows = await db.$queryRaw<AggregatedRow[]>`
      SELECT EXTRACT(YEAR FROM "orderDate")::int AS year,
        EXTRACT(MONTH FROM "orderDate")::int AS month,
        sku, COALESCE(NULLIF(BTRIM(category), ''), 'Uncategorized') AS category,
        COALESCE(MAX(NULLIF(BTRIM("productName"), '')), '') AS description,
        SUM(quantity) AS quantity, SUM(revenue) AS revenue
      FROM "SalesRecord"
      WHERE "customerName" IN (${Prisma.join([...sourceNames])})
        AND "orderDate" >= ${start}
      GROUP BY 1, 2, 3, 4
      ORDER BY 1 DESC, 2 DESC, 3, 4
    `;
    return {
      customerName,
      customers,
      coverage: [...months].map(([year, covered]) => ({ year, months: [...covered].sort((a, b) => a - b) })),
      rows: rows.map((row) => ({ ...row, quantity: Number(row.quantity), revenue: Number(row.revenue) })),
    };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 20_000 });
}
