// Turns classified rows into the numbers on the page. No network, no screen code.
import type { Row, Transfer } from "./classify";

/** A row that definitely has a transfer. */
export type TransferRow = Row & { transfer: Transfer };

export interface TokenSummary {
  count: number;
  units: bigint; // total amount, in smallest units
  rows: TransferRow[]; // newest first
  perDay: { day: string; count: number }[];
}

/** How much of the USDC activity comes from a few accounts. Counts payments, not amounts. */
export interface Concentration {
  top2: number; // payments received by the 2 busiest recipients
  top10: number;
  pairs: number; // different payer-recipient pairs
  repeatedPairs: number; // pairs with more than REPEAT_THRESHOLD payments
}

/** A pair "repeats" when it has MORE than this many payments in the period. */
export const REPEAT_THRESHOLD = 10;

export interface Summary {
  usdc: TokenSummary; // USDC and XLM are never added together
  xlm: TokenSummary;
  selfUsdc: TokenSummary; // self-payments are never in the totals above
  selfXlm: TokenSummary;
  distinctPayers: number; // USDC only
  topRecipients: { address: string; count: number; units: bigint }[]; // USDC only
  concentration: Concentration; // USDC only
  excluded: { otherToken: number; failed: number; notShaped: number; unreadable: number };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The days shown, oldest first, as "YYYY-MM-DD" in UTC. The last one is today. */
export function windowDays(now: Date, days: number): string[] {
  return Array.from({ length: days }, (_, i) =>
    new Date(now.getTime() - (days - 1 - i) * DAY_MS).toISOString().slice(0, 10),
  );
}

/** Was this transaction settled through (sent by, or fee paid by) one of these accounts? */
export function settledThrough(row: Row, accounts: string[]): boolean {
  return accounts.includes(row.feeAccount) || accounts.includes(row.sender);
}

export function summarize(allRows: Row[], accounts: string[], days: string[]): Summary {
  // One transaction can arrive from two tracked accounts. Keep one copy per hash.
  const unique = [...new Map(allRows.map((row) => [row.hash, row])).values()];
  const rows = unique
    .filter((row) => settledThrough(row, accounts) && days.includes(row.time.slice(0, 10)))
    .sort((a, b) => b.time.localeCompare(a.time));

  const pick = (kind: Row["kind"], token: Transfer["token"]): TokenSummary => {
    const matching = rows.filter(
      (row): row is TransferRow => row.kind === kind && row.transfer?.token === token,
    );
    return {
      count: matching.length,
      units: matching.reduce((sum, row) => sum + BigInt(row.transfer.units), 0n),
      rows: matching,
      perDay: days.map((day) => ({
        day,
        count: matching.filter((row) => row.time.startsWith(day)).length,
      })),
    };
  };
  const countKind = (kind: Row["kind"]) => rows.filter((row) => row.kind === kind).length;

  const usdc = pick("payment", "USDC");
  const recipients = topRecipients(usdc.rows);
  return {
    usdc,
    xlm: pick("payment", "XLM"),
    selfUsdc: pick("self-payment", "USDC"),
    selfXlm: pick("self-payment", "XLM"),
    distinctPayers: new Set(usdc.rows.map((row) => row.transfer.from)).size,
    topRecipients: recipients,
    concentration: concentration(usdc.rows, recipients),
    excluded: {
      otherToken: countKind("other-token"),
      failed: countKind("failed"),
      notShaped: countKind("not-x402-shaped"),
      unreadable: countKind("unreadable"),
    },
  };
}

function concentration(
  rows: TransferRow[],
  recipients: Summary["topRecipients"], // busiest first
): Concentration {
  const receivedByTop = (n: number) =>
    recipients.slice(0, n).reduce((sum, recipient) => sum + recipient.count, 0);

  const pairs = new Map<string, number>();
  for (const { transfer } of rows) {
    const pair = `${transfer.from} ${transfer.to}`;
    pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
  }
  return {
    top2: receivedByTop(2),
    top10: receivedByTop(10),
    pairs: pairs.size,
    repeatedPairs: [...pairs.values()].filter((count) => count > REPEAT_THRESHOLD).length,
  };
}

/** Recipients with the most payments first; ties go to the larger amount. */
function topRecipients(rows: TransferRow[]): Summary["topRecipients"] {
  const totals = new Map<string, { address: string; count: number; units: bigint }>();
  for (const { transfer } of rows) {
    const entry = totals.get(transfer.to) ?? { address: transfer.to, count: 0, units: 0n };
    entry.count += 1;
    entry.units += BigInt(transfer.units);
    totals.set(transfer.to, entry);
  }
  return [...totals.values()].sort(
    (a, b) => b.count - a.count || (b.units > a.units ? 1 : b.units < a.units ? -1 : 0),
  );
}
