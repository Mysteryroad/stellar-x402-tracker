import { expect, test } from "vitest";
import type { Kind, Row, Transfer } from "./classify";
import { formatUnits } from "./format";
import { summarize, windowDays } from "./summary";

const DAYS = ["2026-12-15", "2026-12-16"];

// A made-up payment; each test changes only what it cares about.
function row(hash: string, change: Partial<Transfer> & { kind?: Kind; time?: string } = {}): Row {
  const { kind = "payment", time = "2026-12-16T10:00:00Z", ...transfer } = change;
  return {
    hash,
    time,
    kind,
    feeAccount: "FEE",
    sender: "SENDER",
    transfer: { from: "ann", to: "shop", token: "USDC", units: "100000", ...transfer },
  };
}

test("a transaction seen through two tracked accounts counts once", () => {
  const result = summarize([row("1"), row("1")], ["FEE", "SENDER"], DAYS);
  expect(result.usdc.count).toBe(1);
  expect(result.usdc.units).toBe(100000n);
});

test("USDC and XLM are never added together", () => {
  const result = summarize([row("1"), row("2", { token: "XLM", units: "7" })], ["FEE"], DAYS);
  expect(result.usdc).toMatchObject({ count: 1, units: 100000n });
  expect(result.xlm).toMatchObject({ count: 1, units: 7n });
});

test("self-payments stay out of every payment number", () => {
  const self = row("1", { kind: "self-payment", from: "bob", to: "bob" });
  const result = summarize([self], ["FEE"], DAYS);
  expect(result.usdc.count).toBe(0);
  expect(result.distinctPayers).toBe(0);
  expect(result.topRecipients).toEqual([]);
  expect(result.selfUsdc.count).toBe(1);
});

test("the account filter matches the fee-payer or the sender only", () => {
  expect(summarize([row("1")], ["FEE"], DAYS).usdc.count).toBe(1);
  expect(summarize([row("1")], ["SENDER"], DAYS).usdc.count).toBe(1);
  expect(summarize([row("1")], ["shop"], DAYS).usdc.count).toBe(0);
});

test("payments are grouped by UTC day, and older ones are left out", () => {
  const rows = [
    row("1"),
    row("2", { time: "2026-12-15T23:59:59Z" }),
    row("3", { time: "2026-12-14T23:59:59Z" }),
  ];
  expect(summarize(rows, ["FEE"], DAYS).usdc.perDay).toEqual([
    { day: "2026-12-15", count: 1 },
    { day: "2026-12-16", count: 1 },
  ]);
});

test("recipients are ranked by number of payments", () => {
  const rows = [row("1", { to: "big", units: "999" }), row("2"), row("3")];
  const result = summarize(rows, ["FEE"], DAYS).topRecipients;
  expect(result[0]).toEqual({ address: "shop", count: 2, units: 200000n });
});

test("the window ends today (UTC)", () => {
  expect(windowDays(new Date("2026-12-16T00:30:00Z"), 2)).toEqual(DAYS);
});

test("amounts use 7 decimals and are never rounded", () => {
  expect(formatUnits("100000")).toBe("0.01");
  expect(formatUnits("1000")).toBe("0.0001");
  expect(formatUnits("1")).toBe("0.0000001");
  expect(formatUnits("12345000000")).toBe("1,234.50");
  expect(formatUnits(0n)).toBe("0.00");
});
