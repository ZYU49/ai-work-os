import { describe, expect, it } from "vitest";
import { buildCustomerTrend, findCustomerTrendItems, getPriorYtdTotals, type CustomerTrendRow } from "./customer-trend-data";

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

  it("uses the same covered months for prior YTD and excludes extra prior months", () => {
    const months = Array.from({ length: 11 }, (_, i) => i + 1);
    const filtered = rows.filter((row) => row.sku === "B");
    const priorDecember = { ...filtered[1], month: 12, revenue: 300, quantity: 10 };
    const trend = buildCustomerTrend([...filtered, priorDecember], [
      { year: 2026, months }, { year: 2025, months: [...months, 12] },
    ], [2025, 2026]);
    expect(getPriorYtdTotals(trend, 2026, 11)).toEqual({ revenue: -20, quantity: -1 });
  });

  it("distinguishes a complete period with no sales from incomplete source coverage", () => {
    const covered = buildCustomerTrend([], [
      { year: 2026, months: [1, 2] }, { year: 2025, months: [1, 2] },
    ], [2025, 2026]);
    expect(getPriorYtdTotals(covered, 2026, 2)).toEqual({ revenue: 0, quantity: 0 });
    expect(getPriorYtdTotals(covered, 2026, 0)).toBeNull();
    const incomplete = buildCustomerTrend(rows, coverage, [2025, 2026]);
    expect(getPriorYtdTotals(incomplete, 2026, 11)).toBeNull();
  });

  it("compares the second prior year through the same cutoff, independent of last year's coverage", () => {
    const completeYear = Array.from({ length: 12 }, (_, index) => index + 1);
    const november = { ...rows[0], year: 2024 };
    const december = { ...november, month: 12, revenue: 500, quantity: 40 };
    const trend = buildCustomerTrend([november, december], [
      { year: 2026, months: completeYear.slice(0, 11) },
      { year: 2025, months: [1] },
      { year: 2024, months: completeYear },
    ], [2024, 2025, 2026]);
    expect(getPriorYtdTotals(trend, 2026, 11)).toBeNull();
    expect(getPriorYtdTotals(trend, 2026, 11, 2024)).toEqual({ revenue: 12.34, quantity: 2 });
  });
});
