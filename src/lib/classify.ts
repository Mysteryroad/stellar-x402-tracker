// Decides what each transaction is. These are the counting rules of the dashboard.
import { Address, Networks, TransactionBuilder, scValToNative } from "@stellar/stellar-sdk";
import { USDC_CONTRACT, XLM_CONTRACT } from "../config";

/** The fields we use from a Horizon transaction record. */
export interface HorizonTransaction {
  hash: string;
  paging_token: string;
  created_at: string;
  successful: boolean;
  fee_account: string;
  source_account: string;
  envelope_xdr: string; // the whole transaction, in Stellar's compact format
}

export type Kind =
  | "payment" // x402-shaped USDC or XLM transfer between two different accounts
  | "self-payment" // same, but payer = payee
  | "other-token" // x402-shaped, but neither USDC nor XLM
  | "failed" // no money moved
  | "not-x402-shaped" // anything else
  | "unreadable"; // we could not decode it

export interface Transfer {
  from: string;
  to: string;
  token: "USDC" | "XLM" | "other";
  /** Smallest units, as text because the browser cache cannot store big integers. */
  units: string;
}

export interface Row {
  hash: string;
  time: string;
  feeAccount: string;
  sender: string;
  kind: Kind;
  transfer?: Transfer;
}

export function classify(record: HorizonTransaction): Row {
  const row = {
    hash: record.hash,
    time: record.created_at,
    feeAccount: record.fee_account,
    sender: record.source_account,
  };
  if (!record.successful) return { ...row, kind: "failed" };

  let transfer: Transfer | null;
  try {
    transfer = readX402ShapedTransfer(record);
  } catch {
    return { ...row, kind: "unreadable" };
  }

  if (!transfer) return { ...row, kind: "not-x402-shaped" };
  if (transfer.token === "other") return { ...row, kind: "other-token", transfer };
  return { ...row, kind: transfer.from === transfer.to ? "self-payment" : "payment", transfer };
}

/**
 * "x402-shaped" means ALL of these are true:
 *  1. it is a fee-bump (another account pays the network fee);
 *  2. inside is one direct call to a token contract's `transfer` function;
 *  3. the payer approved it with a signed permission slip ("auth entry");
 *  4. the payer neither sent the transaction nor paid its fee.
 * Returns the transfer, or null if any of these is false.
 */
function readX402ShapedTransfer(record: HorizonTransaction): Transfer | null {
  const outer = TransactionBuilder.fromXDR(record.envelope_xdr, Networks.TESTNET);
  if (!("innerTransaction" in outer)) return null; // rule 1

  const operations = outer.innerTransaction.operations;
  const op = operations[0];
  if (operations.length !== 1 || op.type !== "invokeHostFunction") return null; // rule 2
  if (op.func.type !== "hostFunctionTypeInvokeContract") return null;
  const call = op.func.invokeContract;
  if (String(call.functionName) !== "transfer" || call.args.length !== 3) return null;

  const signedSlip = (op.auth ?? []).some(
    (entry) => entry.credentials.type !== "sorobanCredentialsSourceAccount",
  );
  if (!signedSlip) return null; // rule 3

  const [from, to, amount] = call.args.map((arg) => scValToNative(arg));
  if (typeof from !== "string" || typeof to !== "string" || typeof amount !== "bigint") return null;
  const sender = op.source ?? record.source_account;
  if (from === sender || from === record.fee_account) return null; // rule 4

  const contract = Address.fromScAddress(call.contractAddress).toString();
  const token = contract === USDC_CONTRACT ? "USDC" : contract === XLM_CONTRACT ? "XLM" : "other";
  return { from, to, token, units: amount.toString() };
}
