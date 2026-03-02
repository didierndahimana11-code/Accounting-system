import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  CreateCategoryRequest,
  UpdateCategoryRequest,
  CreateSupplierRequest,
  UpdateSupplierRequest,
  CreateProductRequest,
  UpdateProductRequest,
  CreateInventoryMovementRequest,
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

// Categories
export function useCategories() {
  return useQuery({
    queryKey: [api.inventory.categories.list.path],
    queryFn: async () => {
      const res = await fetch(api.inventory.categories.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch categories");
      return parseWithLogging(api.inventory.categories.list.responses[200], await res.json(), "inventory.categories.list");
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateCategoryRequest) => {
      const validated = api.inventory.categories.create.input.parse(data);
      const res = await fetch(api.inventory.categories.create.path, {
        method: api.inventory.categories.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.inventory.categories.create.responses[400], await res.json(), "inventory.categories.create.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to create category");
      }
      return parseWithLogging(api.inventory.categories.create.responses[201], await res.json(), "inventory.categories.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.inventory.categories.list.path] });
    },
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: UpdateCategoryRequest }) => {
      const validated = api.inventory.categories.update.input.parse(updates);
      const url = buildUrl(api.inventory.categories.update.path, { id });
      const res = await fetch(url, {
        method: api.inventory.categories.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.inventory.categories.update.responses[400], await res.json(), "inventory.categories.update.400");
          throw new Error((err as any).message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.inventory.categories.update.responses[404], await res.json(), "inventory.categories.update.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to update category");
      }
      return parseWithLogging(api.inventory.categories.update.responses[200], await res.json(), "inventory.categories.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.inventory.categories.list.path] });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.inventory.categories.delete.path, { id });
      const res = await fetch(url, { method: api.inventory.categories.delete.method, credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          const err = parseWithLogging(api.inventory.categories.delete.responses[404], await res.json(), "inventory.categories.delete.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to delete category");
      }
      return;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.inventory.categories.list.path] });
    },
  });
}

// Suppliers
export function useSuppliers() {
  return useQuery({
    queryKey: [api.inventory.suppliers.list.path],
    queryFn: async () => {
      const res = await fetch(api.inventory.suppliers.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch suppliers");
      return parseWithLogging(api.inventory.suppliers.list.responses[200], await res.json(), "inventory.suppliers.list");
    },
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateSupplierRequest) => {
      const validated = api.inventory.suppliers.create.input.parse(data);
      const res = await fetch(api.inventory.suppliers.create.path, {
        method: api.inventory.suppliers.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.inventory.suppliers.create.responses[400], await res.json(), "inventory.suppliers.create.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to create supplier");
      }
      return parseWithLogging(api.inventory.suppliers.create.responses[201], await res.json(), "inventory.suppliers.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.inventory.suppliers.list.path] });
    },
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: UpdateSupplierRequest }) => {
      const validated = api.inventory.suppliers.update.input.parse(updates);
      const url = buildUrl(api.inventory.suppliers.update.path, { id });
      const res = await fetch(url, {
        method: api.inventory.suppliers.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.inventory.suppliers.update.responses[400], await res.json(), "inventory.suppliers.update.400");
          throw new Error((err as any).message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.inventory.suppliers.update.responses[404], await res.json(), "inventory.suppliers.update.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to update supplier");
      }
      return parseWithLogging(api.inventory.suppliers.update.responses[200], await res.json(), "inventory.suppliers.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.inventory.suppliers.list.path] });
    },
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.inventory.suppliers.delete.path, { id });
      const res = await fetch(url, { method: api.inventory.suppliers.delete.method, credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          const err = parseWithLogging(api.inventory.suppliers.delete.responses[404], await res.json(), "inventory.suppliers.delete.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to delete supplier");
      }
      return;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.inventory.suppliers.list.path] });
    },
  });
}

// Products
export function useProducts(input?: z.infer<typeof api.inventory.products.list.input>) {
  const qs = buildQueryString(input as any);
  const key = `${api.inventory.products.list.path}${qs}`;
  return useQuery({
    queryKey: [key],
    queryFn: async () => {
      const res = await fetch(key, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch products");
      return parseWithLogging(api.inventory.products.list.responses[200], await res.json(), "inventory.products.list");
    },
  });
}

export function useProduct(id: number) {
  const url = buildUrl(api.inventory.products.get.path, { id });
  return useQuery({
    queryKey: [api.inventory.products.get.path, id],
    queryFn: async () => {
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch product");
      return parseWithLogging(api.inventory.products.get.responses[200], await res.json(), "inventory.products.get");
    },
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateProductRequest) => {
      const validated = api.inventory.products.create.input.parse(data as any);
      const res = await fetch(api.inventory.products.create.path, {
        method: api.inventory.products.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.inventory.products.create.responses[400], await res.json(), "inventory.products.create.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to create product");
      }
      return parseWithLogging(api.inventory.products.create.responses[201], await res.json(), "inventory.products.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.inventory.products.list.path) });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: UpdateProductRequest }) => {
      const validated = api.inventory.products.update.input.parse(updates as any);
      const url = buildUrl(api.inventory.products.update.path, { id });
      const res = await fetch(url, {
        method: api.inventory.products.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.inventory.products.update.responses[400], await res.json(), "inventory.products.update.400");
          throw new Error((err as any).message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.inventory.products.update.responses[404], await res.json(), "inventory.products.update.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to update product");
      }
      return parseWithLogging(api.inventory.products.update.responses[200], await res.json(), "inventory.products.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.inventory.products.list.path) });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.inventory.products.delete.path, { id });
      const res = await fetch(url, { method: api.inventory.products.delete.method, credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          const err = parseWithLogging(api.inventory.products.delete.responses[404], await res.json(), "inventory.products.delete.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to delete product");
      }
      return;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.inventory.products.list.path) });
    },
  });
}

// Inventory movements
export function useInventoryMovements(input?: z.infer<typeof api.inventory.movements.list.input>) {
  const qs = buildQueryString(input as any);
  const key = `${api.inventory.movements.list.path}${qs}`;
  return useQuery({
    queryKey: [key],
    queryFn: async () => {
      const res = await fetch(key, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch movements");
      return parseWithLogging(api.inventory.movements.list.responses[200], await res.json(), "inventory.movements.list");
    },
  });
}

export function useCreateInventoryMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateInventoryMovementRequest) => {
      const validated = api.inventory.movements.create.input.parse(data as any);
      const res = await fetch(api.inventory.movements.create.path, {
        method: api.inventory.movements.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.inventory.movements.create.responses[400], await res.json(), "inventory.movements.create.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to create movement");
      }
      return parseWithLogging(api.inventory.movements.create.responses[201], await res.json(), "inventory.movements.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.inventory.movements.list.path) });
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.inventory.products.list.path) });
    },
  });
}
