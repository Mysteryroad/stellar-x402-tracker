// THE ONE CONFIG FILE. To track another account, add an entry to TRACKED_ACCOUNTS.

export interface TrackedAccount {
  address: string;
  label: string;
  /** What we saw this account do in our checks (see the docs/ folder). */
  role: string;
}

export const TRACKED_ACCOUNTS: TrackedAccount[] = [
  // These two work as a pair on the SAME transactions: one sends, one pays the fee.
  // Each transaction is still counted only once.
  {
    address: "GC6CSXBV4C6RL3HEDTW57KXYXSSXKAWKGYDEOSATXM3XNKXSR2VRYN3K",
    label: "Published Coinbase facilitator account",
    role: "sends the transactions",
  },
  {
    address: "GC5OLUZ4WANPN6VT7YGTK2SRMZG762KOVKJXHWIO4K57UBASO2FMNRET",
    label: "Published Coinbase facilitator account",
    role: "pays the fees",
  },
  {
    address: "GA6THKUY2XJZOBRFMEQMMEADSCQLCZ2QMQWAWMMDXBTE7SARKAXVH7TL",
    label: "Likely x402, not confirmed",
    role: "pays the fees",
  },
];

/** Where the published Coinbase accounts come from. */
export const COINBASE_SOURCE_URL = "https://x402.org/facilitator/supported";

export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const EXPLORER_URL = "https://stellar.expert/explorer/testnet";

export const USDC_CONTRACT = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
export const XLM_CONTRACT = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

/** Days shown, counting today. Days start at midnight UTC. */
export const WINDOW_DAYS = 7;

// Limits that keep us from hammering the public API.
export const PAGE_SIZE = 200; // Horizon's maximum per request
export const MAX_PAGES = 10; // per account, so at most 2,000 transactions each
export const CACHE_MINUTES = 5; // reopening the page sooner makes no new requests
