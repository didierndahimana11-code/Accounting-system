import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const businessProfiles = sqliteTable("business_profiles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  currencyCode: text("currency_code").notNull().default("USD"),
});

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
});

export const suppliers = sqliteTable("suppliers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  contactEmail: text("contact_email"),
  phone: text("phone"),
});

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  sku: text("sku").notNull().unique(),
  categoryId: integer("category_id"),
  supplierId: integer("supplier_id"),
  unitCost: real("unit_cost").notNull().default(0),
  unitPrice: real("unit_price").notNull().default(0),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  reorderPoint: integer("reorder_point").notNull().default(0),
});

export const inventoryMovements = sqliteTable("inventory_movements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull(),
  movementType: text("movement_type").notNull(),
  quantity: integer("quantity").notNull(),
  note: text("note"),
  movementDate: text("movement_date").notNull(),
});

export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
});

export const sales = sqliteTable("sales", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  saleDate: text("sale_date").notNull(),
  customerId: integer("customer_id"),
  totalAmount: real("total_amount").notNull().default(0),
});

export const saleItems = sqliteTable("sale_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  saleId: integer("sale_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: real("unit_price").notNull().default(0),
  lineTotal: real("line_total").notNull().default(0),
});

export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  txnDate: text("txn_date").notNull(),
  type: text("type").notNull(),
  category: text("category"),
  description: text("description"),
  amount: real("amount").notNull(),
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
