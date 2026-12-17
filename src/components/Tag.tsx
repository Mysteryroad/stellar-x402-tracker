// A coloured pill for an account label. The words always stay, so colour is never the only clue.
const STYLES: Record<string, string> = {
  "Published Coinbase facilitator account": "published",
};

export function AccountTag({ label }: { label: string }) {
  // Any label we do not know gets the cautious, dashed style.
  return <span className={`tag ${STYLES[label] ?? "unconfirmed"}`}>{label}</span>;
}
