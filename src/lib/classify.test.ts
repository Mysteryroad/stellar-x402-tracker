// These tests use REAL testnet transactions saved in fixtures.json, so they need no internet.
import { expect, test } from "vitest";
import { classify } from "./classify";
import fixtures from "./fixtures.json";

test("a USDC payment is recognised, with the right amount", () => {
  const row = classify(fixtures.usdcPayment);
  expect(row.kind).toBe("payment");
  expect(row.transfer).toEqual({
    from: "GCBMTTB3MCHTXZ2RZWIDE3P4CSKFM5NH3PUMPKIKBKQ4U6KEGC5QWKVO",
    to: "GCHEI4PQEFJOA27MNZRPQNLGURS6KASW76X5UZCUZIXCOJLKXYCXOR2W",
    token: "USDC",
    units: "100000", // 0.01 USDC
  });
});

test("a payment through Coinbase's accounts is recognised", () => {
  const row = classify(fixtures.coinbaseUsdc);
  expect(row.kind).toBe("payment");
  expect(row.transfer?.token).toBe("USDC");
});

test("an XLM transfer is labelled XLM, not USDC", () => {
  const row = classify(fixtures.xlmPayment);
  expect(row.kind).toBe("payment");
  expect(row.transfer?.token).toBe("XLM");
  expect(row.transfer?.units).toBe("65000000"); // 6.5 XLM
});

test("paying yourself is a self-payment, not a payment", () => {
  expect(classify(fixtures.selfPayment).kind).toBe("self-payment");
});

test("other tokens are kept apart", () => {
  expect(classify(fixtures.otherToken).kind).toBe("other-token");
});

test("failed transactions are never payments", () => {
  expect(classify(fixtures.failed).kind).toBe("failed");
});

test("an ordinary payment without a fee-bump is not x402-shaped", () => {
  expect(classify(fixtures.ordinaryPayment).kind).toBe("not-x402-shaped");
});

test("a payer who also pays the fee is not x402-shaped", () => {
  const payer = classify(fixtures.usdcPayment).transfer!.from;
  expect(classify({ ...fixtures.usdcPayment, fee_account: payer }).kind).toBe("not-x402-shaped");
});

test("damaged data is reported, not crashed on", () => {
  expect(classify({ ...fixtures.usdcPayment, envelope_xdr: "nonsense" }).kind).toBe("unreadable");
});
