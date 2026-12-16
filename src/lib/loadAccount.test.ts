// Checks the paging, cache and error handling with a pretend Horizon.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MAX_PAGES, PAGE_SIZE } from "../config";
import fixtures from "./fixtures.json";
import { loadAccount } from "./loadAccount";

const START = "2026-12-10T00:00:00Z";
let requests: URL[] = [];

const record = (token: number, created_at = "2026-12-15T12:00:00Z") => ({
  ...fixtures.usdcPayment,
  hash: `hash-${token}`,
  paging_token: String(token),
  created_at,
});
const fullPage = (created_at?: string) =>
  Array.from({ length: PAGE_SIZE }, (_, i) => record(100000 - i, created_at));

/** Makes fetch() return these pages in order; the last one repeats. */
function pretendHorizon(...pages: (object[] | number)[]) {
  vi.stubGlobal("fetch", async (url: string) => {
    const page = pages[Math.min(requests.length, pages.length - 1)];
    requests.push(new URL(url));
    return typeof page === "number"
      ? new Response("", { status: page })
      : Response.json({ _embedded: { records: page } });
  });
}

beforeEach(() => {
  requests = [];
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

test("stops paging once it passes the start of the window", async () => {
  pretendHorizon(fullPage(), [record(5), record(4, "2026-12-01T00:00:00Z")]);
  const { data } = await loadAccount("A", START);
  expect(requests).toHaveLength(2);
  expect(data?.rows).toHaveLength(PAGE_SIZE + 1); // the old one is dropped
  expect(data?.incompleteBefore).toBeUndefined();
});

test("never goes over the request limit, and says the data is incomplete", async () => {
  pretendHorizon(fullPage());
  const { data } = await loadAccount("A", START);
  expect(requests).toHaveLength(MAX_PAGES);
  expect(data?.incompleteBefore).toBe("2026-12-15T12:00:00Z");
});

test("reopening soon makes no requests; Refresh asks only for newer ones", async () => {
  pretendHorizon([record(5)], [record(6), record(7)]);
  await loadAccount("A", START);
  await loadAccount("A", START);
  expect(requests).toHaveLength(1);

  const { data } = await loadAccount("A", START, true);
  expect(requests).toHaveLength(2);
  expect(requests[1].searchParams.get("order")).toBe("asc");
  expect(requests[1].searchParams.get("cursor")).toBe("5");
  expect(data?.rows.map((r) => r.hash)).toEqual(["hash-7", "hash-6", "hash-5"]);
  expect(data?.newestToken).toBe("7");
});

test("an error is explained, and the saved copy is still shown", async () => {
  pretendHorizon([record(5)], 404);
  await loadAccount("A", START);
  const { data, error } = await loadAccount("A", START, true);
  expect(error).toContain("does not know this account");
  expect(data?.rows).toHaveLength(1);
});
