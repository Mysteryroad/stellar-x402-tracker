# Step A findings: is this account an x402 fee-payer?

Checked on 2026-12-16 at 06:20 UTC, Stellar **testnet** only.
Repeat it with `npm install`, then `npm run step-a`. The script always reads the
newest transactions, so later runs will give different numbers.

Unless another date is given, every count below is as of that check and covers the account's
latest 500 transactions, 2026-12-08 15:07 to 2026-12-16 05:44 UTC (about 7.6 days, not the
dashboard's 7-day window).

## Short answer (as of 2026-12-16, latest 500 transactions)

| Part of the assumption | Verdict |
| --- | --- |
| The account is a fee-payer | **Supported.** It paid the fee in 500 of 500 transactions, always for someone else's transaction. |
| It mostly pays for USDC transfers | **Supported.** 447 of 500 (89.4%). See the warning about self-payments. |
| Those transfers are x402 payments | **Likely, not proven.** They have the shape of x402 payments, but the blockchain has no "x402" label. |
| It belongs to an x402 facilitator | **Not verified.** We found no public source that names this account. |

## Words used here

- **Fee-bump**: a wrapper around a transaction that lets another account pay its network fee.
- **Facilitator**: a service that checks an x402 payment and submits it to the blockchain.
- **Contract**: a program on the blockchain. USDC payments here are calls to the `transfer` function of the USDC contract.

## Which API we used

**Horizon**, at `https://horizon-testnet.stellar.org`, using
`/accounts/{account}/transactions`. It is public and needs no key.

- It can list transactions by account. Stellar RPC, the newer API, is generally
  preferred for new projects, but it has no "transactions for this account" lookup
  and typically keeps only about 7 days of history.
- **Does it include transactions where the account only paid the fee? Yes.**
  The documentation pages we read do not say so, so we checked two other ways:
  1. Horizon's source code (`ParticipantsForTransaction` in
     [participants_processor.go](https://github.com/stellar/stellar-horizon/blob/main/internal/ingest/processors/participants_processor.go))
     adds the fee account of every fee-bump to the transaction's participants.
  2. In the live data, all 500 results were fee-bumps with this account as fee
     account. It was the source account of none of them.

## Results

- Total checked: **500**
- Dates covered: **2026-12-08 15:07 UTC to 2026-12-16 05:44 UTC** (about 7.6 days)
- **(a)** Fee-bump with a `transfer` on testnet USDC: **447 (89.4%)**
- **(b)** Anything else: **53 (10.6%)**
- Failed transactions: 0 (we asked Horizon to include them)

**What is in group (b):** one thing only. All 53 are `transfer` calls on
`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`, the testnet contract for
XLM, Stellar's own coin. They have the same shape as the USDC ones. Stellar's docs say
x402 supports any token that follows the SEP-41 standard, so these may be x402
payments made in XLM.

### Sample transactions

Group (a):

- `f370dcce1592075be6aadbebd872ddb707efde2450799af4e145b4e5524103e3`
- `4a95d2311712adb917ebd8a620a02d0760932a1ad0866e5d9d952e945ae9b83e`
- `e7135d6bf6db891e0dfa9ae9ffa0c17821eae48eb0e51ff19a53773fb4432b10`
- `564bc5e27ac3c9465e5ba02eae94fc25f053c0d5f3fe15d0944b5ebbf7d3a0d4`
- `3911f4b2eddf3b0d5556eb2889608bfb2394a24613c0d4926b736a000e75aec3`

Group (b):

- `4be1e38f90f72451124f40941b262025c850460166b32ad388684d747a88edc2`
- `7320d2e5eec313124f2969f6d61d08e67105e682b72fa52caf9b17a3d179d8a9`
- `e5b632dbfba3308f509b099b6e6928c4ba90c195013c1294e20bff578ffe9f3e`
- `7311a4eb5e59d02d6a6da285583acd5f9008b1e70bf62f232f36920fea227b76`
- `d22e810e15ad17f62a9a378d1e67b5a0c0851ccce450423af178fbe64df0057e`

### Warning: most of the USDC transfers are one account paying itself

As of 2026-12-16, in the latest 500 transactions (from 2026-12-08 15:07 UTC), 280 of the 447
USDC transfers are
`GBZXNGUECZQLZK5QZ6KFVHXMIA2HRSZG7USZ2WCIUUWXTMZLK43ZOT4X` sending 0.0001 USDC to
itself. We don't know why; automated testing is one possible reason.

Without them, 167 of the remaining 220 transactions in that same period are USDC transfers (**75.9%**). That is still
"mostly", but a dashboard that counts everything would greatly overstate real activity.

## Why "likely x402" and not "definitely x402"

In all 500 transactions the payer signed a permission slip (an "authorization entry")
and a different account sent the transaction. Stellar's x402 docs describe payments
working this way. But any app that sponsors fees could produce the same shape. The
x402 conversation itself happens over the web and leaves no label on the blockchain.

## What we could not verify

- **Who owns the account.** It has no name or website set on the blockchain.
- **Whether it is OpenZeppelin's facilitator** ("Built on Stellar"). Its information
  page needs an API key, and we used none.
- **Why the self-payments happen**, or whether any payment bought something real.
- **Older behaviour.** As of 2026-12-16, the account's history in Horizon goes back to 2026-03-06. We
  only checked the latest 500 transactions.

It is **not** one of the accounts listed by Coinbase's public facilitator (next section).

## Useful for the next step

Coinbase's facilitator publishes its Stellar accounts at
<https://x402.org/facilitator/supported>. One of them,
`GC5OLUZ4WANPN6VT7YGTK2SRMZG762KOVKJXHWIO4K57UBASO2FMNRET`, paid the fee in all 50
recent transactions we looked at on 2026-12-16: 49 USDC transfers and 1 transfer of another
token. We did not record the exact period those 50 cover.
That gives us an account with a **published** link to x402, which is stronger evidence
than we have for the candidate.

Stellar's docs say testnet is reset 2 to 4 times a year, which erases accounts and
history. No more resets are scheduled for 2026, and 2027 dates are not announced.

## How we double-checked

- A separate throwaway check used Horizon's own decoding instead of the Stellar
  library. It got the same result: 447 and 53, with no duplicates.
- The example transaction `81b0725a...` is what you described: this account paid the
  fee, and the inner transaction moved 0.01 USDC.

## Limits of the script

It looks at the contract call made directly by each transaction. A USDC transfer made
*inside* another contract's call would land in group (b). That did not happen here.
