import { expect, test } from "vitest";
import type { Kind, Row, Transfer } from "./classify";
import { formatShare, formatUnits } from "./format";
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

test("concentration counts payments to the busiest recipients", () => {
  // 5 payments to r0, 4 to r1, and 1 each to r2...r10 = 18 payments, 11 recipients
  const sizes = [5, 4, ...Array<number>(9).fill(1)];
  const rows = sizes.flatMap((size, r) =>
    Array.from({ length: size }, (_, i) => row(`${r}-${i}`, { to: `r${r}` })),
  );
  expect(summarize(rows, ["FEE"], DAYS).concentration).toEqual({
    top2: 9,
    top10: 17,
    pairs: 11,
    repeatedPairs: 0,
  });
});

test("a pair repeats only with MORE than 10 payments, in the same direction", () => {
  const many = (name: string, size: number, change: Partial<Transfer> = {}) =>
    Array.from({ length: size }, (_, i) => row(`${name}-${i}`, change));
  const result = (rows: Row[]) => summarize(rows, ["FEE"], DAYS).concentration;

  expect(result(many("a", 10))).toMatchObject({ pairs: 1, repeatedPairs: 0 });
  expect(result(many("a", 11))).toMatchObject({ pairs: 1, repeatedPairs: 1 });
  const back = many("b", 5, { from: "shop", to: "ann" });
  expect(result([...many("a", 6), ...back])).toMatchObject({ pairs: 2, repeatedPairs: 0 });
});

test("concentration ignores XLM, self-payments and double copies", () => {
  const rows = [
    row("1"),
    row("1"),
    ...Array.from({ length: 11 }, (_, i) => row(`x${i}`, { token: "XLM" })),
    ...Array.from({ length: 11 }, (_, i) =>
      row(`s${i}`, { kind: "self-payment", from: "bob", to: "bob" }),
    ),
  ];
  expect(summarize(rows, ["FEE"], DAYS).concentration).toEqual({
    top2: 1,
    top10: 1,
    pairs: 1,
    repeatedPairs: 0,
  });
});

test("shares are shown as percentages, and never divide by zero", () => {
  expect(formatShare(1, 3)).toBe("33.3%");
  expect(formatShare(0, 0)).toBe("n/a");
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
