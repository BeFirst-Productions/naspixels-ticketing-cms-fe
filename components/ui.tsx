import Link from "next/link";
import { ArrowLeft, Check, Signal, SignalHigh, SignalLow, SignalMedium, type LucideIcon } from "lucide-react";
import { PRIORITY, STATUS, STEPS, type Priority, type Status } from "@/lib/data";

export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS[status];
  return <span className="badge" data-tone={s.tone}>{s.label}</span>;
}

// bars count the level, so priority reads without colour; only critical is tinted
const BARS: Record<Priority, LucideIcon> = { low: SignalLow, medium: SignalMedium, high: SignalHigh, critical: Signal };

export function PriorityChip({ priority }: { priority: Priority }) {
  const Bars = BARS[priority];
  return <span className="chip" data-priority={priority}><Bars size={16} strokeWidth={2} aria-hidden="true" />{PRIORITY[priority]}</span>;
}

// back.narrow: only below 72rem, where the desk's sections aren't in the top bar to go back with
export function PageHeader({ title, back, children, meta }: { title: React.ReactNode; back?: { href: string; label: string; narrow?: boolean }; children?: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <header className="mb-lg grid gap-xs">
      {back && (
        <Link href={back.href} className={`-ml-2xs inline-flex w-fit items-center gap-2xs rounded-sm px-2xs py-3xs text-sm text-muted no-underline hover:text-ink${back.narrow ? " min-[72rem]:hidden" : ""}`}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />{back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-md">
        <h1>{title}</h1>
        {children && <div className="flex flex-wrap items-center gap-xs">{children}</div>}
      </div>
      {meta && <div className="flex flex-wrap items-center gap-xs text-sm text-muted">{meta}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, body, action, level = 2 }: { icon: LucideIcon; title: string; body: string; action?: React.ReactNode; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className="grid justify-items-start gap-xs py-xl">
      <Icon size={32} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
      <H className="text-md">{title}</H>
      <p className="max-w-[48ch] text-ink-2">{body}</p>
      {action && <div className="mt-xs">{action}</div>}
    </div>
  );
}

export function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div className="meter" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ "--value": value / 100 } as React.CSSProperties} />
    </div>
  );
}

// the customer's progress track: vertical on phones, across on wide screens
export function Stepper({ status }: { status: Status }) {
  const at = STATUS[status].step;
  const closed = status === "closed";
  return (
    <ol className="grid gap-md md:grid-cols-6 md:gap-xs">
      {STEPS.map((label, i) => {
        const done = i < at || closed;
        const current = i === at && !closed;
        return (
          <li key={label} className="flex items-center gap-sm md:grid md:content-start md:items-start md:justify-items-start md:gap-xs" aria-current={current ? "step" : undefined}>
            <span
              className={`grid size-6 place-items-center rounded-pill ${done ? "bg-[image:var(--gradient-accent)] text-on-accent-strong" : current ? "bg-paper shadow-[inset_0_0_0_2px_var(--color-link)]" : "bg-paper-3"}`}
              aria-hidden="true"
            >
              {done && <Check size={14} strokeWidth={2.5} />}
            </span>
            <span className={`text-sm ${current ? "font-semibold text-ink" : done ? "text-ink-2" : "text-muted"}`}>
              {label}
              <span className="visually-hidden">{done ? ", done" : current ? ", current step" : ", to come"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function Dl({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-x-md gap-y-xs text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <section className={`panel grid content-start gap-md ${className}`} aria-labelledby={id}>
      {/* the actions drop under a title they would squeeze */}
      <div className="flex flex-wrap items-center justify-between gap-x-md gap-y-xs">
        <h2 id={id}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// A plain form post, so signing out works without JavaScript; the API ends the session and sends the browser to /login.
export function SignOut({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <form action="/api/auth/logout" method="post" className="contents">
      <button type="submit" className={className}>{children}</button>
    </form>
  );
}
