import * as React from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { AlertTriangle, Boxes, CreditCard, DollarSign, Plus, Receipt, TrendingUp } from "lucide-react";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import LoadingCard from "@/components/LoadingCard";
import EmptyState from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useDashboardSummary } from "@/hooks/use-dashboard";
import { useProducts } from "@/hooks/use-inventory";
import { cn } from "@/lib/utils";

function money(n: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n ?? 0);
}

export default function DashboardPage() {
  const summary = useDashboardSummary();
  const products = useProducts({ lowStockOnly: true });

  const quickActions = (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
      <Link
        href="/financial"
        data-testid="dashboard-quick-add-transaction"
        className={cn(
          "inline-flex h-11 items-center justify-center rounded-2xl px-4 text-sm font-semibold",
          "bg-gradient-to-r from-primary to-primary/85 text-primary-foreground",
          "shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5",
          "active:translate-y-0 transition-all duration-200 ease-out"
        )}
      >
        <Plus className="mr-2 h-4 w-4" />
        Add transaction
      </Link>

      <Link
        href="/inventory"
        data-testid="dashboard-quick-add-product"
        className={cn(
          "inline-flex h-11 items-center justify-center rounded-2xl px-4 text-sm font-semibold",
          "bg-background/60 hover:bg-background/80 text-foreground",
          "ring-1 ring-border/70 shadow-sm hover:shadow-md",
          "transition-all duration-200 ease-out"
        )}
      >
        <Boxes className="mr-2 h-4 w-4 text-primary" />
        Add product
      </Link>

      <Link
        href="/sales"
        data-testid="dashboard-quick-record-sale"
        className={cn(
          "inline-flex h-11 items-center justify-center rounded-2xl px-4 text-sm font-semibold",
          "bg-gradient-to-r from-accent to-accent/85 text-accent-foreground",
          "shadow-lg shadow-accent/20 hover:shadow-xl hover:shadow-accent/25 hover:-translate-y-0.5",
          "active:translate-y-0 transition-all duration-200 ease-out"
        )}
      >
        <Receipt className="mr-2 h-4 w-4" />
        Record sale
      </Link>
    </div>
  );

  return (
    <AppShell
      title="Dashboard"
      subtitle="A calm overview of cash, stock, and momentum — with just enough detail to act fast."
      actions={quickActions}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {summary.isLoading ? (
          <>
            <LoadingCard testId="dashboard-loading-1" />
            <LoadingCard testId="dashboard-loading-2" />
            <LoadingCard testId="dashboard-loading-3" />
            <LoadingCard testId="dashboard-loading-4" />
          </>
        ) : summary.isError ? (
          <div className="md:col-span-2 lg:col-span-4">
            <EmptyState
              testId="dashboard-error"
              icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
              title="Dashboard couldn’t load"
              description={(summary.error as Error)?.message ?? "Please try again."}
              actionLabel="Retry"
              onAction={() => summary.refetch()}
            />
          </div>
        ) : summary.data ? (
          <>
            <StatCard
              testId="dashboard-revenue"
              label="Revenue"
              value={money(summary.data.revenue)}
              hint="Total income (period)"
              icon={<TrendingUp className="h-5 w-5 text-primary" />}
              trend={{ label: "Momentum", value: "Stable", positive: true }}
              tone="primary"
            />
            <StatCard
              testId="dashboard-expenses"
              label="Expenses"
              value={money(summary.data.expenses)}
              hint="Total spend (period)"
              icon={<CreditCard className="h-5 w-5 text-accent" />}
              trend={{ label: "Spend", value: "Watch", positive: false }}
              tone="accent"
            />
            <StatCard
              testId="dashboard-profit"
              label="Profit"
              value={money(summary.data.profit)}
              hint="Revenue minus expenses"
              icon={<DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
              trend={{ label: "Net", value: summary.data.profit >= 0 ? "Positive" : "Negative", positive: summary.data.profit >= 0 }}
              tone="muted"
            />
            <StatCard
              testId="dashboard-lowstock"
              label="Low stock"
              value={summary.data.lowStockCount}
              hint="Items below reorder point"
              icon={<AlertTriangle className="h-5 w-5 text-destructive" />}
              trend={{ label: "Action", value: "Restock", positive: false }}
              tone="accent"
            />
          </>
        ) : null}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm ring-1 ring-border/60 lg:col-span-2">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-0 grain" />
          <div className="relative">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Inventory snapshot
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Low-stock alerts</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Focus on items that will block sales if they run out.
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 transition-all"
              >
                <Link href="/inventory" data-testid="dashboard-go-inventory">
                  View inventory
                </Link>
              </Button>
            </div>

            <div className="mt-5 space-y-3">
              {products.isLoading ? (
                <div className="space-y-3" data-testid="dashboard-lowstock-loading">
                  <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                </div>
              ) : products.isError ? (
                <EmptyState
                  testId="dashboard-lowstock-error"
                  icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
                  title="Low-stock list failed"
                  description={(products.error as Error)?.message ?? "Please try again."}
                  actionLabel="Retry"
                  onAction={() => products.refetch()}
                />
              ) : (products.data?.length ?? 0) === 0 ? (
                <EmptyState
                  testId="dashboard-lowstock-empty"
                  icon={<Boxes className="h-6 w-6 text-primary" />}
                  title="All stocked up"
                  description="No products are currently below the reorder point."
                />
              ) : (
                <div className="grid gap-3">
                  {products.data!.slice(0, 6).map((p, idx) => {
                    const qty = (p.stockQuantity ?? 0) as number;
                    const rp = (p.reorderPoint ?? 0) as number;
                    const denom = Math.max(rp, 1);
                    const pct = Math.max(0, Math.min(100, Math.round((qty / denom) * 100)));

                    return (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{ duration: 0.45, delay: 0.05 * idx, ease: [0.16, 1, 0.3, 1] }}
                        className={cn(
                          "rounded-2xl border bg-background/55 p-4 ring-1 ring-border/60",
                          "shadow-sm hover:shadow-md transition-all"
                        )}
                        data-testid={`dashboard-lowstock-row-${p.id}`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold">{p.name}</div>
                            <div className="mt-1 text-xs text-muted-foreground">SKU: {p.sku}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-extrabold">
                              {qty} <span className="text-muted-foreground font-semibold">/ {rp}</span>
                            </div>
                            <div className="mt-1 text-xs text-destructive">Low stock</div>
                          </div>
                        </div>
                        <div className="mt-3">
                          <Progress value={pct} className="h-2 rounded-full" />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm ring-1 ring-border/60">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/12 via-transparent to-primary/10" />
          <div className="pointer-events-none absolute inset-0 grain" />
          <div className="relative">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              What’s next
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Quick actions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The three flows most small teams do daily.
            </p>

            <div className="mt-5 grid gap-2">
              <Button
                asChild
                className="h-11 justify-start rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all"
                data-testid="dashboard-action-transaction"
              >
                <Link href="/financial">
                  <Plus className="mr-2 h-4 w-4" />
                  Log income / expense
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                className="h-11 justify-start rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
                data-testid="dashboard-action-movement"
              >
                <Link href="/inventory">
                  <Boxes className="mr-2 h-4 w-4 text-primary" />
                  Add stock movement
                </Link>
              </Button>

              <Button
                asChild
                className="h-11 justify-start rounded-2xl bg-gradient-to-r from-accent to-accent/85 text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-xl hover:shadow-accent/25 transition-all"
                data-testid="dashboard-action-sale"
              >
                <Link href="/sales">
                  <Receipt className="mr-2 h-4 w-4" />
                  Record a sale
                </Link>
              </Button>
            </div>

            <div className="mt-6 rounded-2xl border bg-background/55 p-4 ring-1 ring-border/60">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Insight
              </div>
              <div className="mt-2 text-sm font-semibold">
                Clean books + healthy stock = faster decisions.
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                Keep transactions and movements up-to-date to power analytics.
              </div>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
