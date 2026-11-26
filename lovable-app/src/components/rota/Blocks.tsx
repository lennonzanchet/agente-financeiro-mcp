import type { Block } from "@/lib/rota/engine";
import { cn } from "@/lib/utils";

const toneClass = { positive: "text-positive", negative: "text-negative", neutral: "text-foreground" } as const;

export function ReplyBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case "text":
      return <p className="whitespace-pre-line leading-relaxed">{b.text}</p>;
    case "note":
      return <p className="rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">{b.text}</p>;
    case "stats":
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {b.items.map((it) => (
            <div key={it.label} className="rounded-xl border bg-card p-3">
              <p className="text-xs font-medium text-muted-foreground">{it.label}</p>
              <p className={cn("mt-1 text-lg font-bold tabular-nums", toneClass[it.tone ?? "neutral"])}>{it.value}</p>
              {it.hint && <p className="mt-0.5 text-xs text-muted-foreground">{it.hint}</p>}
            </div>
          ))}
        </div>
      );
    case "accounts":
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {b.accounts.map((a) => (
            <div key={a.name} className="rounded-xl border bg-card p-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{a.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.kind} · {a.currency} · final {a.mask}
                  </p>
                </div>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", a.isDebt ? "bg-warning text-warning-foreground" : "bg-secondary text-secondary-foreground")}>
                  {a.isDebt ? "Dívida" : "Dinheiro"}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">{a.isDebt ? "Saldo devedor" : "Saldo atual"}</dt>
                  <dd className={cn("font-semibold tabular-nums", a.isDebt && "text-negative")}>{a.current}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{a.isDebt ? "Crédito disponível" : "Disponível"}</dt>
                  <dd className="font-semibold tabular-nums">{a.available}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      );
    case "transactions":
      return (
        <div className="overflow-hidden rounded-xl border bg-card">
          <p className="border-b px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{b.title}</p>
          <ul className="divide-y">
            {b.rows.map((r) => (
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.date} · {r.category} · {r.account}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={cn("text-sm font-semibold tabular-nums", r.direction === "Entrada" ? "text-positive" : "text-foreground")}>
                    {r.direction === "Entrada" ? "+ " : "− "}
                    {r.amount}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {r.direction}
                    {r.pending && <span className="ml-1 rounded bg-warning px-1 text-warning-foreground">pendente</span>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      );
    case "categories": {
      const max = Math.max(...b.rows.map((r) => r.total), 1);
      return (
        <div className="rounded-xl border bg-card p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{b.title}</p>
          {b.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum consumo confirmado neste recorte.</p>
          ) : (
            <ul className="space-y-2.5">
              {b.rows.map((r) => (
                <li key={r.category}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate">
                      {r.category} <span className="text-xs text-muted-foreground">({r.count})</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{r.formatted}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-muted">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${(r.total / max) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
  }
}
