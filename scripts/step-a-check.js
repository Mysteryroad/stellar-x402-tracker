// STEP A: a data check. Run it with:  npm run step-a
//
// Question: does our candidate account mostly pay the fees for USDC transfers?
// This script only READS public testnet data. It needs no keys or passwords.

import { Address, Asset, TransactionBuilder, Networks, scValToNative } from "@stellar/stellar-sdk";

// ---------- Settings ----------
// Pass another account to check it instead:  npm run step-a -- G...
const FEE_ACCOUNT = process.argv[2] ?? "GA6THKUY2XJZOBRFMEQMMEADSCQLCZ2QMQWAWMMDXBTE7SARKAXVH7TL";
const USDC_CONTRACT = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
// The contract for XLM, Stellar's own coin. The library works out its testnet address.
const XLM_CONTRACT = Asset.native().contractId(Networks.TESTNET);
const HORIZON = "https://horizon-testnet.stellar.org"; // public testnet API
const HOW_MANY = 500; // how many recent transactions to check
const PAGE_SIZE = 200; // the most Horizon returns per request

// ---------- 1. Fetch ----------
// Get one page. If the server is busy, wait a little and try again.
async function getPage(url) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (response.ok) return response.json();
    const busy = response.status === 429 || response.status >= 500;
    if (!busy || attempt === 4) throw new Error(`Horizon answered ${response.status} for ${url}`);
    await new Promise((done) => setTimeout(done, attempt * 2000));
  }
}

// Collect pages, newest first, until we have enough.
// include_failed=true because a fee is charged even when a transaction fails.
async function fetchTransactions() {
  const found = [];
  let cursor = ""; // a bookmark: "continue after this transaction"
  while (found.length < HOW_MANY) {
    const limit = Math.min(PAGE_SIZE, HOW_MANY - found.length);
    const page = await getPage(
      `${HORIZON}/accounts/${FEE_ACCOUNT}/transactions` +
        `?order=desc&limit=${limit}&include_failed=true&cursor=${cursor}`,
    );
    const records = page._embedded.records;
    if (records.length === 0) break; // no older history
    found.push(...records);
    cursor = records.at(-1).paging_token;
  }
  return found;
}

// ---------- 2. Decode and classify ----------
// "envelope_xdr" is the whole transaction in Stellar's compact format.
// The Stellar library unpacks it so we can see what was requested.
function inspect(record) {
  const outer = TransactionBuilder.fromXDR(record.envelope_xdr, Networks.TESTNET);
  const isFeeBump = "innerTransaction" in outer;
  const inner = isFeeBump ? outer.innerTransaction : outer;

  const operations = inner.operations.map((op) => describeOperation(op, inner.source));
  const isOurFeeBump = isFeeBump && record.fee_account === FEE_ACCOUNT;
  const usdcTransfer = operations.find(
    (op) => op.contract === USDC_CONTRACT && op.functionName === "transfer",
  );

  return {
    hash: record.hash,
    date: record.created_at,
    successful: record.successful,
    isOurFeeBump,
    operations,
    usdcTransfer,
    group: isOurFeeBump && usdcTransfer ? "a" : "b",
  };
}

// Turn one operation into a few plain facts.
function describeOperation(op, innerSource) {
  if (op.type !== "invokeHostFunction") return { label: op.type };
  if (op.func.type !== "hostFunctionTypeInvokeContract") {
    return { label: `invokeHostFunction (${op.func.type})` };
  }
  const call = op.func.invokeContract;
  const contract = Address.fromScAddress(call.contractAddress).toString();
  const functionName = String(call.functionName);
  const nickname = { [USDC_CONTRACT]: " (USDC)", [XLM_CONTRACT]: " (XLM)" }[contract] ?? "";
  const facts = { label: `${functionName} on contract ${contract}${nickname}`, contract, functionName };

  if (functionName === "transfer" && call.args.length === 3) {
    const [from, to, amount] = call.args.map(scValToNative);
    // In x402 the payer signs a permission slip ("auth entry") and somebody
    // else sends the transaction. So the payer is NOT the transaction source.
    const sender = op.source ?? innerSource;
    const signedSlip = (op.auth ?? []).some(
      (entry) => entry.credentials.type !== "sorobanCredentialsSourceAccount",
    );
    Object.assign(facts, { from, to, amount, x402Shaped: signedSlip && from !== sender });
  }
  return facts;
}

