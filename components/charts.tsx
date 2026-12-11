// Charts are drawn for the data: one accent series, text in ink, bars from zero.
export function MonthBars({ data, label }: { data: { month: string; count: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.count)); // an empty half-year draws flat bars, not NaN
  const H = 160;
  return (
    <figure className="m-0 grid gap-xs">
      <svg viewBox={`0 0 ${data.length * 48} ${H + 24}`} className="h-auto w-full max-w-[32rem]" role="img" aria-label={label}>
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1="0" x2={data.length * 48} y1={H - f * (H - 20)} y2={H - f * (H - 20)} stroke="var(--color-rule)" strokeWidth="1" />
        ))}
        {data.map((d, i) => {
          const h = (d.count / max) * (H - 20);
          const last = i === data.length - 1;
          return (
            <g key={d.month}>
              <rect x={i * 48 + 12} y={H - h} width="24" height={h} rx="2" fill={last ? "var(--color-accent)" : "var(--color-tone-grey)"} opacity={last ? 1 : 0.55} />
              <text x={i * 48 + 24} y={H - h - 6} textAnchor="middle" fontSize="12" fill="var(--color-ink-2)" className="num">{d.count}</text>
              <text x={i * 48 + 24} y={H + 18} textAnchor="middle" fontSize="12" fill="var(--color-muted)">{d.month}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

// parts of a whole: one stacked bar and a key, never a donut
export function StackedBar({ parts, label }: { parts: { name: string; value: number; color: string }[]; label: string }) {
  return (
    <div className="grid gap-sm">
      <div className="flex h-3 gap-3xs overflow-hidden rounded-pill" role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${p.value}`).join(", ")}`}>
        {parts.filter((p) => p.value).map((p) => (
          <span key={p.name} style={{ flexGrow: p.value, background: p.color }} />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-md gap-y-2xs text-sm">
        {parts.map((p) => (
          <li key={p.name} className="flex items-center gap-xs">
            <span className="size-2.5 rounded-sm" style={{ background: p.color }} aria-hidden="true" />
            <span className="text-ink-2">{p.name}</span>
            <span className="num ml-auto font-semibold">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
