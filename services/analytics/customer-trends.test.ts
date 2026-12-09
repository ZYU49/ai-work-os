import { describe, expect, it } from "vitest";
import { buildCustomerTrend, findCustomerTrendItems, type CustomerTrendRow } from "./customer-trend-data";

const coverage = [{ year: 2025, months: [1, 11] }, { year: 2026, months: [1, 2, 11] }];
const rows: CustomerTrendRow[] = [
  { year: 2026, month: 11, sku: "A", category: "Trailer Tires", description: "Tire A", revenue: 12.34, quantity: 2 },
  { year: 2026, month: 11, sku: "A", category: "Other", description: "Tire A", revenue: 5, quantity: 1 },
  { year: 2026, month: 11, sku: "B", category: "Trailer Assemblies", description: "Trailer Wheel", revenue: 100, quantity: 4 },
  { year: 2025, month: 11, sku: "B", category: "Trailer Assemblies", description: "Trailer Wheel", revenue: -20, quantity: -1 },
];

describe("customer trends", () => {
  it("sums sales and Qty, preserving credits, and distinguishes covered zeros from absent months", () => {
    const trend = buildCustomerTrend(rows, coverage, [2024, 2025, 2026]);
    expect(trend[0]).toEqual({ month: "Jan", byYear: { 2024: null, 2025: { revenue: 0, quantity: 0 }, 2026: { revenue: 0, quantity: 0 } } });
    expect(trend[10].byYear).toEqual({ 2024: null, 2025: { revenue: -20, quantity: -1 }, 2026: { revenue: 117.34, quantity: 7 } });
    expect(trend[11].byYear).toEqual({ 2024: null, 2025: null, 2026: null });
  });

  it("applies both category and search before calculating totals, without double counting a SKU", () => {
    expect(findCustomerTrendItems(rows, "Trailer Tires", "a tire")).toEqual([rows[0]]);
    expect(findCustomerTrendItems(rows, "", "trailer wheel")).toEqual([rows[2], rows[3]]);
    const a = findCustomerTrendItems(rows, "", "A").filter(row => row.sku === "A");
    expect(buildCustomerTrend(a, coverage, [2026])[10].byYear[2026]).toEqual({ revenue: 17.34, quantity: 3 });
  });
});
