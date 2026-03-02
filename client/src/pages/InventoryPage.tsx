import * as React from "react";
import { z } from "zod";
import { motion } from "framer-motion";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Boxes,
  Plus,
  Trash2,
  Edit,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Tags,
  Truck,
} from "lucide-react";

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
import type { Category, Product, Supplier } from "@shared/schema";
import {
  useCategories,
  useCreateCategory,
  useCreateInventoryMovement,
  useCreateProduct,
  useCreateSupplier,
  useDeleteCategory,
  useDeleteProduct,
  useDeleteSupplier,
  useInventoryMovements,
  useProducts,
  useSuppliers,
  useUpdateCategory,
  useUpdateProduct,
  useUpdateSupplier,
} from "@/hooks/use-inventory";
import { cn } from "@/lib/utils";

function money(n: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n ?? 0);
}

export default function InventoryPage() {
  const { toast } = useToast();

  // Lists
  const categories = useCategories();
  const suppliers = useSuppliers();

  // Products filters
  const [search, setSearch] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string>("all");
  const [supplierId, setSupplierId] = React.useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = React.useState(false);

  const products = useProducts({
    search: search || undefined,
    categoryId: categoryId === "all" ? undefined : Number(categoryId),
    supplierId: supplierId === "all" ? undefined : Number(supplierId),
    lowStockOnly: lowStockOnly ? true : undefined,
  });

  // Movements
  const [movementProductId, setMovementProductId] = React.useState<string>("all");
  const movements = useInventoryMovements({
    productId: movementProductId === "all" ? undefined : Number(movementProductId),
  });

  // Mutations
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();
  const deleteSupplier = useDeleteSupplier();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const createMovement = useCreateInventoryMovement();

  // Dialog state
  const [catOpen, setCatOpen] = React.useState(false);
  const [supplierOpen, setSupplierOpen] = React.useState(false);
  const [productOpen, setProductOpen] = React.useState(false);
  const [movementOpen, setMovementOpen] = React.useState(false);

  // Edit state
  const [editCategory, setEditCategory] = React.useState<Category | null>(null);
  const [editSupplier, setEditSupplier] = React.useState<Supplier | null>(null);
  const [editProduct, setEditProduct] = React.useState<Product | null>(null);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [confirmTarget, setConfirmTarget] = React.useState<{ kind: "category" | "supplier" | "product"; id: number } | null>(null);

  // Forms
  const catSchema = api.inventory.categories.create.input;
  const catForm = useForm<z.infer<typeof catSchema>>({
    resolver: zodResolver(catSchema),
    defaultValues: { name: "" },
  });

  const supplierSchema = api.inventory.suppliers.create.input;
  const supplierForm = useForm<z.infer<typeof supplierSchema>>({
    resolver: zodResolver(supplierSchema),
    defaultValues: { name: "", contactEmail: "", phone: "" },
  });

  const productSchema = api.inventory.products.create.input;
  type ProductForm = z.infer<typeof productSchema>;
  const productForm = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      sku: "",
      categoryId: undefined,
      supplierId: undefined,
      unitCost: 0,
      unitPrice: 0,
      stockQuantity: 0,
      reorderPoint: 0,
    } as any,
  });

  const movementSchema = api.inventory.movements.create.input;
  type MovementForm = z.infer<typeof movementSchema>;
  const movementForm = useForm<MovementForm>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      productId: undefined as any,
      movementType: "in",
      quantity: 1,
      note: "",
      movementDate: new Date().toISOString().slice(0, 10),
    } as any,
  });

  const resetAllFilters = () => {
    setSearch("");
    setCategoryId("all");
    setSupplierId("all");
    setLowStockOnly(false);
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmTarget) return;
    try {
      if (confirmTarget.kind === "category") await deleteCategory.mutateAsync(confirmTarget.id);
      if (confirmTarget.kind === "supplier") await deleteSupplier.mutateAsync(confirmTarget.id);
      if (confirmTarget.kind === "product") await deleteProduct.mutateAsync(confirmTarget.id);

      toast({ title: "Deleted", description: "Item removed." });
    } catch (e) {
      toast({ title: "Delete failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setConfirmOpen(false);
      setConfirmTarget(null);
    }
  };

  return (
    <AppShell
      title="Warehouse / Inventory"
      subtitle="Products, categories, suppliers — plus movement history for stock in/out."
      actions={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Dialog open={movementOpen} onOpenChange={(v) => { setMovementOpen(v); if (!v) movementForm.reset(); }}>
            <DialogTrigger asChild>
              <Button
                data-testid="inventory-movement-open"
                className="h-11 rounded-2xl bg-gradient-to-r from-accent to-accent/85 text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-xl hover:shadow-accent/25 hover:-translate-y-0.5 transition-all"
              >
                <ArrowUpRight className="mr-2 h-4 w-4" />
                Add movement
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl max-h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="text-2xl">Inventory movement</DialogTitle>
              </DialogHeader>

              <form
                onSubmit={movementForm.handleSubmit(async (values) => {
                  try {
                    await createMovement.mutateAsync(values as any);
                    toast({ title: "Movement logged", description: "Stock updated." });
                    setMovementOpen(false);
                    movementForm.reset();
                  } catch (e) {
                    toast({ title: "Failed to log movement", description: (e as Error).message, variant: "destructive" });
                  }
                })}
                className="grid gap-4 overflow-y-auto flex-1"
                data-testid="inventory-movement-form"
              >
                <div className="grid gap-2">
                  <Label>Product</Label>
                  <Select
                    value={String(movementForm.watch("productId") ?? "")}
                    onValueChange={(v) => movementForm.setValue("productId", Number(v) as any, { shouldValidate: true })}
                  >
                    <SelectTrigger className="h-11 rounded-2xl" data-testid="inventory-movement-product">
                      <SelectValue placeholder="Select a product" />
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

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label>Type</Label>
                    <Select
                      value={movementForm.watch("movementType") as any}
                      onValueChange={(v) => movementForm.setValue("movementType", v as any, { shouldValidate: true })}
                    >
                      <SelectTrigger className="h-11 rounded-2xl" data-testid="inventory-movement-type">
                        <SelectValue placeholder="Movement type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="in">Stock in</SelectItem>
                        <SelectItem value="out">Stock out</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <Label>Quantity</Label>
                    <Input
                      type="number"
                      data-testid="inventory-movement-qty"
                      {...movementForm.register("quantity", { valueAsNumber: true })}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    data-testid="inventory-movement-date"
                    {...movementForm.register("movementDate")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                <div className="grid gap-2">
                  <Label>Note</Label>
                  <Input
                    data-testid="inventory-movement-note"
                    {...movementForm.register("note")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    placeholder="Optional"
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    data-testid="inventory-movement-submit"
                    disabled={createMovement.isPending}
                    className="h-11 rounded-2xl bg-gradient-to-r from-accent to-accent/85 text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-xl hover:shadow-accent/25 transition-all disabled:opacity-60"
                  >
                    {createMovement.isPending ? "Saving…" : "Save movement"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog
            open={productOpen}
            onOpenChange={(v) => {
              setProductOpen(v);
              if (!v) {
                setEditProduct(null);
                productForm.reset({
                  name: "",
                  sku: "",
                  categoryId: undefined,
                  supplierId: undefined,
                  unitCost: 0,
                  unitPrice: 0,
                  stockQuantity: 0,
                  reorderPoint: 0,
                } as any);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                data-testid="inventory-product-open"
                className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 transition-all"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add product
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl max-h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="text-2xl">{editProduct ? "Edit product" : "New product"}</DialogTitle>
              </DialogHeader>

              <form
                onSubmit={productForm.handleSubmit(async (values) => {
                  try {
                    if (editProduct) {
                      await updateProduct.mutateAsync({ id: editProduct.id, updates: values as any });
                      toast({ title: "Product updated", description: "Saved changes." });
                    } else {
                      await createProduct.mutateAsync(values as any);
                      toast({ title: "Product created", description: "Added to inventory." });
                    }
                    setProductOpen(false);
                  } catch (e) {
                    toast({ title: "Save failed", description: (e as Error).message, variant: "destructive" });
                  }
                })}
                className="grid gap-4 overflow-y-auto flex-1"
                data-testid="inventory-product-form"
              >
                <div className="grid gap-2">
                  <Label>Name</Label>
                  <Input
                    data-testid="inventory-product-name"
                    {...productForm.register("name")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    placeholder="e.g. Premium Green Tea"
                  />
                </div>

                <div className="grid gap-2">
                  <Label>SKU</Label>
                  <Input
                    data-testid="inventory-product-sku"
                    {...productForm.register("sku")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    placeholder="e.g. TEA-001"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label>Category</Label>
                    <Select
                      value={productForm.watch("categoryId") ? String(productForm.watch("categoryId")) : "none"}
                      onValueChange={(v) =>
                        productForm.setValue("categoryId", v === "none" ? undefined : Number(v), { shouldValidate: true })
                      }
                    >
                      <SelectTrigger className="h-11 rounded-2xl" data-testid="inventory-product-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {(categories.data ?? []).map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <Label>Supplier</Label>
                    <Select
                      value={productForm.watch("supplierId") ? String(productForm.watch("supplierId")) : "none"}
                      onValueChange={(v) =>
                        productForm.setValue("supplierId", v === "none" ? undefined : Number(v), { shouldValidate: true })
                      }
                    >
                      <SelectTrigger className="h-11 rounded-2xl" data-testid="inventory-product-supplier">
                        <SelectValue placeholder="Select supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {(suppliers.data ?? []).map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label>Unit cost</Label>
                    <Input
                      type="number"
                      step="0.01"
                      data-testid="inventory-product-unitCost"
                      {...productForm.register("unitCost", { valueAsNumber: true })}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Unit price</Label>
                    <Input
                      type="number"
                      step="0.01"
                      data-testid="inventory-product-unitPrice"
                      {...productForm.register("unitPrice", { valueAsNumber: true })}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label>Stock quantity</Label>
                    <Input
                      type="number"
                      data-testid="inventory-product-stock"
                      {...productForm.register("stockQuantity", { valueAsNumber: true })}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Reorder point</Label>
                    <Input
                      type="number"
                      data-testid="inventory-product-reorder"
                      {...productForm.register("reorderPoint", { valueAsNumber: true })}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="submit"
                    data-testid="inventory-product-submit"
                    disabled={createProduct.isPending || updateProduct.isPending}
                    className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
                  >
                    {editProduct ? (updateProduct.isPending ? "Saving…" : "Save product") : createProduct.isPending ? "Creating…" : "Create product"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      <Tabs defaultValue="products" className="w-full" data-testid="inventory-tabs">
        <TabsList className="grid w-full grid-cols-2 rounded-2xl bg-card/70 p-1 ring-1 ring-border/60 md:w-[660px] md:grid-cols-4">
          <TabsTrigger className="rounded-xl" value="products" data-testid="inventory-tab-products">
            Products
          </TabsTrigger>
          <TabsTrigger className="rounded-xl" value="movements" data-testid="inventory-tab-movements">
            Movements
          </TabsTrigger>
          <TabsTrigger className="rounded-xl" value="categories" data-testid="inventory-tab-categories">
            Categories
          </TabsTrigger>
          <TabsTrigger className="rounded-xl" value="suppliers" data-testid="inventory-tab-suppliers">
            Suppliers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-5">
          <DataToolbar
            testIdPrefix="inventory-products"
            title="Products"
            description="Track stock, pricing, reorder points — and filter for low-stock alerts."
            searchValue={search}
            onSearchChange={setSearch}
            onClear={resetAllFilters}
            filtersSlot={
              <>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="h-11 w-[190px] rounded-2xl" data-testid="inventory-products-filter-category">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {(categories.data ?? []).map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={supplierId} onValueChange={setSupplierId}>
                  <SelectTrigger className="h-11 w-[190px] rounded-2xl" data-testid="inventory-products-filter-supplier">
                    <SelectValue placeholder="Supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All suppliers</SelectItem>
                    {(suppliers.data ?? []).map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  variant={lowStockOnly ? "default" : "outline"}
                  onClick={() => setLowStockOnly((v) => !v)}
                  data-testid="inventory-products-filter-lowstock"
                  className={cn(
                    "h-11 rounded-2xl",
                    lowStockOnly
                      ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      : "bg-background/60 hover:bg-background/80"
                  )}
                >
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  Low stock
                </Button>
              </>
            }
          />

          <Card className="mt-4 overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
            <div className="relative p-5">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-accent/8" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                {products.isLoading ? (
                  <div className="space-y-3" data-testid="inventory-products-loading">
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  </div>
                ) : products.isError ? (
                  <EmptyState
                    testId="inventory-products-error"
                    icon={<Boxes className="h-6 w-6 text-destructive" />}
                    title="Products couldn’t load"
                    description={(products.error as Error)?.message ?? "Please try again."}
                    actionLabel="Retry"
                    onAction={() => products.refetch()}
                  />
                ) : (products.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    testId="inventory-products-empty"
                    icon={<Boxes className="h-6 w-6 text-primary" />}
                    title="No products yet"
                    description="Add products to start tracking stock and get low-stock alerts."
                    actionLabel="Add product"
                    onAction={() => setProductOpen(true)}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <Table data-testid="inventory-products-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead className="text-right">Stock</TableHead>
                          <TableHead className="text-right">Reorder</TableHead>
                          <TableHead className="text-right">Unit cost</TableHead>
                          <TableHead className="text-right">Unit price</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {products.data!.map((p, idx) => {
                          const qty = (p.stockQuantity ?? 0) as number;
                          const rp = (p.reorderPoint ?? 0) as number;
                          const low = qty <= rp;

                          return (
                            <motion.tr
                              key={p.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.22, delay: Math.min(0.18, idx * 0.02) }}
                              className="border-b last:border-b-0"
                              data-testid={`inventory-product-row-${p.id}`}
                            >
                              <TableCell className="font-semibold">
                                <div className="flex items-center gap-2">
                                  <span className={cn(
                                    "inline-flex h-2.5 w-2.5 rounded-full",
                                    low ? "bg-destructive" : "bg-emerald-500"
                                  )} />
                                  {p.name}
                                </div>
                              </TableCell>
                              <TableCell className="text-muted-foreground">{p.sku}</TableCell>
                              <TableCell className={cn("text-right font-extrabold", low && "text-destructive")}>
                                {qty}
                              </TableCell>
                              <TableCell className="text-right text-muted-foreground">{rp}</TableCell>
                              <TableCell className="text-right">{money(Number(p.unitCost))}</TableCell>
                              <TableCell className="text-right font-extrabold">{money(Number(p.unitPrice))}</TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => {
                                      setEditProduct(p);
                                      setProductOpen(true);
                                      productForm.reset({
                                        name: p.name as any,
                                        sku: p.sku as any,
                                        categoryId: (p.categoryId ?? undefined) as any,
                                        supplierId: (p.supplierId ?? undefined) as any,
                                        unitCost: Number(p.unitCost) as any,
                                        unitPrice: Number(p.unitPrice) as any,
                                        stockQuantity: (p.stockQuantity ?? 0) as any,
                                        reorderPoint: (p.reorderPoint ?? 0) as any,
                                      } as any);
                                    }}
                                    data-testid={`inventory-product-edit-${p.id}`}
                                    className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => {
                                      setConfirmTarget({ kind: "product", id: p.id });
                                      setConfirmOpen(true);
                                    }}
                                    data-testid={`inventory-product-delete-${p.id}`}
                                    className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </TableCell>
                            </motion.tr>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="movements" className="mt-5">
          <DataToolbar
            testIdPrefix="inventory-movements"
            title="Movement history"
            description="An audit trail for every stock adjustment."
            searchValue=""
            onSearchChange={() => {}}
            onClear={() => setMovementProductId("all")}
            filtersSlot={
              <Select value={movementProductId} onValueChange={setMovementProductId}>
                <SelectTrigger className="h-11 w-[260px] rounded-2xl" data-testid="inventory-movements-filter-product">
                  <SelectValue placeholder="Filter by product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All products</SelectItem>
                  {(products.data ?? []).map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name} — {p.sku}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />

          <Card className="mt-4 overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
            <div className="relative p-5">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/8" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                {movements.isLoading ? (
                  <div className="space-y-3" data-testid="inventory-movements-loading">
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  </div>
                ) : movements.isError ? (
                  <EmptyState
                    testId="inventory-movements-error"
                    icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
                    title="Movements couldn’t load"
                    description={(movements.error as Error)?.message ?? "Please try again."}
                    actionLabel="Retry"
                    onAction={() => movements.refetch()}
                  />
                ) : (movements.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    testId="inventory-movements-empty"
                    icon={<ArrowUpRight className="h-6 w-6 text-primary" />}
                    title="No movements yet"
                    description="Log stock in/out to build an inventory audit trail."
                    actionLabel="Add movement"
                    onAction={() => setMovementOpen(true)}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <Table data-testid="inventory-movements-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead>Note</TableHead>
                          <TableHead className="text-right">Product ID</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {movements.data!.map((m) => (
                          <TableRow key={m.id} data-testid={`inventory-movement-row-${m.id}`}>
                            <TableCell className="font-medium">{m.movementDate}</TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                                  m.movementType === "in"
                                    ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300"
                                    : "bg-destructive/10 text-destructive ring-destructive/25"
                                )}
                              >
                                {m.movementType === "in" ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                                {m.movementType}
                              </span>
                            </TableCell>
                            <TableCell className="text-right font-extrabold">{m.quantity}</TableCell>
                            <TableCell className="text-muted-foreground">{m.note ?? "—"}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{m.productId}</TableCell>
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

        <TabsContent value="categories" className="mt-5">
          <div className="flex justify-end">
            <Dialog
              open={catOpen}
              onOpenChange={(v) => {
                setCatOpen(v);
                if (!v) {
                  setEditCategory(null);
                  catForm.reset({ name: "" });
                }
              }}
            >
              <DialogTrigger asChild>
                <Button
                  data-testid="inventory-category-open"
                  className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add category
                </Button>
              </DialogTrigger>
              <DialogContent className="rounded-3xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl">{editCategory ? "Edit category" : "New category"}</DialogTitle>
                </DialogHeader>
                <form
                  onSubmit={catForm.handleSubmit(async (values) => {
                    try {
                      if (editCategory) {
                        await updateCategory.mutateAsync({ id: editCategory.id, updates: values });
                        toast({ title: "Category updated", description: "Saved changes." });
                      } else {
                        await createCategory.mutateAsync(values);
                        toast({ title: "Category created", description: "Added." });
                      }
                      setCatOpen(false);
                    } catch (e) {
                      toast({ title: "Save failed", description: (e as Error).message, variant: "destructive" });
                    }
                  })}
                  className="grid gap-4"
                  data-testid="inventory-category-form"
                >
                  <div className="grid gap-2">
                    <Label>Name</Label>
                    <Input
                      data-testid="inventory-category-name"
                      {...catForm.register("name")}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                      placeholder="e.g. Beverages"
                    />
                  </div>
                  <DialogFooter>
                    <Button
                      type="submit"
                      data-testid="inventory-category-submit"
                      disabled={createCategory.isPending || updateCategory.isPending}
                      className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
                    >
                      {editCategory ? (updateCategory.isPending ? "Saving…" : "Save category") : createCategory.isPending ? "Creating…" : "Create category"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="mt-4 overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
            <div className="relative p-5">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-accent/8" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                {categories.isLoading ? (
                  <div className="space-y-3" data-testid="inventory-categories-loading">
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  </div>
                ) : categories.isError ? (
                  <EmptyState
                    testId="inventory-categories-error"
                    icon={<Tags className="h-6 w-6 text-destructive" />}
                    title="Categories couldn’t load"
                    description={(categories.error as Error)?.message ?? "Please try again."}
                    actionLabel="Retry"
                    onAction={() => categories.refetch()}
                  />
                ) : (categories.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    testId="inventory-categories-empty"
                    icon={<Tags className="h-6 w-6 text-primary" />}
                    title="No categories yet"
                    description="Create categories to keep product lists clean."
                    actionLabel="Add category"
                    onAction={() => setCatOpen(true)}
                  />
                ) : (
                  <Table data-testid="inventory-categories-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.data!.map((c) => (
                        <TableRow key={c.id} data-testid={`inventory-category-row-${c.id}`}>
                          <TableCell className="font-semibold">{c.name}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => {
                                  setEditCategory(c);
                                  setCatOpen(true);
                                  catForm.reset({ name: c.name });
                                }}
                                data-testid={`inventory-category-edit-${c.id}`}
                                className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>

                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => {
                                  setConfirmTarget({ kind: "category", id: c.id });
                                  setConfirmOpen(true);
                                }}
                                data-testid={`inventory-category-delete-${c.id}`}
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
                )}
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="suppliers" className="mt-5">
          <div className="flex justify-end">
            <Dialog
              open={supplierOpen}
              onOpenChange={(v) => {
                setSupplierOpen(v);
                if (!v) {
                  setEditSupplier(null);
                  supplierForm.reset({ name: "", contactEmail: "", phone: "" });
                }
              }}
            >
              <DialogTrigger asChild>
                <Button
                  data-testid="inventory-supplier-open"
                  className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add supplier
                </Button>
              </DialogTrigger>
              <DialogContent className="rounded-3xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl">{editSupplier ? "Edit supplier" : "New supplier"}</DialogTitle>
                </DialogHeader>
                <form
                  onSubmit={supplierForm.handleSubmit(async (values) => {
                    try {
                      if (editSupplier) {
                        await updateSupplier.mutateAsync({ id: editSupplier.id, updates: values });
                        toast({ title: "Supplier updated", description: "Saved changes." });
                      } else {
                        await createSupplier.mutateAsync(values);
                        toast({ title: "Supplier created", description: "Added." });
                      }
                      setSupplierOpen(false);
                    } catch (e) {
                      toast({ title: "Save failed", description: (e as Error).message, variant: "destructive" });
                    }
                  })}
                  className="grid gap-4"
                  data-testid="inventory-supplier-form"
                >
                  <div className="grid gap-2">
                    <Label>Name</Label>
                    <Input
                      data-testid="inventory-supplier-name"
                      {...supplierForm.register("name")}
                      className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                      placeholder="e.g. Northshore Wholesale"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="grid gap-2">
                      <Label>Email</Label>
                      <Input
                        type="email"
                        data-testid="inventory-supplier-email"
                        {...supplierForm.register("contactEmail")}
                        className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                        placeholder="optional"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Phone</Label>
                      <Input
                        data-testid="inventory-supplier-phone"
                        {...supplierForm.register("phone")}
                        className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                        placeholder="optional"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type="submit"
                      data-testid="inventory-supplier-submit"
                      disabled={createSupplier.isPending || updateSupplier.isPending}
                      className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all disabled:opacity-60"
                    >
                      {editSupplier ? (updateSupplier.isPending ? "Saving…" : "Save supplier") : createSupplier.isPending ? "Creating…" : "Create supplier"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="mt-4 overflow-hidden rounded-3xl border bg-card/70 shadow-sm ring-1 ring-border/60">
            <div className="relative p-5">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/8" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                {suppliers.isLoading ? (
                  <div className="space-y-3" data-testid="inventory-suppliers-loading">
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                    <div className="h-12 rounded-2xl bg-muted/60 animate-pulse" />
                  </div>
                ) : suppliers.isError ? (
                  <EmptyState
                    testId="inventory-suppliers-error"
                    icon={<Truck className="h-6 w-6 text-destructive" />}
                    title="Suppliers couldn’t load"
                    description={(suppliers.error as Error)?.message ?? "Please try again."}
                    actionLabel="Retry"
                    onAction={() => suppliers.refetch()}
                  />
                ) : (suppliers.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    testId="inventory-suppliers-empty"
                    icon={<Truck className="h-6 w-6 text-primary" />}
                    title="No suppliers yet"
                    description="Add suppliers to streamline reordering."
                    actionLabel="Add supplier"
                    onAction={() => setSupplierOpen(true)}
                  />
                ) : (
                  <Table data-testid="inventory-suppliers-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {suppliers.data!.map((s) => (
                        <TableRow key={s.id} data-testid={`inventory-supplier-row-${s.id}`}>
                          <TableCell className="font-semibold">{s.name}</TableCell>
                          <TableCell className="text-muted-foreground">{s.contactEmail ?? "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{s.phone ?? "—"}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => {
                                  setEditSupplier(s);
                                  setSupplierOpen(true);
                                  supplierForm.reset({
                                    name: s.name,
                                    contactEmail: s.contactEmail ?? "",
                                    phone: s.phone ?? "",
                                  });
                                }}
                                data-testid={`inventory-supplier-edit-${s.id}`}
                                className="h-10 w-10 rounded-2xl bg-background/50 hover:bg-background/70 transition-all"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>

                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => {
                                  setConfirmTarget({ kind: "supplier", id: s.id });
                                  setConfirmOpen(true);
                                }}
                                data-testid={`inventory-supplier-delete-${s.id}`}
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
                )}
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete item?"
        description="This action can’t be undone."
        confirmTestId="inventory-delete-confirm"
        cancelTestId="inventory-delete-cancel"
        onConfirm={handleDeleteConfirmed}
      />
    </AppShell>
  );
}
