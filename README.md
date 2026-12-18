# x402 payments on Stellar testnet

A public, read-only dashboard of payments on the Stellar **test network** that look like
they were made with [x402](https://developers.stellar.org/docs/build/agentic-payments/x402),
a way for apps and AI agents to pay for web services one request at a time.

**Who it's for:** teams, facilitator operators and analysts following agent payments on Stellar;
see [Who is this for?](#who-is-this-for) below.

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
- concentration: the share of USDC payments going to the 2 and 10 busiest recipients, and how
  many payer-recipient pairs repeat more than 10 times;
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

## Proof on Stellar

**This project reads public Stellar testnet data. It deploys no contract of its own, and it
never signs or sends a transaction.** Everything below was made by other people and services.

**Testnet USDC contract** (not ours):
[`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA)

**Tracked accounts** (not ours):

| Account | Label |
| --- | --- |
| [`GC6CSXBV4C6RL3HEDTW57KXYXSSXKAWKGYDEOSATXM3XNKXSR2VRYN3K`](https://stellar.expert/explorer/testnet/account/GC6CSXBV4C6RL3HEDTW57KXYXSSXKAWKGYDEOSATXM3XNKXSR2VRYN3K) | Published Coinbase facilitator account (sends the transactions) |
| [`GC5OLUZ4WANPN6VT7YGTK2SRMZG762KOVKJXHWIO4K57UBASO2FMNRET`](https://stellar.expert/explorer/testnet/account/GC5OLUZ4WANPN6VT7YGTK2SRMZG762KOVKJXHWIO4K57UBASO2FMNRET) | Published Coinbase facilitator account (pays the fees) |
| [`GA6THKUY2XJZOBRFMEQMMEADSCQLCZ2QMQWAWMMDXBTE7SARKAXVH7TL`](https://stellar.expert/explorer/testnet/account/GA6THKUY2XJZOBRFMEQMMEADSCQLCZ2QMQWAWMMDXBTE7SARKAXVH7TL) | Likely x402, not confirmed (pays the fees) |

**Six transactions the dashboard showed on 2026-12-16** (times in UTC):

| Transaction | Time | Amount | Sent by | Fee paid by |
| --- | --- | --- | --- | --- |
| [`5aec4a4a00e90985843556e891940597d539b6afdae2008ba63aee5c47463cd0`](https://stellar.expert/explorer/testnet/tx/5aec4a4a00e90985843556e891940597d539b6afdae2008ba63aee5c47463cd0) | 07:23 | 0.01 USDC | `GC6CSX…` (tracked) | `GC5OLU…` (tracked) |
| [`29da352cf1e4d35393e34de583f9fa2a108b205c6d9ef6614a76f5771b6fad1e`](https://stellar.expert/explorer/testnet/tx/29da352cf1e4d35393e34de583f9fa2a108b205c6d9ef6614a76f5771b6fad1e) | 06:38 | 0.01 USDC | `GC6CSX…` (tracked) | `GC5OLU…` (tracked) |
| [`52a459bd74a56da43f6e1492f40f1e84c28862688fb9e02d294b4d6c9e5e998f`](https://stellar.expert/explorer/testnet/tx/52a459bd74a56da43f6e1492f40f1e84c28862688fb9e02d294b4d6c9e5e998f) | 05:20 | 1.0890817 USDC | `GC6CSX…` (tracked) | `GC5OLU…` (tracked) |
| [`fcb6d272b6c73bcd3f742884b0846c08f60c014e3b81f71d370655ce2543d680`](https://stellar.expert/explorer/testnet/tx/fcb6d272b6c73bcd3f742884b0846c08f60c014e3b81f71d370655ce2543d680) | 08:16 | 0.01 USDC | another account | `GA6THK…` (tracked) |
| [`f370dcce1592075be6aadbebd872ddb707efde2450799af4e145b4e5524103e3`](https://stellar.expert/explorer/testnet/tx/f370dcce1592075be6aadbebd872ddb707efde2450799af4e145b4e5524103e3) | 05:44 | 0.01 USDC | another account | `GA6THK…` (tracked) |
| [`4be1e38f90f72451124f40941b262025c850460166b32ad388684d747a88edc2`](https://stellar.expert/explorer/testnet/tx/4be1e38f90f72451124f40941b262025c850460166b32ad388684d747a88edc2) | 03:57 | **6.50 XLM** | another account | `GA6THK…` (tracked) |

The two Coinbase accounts appear together on each of their transactions: one sends, the other
pays. The dashboard covers only the last 7 days, so these will drop off the page, but the
explorer links keep working until testnet is next reset.

To see how the dashboard's totals match our earlier checks, read
[docs/reconciliation.md](docs/reconciliation.md).

## Who is this for?

Teams building x402-enabled APIs and agent wallets on Stellar can use this
dashboard to see what small agent-style payments look like on Stellar testnet
today: how many there are per day, how much USDC moves, and how concentrated
the activity is among a few recipients, before deciding what to build or
support. Facilitator operators can compare their own settled payments with what
the public chain shows by adding their account to src/config.ts and running
their own copy. Ecosystem analysts and grant reviewers get a neutral, checkable
view that states what it cannot prove, instead of a headline number.

## Limits

- It cannot prove that a payment used x402. Other apps that cover users' fees can look the same.
- It tracks three accounts, not all x402 activity on Stellar.
- Testnet tokens have no real value, and much of the activity is probably testing. The
  Concentration panel gives a hint of this, not proof.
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
