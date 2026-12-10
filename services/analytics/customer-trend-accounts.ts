import { analyticsCustomerName } from "./customer-groups";

const focusAccounts = [
  "MID-STATES DISTRIBUTING, LLC",
  "Family Farm & Home / TV",
  "PRINCESS AUTO",
  "RKDS, LLC",
  "TIRE DISCOUNTERS",
  "TRACTOR SUPPLY COMPANY",
  "WAL-MART.COM",
  "DIRECT DISTRIBUTORS, INC",
];

export function selectCustomerTrendAccounts(sourceNames: Iterable<string>) {
  const accounts = new Map(focusAccounts.map((name) => [name, [] as string[]]));
  for (const sourceName of new Set(sourceNames)) {
    accounts.get(analyticsCustomerName(sourceName))?.push(sourceName);
  }
  return new Map([...accounts].filter(([, names]) => names.length));
}
