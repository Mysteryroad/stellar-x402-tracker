// Gets one account's recent transactions from Horizon, politely:
//  - a copy is kept in the browser, so reopening the page soon costs nothing;
//  - later refreshes only ask for transactions we have not seen yet;
//  - there is a hard limit on the number of requests.
import { CACHE_MINUTES, HORIZON_URL, MAX_PAGES, PAGE_SIZE } from "../config";
import { classify, type HorizonTransaction, type Row } from "./classify";

export interface AccountData {
  rows: Row[]; // newest first
  fetchedAt: string;
  fullFetchAt: string; // when everything was last downloaded from scratch
  newestToken: string; // bookmark of the newest transaction we have
  /** Set only if we hit the request limit: nothing before this time was loaded. */
  incompleteBefore?: string;
}

export interface LoadResult {
  data?: AccountData;
  error?: string; // with `data` as well: we are showing an older saved copy
}

const CACHE_PREFIX = "x402-tracker-v1:"; // change v1 if the saved format changes
const MINUTE = 60_000;
const FULL_REFETCH_AFTER = 24 * 60 * MINUTE; // also clears old data after a testnet reset

/** `windowStart` is an ISO time. `force` skips the 5-minute rule (Refresh button). */
export async function loadAccount(
  address: string,
  windowStart: string,
  force = false,
): Promise<LoadResult> {
  const saved = readCache(address);
  const age = (iso: string) => Date.now() - Date.parse(iso);
  if (saved && !force && age(saved.fetchedAt) < CACHE_MINUTES * MINUTE) return { data: saved };

  try {
    const canUpdate = saved && saved.newestToken && age(saved.fullFetchAt) < FULL_REFETCH_AFTER;
    const updated = canUpdate ? await fetchNewer(address, saved, windowStart) : null;
    const data = updated ?? (await fetchAll(address, windowStart));
    writeCache(address, data);
    return { data };
  } catch (problem) {
    return { data: saved, error: explain(problem) };
  }
}

/** Download from the newest backwards until we pass the start of the window. */
async function fetchAll(address: string, windowStart: string): Promise<AccountData> {
  const records: HorizonTransaction[] = [];
  let reachedStart = false;
  for (let page = 0; page < MAX_PAGES && !reachedStart; page++) {
    const batch = await fetchPage(address, "desc", records.at(-1)?.paging_token ?? "");
    records.push(...batch);
    reachedStart = batch.length < PAGE_SIZE || batch[batch.length - 1].created_at < windowStart;
  }
  const now = new Date().toISOString();
  return {
    rows: records.filter((r) => r.created_at >= windowStart).map(classify),
    fetchedAt: now,
    fullFetchAt: now,
    newestToken: records[0]?.paging_token ?? "",
    incompleteBefore: reachedStart ? undefined : records.at(-1)?.created_at,
  };
}

/** Download only what is newer than our saved copy. Null means "too much is new, start over". */
async function fetchNewer(
  address: string,
  saved: AccountData,
  windowStart: string,
): Promise<AccountData | null> {
  const fresh: HorizonTransaction[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const batch = await fetchPage(address, "asc", fresh.at(-1)?.paging_token ?? saved.newestToken);
    fresh.push(...batch);
    if (batch.length < PAGE_SIZE) {
      const rows = [...fresh.reverse().map(classify), ...saved.rows];
      return {
        ...saved,
        rows: rows.filter((row) => row.time >= windowStart),
        fetchedAt: new Date().toISOString(),
        newestToken: fresh[0]?.paging_token ?? saved.newestToken,
      };
    }
  }
  return null;
}

/** One request. If the server is busy or the connection drops, wait and retry twice. */
async function fetchPage(
  address: string,
  order: "asc" | "desc",
  cursor: string,
): Promise<HorizonTransaction[]> {
  // include_failed lets the page say how many failed transactions were left out.
  const url =
    `${HORIZON_URL}/accounts/${address}/transactions` +
    `?order=${order}&limit=${PAGE_SIZE}&include_failed=true&cursor=${cursor}`;
  for (let attempt = 1; ; attempt++) {
    let problem: unknown;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (response.ok) return (await response.json())._embedded.records;
      problem = new HttpError(response.status);
    } catch (networkProblem) {
      problem = networkProblem;
    }
    // Errors such as 404 will not fix themselves. 429 means "slow down".
    const hopeless =
      problem instanceof HttpError && problem.status !== 429 && problem.status < 500;
    if (hopeless || attempt === 3) throw problem;
    await new Promise((done) => setTimeout(done, attempt * 1500));
  }
}

class HttpError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

function explain(problem: unknown): string {
  if (problem instanceof HttpError) {
    if (problem.status === 404)
      return "Horizon does not know this account. Testnet may have been reset.";
    if (problem.status === 429) return "Horizon is limiting requests. Please wait a few minutes.";
    return `Horizon answered with error ${problem.status}.`;
  }
  return "Could not reach Horizon. Check your connection and try again.";
}

// The browser may refuse storage (private mode, storage full). The page works without it.
function readCache(address: string): AccountData | undefined {
  try {
    return JSON.parse(localStorage.getItem(CACHE_PREFIX + address) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}
function writeCache(address: string, data: AccountData): void {
  try {
    localStorage.setItem(CACHE_PREFIX + address, JSON.stringify(data));
  } catch {
    // Nothing to do: the next visit simply downloads again.
  }
}
