# Why Step A said 167 and the dashboard said 92

Both numbers count USDC payments for
`GA6THKUY2XJZOBRFMEQMMEADSCQLCZ2QMQWAWMMDXBTE7SARKAXVH7TL`, leaving out self-payments.
Both are right: they cover different dates. All figures on this page are as of 2026-12-16.

| | Payments |
| --- | --- |
| Step A: its latest 500 transactions, 2026-12-08 15:07 to 2026-12-16 05:44 UTC | **167** |
| Made before 2026-12-10, so outside the dashboard's 7 days | −77 |
| Excluded by the x402-shaped rule | −0 |
| Made after Step A ran, at 06:23 and 06:51 UTC on 2026-12-16 | +2 |
| Dashboard at 07:00 UTC on 2026-12-16, 7-day window from 2026-12-10 | **92** |

## Before 10 December

83 of Step A's 500 transactions (2026-12-08 15:07 to 2026-12-16 05:44 UTC) are from before 2026-12-10 (UTC): 77 USDC payments and 6 XLM
transfers. None are self-payments.

USDC payments per day in the Step A set (December 2026, days in UTC):

| 8 Dec (from 15:07) | 9 Dec | 10 Dec | 11 Dec | 12 Dec | 13 Dec | 14 Dec | 15 Dec | 16 Dec (to 05:44) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 21 | 56 | 7 | 10 | 2 | 6 | 20 | 42 | 3 |

## The x402-shaped rule

It excluded **0 of the 500** (2026-12-08 15:07 to 2026-12-16 05:44 UTC). Every one is x402-shaped: 167 USDC payments, 280 USDC
self-payments and 53 XLM transfers.

## Does the paging limit cut anything off?

**No, not for any account.** The dashboard reads at most 2,000 transactions per account
(`MAX_PAGES` 10 × `PAGE_SIZE` 200). Measured on 2026-12-16 at 09:35 UTC,
for the 7-day window from 2026-12-10:

| Account | Transactions in the 7 days | Pages needed | Pages allowed |
| --- | --- | --- | --- |
| `GC6CSX…YN3K` | 683 | 4 | 10 |
| `GC5OLU…NRET` | 683 | 4 | 10 |
| `GA6THK…H7TL` | 423 | 3 | 10 |

In each case the download went back past 10 December, the start of the window.

The page needs no truncation notice today. If an account ever reaches the limit, a warning
appears at the top naming the account and the time before which its payments are missing. We
tested this on the live site by feeding it a made-up, very busy account.

Step A had a limit of its own: it stopped at 500 transactions, partway through 8 December. So
its 167 payments (2026-12-08 15:07 to 2026-12-16 05:44 UTC) do not include all of that day.

## How this was checked

We downloaded Step A's 500 transactions again, confirmed that the first, last and total
matched, and ran them through the dashboard's own rules in `src/lib/classify.ts`.

The dashboard's window moves forward every day, so its number keeps changing. At 09:35 UTC on
2026-12-16 it was 96 (7-day window from 2026-12-10), after four more payments.
