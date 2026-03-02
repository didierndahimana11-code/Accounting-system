import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  CreateCustomerRequest,
  UpdateCustomerRequest,
  CreateSaleRequest,
  UpdateSaleRequest,
  CreateSaleItemRequest,
} from "@shared/schema";
import { z } from "zod";

function parseWithLogging<T extends z.ZodTypeAny>(schema: T, data: unknown, label: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

function buildQueryString(input?: Record<string, unknown>) {
  if (!input) return "";
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined || v === null || v === "") continue;
    params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

// Customers
export function useCustomers() {
  return useQuery({
    queryKey: [api.sales.customers.list.path],
    queryFn: async () => {
      const res = await fetch(api.sales.customers.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch customers");
      return parseWithLogging(api.sales.customers.list.responses[200], await res.json(), "sales.customers.list");
    },
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateCustomerRequest) => {
      const validated = api.sales.customers.create.input.parse(data);
      const res = await fetch(api.sales.customers.create.path, {
        method: api.sales.customers.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.sales.customers.create.responses[400], await res.json(), "sales.customers.create.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to create customer");
      }
      return parseWithLogging(api.sales.customers.create.responses[201], await res.json(), "sales.customers.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.sales.customers.list.path] });
    },
  });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: UpdateCustomerRequest }) => {
      const validated = api.sales.customers.update.input.parse(updates);
      const url = buildUrl(api.sales.customers.update.path, { id });
      const res = await fetch(url, {
        method: api.sales.customers.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.sales.customers.update.responses[400], await res.json(), "sales.customers.update.400");
          throw new Error((err as any).message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.sales.customers.update.responses[404], await res.json(), "sales.customers.update.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to update customer");
      }
      return parseWithLogging(api.sales.customers.update.responses[200], await res.json(), "sales.customers.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.sales.customers.list.path] });
    },
  });
}

export function useDeleteCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.sales.customers.delete.path, { id });
      const res = await fetch(url, { method: api.sales.customers.delete.method, credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          const err = parseWithLogging(api.sales.customers.delete.responses[404], await res.json(), "sales.customers.delete.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to delete customer");
      }
      return;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.sales.customers.list.path] });
    },
  });
}

// Sales
export function useSales(input?: z.infer<typeof api.sales.sales.list.input>) {
  const qs = buildQueryString(input as any);
  const key = `${api.sales.sales.list.path}${qs}`;
  return useQuery({
    queryKey: [key],
    queryFn: async () => {
      const res = await fetch(key, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sales");
      return parseWithLogging(api.sales.sales.list.responses[200], await res.json(), "sales.sales.list");
    },
  });
}

export function useSale(id: number) {
  const url = buildUrl(api.sales.sales.get.path, { id });
  return useQuery({
    queryKey: [api.sales.sales.get.path, id],
    queryFn: async () => {
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch sale");
      return parseWithLogging(api.sales.sales.get.responses[200], await res.json(), "sales.sales.get");
    },
  });
}

export function useCreateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateSaleRequest) => {
      const validated = api.sales.sales.create.input.parse(data as any);
      const res = await fetch(api.sales.sales.create.path, {
        method: api.sales.sales.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.sales.sales.create.responses[400], await res.json(), "sales.sales.create.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to create sale");
      }
      return parseWithLogging(api.sales.sales.create.responses[201], await res.json(), "sales.sales.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.sales.sales.list.path) });
    },
  });
}

export function useUpdateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: UpdateSaleRequest }) => {
      const validated = api.sales.sales.update.input.parse(updates as any);
      const url = buildUrl(api.sales.sales.update.path, { id });
      const res = await fetch(url, {
        method: api.sales.sales.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.sales.sales.update.responses[400], await res.json(), "sales.sales.update.400");
          throw new Error((err as any).message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.sales.sales.update.responses[404], await res.json(), "sales.sales.update.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to update sale");
      }
      return parseWithLogging(api.sales.sales.update.responses[200], await res.json(), "sales.sales.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.sales.sales.list.path) });
    },
  });
}

export function useDeleteSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.sales.sales.delete.path, { id });
      const res = await fetch(url, { method: api.sales.sales.delete.method, credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          const err = parseWithLogging(api.sales.sales.delete.responses[404], await res.json(), "sales.sales.delete.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to delete sale");
      }
      return;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.sales.sales.list.path) });
      await qc.invalidateQueries({ queryKey: [api.sales.sales.list.path] });
    },
  });
}

// Sale items
export function useSaleItems(saleId: number) {
  const url = buildUrl(api.sales.sales.listItems.path, { id: saleId });
  return useQuery({
    queryKey: [api.sales.sales.listItems.path, saleId],
    queryFn: async () => {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sale items");
      return parseWithLogging(api.sales.sales.listItems.responses[200], await res.json(), "sales.sales.listItems");
    },
  });
}

export function useAddSaleItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ saleId, item }: { saleId: number; item: CreateSaleItemRequest }) => {
      // Endpoint is /api/sales/:id/items, so we pass saleId in URL and body may include saleId optional.
      const validated = api.sales.sales.addItem.input.parse(item as any);
      const url = buildUrl(api.sales.sales.addItem.path, { id: saleId });
      const res = await fetch(url, {
        method: api.sales.sales.addItem.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.sales.sales.addItem.responses[400], await res.json(), "sales.sales.addItem.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to add sale item");
      }
      return parseWithLogging(api.sales.sales.addItem.responses[201], await res.json(), "sales.sales.addItem.201");
    },
    onSuccess: async (_data, vars) => {
      await qc.invalidateQueries({ queryKey: [api.sales.sales.listItems.path, vars.saleId] });
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.sales.sales.list.path) });
    },
  });
}
