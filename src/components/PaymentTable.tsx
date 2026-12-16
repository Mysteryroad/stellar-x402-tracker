// A list of transfers, each linking to the block explorer.
import { EXPLORER_URL, TRACKED_ACCOUNTS } from "../config";
import { formatTime, formatUnits, shortAddress } from "../lib/format";
import { settledThrough, type TransferRow } from "../lib/summary";

export function AccountLink({ address }: { address: string }) {
  return (
    <a href={`${EXPLORER_URL}/account/${address}`} title={address} target="_blank" rel="noreferrer">
      <code>{shortAddress(address)}</code>
    </a>
  );
}

/** The label of the tracked account(s) this payment went through, without repeats. */
function settledLabel(row: TransferRow): string {
  const matches = TRACKED_ACCOUNTS.filter((account) => settledThrough(row, [account.address]));
  return [...new Set(matches.map((account) => account.label))].join("; ");
}

export function PaymentTable({ rows, empty }: { rows: TransferRow[]; empty: string }) {
  if (rows.length === 0) return <p className="muted">{empty}</p>;
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th className="num">Amount</th>
            <th>From</th>
            <th>To</th>
            <th>Settled through</th>
            <th>Transaction</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.hash}>
              <td>{formatTime(row.time)}</td>
              <td className="num">
                {formatUnits(row.transfer.units)} {row.transfer.token}
              </td>
              <td><AccountLink address={row.transfer.from} /></td>
              <td><AccountLink address={row.transfer.to} /></td>
              <td>{settledLabel(row)}</td>
              <td>
                <a href={`${EXPLORER_URL}/tx/${row.hash}`} title={row.hash} target="_blank" rel="noreferrer">
                  <code>{row.hash.slice(0, 8)}…</code>
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
