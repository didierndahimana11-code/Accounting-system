import * as React from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { Download, Edit, FileBarChart2, Plus, Trash2 } from "lucide-react";

import AppShell from "@/components/AppShell";
import DataToolbar from "@/components/DataToolbar";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

import { api } from "@shared/routes";
import type { Transaction } from "@shared/schema";
import { useBalanceSheet, useCashFlow, useCreateTransaction, useDeleteTransaction, useProfitAndLoss, useTransactions, useUpdateTransaction } from "@/hooks/use-finance";
import { cn } from "@/lib/utils";

const txnFormSchema = api.finance.transactions.create.input;

type TxnForm = z.infer<typeof txnFormSchema>;

function money(n: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n ?? 0);
}

export default function FinancialPage() {
  const { toast } = useToast();

  const [search, setSearch] = React.useState("");
  const [type, setType] = React.useState<"income" | "expense" | "all">("all");
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");

  const list = useTransactions({
    search: search || undefined,
    type: type === "all" ? undefined : type,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const create = useCreateTransaction();
  const update = useUpdateTransaction();
  const del = useDeleteTransaction();

  const pnl = useProfitAndLoss({ fromDate: fromDate || undefined, toDate: toDate || undefined });
  const cash = useCashFlow({ fromDate: fromDate || undefined, toDate: toDate || undefined });
  const bal = useBalanceSheet({ asOfDate: toDate || undefined });

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editTxn, setEditTxn] = React.useState<Transaction | null>(null);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleteId, setDeleteId] = React.useState<number | null>(null);

  const form = useForm<TxnForm>({
    resolver: zodResolver(txnFormSchema),
    defaultValues: {
      txnDate: new Date().toISOString().slice(0, 10),
      type: "expense",
      category: "",
      description: "",
      amount: 0,
    },
  });

  const editSchema = api.finance.transactions.update.input;
  type EditTxnForm = z.infer<typeof editSchema>;
  const editForm = useForm<EditTxnForm>({
    resolver: zodResolver(editSchema),
    defaultValues: {},
  });

  const onCreate = async (values: TxnForm) => {
    try {
      await create.mutateAsync(values as any);
      toast({ title: "Transaction added", description: "Your ledger is updated." });
      setCreateOpen(false);
      form.reset({
        txnDate: new Date().toISOString().slice(0, 10),
        type: "expense",
        category: "",
        description: "",
        amount: 0,
      });
    } catch (e) {
      toast({ title: "Failed to add transaction", description: (e as Error).message, variant: "destructive" });
    }
  };

  const onEdit = async (values: EditTxnForm) => {
    if (!editTxn) return;
    try {
      await update.mutateAsync({ id: editTxn.id, updates: values as any });
      toast({ title: "Transaction updated", description: "Changes saved." });
      setEditOpen(false);
      setEditTxn(null);
    } catch (e) {
      toast({ title: "Update failed", description: (e as Error).message, variant: "destructive" });
    }
  };

  const onDelete = async () => {
    if (!deleteId) return;
    try {
      await del.mutateAsync(deleteId);
      toast({ title: "Transaction deleted", description: "Removed from ledger." });
    } catch (e) {
      toast({ title: "Delete failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setConfirmOpen(false);
      setDeleteId(null);
    }
  };

  const actions = (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          // Export placeholder action wired: triggers download of current list as JSON.
          const data = list.data ?? [];
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `transactions-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
        }}
        data-testid="finance-export"
        className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
      >
        <Download className="mr-2 h-4 w-4" />
        Export
      </Button>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogTrigger asChild>
          <Button
            data-testid="finance-create-open"
            className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 transition-all"
          >
            <Plus className="mr-2 h-4 w-4" />
            New transaction
          </Button>
        </DialogTrigger>
        <DialogContent className="rounded-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl">New transaction</DialogTitle>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onCreate)}
            className="grid gap-4 overflow-y-auto flex-1"
            data-testid="finance-create-form"
          >
            <div className="grid gap-2">
              <Label htmlFor="txnDate">Date</Label>
              <Input
                id="txnDate"
                type="date"
                data-testid="finance-create-date"
                {...form.register("txnDate")}
                className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
              />
              {form.formState.errors.txnDate ? (
                <p className="text-xs text-destructive">{form.formState.errors.txnDate.message as string}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label>Type</Label>
              <Select
                value={form.watch("type")}
                onValueChange={(v) => form.setValue("type", v as any, { shouldValidate: true })}
              >
                <SelectTrigger className="h-11 rounded-2xl" data-testid="finance-create-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.type ? (
                <p className="text-xs text-destructive">{form.formState.errors.type.message as string}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                data-testid="finance-create-category"
                placeholder="e.g. Sales, Rent, Utilities"
                {...form.register("category")}
                className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                data-testid="finance-create-description"
                placeholder="Short note (optional)"
                {...form.register("description")}
                className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                inputMode="decimal"
                data-testid="finance-create-amount"
                {...form.register("amount", { valueAsNumber: true })}
                className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
              />
              {form.formState.errors.amount ? (
                <p className="text-xs text-destructive">{form.formState.errors.amount.message as string}</p>
              ) : null}
            </div>

            <DialogFooter className="mt-2">
              <Button
                type="submit"
                data-testid="finance-create-submit"
                disabled={create.isPending}
                className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
              >
                {create.isPending ? "Creating…" : "Create transaction"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );

  return (
    <AppShell
      title="Financial Management"
      subtitle="Track income & expenses, then generate clean statements — P&L, cash flow, and balance sheet."
      actions={actions}
    >
      <Tabs defaultValue="transactions" className="w-full" data-testid="finance-tabs">
        <TabsList className="grid w-full grid-cols-2 rounded-2xl bg-card/70 p-1 ring-1 ring-border/60 md:w-[520px] md:grid-cols-4">
          <TabsTrigger className="rounded-xl" value="transactions" data-testid="finance-tab-transactions">
            Transactions
          </TabsTrigger>
          <TabsTrigger className="rounded-xl" value="pnl" data-testid="finance-tab-pnl">
            P&L
          </TabsTrigger>
          <TabsTrigger className="rounded-xl" value="cashflow" data-testid="finance-tab-cashflow">
            Cash flow
          </TabsTrigger>
          <TabsTrigger className="rounded-xl" value="balancesheet" data-testid="finance-tab-balancesheet">
            Balance sheet
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="mt-5">
          <DataToolbar
            testIdPrefix="finance"
            title="Transaction history"
            description="Search, filter and keep your ledger clean. Every entry becomes analytics."
            searchValue={search}
            onSearchChange={setSearch}
            onClear={() => {
              setSearch("");
              setType("all");
              setFromDate("");
              setToDate("");
            }}
            filtersSlot={
              <>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger className="h-11 rounded-2xl w-[160px]" data-testid="finance-filter-type">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-11 rounded-2xl"
                    data-testid="finance-filter-fromDate"
                  />
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-11 rounded-2xl"
                    data-testid="finance-filter-toDate"
                  />
                </div>
              </>
            }
            primaryAction={null}
          />

          <Card className="mt-4 overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
            <div className="relative p-5">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-accent/8" />
              <div className="pointer-events-none absolute inset-0 grain" />

              <div className="relative">
                {list.isLoading ? (
                  <div className="space-y-3" data-testid="finance-transactions-loading">
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  </div>
                ) : list.isError ? (
                  <EmptyState
                    testId="finance-transactions-error"
                    icon={<FileBarChart2 className="h-6 w-6 text-destructive" />}
                    title="Transactions couldn’t load"
                    description={(list.error as Error)?.message ?? "Please try again."}
                    actionLabel="Retry"
                    onAction={() => list.refetch()}
                  />
                ) : (list.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    testId="finance-transactions-empty"
                    icon={<FileBarChart2 className="h-6 w-6 text-primary" />}
                    title="No transactions yet"
                    description="Add your first income or expense. Everything else builds from this."
                    actionLabel="Add transaction"
                    onAction={() => setCreateOpen(true)}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <Table data-testid="finance-transactions-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {list.data!.map((t, idx) => (
                          <motion.tr
                            key={t.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25, delay: Math.min(0.18, idx * 0.02) }}
                            className="border-b last:border-b-0"
                            data-testid={`finance-row-${t.id}`}
                          >
                            <TableCell className="font-medium">{t.txnDate}</TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                                  t.type === "income"
                                    ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300"
                                    : "bg-accent/10 text-accent ring-accent/25"
                                )}
                              >
                                {t.type}
                              </span>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{t.category ?? "—"}</TableCell>
                            <TableCell className="max-w-[420px] truncate text-muted-foreground">
                              {t.description ?? "—"}
                            </TableCell>
                            <TableCell className="text-right font-extrabold">
                              {money(Number(t.amount))}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => {
                                    setEditTxn(t);
                                    setEditOpen(true);
                                    editForm.reset({
                                      txnDate: t.txnDate as any,
                                      type: t.type as any,
                                      category: t.category ?? undefined,
                                      description: t.description ?? undefined,
                                      amount: Number(t.amount) as any,
                                    });
                                  }}
                                  data-testid={`finance-edit-${t.id}`}
                                  className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => {
                                    setDeleteId(t.id);
                                    setConfirmOpen(true);
                                  }}
                                  data-testid={`finance-delete-${t.id}`}
                                  className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </motion.tr>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Edit dialog */}
          <Dialog open={editOpen} onOpenChange={(v) => { setEditOpen(v); if (!v) setEditTxn(null); }}>
            <DialogContent className="rounded-3xl max-h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="text-2xl">Edit transaction</DialogTitle>
              </DialogHeader>

              <form onSubmit={editForm.handleSubmit(onEdit)} className="grid gap-4 overflow-y-auto flex-1" data-testid="finance-edit-form">
                <div className="grid gap-2">
                  <Label htmlFor="e-txnDate">Date</Label>
                  <Input
                    id="e-txnDate"
                    type="date"
                    data-testid="finance-edit-date"
                    {...editForm.register("txnDate")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                <div className="grid gap-2">
                  <Label>Type</Label>
                  <Select
                    value={(editForm.watch("type") as any) ?? ""}
                    onValueChange={(v) => editForm.setValue("type", v as any, { shouldValidate: true })}
                  >
                    <SelectTrigger className="h-11 rounded-2xl" data-testid="finance-edit-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="expense">Expense</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="e-category">Category</Label>
                  <Input
                    id="e-category"
                    data-testid="finance-edit-category"
                    {...editForm.register("category")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="e-description">Description</Label>
                  <Input
                    id="e-description"
                    data-testid="finance-edit-description"
                    {...editForm.register("description")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="e-amount">Amount</Label>
                  <Input
                    id="e-amount"
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    data-testid="finance-edit-amount"
                    {...editForm.register("amount", { valueAsNumber: true })}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    data-testid="finance-edit-submit"
                    disabled={update.isPending}
                    className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
                  >
                    {update.isPending ? "Saving…" : "Save changes"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title="Delete transaction?"
            description="This removes the entry from your ledger and will affect statements."
            confirmLabel={del.isPending ? "Deleting…" : "Delete"}
            confirmTestId="finance-delete-confirm"
            cancelTestId="finance-delete-cancel"
            onConfirm={onDelete}
          />
        </TabsContent>

        <TabsContent value="pnl" className="mt-5">
          <StatementCard
            testId="finance-pnl"
            title="Profit & Loss"
            subtitle="Income vs expenses for the selected range."
            loading={pnl.isLoading}
            error={pnl.isError ? (pnl.error as Error).message : null}
            onRetry={() => pnl.refetch()}
            content={
              pnl.data ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Metric label="Total income" value={money(pnl.data.totalIncome)} tone="good" />
                  <Metric label="Total expenses" value={money(pnl.data.totalExpenses)} tone="warn" />
                  <Metric label="Net profit" value={money(pnl.data.netProfit)} tone={pnl.data.netProfit >= 0 ? "good" : "bad"} />
                </div>
              ) : null
            }
          />
        </TabsContent>

        <TabsContent value="cashflow" className="mt-5">
          <StatementCard
            testId="finance-cashflow"
            title="Cash flow"
            subtitle="Operating, investing, financing — and net cash movement."
            loading={cash.isLoading}
            error={cash.isError ? (cash.error as Error).message : null}
            onRetry={() => cash.refetch()}
            content={
              cash.data ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  <Metric label="Operating" value={money(cash.data.operating)} />
                  <Metric label="Investing" value={money(cash.data.investing)} />
                  <Metric label="Financing" value={money(cash.data.financing)} />
                  <Metric label="Net cash flow" value={money(cash.data.netCashFlow)} tone={cash.data.netCashFlow >= 0 ? "good" : "bad"} />
                </div>
              ) : null
            }
          />
        </TabsContent>

        <TabsContent value="balancesheet" className="mt-5">
          <StatementCard
            testId="finance-balancesheet"
            title="Balance sheet"
            subtitle="Assets, liabilities, and equity as of a date."
            loading={bal.isLoading}
            error={bal.isError ? (bal.error as Error).message : null}
            onRetry={() => bal.refetch()}
            content={
              bal.data ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Metric label="Assets" value={money(bal.data.assets)} />
                  <Metric label="Liabilities" value={money(bal.data.liabilities)} />
                  <Metric label="Equity" value={money(bal.data.equity)} />
                </div>
              ) : null
            }
          />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

function StatementCard({
  testId,
  title,
  subtitle,
  loading,
  error,
  onRetry,
  content,
}: {
  testId: string;
  title: string;
  subtitle: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  content: React.ReactNode;
}) {
  return (
    <Card data-testid={testId} className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
      <div className="pointer-events-none absolute inset-0 grain" />
      <div className="relative">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Statement
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              // Export placeholder action wired: prints statement to new window.
              window.print();
            }}
            data-testid={`${testId}-export`}
            className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
          >
            <Download className="mr-2 h-4 w-4" />
            Print / Export
          </Button>
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="grid gap-3" data-testid={`${testId}-loading`}>
              <div className="h-20 rounded-2xl bg-muted/60 animate-pulse" />
              <div className="h-20 rounded-2xl bg-muted/60 animate-pulse" />
            </div>
          ) : error ? (
            <EmptyState
              testId={`${testId}-error`}
              icon={<FileBarChart2 className="h-6 w-6 text-destructive" />}
              title="Statement couldn’t load"
              description={error}
              actionLabel="Retry"
              onAction={onRetry}
            />
          ) : (
            content
          )}
        </div>
      </div>
    </Card>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "good" | "warn" | "bad";
}) {
  const badge =
    tone === "good"
      ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300"
      : tone === "bad"
        ? "bg-destructive/10 text-destructive ring-destructive/25"
        : tone === "warn"
          ? "bg-accent/10 text-accent ring-accent/25"
          : "bg-muted/60 text-foreground ring-border/60";

  return (
    <div className="rounded-3xl border bg-background/55 p-5 shadow-sm ring-1 ring-border/60">
      <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-extrabold tracking-tight">{value}</div>
      <div className={cn("mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1", badge)}>
        {tone === "good" ? "Healthy" : tone === "bad" ? "Attention" : tone === "warn" ? "Watch" : "Baseline"}
      </div>
    </div>
  );
}
