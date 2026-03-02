import { z } from "zod";
import {
  insertBusinessProfileSchema,
  insertCategorySchema,
  insertSupplierSchema,
  insertProductSchema,
  insertInventoryMovementSchema,
  insertCustomerSchema,
  insertSaleSchema,
  insertSaleItemSchema,
  insertTransactionSchema,
  type DashboardSummaryResponse,
  type ProfitAndLossResponse,
  type CashFlowResponse,
  type BalanceSheetResponse,
  type BusinessProfile,
  type Category,
  type Supplier,
  type Product,
  type InventoryMovement,
  type Customer,
  type Sale,
  type SaleItem,
  type Transaction,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

const idParam = z.object({ id: z.coerce.number().int().positive() });

const dateRangeInput = z
  .object({
    fromDate: z.string().optional(),
    toDate: z.string().optional(),
  })
  .optional();

export const api = {
  dashboard: {
    summary: {
      method: "GET" as const,
      path: "/api/dashboard/summary" as const,
      responses: {
        200: z.custom<DashboardSummaryResponse>(),
      },
    },
  },

  finance: {
    transactions: {
      list: {
        method: "GET" as const,
        path: "/api/finance/transactions" as const,
        input: z
          .object({
            type: z.enum(["income", "expense"]).optional(),
            fromDate: z.string().optional(),
            toDate: z.string().optional(),
            search: z.string().optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<Transaction>()),
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/finance/transactions" as const,
        input: insertTransactionSchema.extend({
          amount: z.coerce.number().min(0),
        }),
        responses: {
          201: z.custom<Transaction>(),
          400: errorSchemas.validation,
        },
      },
      update: {
        method: "PUT" as const,
        path: "/api/finance/transactions/:id" as const,
        input: insertTransactionSchema.partial().extend({
          amount: z.coerce.number().min(0).optional(),
        }),
        responses: {
          200: z.custom<Transaction>(),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/finance/transactions/:id" as const,
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
      },
    },
    statements: {
      pnl: {
        method: "GET" as const,
        path: "/api/finance/statements/pnl" as const,
        input: dateRangeInput,
        responses: {
          200: z.custom<ProfitAndLossResponse>(),
        },
      },
      cashFlow: {
        method: "GET" as const,
        path: "/api/finance/statements/cashflow" as const,
        input: dateRangeInput,
        responses: {
          200: z.custom<CashFlowResponse>(),
        },
      },
      balanceSheet: {
        method: "GET" as const,
        path: "/api/finance/statements/balancesheet" as const,
        input: z.object({ asOfDate: z.string().optional() }).optional(),
        responses: {
          200: z.custom<BalanceSheetResponse>(),
        },
      },
    },
  },

  inventory: {
    categories: {
      list: {
        method: "GET" as const,
        path: "/api/inventory/categories" as const,
        responses: { 200: z.array(z.custom<Category>()) },
      },
      create: {
        method: "POST" as const,
        path: "/api/inventory/categories" as const,
        input: insertCategorySchema,
        responses: { 201: z.custom<Category>(), 400: errorSchemas.validation },
      },
      update: {
        method: "PUT" as const,
        path: "/api/inventory/categories/:id" as const,
        input: insertCategorySchema.partial(),
        responses: {
          200: z.custom<Category>(),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/inventory/categories/:id" as const,
        responses: { 204: z.void(), 404: errorSchemas.notFound },
      },
    },
    suppliers: {
      list: {
        method: "GET" as const,
        path: "/api/inventory/suppliers" as const,
        responses: { 200: z.array(z.custom<Supplier>()) },
      },
      create: {
        method: "POST" as const,
        path: "/api/inventory/suppliers" as const,
        input: insertSupplierSchema,
        responses: { 201: z.custom<Supplier>(), 400: errorSchemas.validation },
      },
      update: {
        method: "PUT" as const,
        path: "/api/inventory/suppliers/:id" as const,
        input: insertSupplierSchema.partial(),
        responses: {
          200: z.custom<Supplier>(),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/inventory/suppliers/:id" as const,
        responses: { 204: z.void(), 404: errorSchemas.notFound },
      },
    },
    products: {
      list: {
        method: "GET" as const,
        path: "/api/inventory/products" as const,
        input: z
          .object({
            search: z.string().optional(),
            categoryId: z.coerce.number().optional(),
            supplierId: z.coerce.number().optional(),
            lowStockOnly: z.coerce.boolean().optional(),
          })
          .optional(),
        responses: { 200: z.array(z.custom<Product>()) },
      },
      get: {
        method: "GET" as const,
        path: "/api/inventory/products/:id" as const,
        responses: { 200: z.custom<Product>(), 404: errorSchemas.notFound },
      },
      create: {
        method: "POST" as const,
        path: "/api/inventory/products" as const,
        input: insertProductSchema.extend({
          categoryId: z.coerce.number().optional(),
          supplierId: z.coerce.number().optional(),
          unitCost: z.coerce.number().min(0).optional(),
          unitPrice: z.coerce.number().min(0).optional(),
          stockQuantity: z.coerce.number().int().min(0).optional(),
          reorderPoint: z.coerce.number().int().min(0).optional(),
        }),
        responses: { 201: z.custom<Product>(), 400: errorSchemas.validation },
      },
      update: {
        method: "PUT" as const,
        path: "/api/inventory/products/:id" as const,
        input: insertProductSchema.partial().extend({
          categoryId: z.coerce.number().optional(),
          supplierId: z.coerce.number().optional(),
          unitCost: z.coerce.number().min(0).optional(),
          unitPrice: z.coerce.number().min(0).optional(),
          stockQuantity: z.coerce.number().int().min(0).optional(),
          reorderPoint: z.coerce.number().int().min(0).optional(),
        }),
        responses: {
          200: z.custom<Product>(),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/inventory/products/:id" as const,
        responses: { 204: z.void(), 404: errorSchemas.notFound },
      },
    },
    movements: {
      list: {
        method: "GET" as const,
        path: "/api/inventory/movements" as const,
        input: z
          .object({
            productId: z.coerce.number().optional(),
            fromDate: z.string().optional(),
            toDate: z.string().optional(),
          })
          .optional(),
        responses: { 200: z.array(z.custom<InventoryMovement>()) },
      },
      create: {
        method: "POST" as const,
        path: "/api/inventory/movements" as const,
        input: insertInventoryMovementSchema.extend({
          productId: z.coerce.number(),
          quantity: z.coerce.number().int().min(1),
        }),
        responses: {
          201: z.custom<InventoryMovement>(),
          400: errorSchemas.validation,
        },
      },
    },
  },

  sales: {
    customers: {
      list: {
        method: "GET" as const,
        path: "/api/sales/customers" as const,
        responses: { 200: z.array(z.custom<Customer>()) },
      },
      create: {
        method: "POST" as const,
        path: "/api/sales/customers" as const,
        input: insertCustomerSchema,
        responses: { 201: z.custom<Customer>(), 400: errorSchemas.validation },
      },
      update: {
        method: "PUT" as const,
        path: "/api/sales/customers/:id" as const,
        input: insertCustomerSchema.partial(),
        responses: {
          200: z.custom<Customer>(),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/sales/customers/:id" as const,
        responses: { 204: z.void(), 404: errorSchemas.notFound },
      },
    },
    sales: {
      list: {
        method: "GET" as const,
        path: "/api/sales" as const,
        input: z
          .object({
            fromDate: z.string().optional(),
            toDate: z.string().optional(),
            customerId: z.coerce.number().optional(),
          })
          .optional(),
        responses: { 200: z.array(z.custom<Sale>()) },
      },
      get: {
        method: "GET" as const,
        path: "/api/sales/:id" as const,
        responses: { 200: z.custom<Sale>(), 404: errorSchemas.notFound },
      },
      create: {
        method: "POST" as const,
        path: "/api/sales" as const,
        input: insertSaleSchema.extend({
          customerId: z.coerce.number().optional(),
          totalAmount: z.coerce.number().min(0).optional(),
        }),
        responses: { 201: z.custom<Sale>(), 400: errorSchemas.validation },
      },
      update: {
        method: "PUT" as const,
        path: "/api/sales/:id" as const,
        input: insertSaleSchema.partial().extend({
          customerId: z.coerce.number().optional(),
          totalAmount: z.coerce.number().min(0).optional(),
        }),
        responses: {
          200: z.custom<Sale>(),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/sales/:id" as const,
        responses: { 204: z.void(), 404: errorSchemas.notFound },
      },
      addItem: {
        method: "POST" as const,
        path: "/api/sales/:id/items" as const,
        input: insertSaleItemSchema.extend({
          saleId: z.coerce.number().optional(),
          productId: z.coerce.number(),
          quantity: z.coerce.number().int().min(1),
          unitPrice: z.coerce.number().min(0).optional(),
          lineTotal: z.coerce.number().min(0).optional(),
        }),
        responses: { 201: z.custom<SaleItem>(), 400: errorSchemas.validation },
      },
      listItems: {
        method: "GET" as const,
        path: "/api/sales/:id/items" as const,
        responses: { 200: z.array(z.custom<SaleItem>()) },
      },
    },
  },

  settings: {
    businessProfile: {
      get: {
        method: "GET" as const,
        path: "/api/settings/business" as const,
        responses: { 200: z.custom<BusinessProfile>() },
      },
      update: {
        method: "PUT" as const,
        path: "/api/settings/business" as const,
        input: insertBusinessProfileSchema.partial(),
        responses: { 200: z.custom<BusinessProfile>(), 400: errorSchemas.validation },
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type ValidationError = z.infer<typeof errorSchemas.validation>;
export type NotFoundError = z.infer<typeof errorSchemas.notFound>;
export type InternalError = z.infer<typeof errorSchemas.internal>;
