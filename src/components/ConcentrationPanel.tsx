// Shows whether the USDC activity is spread out or comes from a few accounts.
import { formatShare } from "../lib/format";
import { REPEAT_THRESHOLD, type Concentration } from "../lib/summary";
import { Tile } from "./Tile";

interface Props {
  concentration: Concentration;
  total: number; // all USDC payments
}

export function ConcentrationPanel({ concentration, total }: Props) {
  if (total === 0) return null; // the sections around it already say there are no payments
  const { top2, top10, pairs, repeatedPairs } = concentration;
  const number = (value: number) => value.toLocaleString("en-US");
  return (
    <section className="tone-usdc">
      <h2>Concentration</h2>
      <p>How much of the USDC activity comes from a few accounts. This counts payments, not amounts.</p>
      <div className="tiles">
        <Tile
          label="Going to the top 2 recipients"
          value={formatShare(top2, total)}
          detail={`${number(top2)} of ${number(total)} payments`}
        />
        <Tile
          label="Going to the top 10 recipients"
          value={formatShare(top10, total)}
          detail={`${number(top10)} of ${number(total)} payments`}
        />
        <Tile
          label={`Pairs with more than ${REPEAT_THRESHOLD} payments`}
          value={number(repeatedPairs)}
          detail={`of ${number(pairs)} payer-recipient pairs`}
        />
      </div>
      <p>
        Repeated, identical small payments often indicate automated testing rather than real
        customers. This is a hint, not proof: an AI agent that pays for each request can look the
        same.
      </p>
    </section>
  );
}
