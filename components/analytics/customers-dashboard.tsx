"use client";

import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartCard } from "@/components/analytics/chart-card";
import { KpiCard } from "@/components/analytics/kpi-card";
import {
  buildCustomerTrend, findCustomerTrendItems, getPriorYtdTotals, salesMonths, sumSales,
  type CustomerTrendData, type SalesTotals,
} from "@/services/analytics/customer-trend-data";

const fieldClass = "h-9 min-w-0 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm font-normal text-zinc-950 shadow-sm";
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const quantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const signedMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", signDisplay: "exceptZero" });
const signedQuantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4, signDisplay: "exceptZero" });
const signedPercent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
const colors = ["#3454d1", "#177663", "#71717a"];

type Trend = ReturnType<typeof buildCustomerTrend>;

function TrendChart({ metric, trend, years, currentYear }: {
  metric: keyof SalesTotals;
  trend: Trend;
  years: number[];
  currentYear: number;
}) {
  const data = trend.map((point) => ({
    month: point.month,
    ...Object.fromEntries(years.map((year) => [year, point.byYear[year]?.[metric] ?? null])),
  }));
  return (
    <div className="h-72 min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 6, right: 20, bottom: 0, left: 2 }}>
          <CartesianGrid stroke="#e4e4e7" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} interval={0} />
          <YAxis width={47} axisLine={false} tickLine={false} tick={{ fontSize: 11 }} tickFormatter={(v: number) => (metric === "revenue" ? "$" : "") + compact.format(v)} />
          <Tooltip formatter={(value) => (metric === "revenue" ? money : quantity).format(Number(value))} />
          <Legend />
          {years.map((year) => (
            <Line key={year} dataKey={String(year)} name={String(year)}
              stroke={colors[currentYear - year]} strokeWidth={year === currentYear ? 2.5 : 1.75}
              strokeDasharray={currentYear - year === 2 ? "5 4" : undefined}
              dot={{ r: 2 }} connectNulls={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CustomersDashboard() {
  const [customer, setCustomer] = useState("");
  const [data, setData] = useState<CustomerTrendData | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [compare, setCompare] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sku, setSku] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (customer) params.set("customer", customer);
    void (async () => {
      try {
        const response = await fetch(`/api/analytics/customers?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Customer data unavailable");
        const result = await response.json() as CustomerTrendData;
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    })();
    return () => controller.abort();
  }, [customer, retry]);

  const active = data && (!customer || data.customerName === customer) ? data : null;
  const rows = active?.rows ?? [];
  const categories = [...new Set(rows.map((row) => row.category))].sort((a, b) => a.localeCompare(b));
  const matches = findCustomerTrendItems(rows, category, query);
  const products = new Map<string, string>();
  for (const row of matches) {
    if (!products.get(row.sku)) products.set(row.sku, row.description);
  }
  const selectedSku = products.has(sku) ? sku : "";
  const selectedRows = selectedSku ? matches.filter((row) => row.sku === selectedSku) : matches;
  const scope = [active?.customerName, category, selectedSku || (query.trim() ? `${products.size} matching SKUs` : category ? "" : "All Products")].filter(Boolean).join(" | ");

  const current = active?.coverage[0];
  const currentYear = current?.year ?? 0;
  const requestedYears = compare ? [currentYear - 2, currentYear - 1, currentYear] : [currentYear];
  const years = requestedYears.filter((year) => active?.coverage.some((entry) => entry.year === year));
  const lastMonth = current?.months.at(-1) ?? 0;
  const coverageLabel = requestedYears.map((year) => {
    const covered = active?.coverage.find((entry) => entry.year === year)?.months ?? [];
    if (!covered.length) return `${year}: No data`;
    const contiguous = covered.every((month, index) => month === index + 1);
    const last = salesMonths[covered.at(-1)! - 1];
    return `${year}: ${contiguous && covered.length > 1 ? `Jan–${last}` : covered.map((month) => salesMonths[month - 1]).join(", ")}`;
  }).join("  |  ");
  const trend = buildCustomerTrend(selectedRows, active?.coverage ?? [], years);
  const totals = sumSales(trend.flatMap((point) => point.byYear[currentYear] ?? []));
  const latest = trend[lastMonth - 1]?.byYear[currentYear];
  const hasMatches = selectedRows.length > 0;
  const historicalYtd = compare ? [currentYear - 1, currentYear - 2].map((year) => ({
    year,
    totals: hasMatches ? getPriorYtdTotals(trend, currentYear, lastMonth, year) : null,
  })) : [];

  function ytdComparison(metric: keyof SalesTotals) {
    const span = lastMonth > 1 ? `Jan-${salesMonths[lastMonth - 1]}` : "Jan";
    const isRevenue = metric === "revenue";
    return historicalYtd.map(({ year, totals: previousTotals }) => {
      const label = `${year} YTD (${span})`;
      if (!previousTotals) return { label, value: "N/A", detail: hasMatches ? "Incomplete month coverage" : undefined };
      const previous = previousTotals[metric];
      const value = (isRevenue ? money : quantity).format(previous);
      if (year !== currentYear - 1) return { label, value };
      const diff = totals[metric] - previous;
      const difference = (isRevenue ? signedMoney : signedQuantity).format(diff);
      const rate = previous > 0 ? signedPercent.format(diff / previous) : "rate N/A";
      return { label, value, detail: `YoY: ${difference} (${rate})` };
    });
  }

  return (
    <>
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1.2fr_auto]">
        <div className="grid gap-1 text-xs font-medium">
          <label htmlFor="trend-customer">Customer</label>
          <select id="trend-customer" className={fieldClass} value={customer || data?.customerName || ""} disabled={!data?.customers.length} onChange={(event) => {
            setError(false);
            setCustomer(event.target.value); setCategory(""); setQuery(""); setSku("");
          }}>
            {!data?.customers.length && <option value="">Select customer</option>}
            {data?.customers.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <label className="grid gap-1 text-xs font-medium">Search products
          <input className={fieldClass} type="search" placeholder="SKU, description or category" value={query} disabled={!current} onChange={(event) => {
            setQuery(event.target.value); setSku("");
          }} />
        </label>
        <div className="grid gap-1 text-xs font-medium">
          <label htmlFor="trend-category">Category</label>
          <select id="trend-category" className={fieldClass} value={category} disabled={!current} onChange={(event) => {
            setCategory(event.target.value); setSku("");
          }}>
            <option value="">All Categories</option>
            {categories.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div className="grid gap-1 text-xs font-medium">
          <label htmlFor="trend-product">Product</label>
          <select id="trend-product" className={fieldClass} value={selectedSku} disabled={!products.size} onChange={(event) => setSku(event.target.value)}>
            <option value="">{query.trim() ? "All Matching Products" : "All Products"}</option>
            {[...products].sort(([a], [b]) => a.localeCompare(b)).map(([id, description]) => (
              <option key={id} value={id}>{description ? `${id} | ${description}` : id}</option>
            ))}
          </select>
        </div>
        <div role="group" aria-label="Chart period" className="flex w-fit gap-1 rounded-md border border-zinc-200 bg-zinc-50 p-0.5">
          {([["This Year", false], ["3-Year Compare", true]] as const).map(([label, mode]) => (
            <button key={label} type="button" aria-pressed={compare === mode} onClick={() => setCompare(mode)}
              className={`min-h-8 whitespace-nowrap rounded px-2.5 text-xs font-medium ${compare === mode ? "bg-zinc-950 text-white" : "text-zinc-700 hover:bg-white"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {error ? <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
        Unable to load customer sales. <button type="button" className="font-medium underline" onClick={() => { setError(false); setRetry(retry + 1); }}>Retry</button>
      </div> : !active ? <p role="status" className="text-sm text-zinc-500">Loading customer sales...</p>
        : !current ? <p className="text-sm text-zinc-500">No sales data has been imported.</p>
        : <>
          <p className="text-xs text-zinc-600">{coverageLabel}</p>
          <div className="grid min-w-0 gap-3 sm:grid-cols-3">
            <KpiCard label={`${currentYear} YTD Sales`} value={hasMatches ? money.format(totals.revenue) : "N/A"}
              comparison={ytdComparison("revenue")} />
            <KpiCard label={`${currentYear} YTD Quantity`} value={hasMatches ? quantity.format(totals.quantity) : "N/A"}
              comparison={ytdComparison("quantity")} />
            <KpiCard label={`Latest Month (${salesMonths[lastMonth - 1]})`}
              value={hasMatches && latest ? money.format(latest.revenue) : "N/A"}
              detail={hasMatches && latest ? `${quantity.format(latest.quantity)} units` : undefined} />
          </div>
          {([["Sales Dollars", "revenue"], ["Quantity (Qty)", "quantity"]] as const).map(([title, metric]) => (
            <ChartCard key={metric} title={title} subtitle={scope}>
              {hasMatches ? <TrendChart metric={metric} trend={trend} years={years} currentYear={currentYear} />
                : <p className="py-10 text-center text-sm text-zinc-500">No matching products.</p>}
            </ChartCard>
          ))}
        </>}
    </>
  );
}
