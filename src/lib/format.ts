// Small helpers that turn raw values into readable text.

/** USDC and XLM both have 7 decimals: 100000 units = 0.01. Never rounds. */
export function formatUnits(units: bigint | string): string {
  const digits = BigInt(units).toString().padStart(8, "0");
  const whole = BigInt(digits.slice(0, -7)).toLocaleString("en-US");
  const decimals = digits.slice(-7).replace(/0+$/, "").padEnd(2, "0"); // at least 2 decimals
  return `${whole}.${decimals}`;
}

/** (1, 3) becomes "33.3%" */
export const formatShare = (part: number, whole: number) =>
  whole === 0 ? "n/a" : `${((part / whole) * 100).toFixed(1)}%`;

/** "GC6CSX…YN3K" */
export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

/** "2026-12-16 05:44 UTC" */
export const formatTime = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;

/** "2026-12-16" becomes "Dec 16" */
export const formatDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
