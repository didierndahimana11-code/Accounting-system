import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export default function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "primary",
  trend,
  testId,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "primary" | "accent" | "muted";
  trend?: { label: string; value: string; positive?: boolean };
  testId: string;
}) {
  const glow =
    tone === "accent"
      ? "from-accent/18 via-accent/8 to-transparent"
      : tone === "muted"
        ? "from-muted/55 via-transparent to-transparent"
        : "from-primary/18 via-primary/8 to-transparent";

  const ring =
    tone === "accent"
      ? "ring-accent/20"
      : tone === "muted"
        ? "ring-border/60"
        : "ring-primary/20";

  return (
    <Card
      data-testid={testId}
      className={cn(
        "relative overflow-hidden rounded-3xl border bg-card p-5 shadow-sm",
        "transition-all duration-300 ease-out",
        "hover:shadow-md hover:-translate-y-0.5",
        ring,
      )}
    >
      <div className={cn("pointer-events-none absolute inset-0 opacity-100", "bg-gradient-to-br", glow)} />
      <div className="pointer-events-none absolute inset-0 grain" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {label}
          </div>
          <div className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">{value}</div>
          {hint ? <div className="mt-1 text-sm text-muted-foreground">{hint}</div> : null}
        </div>

        {icon ? (
          <div
            className={cn(
              "grid h-12 w-12 place-items-center rounded-2xl",
              "bg-background/70 ring-1 ring-border/70 shadow-sm",
            )}
          >
            {icon}
          </div>
        ) : null}
      </div>

      {trend ? (
        <div className="relative mt-4 flex items-center justify-between rounded-2xl bg-background/55 px-3 py-2 ring-1 ring-border/60">
          <div className="text-xs text-muted-foreground">{trend.label}</div>
          <div className={cn("text-sm font-semibold", trend.positive ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
            {trend.value}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
