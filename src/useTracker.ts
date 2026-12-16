// Loads all tracked accounts and remembers the result for the page.
import { useCallback, useEffect, useState } from "react";
import { TRACKED_ACCOUNTS, WINDOW_DAYS } from "./config";
import { loadAccount, type LoadResult } from "./lib/loadAccount";
import { windowDays } from "./lib/summary";

export interface TrackerState {
  days: string[]; // the days shown, oldest first
  results: Record<string, LoadResult>; // by account address
}

export function useTracker() {
  const [state, setState] = useState<TrackerState | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (force: boolean) => {
    setLoading(true);
    const days = windowDays(new Date(), WINDOW_DAYS);
    const windowStart = `${days[0]}T00:00:00Z`;
    // loadAccount never throws: a problem with one account does not hide the others.
    const entries = await Promise.all(
      TRACKED_ACCOUNTS.map(
        async ({ address }) => [address, await loadAccount(address, windowStart, force)] as const,
      ),
    );
    setState({ days, results: Object.fromEntries(entries) });
    setLoading(false);
  }, []);

  useEffect(() => void load(false), [load]);

  return { state, loading, refresh: () => load(true) };
}
