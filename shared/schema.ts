import { pgTable, text, varchar, serial, integer, numeric, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const businessProfiles = pgTable("business_profiles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  currencyCode: varchar("currency_code", { length: 3 }).notNull().default("USD"),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contactEmail: text("contact_email"),
  phone: text("phone"),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku").notNull().unique(),
  categoryId: integer("category_id"),
  supplierId: integer("supplier_id"),
  unitCost: numeric("unit_cost", { precision: 12, scale: 2 }).notNull().default("0"),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull().default("0"),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  reorderPoint: integer("reorder_point").notNull().default(0),
});

export const inventoryMovements = pgTable("inventory_movements", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  movementType: varchar("movement_type", { length: 8 }).notNull(),
  quantity: integer("quantity").notNull(),
  note: text("note"),
  movementDate: date("movement_date").notNull(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
});

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  saleDate: date("sale_date").notNull(),
  customerId: integer("customer_id"),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull().default("0"),
});

export const saleItems = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull().default("0"),
  lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull().default("0"),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  txnDate: date("txn_date").notNull(),
  type: varchar("type", { length: 7 }).notNull(),
  category: text("category"),
  description: text("description"),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
});

export const insertBusinessProfileSchema = createInsertSchema(businessProfiles).omit({ id: true });
export type InsertBusinessProfile = z.infer<typeof insertBusinessProfileSchema>;
export type BusinessProfile = typeof businessProfiles.$inferSelect;

export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;

export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true });
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type Supplier = typeof suppliers.$inferSelect;

export const insertProductSchema = createInsertSchema(products).omit({ id: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

export const insertInventoryMovementSchema = createInsertSchema(inventoryMovements).omit({ id: true });
export type InsertInventoryMovement = z.infer<typeof insertInventoryMovementSchema>;
export type InventoryMovement = typeof inventoryMovements.$inferSelect;

export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true });
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;

export const insertSaleSchema = createInsertSchema(sales).omit({ id: true });
export type InsertSale = z.infer<typeof insertSaleSchema>;
export type Sale = typeof sales.$inferSelect;

export const insertSaleItemSchema = createInsertSchema(saleItems).omit({ id: true });
export type InsertSaleItem = z.infer<typeof insertSaleItemSchema>;
export type SaleItem = typeof saleItems.$inferSelect;

export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export type CreateBusinessProfileRequest = InsertBusinessProfile;
export type UpdateBusinessProfileRequest = Partial<InsertBusinessProfile>;
export type BusinessProfileResponse = BusinessProfile;

export type CreateCategoryRequest = InsertCategory;
export type UpdateCategoryRequest = Partial<InsertCategory>;
export type CategoryResponse = Category;

export type CreateSupplierRequest = InsertSupplier;
export type UpdateSupplierRequest = Partial<InsertSupplier>;
export type SupplierResponse = Supplier;

export type CreateProductRequest = InsertProduct;
export type UpdateProductRequest = Partial<InsertProduct>;
export type ProductResponse = Product;

export type CreateInventoryMovementRequest = InsertInventoryMovement;
export type InventoryMovementResponse = InventoryMovement;

export type CreateCustomerRequest = InsertCustomer;
export type UpdateCustomerRequest = Partial<InsertCustomer>;
export type CustomerResponse = Customer;

export type CreateSaleRequest = InsertSale;
export type UpdateSaleRequest = Partial<InsertSale>;
export type SaleResponse = Sale;

export type CreateSaleItemRequest = InsertSaleItem;
export type SaleItemResponse = SaleItem;

export type CreateTransactionRequest = InsertTransaction;
export type UpdateTransactionRequest = Partial<InsertTransaction>;
export type TransactionResponse = Transaction;

export interface DashboardSummaryResponse {
  revenue: number;
  expenses: number;
  profit: number;
  lowStockCount: number;
}

export interface ProfitAndLossResponse {
  fromDate: string;
  toDate: string;
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
}

export interface CashFlowResponse {
  fromDate: string;
  toDate: string;
  operating: number;
  investing: number;
  financing: number;
  netCashFlow: number;
}

export interface BalanceSheetResponse {
  asOfDate: string;
  assets: number;
  liabilities: number;
  equity: number;
}
