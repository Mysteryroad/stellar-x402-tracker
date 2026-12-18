# Step B data check: Coinbase's two published accounts

Checked on 2026-12-16 at 06:53 UTC, Stellar **testnet** only.

Source: the `stellar:*` entry under `signers` at <https://x402.org/facilitator/supported>.

Repeat it with `npm run step-a -- <account>`.

## Result for the latest 500 transactions of each account

As of 2026-12-16. Both cover 2026-12-12 13:41 UTC to 2026-12-16 06:38 UTC.

| | `GC6CSXBV4C6RL3HEDTW57KXYXSSXKAWKGYDEOSATXM3XNKXSR2VRYN3K` (first listed) | `GC5OLUZ4WANPN6VT7YGTK2SRMZG762KOVKJXHWIO4K57UBASO2FMNRET` (second listed) |
| --- | --- | --- |
| Paid the fee | 0 | 500 |
| Was the sender of the inner transaction | 500 | 0 |
| USDC transfers | 465 (93.0%) | 465 (93.0%) |
| XLM transfers | 1 | 1 |
| Transfers of other tokens | 34 | 34 |
| Self-payments (payer = payee) in USDC | 0 | 0 |

## The important part: they are the same transactions

All 500 transactions (2026-12-12 13:41 to 2026-12-16 06:38 UTC) were identical in both lists. The accounts work as a pair:
`GC6CSX...` sends each transaction and `GC5OLU...` pays its fee.

So the dashboard must:

- count each transaction **once**, by its hash, however many tracked accounts it touches;
- expect the filters for these two accounts to show the same payments.

## Failed transactions exist

In a longer look on 2026-12-16 (the latest 2,000 transactions, back to 2026-11-01), 5 had failed.
A failed transaction moves no money, so the dashboard must not count it as a payment.

## What this does not prove

Coinbase's page shows that these accounts belong to an x402 facilitator. It does not label
individual transactions, so "x402 payment" is still something we infer from their shape.
