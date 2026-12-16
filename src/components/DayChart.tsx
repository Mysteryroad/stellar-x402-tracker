// A small column chart: one column per day, for ONE token.
// USDC and XLM each get their own chart so they can never look added together.
import { formatDay } from "../lib/format";

interface Props {
  title: string;
  color: string; // a CSS variable from styles.css
  perDay: { day: string; count: number }[];
}

// Drawing sizes, in SVG units.
const WIDTH = 560;
const HEIGHT = 200;
const LEFT = 44;
const BOTTOM = 26;
const TOP = 12;

/** Round axis numbers: the smallest of 1, 2, 5, 10, 20, 50... that needs at most 4 steps. */
function axisTicks(max: number): number[] {
  let step = 1;
  for (let i = 0; step * 4 < max; i++) step = [1, 2, 5][i % 3] * 10 ** Math.floor(i / 3);
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

export function DayChart({ title, color, perDay }: Props) {
  const ticks = axisTicks(Math.max(...perDay.map((d) => d.count)));
  const top = ticks[ticks.length - 1];
  const plotHeight = HEIGHT - TOP - BOTTOM;
  const y = (count: number) => TOP + plotHeight * (1 - count / top);
  const slot = (WIDTH - LEFT) / perDay.length;
  const barWidth = Math.min(24, slot * 0.6);
  const dayName = (index: number) =>
    formatDay(perDay[index].day) + (index === perDay.length - 1 ? " (today so far)" : "");

  return (
    <figure className="card">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label={title}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line className={tick ? "grid" : "baseline"} x1={LEFT} x2={WIDTH} y1={y(tick)} y2={y(tick)} />
            <text x={LEFT - 8} y={y(tick) + 4} textAnchor="end">
              {tick.toLocaleString("en-US")}
            </text>
          </g>
        ))}
        {perDay.map(({ day, count }, i) => {
          const x = LEFT + slot * i + (slot - barWidth) / 2;
          const height = y(0) - y(count);
          const r = Math.min(4, height); // rounded top corners
          const tip = `${count.toLocaleString("en-US")} on ${dayName(i)}`;
          return (
            <g key={day} className="bar" tabIndex={0} role="img" aria-label={tip}>
              {/* An invisible full-height area, so small bars are easy to point at. */}
              <rect x={LEFT + slot * i} y={TOP} width={slot} height={plotHeight} fill="transparent" />
              {count > 0 && (
                <path
                  fill={color}
                  d={`M${x},${y(0)} v${r - height} q0,${-r} ${r},${-r} h${barWidth - 2 * r} q${r},0 ${r},${r} v${height - r} z`}
                />
              )}
              <text className="tip" x={x + barWidth / 2} y={Math.max(y(count) - 5, 10)} textAnchor="middle">
                {count.toLocaleString("en-US")}
              </text>
              <text x={x + barWidth / 2} y={HEIGHT - 8} textAnchor="middle">
                {formatDay(day)}
              </text>
            </g>
          );
        })}
      </svg>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead>
            <tr>
              <th>Day (UTC)</th>
              <th className="num">Count</th>
            </tr>
          </thead>
          <tbody>
            {perDay.map(({ day, count }, i) => (
              <tr key={day}>
                <td>{dayName(i)}</td>
                <td className="num">{count.toLocaleString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
