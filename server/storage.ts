import { db } from "./db";
import {
  businessProfiles,
  categories,
  customers,
  inventoryMovements,
  products,
  saleItems,
  sales,
  suppliers,
  transactions,
  type BusinessProfileResponse,
  type CategoryResponse,
  type CreateBusinessProfileRequest,
  type CreateCategoryRequest,
  type CreateCustomerRequest,
  type CreateInventoryMovementRequest,
  type CreateProductRequest,
  type CreateSaleItemRequest,
  type CreateSaleRequest,
  type CreateSupplierRequest,
  type CreateTransactionRequest,
  type CustomerResponse,
  type DashboardSummaryResponse,
  type InventoryMovementResponse,
  type ProductResponse,
  type ProfitAndLossResponse,
  type CashFlowResponse,
  type BalanceSheetResponse,
  type SaleItemResponse,
  type SaleResponse,
  type SupplierResponse,
  type TransactionResponse,
  type UpdateBusinessProfileRequest,
  type UpdateCategoryRequest,
  type UpdateCustomerRequest,
  type UpdateProductRequest,
  type UpdateSaleRequest,
  type UpdateSupplierRequest,
  type UpdateTransactionRequest,
} from "@shared/schema";
import { and, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function todayIso(): string {
  return toIsoDate(new Date());
}

function parseMaybeDate(s: unknown): string | undefined {
  if (typeof s !== "string" || !s.trim()) return undefined;
  return s.slice(0, 10);
}

function toNumber(n: unknown): number {
  if (typeof n === "number") return n;
  if (typeof n === "string") return Number(n);
  return Number(n);
}

export interface IStorage {
  getDashboardSummary(): Promise<DashboardSummaryResponse>;

  listTransactions(input?: {
    type?: "income" | "expense";
    fromDate?: string;
    toDate?: string;
    search?: string;
  }): Promise<TransactionResponse[]>;
  createTransaction(input: CreateTransactionRequest & { amount: number }): Promise<TransactionResponse>;
  updateTransaction(id: number, updates: UpdateTransactionRequest & { amount?: number }): Promise<TransactionResponse | undefined>;
  deleteTransaction(id: number): Promise<boolean>;

  getProfitAndLoss(input?: { fromDate?: string; toDate?: string }): Promise<ProfitAndLossResponse>;
  getCashFlow(input?: { fromDate?: string; toDate?: string }): Promise<CashFlowResponse>;
  getBalanceSheet(input?: { asOfDate?: string }): Promise<BalanceSheetResponse>;

  listCategories(): Promise<CategoryResponse[]>;
  createCategory(input: CreateCategoryRequest): Promise<CategoryResponse>;
  updateCategory(id: number, updates: UpdateCategoryRequest): Promise<CategoryResponse | undefined>;
  deleteCategory(id: number): Promise<boolean>;

  listSuppliers(): Promise<SupplierResponse[]>;
  createSupplier(input: CreateSupplierRequest): Promise<SupplierResponse>;
  updateSupplier(id: number, updates: UpdateSupplierRequest): Promise<SupplierResponse | undefined>;
  deleteSupplier(id: number): Promise<boolean>;

  listProducts(input?: {
    search?: string;
    categoryId?: number;
    supplierId?: number;
    lowStockOnly?: boolean;
  }): Promise<ProductResponse[]>;
  getProduct(id: number): Promise<ProductResponse | undefined>;
  createProduct(input: CreateProductRequest): Promise<ProductResponse>;
  updateProduct(id: number, updates: UpdateProductRequest): Promise<ProductResponse | undefined>;
  deleteProduct(id: number): Promise<boolean>;

  listInventoryMovements(input?: {
    productId?: number;
    fromDate?: string;
    toDate?: string;
  }): Promise<InventoryMovementResponse[]>;
  createInventoryMovement(input: CreateInventoryMovementRequest): Promise<InventoryMovementResponse>;

  listCustomers(): Promise<CustomerResponse[]>;
  createCustomer(input: CreateCustomerRequest): Promise<CustomerResponse>;
  updateCustomer(id: number, updates: UpdateCustomerRequest): Promise<CustomerResponse | undefined>;
  deleteCustomer(id: number): Promise<boolean>;

  listSales(input?: { fromDate?: string; toDate?: string; customerId?: number }): Promise<SaleResponse[]>;
  getSale(id: number): Promise<SaleResponse | undefined>;
  createSale(input: CreateSaleRequest): Promise<SaleResponse>;
  updateSale(id: number, updates: UpdateSaleRequest): Promise<SaleResponse | undefined>;
  deleteSale(id: number): Promise<boolean>;

  listSaleItems(saleId: number): Promise<SaleItemResponse[]>;
  addSaleItem(saleId: number, input: Omit<CreateSaleItemRequest, "saleId">): Promise<SaleItemResponse>;

  getBusinessProfile(): Promise<BusinessProfileResponse>;
  upsertBusinessProfile(updates: UpdateBusinessProfileRequest): Promise<BusinessProfileResponse>;
}

export class DatabaseStorage implements IStorage {
  async getDashboardSummary(): Promise<DashboardSummaryResponse> {
    const [incomeRow] = await db
      .select({ sum: sql<string | null>`coalesce(sum(${transactions.amount}), 0)` })
      .from(transactions)
      .where(eq(transactions.type, "income"));

    const [expenseRow] = await db
      .select({ sum: sql<string | null>`coalesce(sum(${transactions.amount}), 0)` })
      .from(transactions)
      .where(eq(transactions.type, "expense"));

    const [lowStockRow] = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(sql`${products.stockQuantity} <= ${products.reorderPoint}`);

    const revenue = toNumber(incomeRow?.sum ?? 0);
    const expenses = toNumber(expenseRow?.sum ?? 0);
    const profit = revenue - expenses;

    return {
      revenue,
      expenses,
      profit,
      lowStockCount: Number(lowStockRow?.count ?? 0),
    };
  }

  async listTransactions(input?: {
    type?: "income" | "expense";
    fromDate?: string;
    toDate?: string;
    search?: string;
  }): Promise<TransactionResponse[]> {
    const filters = [];

    if (input?.type) filters.push(eq(transactions.type, input.type));

    const fromDate = parseMaybeDate(input?.fromDate);
    const toDate = parseMaybeDate(input?.toDate);

    if (fromDate) filters.push(gte(transactions.txnDate, fromDate));
    if (toDate) filters.push(lte(transactions.txnDate, toDate));

    const search = typeof input?.search === "string" ? input.search.trim() : "";
    if (search) {
      filters.push(
        or(
          ilike(transactions.description, `%${search}%`),
          ilike(transactions.category, `%${search}%`),
        )!,
      );
    }

    const whereClause = filters.length ? and(...filters) : undefined;

    return await db
      .select()
      .from(transactions)
      .where(whereClause)
      .orderBy(desc(transactions.txnDate), desc(transactions.id));
  }

  async createTransaction(
    input: CreateTransactionRequest & { amount: number },
  ): Promise<TransactionResponse> {
    const [created] = await db
      .insert(transactions)
      .values({
        ...input,
        amount: String(input.amount),
        txnDate: String(input.txnDate).slice(0, 10),
      })
      .returning();
    return created;
  }

  async updateTransaction(
    id: number,
    updates: UpdateTransactionRequest & { amount?: number },
  ): Promise<TransactionResponse | undefined> {
    const [updated] = await db
      .update(transactions)
      .set({
        ...updates,
        amount:
          typeof updates.amount === "number" ? String(updates.amount) : undefined,
        txnDate:
          typeof updates.txnDate === "string"
            ? updates.txnDate.slice(0, 10)
            : undefined,
      })
      .where(eq(transactions.id, id))
      .returning();
    return updated;
  }

  async deleteTransaction(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(transactions)
      .where(eq(transactions.id, id))
      .returning({ id: transactions.id });
    return Boolean(deleted);
  }

  async getProfitAndLoss(input?: {
    fromDate?: string;
    toDate?: string;
  }): Promise<ProfitAndLossResponse> {
    const toDate = parseMaybeDate(input?.toDate) ?? todayIso();
    const fromDate =
      parseMaybeDate(input?.fromDate) ??
      toIsoDate(new Date(new Date(toDate).getTime() - 30 * 24 * 60 * 60 * 1000));

    const whereRange = and(
      gte(transactions.txnDate, fromDate),
      lte(transactions.txnDate, toDate),
    );

    const [incomeRow] = await db
      .select({ sum: sql<string | null>`coalesce(sum(${transactions.amount}), 0)` })
      .from(transactions)
      .where(and(whereRange, eq(transactions.type, "income")));

    const [expenseRow] = await db
      .select({ sum: sql<string | null>`coalesce(sum(${transactions.amount}), 0)` })
      .from(transactions)
      .where(and(whereRange, eq(transactions.type, "expense")));

    const totalIncome = toNumber(incomeRow?.sum ?? 0);
    const totalExpenses = toNumber(expenseRow?.sum ?? 0);

    return {
      fromDate,
      toDate,
      totalIncome,
      totalExpenses,
      netProfit: totalIncome - totalExpenses,
    };
  }

  async getCashFlow(input?: {
    fromDate?: string;
    toDate?: string;
  }): Promise<CashFlowResponse> {
    const pnl = await this.getProfitAndLoss(input);
    const operating = pnl.netProfit;
    return {
      fromDate: pnl.fromDate,
      toDate: pnl.toDate,
      operating,
      investing: 0,
      financing: 0,
      netCashFlow: operating,
    };
  }

  async getBalanceSheet(input?: { asOfDate?: string }): Promise<BalanceSheetResponse> {
    const asOfDate = parseMaybeDate(input?.asOfDate) ?? todayIso();

    const [inventoryRow] = await db
      .select({
        value: sql<string | null>`coalesce(sum((${products.unitCost})::numeric * ${products.stockQuantity}), 0)`,
      })
      .from(products);

    const inventoryValue = toNumber(inventoryRow?.value ?? 0);

    return {
      asOfDate,
      assets: inventoryValue,
      liabilities: 0,
      equity: inventoryValue,
    };
  }

  async listCategories(): Promise<CategoryResponse[]> {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async createCategory(input: CreateCategoryRequest): Promise<CategoryResponse> {
    const [created] = await db.insert(categories).values(input).returning();
    return created;
  }

  async updateCategory(
    id: number,
    updates: UpdateCategoryRequest,
  ): Promise<CategoryResponse | undefined> {
    const [updated] = await db
      .update(categories)
      .set(updates)
      .where(eq(categories.id, id))
      .returning();
    return updated;
  }

  async deleteCategory(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
    return Boolean(deleted);
  }

  async listSuppliers(): Promise<SupplierResponse[]> {
    return await db.select().from(suppliers).orderBy(suppliers.name);
  }

  async createSupplier(input: CreateSupplierRequest): Promise<SupplierResponse> {
    const [created] = await db.insert(suppliers).values(input).returning();
    return created;
  }

  async updateSupplier(
    id: number,
    updates: UpdateSupplierRequest,
  ): Promise<SupplierResponse | undefined> {
    const [updated] = await db
      .update(suppliers)
      .set(updates)
      .where(eq(suppliers.id, id))
      .returning();
    return updated;
  }

  async deleteSupplier(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(suppliers)
      .where(eq(suppliers.id, id))
      .returning({ id: suppliers.id });
    return Boolean(deleted);
  }

  async listProducts(input?: {
    search?: string;
    categoryId?: number;
    supplierId?: number;
    lowStockOnly?: boolean;
  }): Promise<ProductResponse[]> {
    const filters = [];

    const search = typeof input?.search === "string" ? input.search.trim() : "";
    if (search) {
      filters.push(or(ilike(products.name, `%${search}%`), ilike(products.sku, `%${search}%`))!);
    }

    if (typeof input?.categoryId === "number") {
      filters.push(eq(products.categoryId, input.categoryId));
    }

    if (typeof input?.supplierId === "number") {
      filters.push(eq(products.supplierId, input.supplierId));
    }

    if (input?.lowStockOnly) {
      filters.push(sql`${products.stockQuantity} <= ${products.reorderPoint}`);
    }

    const whereClause = filters.length ? and(...filters) : undefined;

    return await db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(products.name);
  }

  async getProduct(id: number): Promise<ProductResponse | undefined> {
    const [p] = await db.select().from(products).where(eq(products.id, id));
    return p;
  }

  async createProduct(input: CreateProductRequest): Promise<ProductResponse> {
    const [created] = await db
      .insert(products)
      .values({
        ...input,
        unitCost: typeof (input as any).unitCost === "number" ? String((input as any).unitCost) : (input as any).unitCost,
        unitPrice: typeof (input as any).unitPrice === "number" ? String((input as any).unitPrice) : (input as any).unitPrice,
      } as any)
      .returning();
    return created;
  }

  async updateProduct(
    id: number,
    updates: UpdateProductRequest,
  ): Promise<ProductResponse | undefined> {
    const [updated] = await db
      .update(products)
      .set({
        ...(updates as any),
        unitCost:
          typeof (updates as any).unitCost === "number"
            ? String((updates as any).unitCost)
            : (updates as any).unitCost,
        unitPrice:
          typeof (updates as any).unitPrice === "number"
            ? String((updates as any).unitPrice)
            : (updates as any).unitPrice,
      } as any)
      .where(eq(products.id, id))
      .returning();
    return updated;
  }

  async deleteProduct(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    return Boolean(deleted);
  }

  async listInventoryMovements(input?: {
    productId?: number;
    fromDate?: string;
    toDate?: string;
  }): Promise<InventoryMovementResponse[]> {
    const filters = [];

    if (typeof input?.productId === "number") {
      filters.push(eq(inventoryMovements.productId, input.productId));
    }

    const fromDate = parseMaybeDate(input?.fromDate);
    const toDate = parseMaybeDate(input?.toDate);

    if (fromDate) filters.push(gte(inventoryMovements.movementDate, fromDate));
    if (toDate) filters.push(lte(inventoryMovements.movementDate, toDate));

    const whereClause = filters.length ? and(...filters) : undefined;

    return await db
      .select()
      .from(inventoryMovements)
      .where(whereClause)
      .orderBy(desc(inventoryMovements.movementDate), desc(inventoryMovements.id));
  }

  async createInventoryMovement(
    input: CreateInventoryMovementRequest,
  ): Promise<InventoryMovementResponse> {
    const movementDate = String((input as any).movementDate).slice(0, 10);

    const [created] = await db
      .insert(inventoryMovements)
      .values({
        ...input,
        movementDate,
      } as any)
      .returning();

    const existing = await this.getProduct(input.productId);
    if (existing) {
      const delta = input.movementType === "in" ? input.quantity : -input.quantity;
      await db
        .update(products)
        .set({ stockQuantity: existing.stockQuantity + delta })
        .where(eq(products.id, input.productId));
    }

    return created;
  }

  async listCustomers(): Promise<CustomerResponse[]> {
    return await db.select().from(customers).orderBy(customers.name);
  }

  async createCustomer(input: CreateCustomerRequest): Promise<CustomerResponse> {
    const [created] = await db.insert(customers).values(input).returning();
    return created;
  }

  async updateCustomer(
    id: number,
    updates: UpdateCustomerRequest,
  ): Promise<CustomerResponse | undefined> {
    const [updated] = await db
      .update(customers)
      .set(updates)
      .where(eq(customers.id, id))
      .returning();
    return updated;
  }

  async deleteCustomer(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(customers)
      .where(eq(customers.id, id))
      .returning({ id: customers.id });
    return Boolean(deleted);
  }

  async listSales(input?: {
    fromDate?: string;
    toDate?: string;
    customerId?: number;
  }): Promise<SaleResponse[]> {
    const filters = [];

    const fromDate = parseMaybeDate(input?.fromDate);
    const toDate = parseMaybeDate(input?.toDate);

    if (fromDate) filters.push(gte(sales.saleDate, fromDate));
    if (toDate) filters.push(lte(sales.saleDate, toDate));
    if (typeof input?.customerId === "number") filters.push(eq(sales.customerId, input.customerId));

    const whereClause = filters.length ? and(...filters) : undefined;

    return await db
      .select()
      .from(sales)
      .where(whereClause)
      .orderBy(desc(sales.saleDate), desc(sales.id));
  }

  async getSale(id: number): Promise<SaleResponse | undefined> {
    const [s] = await db.select().from(sales).where(eq(sales.id, id));
    return s;
  }

  async createSale(input: CreateSaleRequest): Promise<SaleResponse> {
    const saleDate = String((input as any).saleDate).slice(0, 10);
    const [created] = await db
      .insert(sales)
      .values({
        ...input,
        saleDate,
        totalAmount: typeof (input as any).totalAmount === "number" ? String((input as any).totalAmount) : (input as any).totalAmount,
      } as any)
      .returning();
    return created;
  }

  async updateSale(
    id: number,
    updates: UpdateSaleRequest,
  ): Promise<SaleResponse | undefined> {
    const [updated] = await db
      .update(sales)
      .set({
        ...(updates as any),
        saleDate:
          typeof (updates as any).saleDate === "string"
            ? (updates as any).saleDate.slice(0, 10)
            : undefined,
        totalAmount:
          typeof (updates as any).totalAmount === "number"
            ? String((updates as any).totalAmount)
            : (updates as any).totalAmount,
      } as any)
      .where(eq(sales.id, id))
      .returning();
    return updated;
  }

  async deleteSale(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(sales)
      .where(eq(sales.id, id))
      .returning({ id: sales.id });
    return Boolean(deleted);
  }

  async listSaleItems(saleId: number): Promise<SaleItemResponse[]> {
    return await db
      .select()
      .from(saleItems)
      .where(eq(saleItems.saleId, saleId))
      .orderBy(desc(saleItems.id));
  }

  async addSaleItem(
    saleId: number,
    input: Omit<CreateSaleItemRequest, "saleId">,
  ): Promise<SaleItemResponse> {
    const unitPrice = typeof (input as any).unitPrice === "number" ? (input as any).unitPrice : toNumber((input as any).unitPrice ?? 0);
    const lineTotal = typeof (input as any).lineTotal === "number" ? (input as any).lineTotal : unitPrice * input.quantity;

    const [created] = await db
      .insert(saleItems)
      .values({
        saleId,
        productId: input.productId,
        quantity: input.quantity,
        unitPrice: String(unitPrice),
        lineTotal: String(lineTotal),
      } as any)
      .returning();

    const existing = await this.getProduct(input.productId);
    if (existing) {
      await db
        .update(products)
        .set({ stockQuantity: existing.stockQuantity - input.quantity })
        .where(eq(products.id, input.productId));
    }

    const items = await this.listSaleItems(saleId);
    const newTotal = items.reduce((sum, it) => sum + toNumber(it.lineTotal), 0);
    await db.update(sales).set({ totalAmount: String(newTotal) as any }).where(eq(sales.id, saleId));

    return created;
  }

  async getBusinessProfile(): Promise<BusinessProfileResponse> {
    const [existing] = await db.select().from(businessProfiles).orderBy(businessProfiles.id);
    if (existing) return existing;

    const [created] = await db
      .insert(businessProfiles)
      .values({ name: "Sample Business", currencyCode: "USD" })
      .returning();
    return created;
  }

  async upsertBusinessProfile(
    updates: UpdateBusinessProfileRequest,
  ): Promise<BusinessProfileResponse> {
    const existing = await this.getBusinessProfile();
    const [updated] = await db
      .update(businessProfiles)
      .set(updates)
      .where(eq(businessProfiles.id, existing.id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
