// Charts are drawn for the data: one accent series, text in ink, bars from zero.
export function MonthBars({ data, label }: { data: { month: string; count: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.count)); // an empty half-year draws flat bars, not NaN
  const H = 180;
  const W = 64; // one month's column; the bar is 24 wide inside it
  return (
    <figure className="m-0 grid gap-xs">
      <svg viewBox={`0 0 ${data.length * W} ${H + 24}`} className="h-auto w-full" role="img" aria-label={label}>
        {/* the Open tickets tile's gradient, top to bottom. shortcut: a fixed id, fine while a page draws one chart; useId if it draws two */}
        <defs>
          <linearGradient id="month-now" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--color-accent-glow)" }} />
            <stop offset="0.45" style={{ stopColor: "var(--color-accent-strong)" }} />
            <stop offset="1" style={{ stopColor: "var(--color-accent-deep)" }} />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1="0" x2={data.length * W} y1={H - f * (H - 24)} y2={H - f * (H - 24)} stroke="var(--color-rule)" strokeWidth="1" />
        ))}
        {data.map((d, i) => {
          const h = (d.count / max) * (H - 24);
          // this month argues in green; the months before it are ink
          const last = i === data.length - 1;
          return (
            <g key={d.month}>
              <rect x={i * W + (W - 24) / 2} y={H - h} width="24" height={h} rx="2" fill={last ? "url(#month-now)" : "var(--color-ink)"} />
              <text x={i * W + W / 2} y={H - h - 6} textAnchor="middle" fontSize="12" fill="var(--color-ink-2)" className="num">{d.count}</text>
              <text x={i * W + W / 2} y={H + 18} textAnchor="middle" fontSize="12" fill="var(--color-muted)">{d.month}</text>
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
            <span className="size-2.5 rounded-[2px]" style={{ background: p.color }} aria-hidden="true" />
            <span className="text-ink-2">{p.name}</span>
            <span className="num ml-auto font-semibold">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── the reports page's charts: HTML marks on one shared scale, every number also written as text ──

// A bar's value can be split: the part that argues (open tickets) in the accent at the baseline, the rest in a quiet grey,
// 2px of surface between them. A bar of its own colour (a priority) has no split.
export type BarRow = { key: string; label: string; sub?: string; value: number; part?: number; color?: string; tip: string; title: string };

export function Bars({ rows, label }: { rows: BarRow[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="bars" aria-label={label}>
      {rows.map((r) => {
        const part = Math.min(r.part ?? 0, r.value);
        return (
          <li key={r.key} title={r.title}>
            <span className="bars-label">
              <span className="truncate">{r.label}</span>
              {r.sub && <span className="bars-sub truncate">{r.sub}</span>}
            </span>
            <span className="bars-track">
              <span className="bars-bar" style={{ "--share": r.value / max } as React.CSSProperties} aria-hidden="true">
                {part > 0 && <span style={{ flexGrow: part }} data-part />}
                {r.value - part > 0 && <span style={{ flexGrow: r.value - part, ...(r.color ? { background: r.color } : {}) }} />}
              </span>
              <span className="bars-value num">{r.tip}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// columns over time: the total on the cap, the open part at the baseline. Past about a year it scrolls sideways
export function Columns({ rows, label }: { rows: { key: string; label: string; value: number; part: number; title: string }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="cols-scroll">
      <ul className="cols" aria-label={label}>
        {rows.map((r) => {
          const part = Math.min(r.part, r.value);
          const [mon, year] = r.label.split(" ");
          return (
            <li key={r.key} title={r.title}>
              <span className="cols-plot">
                <span className="cols-value num">{r.value}</span>
                <span className="cols-bar" style={{ "--share": r.value / max } as React.CSSProperties} aria-hidden="true">
                  {r.value - part > 0 && <span style={{ flexGrow: r.value - part }} />}
                  {part > 0 && <span style={{ flexGrow: part }} data-part />}
                </span>
              </span>
              <span className="cols-label">{mon}{year && <span className="block text-muted">{year}</span>}</span>
              <span className="visually-hidden">{r.title}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// the key for a split bar: which colour is which
export function Legend({ part, rest }: { part: string; rest: string }) {
  return (
    <ul className="legend" aria-label="Key">
      <li><span className="legend-swatch" data-part aria-hidden="true" />{part}</li>
      <li><span className="legend-swatch" aria-hidden="true" />{rest}</li>
    </ul>
  );
}
