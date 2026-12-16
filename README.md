# x402 payments on Stellar testnet

A public, read-only dashboard of payments on the Stellar **test network** that look like
they were made with [x402](https://developers.stellar.org/docs/build/agentic-payments/x402),
a way for apps and AI agents to pay for web services one request at a time.

**Who it's for:** people building or following agent payments on Stellar who want to see
activity without reading raw blockchain data.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer. In this folder, run:

```
npm install; npm run dev
```

Then open the address it prints, normally <http://localhost:5173/stellar-x402-tracker/>. Press `Ctrl+C` to stop.
There are no keys, accounts or settings to fill in.

| Command | What it does |
| --- | --- |
| `npm test` | Checks the counting rules against saved real transactions |
| `npm run build` | Makes the finished site in `dist/` |
| `npm run step-a -- <account>` | Prints a fee-payer check for one account |

## Publishing

Each change to `main` is tested, built and published to GitHub Pages by
[`.github/workflows/pages.yml`](.github/workflows/pages.yml). If a test fails, nothing is published.
If you rename or fork the repository under another name, change `base` in `vite.config.ts` to match.

## What it shows

For the last 7 days (UTC, including today), for all tracked accounts or just one:

- number of USDC payments, payments per day, USDC volume, distinct payers and top recipients;
- the latest 20 USDC payments, with links to the block explorer;
- XLM transfers of the same shape, in their own section;
- self-payments (payer = payee), in their own section.

## How it counts

The blockchain has no "x402" label. These are **x402-shaped payments inferred from on-chain
data, settled through the tracked accounts**. A transaction counts when:

1. a tracked account sent it or paid its fee;
2. it succeeded, and is one direct token transfer inside a fee-bump (a wrapper that lets
   another account pay the network fee);
3. the payer approved it with a signature, but neither sent it nor paid the fee.

USDC and XLM are never added together. Self-payments, failed transactions and other tokens
are never in the payment totals. A transaction that touches two tracked accounts counts once.

## Tracked accounts

They are listed in [`src/config.ts`](src/config.ts). To track another one, add it there.

- Two accounts published by [Coinbase's x402 facilitator](https://x402.org/facilitator/supported).
  They work as a pair on the same transactions ([check](docs/step-b-coinbase-accounts.md)).
- One account labelled "Likely x402, not confirmed". Its owner is unknown
  ([check](docs/step-a-findings.md)).

## Limits

- It cannot prove that a payment used x402. Other apps that cover users' fees can look the same.
- It tracks three accounts, not all x402 activity on Stellar.
- Testnet tokens have no real value, and much of the activity is probably testing.
- It reads at most 2,000 transactions per account, and shows a warning if that is not enough.
- It depends on Stellar's free public Horizon service. If that is down, so is new data.
- Testnet is wiped a few times a year. After that, history starts again from zero.
- A USDC transfer made inside another contract's call is not counted.

## Unfinished or mocked

- **Mocked:** nothing on the page. All numbers come from live testnet data. Only the tests use
  saved or made-up data.
- **Not done:** the Coinbase accounts were copied on 2026-12-16 and do not update themselves,
  because Coinbase's page does not let other websites read it. Check it now and then.
- **Not done:** no history beyond 7 days, and no automatic refresh. Use the Refresh button.

## Where things are

| File | Job |
| --- | --- |
| `src/config.ts` | Tracked accounts and limits |
| `src/lib/classify.ts` | Decides what each transaction is |
| `src/lib/loadAccount.ts` | Downloads and caches transactions |
| `src/lib/summary.ts` | Adds up the numbers |
| `src/App.tsx`, `src/components/` | The page |

MIT licensed.
