// A list of transfers, each linking to the block explorer.
import { EXPLORER_URL, TRACKED_ACCOUNTS } from "../config";
import { formatTime, formatUnits, shortAddress } from "../lib/format";
import { settledThrough, type TransferRow } from "../lib/summary";
import { AccountTag } from "./Tag";

export function AccountLink({ address }: { address: string }) {
  return (
    <a href={`${EXPLORER_URL}/account/${address}`} title={address} target="_blank" rel="noreferrer">
      <code>{shortAddress(address)}</code>
    </a>
  );
}

/** An amount with its token as a small tag, in the same colour wherever that token appears. */
export function Amount({ units, token }: { units: bigint | string; token: string }) {
  return (
    <>
      {formatUnits(units)} <span className={`tag token tone-${token.toLowerCase()}`}>{token}</span>
    </>
  );
}

/** The label of the tracked account(s) this payment went through, without repeats. */
function settledLabels(row: TransferRow): string[] {
  const matches = TRACKED_ACCOUNTS.filter((account) => settledThrough(row, [account.address]));
  return [...new Set(matches.map((account) => account.label))];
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
                <Amount units={row.transfer.units} token={row.transfer.token} />
              </td>
              <td><AccountLink address={row.transfer.from} /></td>
              <td><AccountLink address={row.transfer.to} /></td>
              <td className="tags">
                {settledLabels(row).map((label) => <AccountTag key={label} label={label} />)}
              </td>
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
