import { expect, it } from "vitest";
import { selectCustomerTrendAccounts } from "./customer-trend-accounts";

it("keeps the seven requested accounts in order without combining unrelated channels", () => {
  const accounts = selectCustomerTrendAccounts([
    "WAL-MART.COM", "TSC-RETAILS", "TRACTOR SUPPLY COMPANY", "TIRE DISCOUNTERS",
    "RKDS, LLC", "PRINCESS AUTO-DI", "PRINCESS AUTO", "TV HARDWARE DISTRIBUTION LLC",
    "FAMILY FARM & HOME, INC.", "MID-STATES DISTRIBUTING, LLC", "BOMGAARS SUPPLY, INC",
  ]);
  expect([...accounts.keys()]).toEqual([
    "MID-STATES DISTRIBUTING, LLC", "Family Farm & Home / TV", "PRINCESS AUTO",
    "RKDS, LLC", "TIRE DISCOUNTERS", "TRACTOR SUPPLY COMPANY", "WAL-MART.COM",
  ]);
  expect(accounts.get("Family Farm & Home / TV")).toEqual([
    "TV HARDWARE DISTRIBUTION LLC", "FAMILY FARM & HOME, INC.",
  ]);
  expect(accounts.get("TRACTOR SUPPLY COMPANY")).toEqual(["TRACTOR SUPPLY COMPANY"]);
  expect(accounts.get("PRINCESS AUTO")).toEqual(["PRINCESS AUTO"]);
});

it("does not offer accounts without source records", () => {
  expect(selectCustomerTrendAccounts(["BOMGAARS SUPPLY, INC"]).size).toBe(0);
});
