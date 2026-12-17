// One number with a label, and optionally a smaller line below it.
export function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="card tile">
      <div className="muted">{label}</div>
      <div className="value">{value}</div>
      {detail && <div className="muted">{detail}</div>}
    </div>
  );
}