// ---------- 3. Print the summary ----------
// Count how often each value appears, most common first.
function countBy(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((x, y) => y[1] - x[1]);
}

const percent = (part, whole) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "n/a");

// Pick 5 spread across the period rather than 5 neighbours.
const sample = (list) =>
  list.length <= 5 ? list : [0, 1, 2, 3, 4].map((i) => list[Math.floor((i * (list.length - 1)) / 4)]);

const transactions = (await fetchTransactions()).map(inspect);
if (transactions.length === 0) throw new Error("No transactions found for this account.");

const total = transactions.length;
const a = transactions.filter((t) => t.group === "a");
const b = transactions.filter((t) => t.group === "b");
const transfers = a.map((t) => t.usdcTransfer);

console.log("=== STEP A: what does this account pay fees for? (testnet) ===");
console.log(`Account:       ${FEE_ACCOUNT}`);
console.log(`Run at:        ${new Date().toISOString()}`);
console.log(`Total checked: ${total}`);
console.log(`Date range:    ${transactions.at(-1).date}  to  ${transactions[0].date}`);
console.log(`Fee-bumps paid by this account: ${transactions.filter((t) => t.isOurFeeBump).length}`);
console.log(`\n(a) USDC transfer fee-bumps: ${a.length} (${percent(a.length, total)})`);
console.log(`(b) anything else:           ${b.length} (${percent(b.length, total)})`);
console.log(`Failed on-chain: ${a.filter((t) => !t.successful).length} in (a), ${b.filter((t) => !t.successful).length} in (b)`);

console.log("\nCloser look at group (a):");
console.log(`  x402-shaped (payer signed, someone else sent it): ${transfers.filter((t) => t.x402Shaped).length}`);
const payers = countBy(transfers.map((t) => t.from));
const payees = countBy(transfers.map((t) => t.to));
// Paying yourself is not a real purchase, so count those separately.
const selfPaid = transfers.filter((t) => t.from === t.to).length;
console.log(`  Payer and payee are the same account: ${selfPaid}`);
console.log(`  Without those: ${a.length - selfPaid} of ${total - selfPaid} are (a) (${percent(a.length - selfPaid, total - selfPaid)})`);
console.log(`  Different payers: ${payers.length}. Busiest: ${payers.slice(0, 3).map(([k, n]) => `${k} (${n})`).join(", ")}`);
console.log(`  Different payees: ${payees.length}. Busiest: ${payees.slice(0, 3).map(([k, n]) => `${k} (${n})`).join(", ")}`);
console.log("  Most common amounts (USDC has 7 decimals):");
for (const [amount, n] of countBy(transfers.map((t) => t.amount)).slice(0, 5)) {
  console.log(`    ${Number(amount) / 1e7} USDC: ${n}`);
}

console.log("\nOperations in group (b):");
for (const [label, n] of countBy(b.flatMap((t) => t.operations.map((op) => op.label)))) {
  console.log(`  ${n} x ${label}`);
}
const bShaped = b.filter((t) => t.operations.some((op) => op.x402Shaped)).length;
console.log(`  x402-shaped, but not USDC: ${bShaped}`);

for (const [name, list] of [["a", a], ["b", b]]) {
  console.log(`\nSample hashes, group (${name}):`);
  for (const t of sample(list)) console.log(`  ${t.hash}  ${t.date}`);
}
console.log("\nTransactions per day (UTC), a / b:");
for (const [day] of countBy(transactions.map((t) => t.date.slice(0, 10))).sort()) {
  const on = (list) => list.filter((t) => t.date.startsWith(day)).length;
  console.log(`  ${day}: ${on(a)} / ${on(b)}`);
}
