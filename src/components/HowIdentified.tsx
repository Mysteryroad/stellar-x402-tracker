// The honesty section: what these numbers are, and what they are not.
import { COINBASE_SOURCE_URL, MAX_PAGES, PAGE_SIZE, WINDOW_DAYS } from "../config";
import type { Summary } from "../lib/summary";

export function HowIdentified({ excluded }: { excluded: Summary["excluded"] }) {
  return (
    <section id="how" className="card">
      <h2>How payments are identified</h2>
      <p>
        These are <strong>x402-shaped payments inferred from on-chain data, settled through these
        accounts</strong>. The blockchain has no “x402” label, so we cannot prove that any single
        payment was made with x402.
      </p>
      <p>A transaction counts as x402-shaped when all of these are true:</p>
      <ul>
        <li>one of the tracked accounts sent it or paid its network fee;</li>
        <li>it is one direct token transfer, wrapped so that another account pays the fee;</li>
        <li>the payer approved it with a signature, but did not send it or pay the fee.</li>
      </ul>
      <p>
        Other apps that cover their users’ fees can look the same. The Coinbase accounts come from{" "}
        <a href={COINBASE_SOURCE_URL} target="_blank" rel="noreferrer">
          Coinbase’s own list of supported networks and signers
        </a>
        . We found no public source naming the owner of the account marked “Likely x402, not
        confirmed”.
      </p>
      <h3>What is left out, and why</h3>
      <ul>
        <li><strong>Self-payments:</strong> paying yourself is not a purchase. They are listed separately above.</li>
        <li><strong>XLM:</strong> a different currency, so it has its own section and is never added to USDC.</li>
        <li><strong>Other tokens ({excluded.otherToken}):</strong> x402-shaped, but we cannot judge what these test tokens represent.</li>
        <li><strong>Failed transactions ({excluded.failed}):</strong> no money moved.</li>
        <li><strong>Other transactions ({excluded.notShaped}):</strong> they do not match the rules above.</li>
        {excluded.unreadable > 0 && (
          <li><strong>Unreadable ({excluded.unreadable}):</strong> this page could not decode them.</li>
        )}
      </ul>
      <h3>Limits</h3>
      <ul>
        <li>This is testnet: the tokens have no real value, and much of the activity is probably testing.</li>
        <li>Only these accounts are tracked, so this is not all x402 activity on Stellar.</li>
        <li>
          It covers {WINDOW_DAYS} days in UTC, including today, and reads at most{" "}
          {(MAX_PAGES * PAGE_SIZE).toLocaleString("en-US")} transactions per account. If that limit is
          reached, a warning appears at the top.
        </li>
      </ul>
    </section>
  );
}
