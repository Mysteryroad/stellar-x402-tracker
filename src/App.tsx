import { useMemo, useState } from "react";
import { DayChart } from "./components/DayChart";
import { ConcentrationPanel } from "./components/ConcentrationPanel";
import { HowIdentified } from "./components/HowIdentified";
import { AccountLink, Amount, PaymentTable } from "./components/PaymentTable";
import { AccountTag } from "./components/Tag";
import { Tile } from "./components/Tile";
import { TRACKED_ACCOUNTS } from "./config";
import { formatDay, formatTime, formatUnits, shortAddress } from "./lib/format";
import { summarize } from "./lib/summary";
import { useTracker } from "./useTracker";

const ALL = "all";
const number = (value: number) => value.toLocaleString("en-US");

export function App() {
  const { state, loading, refresh } = useTracker();
  const [filter, setFilter] = useState(ALL);

  const shown = TRACKED_ACCOUNTS.filter((a) => filter === ALL || a.address === filter);
  const summary = useMemo(() => {
    if (!state) return null;
    const rows = Object.values(state.results).flatMap((result) => result.data?.rows ?? []);
    const accounts = TRACKED_ACCOUNTS.map((a) => a.address);
    return summarize(rows, filter === ALL ? accounts : [filter], state.days);
  }, [state, filter]);

  // Everything the reader should know about the state of the data.
  const loaded = shown.flatMap((account) => {
    const data = state?.results[account.address]?.data;
    return data ? [{ account, data }] : [];
  });
  const problems = shown.flatMap((account) => {
    const result = state?.results[account.address];
    return result?.error ? [{ account, error: result.error, hasOldData: !!result.data }] : [];
  });
  // The oldest of the update times, so we never claim to be fresher than we are.
  const lastUpdated = loaded.map(({ data }) => data.fetchedAt).sort()[0];

  return (
    <main>
      <header>
        <div className="title">
          <h1>x402 payments on Stellar testnet</h1>
          <span className="badge">Testnet</span>
        </div>
        <p className="subtitle">Read-only dashboard of x402-shaped payments</p>
        <p>
          Small payments that look like they were made by apps and AI agents using x402, inferred
          from public blockchain data. <a href="#how">How payments are identified</a>
        </p>
      </header>

      <div className="controls">
        <label>
          Tracked account{" "}
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value={ALL}>All tracked accounts</option>
            {TRACKED_ACCOUNTS.map((a) => (
              <option key={a.address} value={a.address}>
                {a.label}: {shortAddress(a.address)} ({a.role})
              </option>
            ))}
          </select>
        </label>
        <button onClick={refresh} disabled={loading}>
          {loading ? "Loading…" : "Refresh"}
        </button>
        {state && lastUpdated && (
          <span className="muted">
            {formatDay(state.days[0])} to {formatDay(state.days[state.days.length - 1])} (UTC). Last
            updated {formatTime(lastUpdated)}
          </span>
        )}
      </div>

      {problems.map(({ account, error, hasOldData }) => (
        <p key={account.address} className="notice" role="alert">
          <strong>⚠ {shortAddress(account.address)} could not be updated.</strong> {error}{" "}
          {hasOldData
            ? "Showing the copy saved earlier."
            : "Its payments may be missing from the numbers below."}
        </p>
      ))}
      {loaded.map(
        ({ account, data }) =>
          data.incompleteBefore && (
            <p key={account.address} className="notice">
              <strong>⚠ Incomplete:</strong> {shortAddress(account.address)} is very busy, so its
              payments before {formatTime(data.incompleteBefore)} were not loaded.
            </p>
          ),
      )}

      {!state && <p role="status">Loading transactions from Stellar’s public testnet API…</p>}

      {state && summary && loaded.length > 0 && (
        <div className={loading ? "refreshing" : undefined}>
          <section className="tone-usdc">
            <h2>USDC payments</h2>
            <div className="tiles">
              <Tile label="Total USDC payments" value={number(summary.usdc.count)} />
              <Tile label="USDC volume" value={`${formatUnits(summary.usdc.units)} USDC`} />
              <Tile label="Distinct payers" value={number(summary.distinctPayers)} />
            </div>
            <DayChart title="USDC payments per day" unit="Payments" color="var(--usdc)" perDay={summary.usdc.perDay} />
          </section>

          <section className="tone-usdc">
            <h2>Top recipients of USDC</h2>
            {summary.topRecipients.length === 0 ? (
              <p className="muted">No USDC payments in this period.</p>
            ) : (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Recipient</th>
                      <th className="num">Payments</th>
                      <th className="num">Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.topRecipients.slice(0, 10).map((recipient) => (
                      <tr key={recipient.address}>
                        <td><AccountLink address={recipient.address} /></td>
                        <td className="num">{number(recipient.count)}</td>
                        <td className="num"><Amount units={recipient.units} token="USDC" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <ConcentrationPanel concentration={summary.concentration} total={summary.usdc.count} />

          <section className="tone-usdc">
            <h2>Latest 20 USDC payments</h2>
            <PaymentTable rows={summary.usdc.rows.slice(0, 20)} empty="No USDC payments in this period." />
          </section>

          <section className="tone-xlm">
            <h2>XLM, x402-shaped</h2>
            <p>XLM is Stellar’s own coin. These transfers are not included in any USDC number.</p>
            <div className="tiles">
              <Tile label="XLM transfers" value={number(summary.xlm.count)} />
              <Tile label="XLM volume" value={`${formatUnits(summary.xlm.units)} XLM`} />
            </div>
            <DayChart
              title="XLM, x402-shaped: transfers per day"
              unit="Transfers"
              color="var(--xlm)"
              perDay={summary.xlm.perDay}
            />
            <h3>Latest 5</h3>
            <PaymentTable rows={summary.xlm.rows.slice(0, 5)} empty="No XLM transfers in this period." />
          </section>

          <section className="tone-self">
            <h2>Self-payments (not counted above)</h2>
            <p>
              Here the payer and the recipient are the same account. No money changes hands, so these
              are not in any total, chart or ranking above.
            </p>
            <div className="tiles">
              <Tile
                label="USDC self-payments"
                value={number(summary.selfUsdc.count)}
                detail={`${formatUnits(summary.selfUsdc.units)} USDC`}
              />
              <Tile
                label="XLM self-payments"
                value={number(summary.selfXlm.count)}
                detail={`${formatUnits(summary.selfXlm.units)} XLM`}
              />
            </div>
            <h3>Latest 5 in USDC</h3>
            <PaymentTable rows={summary.selfUsdc.rows.slice(0, 5)} empty="No USDC self-payments in this period." />
          </section>

          <HowIdentified excluded={summary.excluded} />
        </div>
      )}

      <section>
        <h2>Tracked accounts</h2>
        <ul className="card accounts">
          {TRACKED_ACCOUNTS.map((a) => (
            <li key={a.address}>
              <AccountLink address={a.address} /> <AccountTag label={a.label} /> ({a.role})
            </li>
          ))}
        </ul>
        <p className="muted">
          The two Coinbase accounts work together on the same transactions, so choosing either one
          normally shows the same payments. Each payment is counted once.
        </p>
      </section>
    </main>
  );
}
