import * as React from "react";
import { motion } from "framer-motion";
import { BarChart3, LineChart, PackageSearch, TrendingUp, AlertTriangle } from "lucide-react";
import { ResponsiveContainer, Line, LineChart as RLineChart, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from "recharts";

import AppShell from "@/components/AppShell";
import EmptyState from "@/components/EmptyState";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTransactions } from "@/hooks/use-finance";
import { useProducts } from "@/hooks/use-inventory";
import { cn } from "@/lib/utils";

function money(n: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n ?? 0);
}

function monthKey(d: string) {
  // d is YYYY-MM-DD
  const [y, m] = d.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, 1);
  return date.toLocaleString(undefined, { month: "short", year: "2-digit" });
}

export default function AnalyticsPage() {
  const txns = useTransactions();
  const products = useProducts();

  const derived = React.useMemo(() => {
    const t = txns.data ?? [];
    const byMonth = new Map<string, { month: string; income: number; expense: number; profit: number }>();
    for (const x of t) {
      const mk = monthKey(x.txnDate as any);
      const row = byMonth.get(mk) ?? { month: mk, income: 0, expense: 0, profit: 0 };
      const amt = Number(x.amount);
      if (x.type === "income") row.income += amt;
      else row.expense += amt;
      row.profit = row.income - row.expense;
      byMonth.set(mk, row);
    }
    const series = Array.from(byMonth.values());
    // keep in rough chronological order by parsing back
    const order = (k: string) => {
      const [mon, yr] = k.split(" ");
      const y = Number(yr);
      const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(mon);
      return y * 12 + m;
    };
    series.sort((a, b) => order(a.month) - order(b.month));

    const prods = products.data ?? [];
    const lowStock = prods.filter((p) => Number(p.stockQuantity ?? 0) <= Number(p.reorderPoint ?? 0)).length;

    // "Best sellers" proxy (no direct endpoint): show top priced products (placeholder analytics).
    const best = [...prods]
      .sort((a, b) => Number(b.unitPrice) - Number(a.unitPrice))
      .slice(0, 6)
      .map((p) => ({ name: p.name, value: Number(p.unitPrice) }));

    return { series, lowStock, best };
  }, [txns.data, products.data]);

  return (
    <AppShell
      title="Analytics"
      subtitle="Lightweight visuals: trends you can act on. Built from your transactions and inventory."
      actions={
        <Button
          type="button"
          variant="outline"
          data-testid="analytics-refresh"
          onClick={() => {
            txns.refetch();
            products.refetch();
          }}
          className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
        >
          <TrendingUp className="mr-2 h-4 w-4 text-primary" />
          Refresh
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60 lg:col-span-2">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
          <div className="pointer-events-none absolute inset-0 grain" />
          <div className="relative">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Monthly performance
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Profit trend</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Net profit aggregated by month (income − expense).
                </p>
              </div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-background/60 ring-1 ring-border/70 shadow-sm">
                <LineChart className="h-5 w-5 text-primary" />
              </div>
            </div>

            <div className="mt-6 h-[280px]" data-testid="analytics-profit-chart">
              {txns.isLoading ? (
                <div className="h-full rounded-3xl bg-muted/60 animate-pulse" />
              ) : txns.isError ? (
                <EmptyState
                  testId="analytics-profit-error"
                  icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
                  title="Chart data couldn’t load"
                  description={(txns.error as Error)?.message ?? "Please try again."}
                  actionLabel="Retry"
                  onAction={() => txns.refetch()}
                />
              ) : derived.series.length === 0 ? (
                <EmptyState
                  testId="analytics-profit-empty"
                  icon={<BarChart3 className="h-6 w-6 text-primary" />}
                  title="No data yet"
                  description="Add transactions to see monthly performance."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <RLineChart data={derived.series} margin={{ left: 6, right: 8, top: 10, bottom: 0 }}>
                    <CartesianGrid stroke="hsl(var(--border) / 0.7)" strokeDasharray="4 6" />
                    <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card) / 0.9)",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 16,
                        boxShadow: "var(--shadow-sm)",
                      }}
                      formatter={(v: any) => money(Number(v))}
                    />
                    <Line
                      type="monotone"
                      dataKey="profit"
                      stroke="hsl(var(--primary))"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 6 }}
                    />
                  </RLineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/12 via-transparent to-primary/10" />
          <div className="pointer-events-none absolute inset-0 grain" />
          <div className="relative">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Inventory health
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Low-stock count</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Products at or below reorder point.
                </p>
              </div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-background/60 ring-1 ring-border/70 shadow-sm">
                <PackageSearch className="h-5 w-5 text-accent" />
              </div>
            </div>

            <div className="mt-6">
              {products.isLoading ? (
                <div className="h-28 rounded-3xl bg-muted/60 animate-pulse" />
              ) : products.isError ? (
                <EmptyState
                  testId="analytics-inventory-error"
                  icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
                  title="Inventory couldn’t load"
                  description={(products.error as Error)?.message ?? "Please try again."}
                  actionLabel="Retry"
                  onAction={() => products.refetch()}
                />
              ) : (
                <div className={cn("rounded-3xl border bg-background/55 p-6 ring-1 ring-border/60", "shadow-sm")}>
                  <div className="text-5xl font-black tracking-tight" data-testid="analytics-lowstock-value">
                    {derived.lowStock}
                  </div>
                  <div className="mt-2 text-sm text-muted-foreground">
                    Restock these items to protect revenue.
                  </div>
                  <div className="mt-4 rounded-2xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive ring-1 ring-destructive/20">
                    Tip: Use Inventory → “Add movement” to log restocks.
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-0 grain" />
          <div className="relative">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Breakdown
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Income vs expenses</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Monthly totals (approx) from ledger entries.
                </p>
              </div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-background/60 ring-1 ring-border/70 shadow-sm">
                <BarChart3 className="h-5 w-5 text-primary" />
              </div>
            </div>

            <div className="mt-6 h-[260px]" data-testid="analytics-income-expense-chart">
              {txns.isLoading ? (
                <div className="h-full rounded-3xl bg-muted/60 animate-pulse" />
              ) : derived.series.length === 0 ? (
                <EmptyState
                  testId="analytics-income-expense-empty"
                  icon={<BarChart3 className="h-6 w-6 text-primary" />}
                  title="No data yet"
                  description="Add transactions to see breakdown."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={derived.series} margin={{ left: 6, right: 8, top: 10, bottom: 0 }}>
                    <CartesianGrid stroke="hsl(var(--border) / 0.7)" strokeDasharray="4 6" />
                    <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card) / 0.9)",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 16,
                        boxShadow: "var(--shadow-sm)",
                      }}
                      formatter={(v: any) => money(Number(v))}
                    />
                    <Bar dataKey="income" fill="hsl(var(--chart-1))" radius={[10, 10, 0, 0]} />
                    <Bar dataKey="expense" fill="hsl(var(--chart-2))" radius={[10, 10, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/10" />
          <div className="pointer-events-none absolute inset-0 grain" />
          <div className="relative">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Spotlight (proxy)
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Best-selling products</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Placeholder ranking from current unit prices (wire to real sales aggregation later).
                </p>
              </div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-background/60 ring-1 ring-border/70 shadow-sm">
                <TrendingUp className="h-5 w-5 text-accent" />
              </div>
            </div>

            <div className="mt-6 grid gap-3" data-testid="analytics-best-products">
              {products.isLoading ? (
                <>
                  <div className="h-14 rounded-2xl bg-muted/60 animate-pulse" />
                  <div className="h-14 rounded-2xl bg-muted/60 animate-pulse" />
                  <div className="h-14 rounded-2xl bg-muted/60 animate-pulse" />
                </>
              ) : derived.best.length === 0 ? (
                <EmptyState
                  testId="analytics-best-empty"
                  icon={<PackageSearch className="h-6 w-6 text-primary" />}
                  title="No products yet"
                  description="Add products to populate the spotlight list."
                />
              ) : (
                derived.best.map((p, idx) => (
                  <motion.div
                    key={p.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.04 * idx, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      "rounded-2xl border bg-background/55 p-4 ring-1 ring-border/60 shadow-sm",
                      "hover:shadow-md hover:-translate-y-0.5 transition-all"
                    )}
                    data-testid={`analytics-best-row-${idx}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{p.name}</div>
                        <div className="mt-1 text-xs text-muted-foreground">Rank #{idx + 1}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-extrabold">{money(p.value)}</div>
                        <div className="mt-1 text-xs text-muted-foreground">Unit price</div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
