import * as React from "react";
import { z } from "zod";
import { motion } from "framer-motion";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Plus, Trash2, Edit, Receipt, Users, ShoppingBag, AlertTriangle } from "lucide-react";

import AppShell from "@/components/AppShell";
import DataToolbar from "@/components/DataToolbar";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";

import { api } from "@shared/routes";
import type { Customer, Product, Sale } from "@shared/schema";
import {
  useAddSaleItem,
  useCreateCustomer,
  useCreateSale,
  useCustomers,
  useDeleteCustomer,
  useDeleteSale,
  useSaleItems,
  useSales,
  useUpdateCustomer,
  useUpdateSale,
} from "@/hooks/use-sales";
import { useProducts } from "@/hooks/use-inventory";
import { cn } from "@/lib/utils";

function money(n: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n ?? 0);
}

export default function SalesPage() {
  const { toast } = useToast();

  const customers = useCustomers();
  const products = useProducts();

  const [customerSearch, setCustomerSearch] = React.useState("");
  const [salesFrom, setSalesFrom] = React.useState("");
  const [salesTo, setSalesTo] = React.useState("");
  const [filterCustomerId, setFilterCustomerId] = React.useState<string>("all");

  const sales = useSales({
    fromDate: salesFrom || undefined,
    toDate: salesTo || undefined,
    customerId: filterCustomerId === "all" ? undefined : Number(filterCustomerId),
  });

  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const createSale = useCreateSale();
  const updateSale = useUpdateSale();
  const deleteSale = useDeleteSale();

  const addItem = useAddSaleItem();

  // dialogs
  const [customerOpen, setCustomerOpen] = React.useState(false);
  const [saleOpen, setSaleOpen] = React.useState(false);
  const [itemsOpen, setItemsOpen] = React.useState(false);

  // edit states
  const [editCustomer, setEditCustomer] = React.useState<Customer | null>(null);
  const [editSale, setEditSale] = React.useState<Sale | null>(null);
  const [activeSaleId, setActiveSaleId] = React.useState<number | null>(null);

  // confirm delete
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [confirmTarget, setConfirmTarget] = React.useState<{ kind: "customer" | "sale"; id: number } | null>(null);

  const customerSchema = api.sales.customers.create.input;
  const customerForm = useForm<z.infer<typeof customerSchema>>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", email: "", phone: "" },
  });

  const saleSchema = api.sales.sales.create.input;
  const saleForm = useForm<z.infer<typeof saleSchema>>({
    resolver: zodResolver(saleSchema),
    defaultValues: { saleDate: new Date().toISOString().slice(0, 10), customerId: undefined, totalAmount: 0 } as any,
  });

  const itemSchema = api.sales.sales.addItem.input;
  const itemForm = useForm<z.infer<typeof itemSchema>>({
    resolver: zodResolver(itemSchema),
    defaultValues: { productId: undefined as any, quantity: 1, unitPrice: 0, lineTotal: 0 } as any,
  });

  const items = useSaleItems(activeSaleId ?? 0);

  React.useEffect(() => {
    // keep lineTotal in sync
    const sub = itemForm.watch((v) => {
      const qty = Number(v.quantity ?? 0);
      const price = Number(v.unitPrice ?? 0);
      const total = Number.isFinite(qty * price) ? qty * price : 0;
      itemForm.setValue("lineTotal", total as any, { shouldValidate: false, shouldDirty: true });
    });
    return () => sub.unsubscribe();
  }, [itemForm]);

  const handleDeleteConfirmed = async () => {
    if (!confirmTarget) return;
    try {
      if (confirmTarget.kind === "customer") await deleteCustomer.mutateAsync(confirmTarget.id);
      if (confirmTarget.kind === "sale") await deleteSale.mutateAsync(confirmTarget.id);
      toast({ title: "Deleted", description: "Item removed." });
    } catch (e) {
      toast({ title: "Delete failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setConfirmOpen(false);
      setConfirmTarget(null);
    }
  };

  const filteredCustomers = React.useMemo(() => {
    const term = customerSearch.trim().toLowerCase();
    if (!term) return customers.data ?? [];
    return (customers.data ?? []).filter((c) => c.name.toLowerCase().includes(term));
  }, [customers.data, customerSearch]);

  return (
    <AppShell
      title="Sales"
      subtitle="Record sales, attach items, generate receipts — and build customer history."
      actions={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Dialog
            open={saleOpen}
            onOpenChange={(v) => {
              setSaleOpen(v);
              if (!v) {
                setEditSale(null);
                saleForm.reset({ saleDate: new Date().toISOString().slice(0, 10), customerId: undefined, totalAmount: 0 } as any);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                data-testid="sales-sale-open"
                className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 transition-all"
              >
                <Plus className="mr-2 h-4 w-4" />
                New sale
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl max-h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="text-2xl">{editSale ? "Edit sale" : "New sale"}</DialogTitle>
              </DialogHeader>

              <form
                onSubmit={saleForm.handleSubmit(async (values) => {
                  try {
                    if (editSale) {
                      await updateSale.mutateAsync({ id: editSale.id, updates: values as any });
                      toast({ title: "Sale updated", description: "Saved changes." });
                    } else {
                      const created = await createSale.mutateAsync(values as any);
                      toast({ title: "Sale created", description: "Now add items for receipt." });
                      // open items modal
                      setActiveSaleId((created as any).id);
                      setItemsOpen(true);
                    }
                    setSaleOpen(false);
                  } catch (e) {
                    toast({ title: "Save failed", description: (e as Error).message, variant: "destructive" });
                  }
                })}
                className="grid gap-4 overflow-y-auto flex-1"
                data-testid="sales-sale-form"
              >
                <div className="grid gap-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    data-testid="sales-sale-date"
                    {...saleForm.register("saleDate")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                <div className="grid gap-2">
                  <Label>Customer</Label>
                  <Select
                    value={saleForm.watch("customerId") ? String(saleForm.watch("customerId")) : "none"}
                    onValueChange={(v) => saleForm.setValue("customerId", v === "none" ? undefined : Number(v), { shouldValidate: true })}
                  >
                    <SelectTrigger className="h-11 rounded-2xl" data-testid="sales-sale-customer">
                      <SelectValue placeholder="Select customer (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No customer</SelectItem>
                      {(customers.data ?? []).map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label>Total amount</Label>
                  <Input
                    type="number"
                    step="0.01"
                    data-testid="sales-sale-total"
                    {...saleForm.register("totalAmount", { valueAsNumber: true })}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    data-testid="sales-sale-submit"
                    disabled={createSale.isPending || updateSale.isPending}
                    className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
                  >
                    {editSale ? (updateSale.isPending ? "Saving…" : "Save sale") : createSale.isPending ? "Creating…" : "Create sale"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog
            open={customerOpen}
            onOpenChange={(v) => {
              setCustomerOpen(v);
              if (!v) {
                setEditCustomer(null);
                customerForm.reset({ name: "", email: "", phone: "" });
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                data-testid="sales-customer-open"
                variant="outline"
                className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
              >
                <Users className="mr-2 h-4 w-4 text-primary" />
                Add customer
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl max-h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="text-2xl">{editCustomer ? "Edit customer" : "New customer"}</DialogTitle>
              </DialogHeader>

              <form
                onSubmit={customerForm.handleSubmit(async (values) => {
                  try {
                    if (editCustomer) {
                      await updateCustomer.mutateAsync({ id: editCustomer.id, updates: values });
                      toast({ title: "Customer updated", description: "Saved changes." });
                    } else {
                      await createCustomer.mutateAsync(values);
                      toast({ title: "Customer created", description: "Added." });
                    }
                    setCustomerOpen(false);
                  } catch (e) {
                    toast({ title: "Save failed", description: (e as Error).message, variant: "destructive" });
                  }
                })}
                className="grid gap-4 overflow-y-auto flex-1"
                data-testid="sales-customer-form"
              >
                <div className="grid gap-2">
                  <Label>Name</Label>
                  <Input
                    data-testid="sales-customer-name"
                    {...customerForm.register("name")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    placeholder="e.g. Jordan Lee"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      data-testid="sales-customer-email"
                      {...customerForm.register("email")}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                      placeholder="optional"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Phone</Label>
                    <Input
                      data-testid="sales-customer-phone"
                      {...customerForm.register("phone")}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                      placeholder="optional"
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    data-testid="sales-customer-submit"
                    disabled={createCustomer.isPending || updateCustomer.isPending}
                    className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
                  >
                    {editCustomer ? (updateCustomer.isPending ? "Saving…" : "Save customer") : createCustomer.isPending ? "Creating…" : "Create customer"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      <Tabs defaultValue="sales" className="w-full" data-testid="sales-tabs">
        <TabsList className="grid w-full grid-cols-2 rounded-2xl bg-card/70 p-1 ring-1 ring-border/60 md:w-[520px] md:grid-cols-2">
          <TabsTrigger className="rounded-xl" value="sales" data-testid="sales-tab-sales">
            Sales
          </TabsTrigger>
          <TabsTrigger className="rounded-xl" value="customers" data-testid="sales-tab-customers">
            Customers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="mt-5">
          <DataToolbar
            testIdPrefix="sales-sales"
            title="Sales history"
            description="Filter by date or customer, then open a sale to add items & generate a receipt."
            searchValue=""
            onSearchChange={() => {}}
            onClear={() => {
              setSalesFrom("");
              setSalesTo("");
              setFilterCustomerId("all");
            }}
            filtersSlot={
              <>
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={salesFrom}
                    onChange={(e) => setSalesFrom(e.target.value)}
                    className="h-11 rounded-2xl"
                    data-testid="sales-filter-fromDate"
                  />
                  <Input
                    type="date"
                    value={salesTo}
                    onChange={(e) => setSalesTo(e.target.value)}
                    className="h-11 rounded-2xl"
                    data-testid="sales-filter-toDate"
                  />
                </div>

                <Select value={filterCustomerId} onValueChange={setFilterCustomerId}>
                  <SelectTrigger className="h-11 w-[220px] rounded-2xl" data-testid="sales-filter-customer">
                    <SelectValue placeholder="Customer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All customers</SelectItem>
                    {(customers.data ?? []).map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            }
          />

          <Card className="mt-4 overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
            <div className="relative p-5">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-accent/8" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                {sales.isLoading ? (
                  <div className="space-y-3" data-testid="sales-sales-loading">
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  </div>
                ) : sales.isError ? (
                  <EmptyState
                    testId="sales-sales-error"
                    icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
                    title="Sales couldn’t load"
                    description={(sales.error as Error)?.message ?? "Please try again."}
                    actionLabel="Retry"
                    onAction={() => sales.refetch()}
                  />
                ) : (sales.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    testId="sales-sales-empty"
                    icon={<Receipt className="h-6 w-6 text-primary" />}
                    title="No sales yet"
                    description="Create a sale to start generating receipts and best-sellers analytics."
                    actionLabel="New sale"
                    onAction={() => setSaleOpen(true)}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <Table data-testid="sales-sales-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Customer ID</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sales.data!.map((s, idx) => (
                          <motion.tr
                            key={s.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, delay: Math.min(0.18, idx * 0.02) }}
                            className="border-b last:border-b-0"
                            data-testid={`sales-sale-row-${s.id}`}
                          >
                            <TableCell className="font-semibold">#{s.id}</TableCell>
                            <TableCell className="font-medium">{s.saleDate}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{s.customerId ?? "—"}</TableCell>
                            <TableCell className="text-right font-extrabold">{money(Number(s.totalAmount))}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    setActiveSaleId(s.id);
                                    setItemsOpen(true);
                                  }}
                                  data-testid={`sales-items-${s.id}`}
                                  className="h-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                >
                                  <ShoppingBag className="mr-2 h-4 w-4 text-primary" />
                                  Items / Receipt
                                </Button>

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => {
                                    setEditSale(s as any);
                                    setSaleOpen(true);
                                    saleForm.reset({
                                      saleDate: s.saleDate as any,
                                      customerId: (s.customerId ?? undefined) as any,
                                      totalAmount: Number(s.totalAmount) as any,
                                    } as any);
                                  }}
                                  data-testid={`sales-sale-edit-${s.id}`}
                                  className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => {
                                    setConfirmTarget({ kind: "sale", id: s.id });
                                    setConfirmOpen(true);
                                  }}
                                  data-testid={`sales-sale-delete-${s.id}`}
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
        </TabsContent>

        <TabsContent value="customers" className="mt-5">
          <DataToolbar
            testIdPrefix="sales-customers"
            title="Customers"
            description="Simple CRM: who buys what, and how often."
            searchValue={customerSearch}
            onSearchChange={setCustomerSearch}
            onClear={() => setCustomerSearch("")}
            filtersSlot={null}
          />

          <Card className="mt-4 overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
            <div className="relative p-5">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/8" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                {customers.isLoading ? (
                  <div className="space-y-3" data-testid="sales-customers-loading">
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  </div>
                ) : customers.isError ? (
                  <EmptyState
                    testId="sales-customers-error"
                    icon={<Users className="h-6 w-6 text-destructive" />}
                    title="Customers couldn’t load"
                    description={(customers.error as Error)?.message ?? "Please try again."}
                    actionLabel="Retry"
                    onAction={() => customers.refetch()}
                  />
                ) : (filteredCustomers.length ?? 0) === 0 ? (
                  <EmptyState
                    testId="sales-customers-empty"
                    icon={<Users className="h-6 w-6 text-primary" />}
                    title="No customers found"
                    description="Add customers to attach sales and build history."
                    actionLabel="Add customer"
                    onAction={() => setCustomerOpen(true)}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <Table data-testid="sales-customers-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredCustomers.map((c) => (
                          <TableRow key={c.id} data-testid={`sales-customer-row-${c.id}`}>
                            <TableCell className="font-semibold">{c.name}</TableCell>
                            <TableCell className="text-muted-foreground">{c.email ?? "—"}</TableCell>
                            <TableCell className="text-muted-foreground">{c.phone ?? "—"}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => {
                                    setEditCustomer(c);
                                    setCustomerOpen(true);
                                    customerForm.reset({
                                      name: c.name,
                                      email: c.email ?? "",
                                      phone: c.phone ?? "",
                                    });
                                  }}
                                  data-testid={`sales-customer-edit-${c.id}`}
                                  className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => {
                                    setConfirmTarget({ kind: "customer", id: c.id });
                                    setConfirmOpen(true);
                                  }}
                                  data-testid={`sales-customer-delete-${c.id}`}
                                  className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Items / Receipt */}
      <Dialog open={itemsOpen} onOpenChange={(v) => { setItemsOpen(v); if (!v) setActiveSaleId(null); }}>
        <DialogContent className="rounded-3xl max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">Sale items & receipt</DialogTitle>
          </DialogHeader>

          <div className="grid gap-4" data-testid="sales-items-modal">
            <div className="rounded-3xl border bg-background/55 p-4 ring-1 ring-border/60">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Add item
              </div>

              <form
                onSubmit={itemForm.handleSubmit(async (values) => {
                  if (!activeSaleId) return;
                  try {
                    await addItem.mutateAsync({ saleId: activeSaleId, item: values as any });
                    toast({ title: "Item added", description: "Receipt updated." });
                    itemForm.reset({ productId: undefined as any, quantity: 1, unitPrice: 0, lineTotal: 0 } as any);
                  } catch (e) {
                    toast({ title: "Failed to add item", description: (e as Error).message, variant: "destructive" });
                  }
                })}
                className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-4"
                data-testid="sales-item-form"
              >
                <div className="md:col-span-2">
                  <Label>Product</Label>
                  <Select
                    value={itemForm.watch("productId") ? String(itemForm.watch("productId")) : ""}
                    onValueChange={(v) => {
                      itemForm.setValue("productId", Number(v) as any, { shouldValidate: true });
                      const p = (products.data ?? []).find((x) => x.id === Number(v)) as Product | undefined;
                      if (p) itemForm.setValue("unitPrice", Number(p.unitPrice) as any, { shouldValidate: true });
                    }}
                  >
                    <SelectTrigger className="mt-2 h-11 rounded-2xl" data-testid="sales-item-product">
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {(products.data ?? []).map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name} — {p.sku}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Qty</Label>
                  <Input
                    type="number"
                    className="mt-2 h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    data-testid="sales-item-qty"
                    {...itemForm.register("quantity", { valueAsNumber: true })}
                  />
                </div>

                <div>
                  <Label>Unit price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="mt-2 h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    data-testid="sales-item-unitPrice"
                    {...itemForm.register("unitPrice", { valueAsNumber: true })}
                  />
                </div>

                <div className="md:col-span-3">
                  <Label>Line total</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="mt-2 h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    data-testid="sales-item-lineTotal"
                    {...itemForm.register("lineTotal", { valueAsNumber: true })}
                  />
                </div>

                <div className="md:col-span-1 flex items-end">
                  <Button
                    type="submit"
                    data-testid="sales-item-submit"
                    disabled={addItem.isPending}
                    className="h-11 w-full rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
                  >
                    {addItem.isPending ? "Adding…" : "Add item"}
                  </Button>
                </div>
              </form>
            </div>

            <Card className="overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
              <div className="relative p-5">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-accent/8" />
                <div className="pointer-events-none absolute inset-0 grain" />
                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Receipt
                      </div>
                      <div className="mt-2 text-2xl font-extrabold tracking-tight">
                        Sale #{activeSaleId ?? "—"}
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => window.print()}
                      data-testid="sales-receipt-print"
                      className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
                    >
                      <Receipt className="mr-2 h-4 w-4" />
                      Print
                    </Button>
                  </div>

                  <div className="mt-4">
                    {activeSaleId == null ? (
                      <EmptyState
                        testId="sales-items-no-sale"
                        icon={<ShoppingBag className="h-6 w-6 text-primary" />}
                        title="No sale selected"
                        description="Close and open items from a sale row."
                      />
                    ) : items.isLoading ? (
                      <div className="space-y-3" data-testid="sales-items-loading">
                        <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                        <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                      </div>
                    ) : items.isError ? (
                      <EmptyState
                        testId="sales-items-error"
                        icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
                        title="Items couldn’t load"
                        description={(items.error as Error)?.message ?? "Please try again."}
                        actionLabel="Retry"
                        onAction={() => items.refetch()}
                      />
                    ) : (items.data?.length ?? 0) === 0 ? (
                      <EmptyState
                        testId="sales-items-empty"
                        icon={<ShoppingBag className="h-6 w-6 text-primary" />}
                        title="No items yet"
                        description="Add at least one item to complete the receipt."
                      />
                    ) : (
                      <div className="overflow-x-auto">
                        <Table data-testid="sales-items-table">
                          <TableHeader>
                            <TableRow>
                              <TableHead>Product ID</TableHead>
                              <TableHead className="text-right">Qty</TableHead>
                              <TableHead className="text-right">Unit price</TableHead>
                              <TableHead className="text-right">Line total</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {items.data!.map((it) => (
                              <TableRow key={it.id} data-testid={`sales-item-row-${it.id}`}>
                                <TableCell className="font-semibold">{it.productId}</TableCell>
                                <TableCell className="text-right font-extrabold">{it.quantity}</TableCell>
                                <TableCell className="text-right">{money(Number(it.unitPrice))}</TableCell>
                                <TableCell className="text-right font-extrabold">{money(Number(it.lineTotal))}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete item?"
        description="This action can’t be undone."
        confirmTestId="sales-delete-confirm"
        cancelTestId="sales-delete-cancel"
        onConfirm={handleDeleteConfirmed}
      />
    </AppShell>
  );
}
