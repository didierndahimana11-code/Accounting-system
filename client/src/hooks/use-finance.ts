import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  CreateTransactionRequest,
  UpdateTransactionRequest,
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

export function useTransactions(input?: z.infer<typeof api.finance.transactions.list.input>) {
  const qs = buildQueryString(input as any);
  const key = `${api.finance.transactions.list.path}${qs}`;
  return useQuery({
    queryKey: [key],
    queryFn: async () => {
      const res = await fetch(key, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch transactions");
      const json = await res.json();
      return parseWithLogging(api.finance.transactions.list.responses[200], json, "finance.transactions.list");
    },
  });
}

// z is only used for typing above; keep it local to avoid widening imports elsewhere.
// z is imported at top

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateTransactionRequest) => {
      const validated = api.finance.transactions.create.input.parse(data as any);
      const res = await fetch(api.finance.transactions.create.path, {
        method: api.finance.transactions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.finance.transactions.create.responses[400], await res.json(), "finance.transactions.create.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to create transaction");
      }
      return parseWithLogging(api.finance.transactions.create.responses[201], await res.json(), "finance.transactions.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.finance.transactions.list.path) });
    },
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: UpdateTransactionRequest }) => {
      const validated = api.finance.transactions.update.input.parse(updates as any);
      const url = buildUrl(api.finance.transactions.update.path, { id });
      const res = await fetch(url, {
        method: api.finance.transactions.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.finance.transactions.update.responses[400], await res.json(), "finance.transactions.update.400");
          throw new Error((err as any).message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.finance.transactions.update.responses[404], await res.json(), "finance.transactions.update.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to update transaction");
      }
      return parseWithLogging(api.finance.transactions.update.responses[200], await res.json(), "finance.transactions.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.finance.transactions.list.path) });
    },
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.finance.transactions.delete.path, { id });
      const res = await fetch(url, { method: api.finance.transactions.delete.method, credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          const err = parseWithLogging(api.finance.transactions.delete.responses[404], await res.json(), "finance.transactions.delete.404");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to delete transaction");
      }
      return;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ predicate: (q) => (q.queryKey?.[0] as string)?.startsWith(api.finance.transactions.list.path) });
    },
  });
}

export function useProfitAndLoss(input?: z.infer<typeof api.finance.statements.pnl.input>) {
  const qs = buildQueryString(input as any);
  const key = `${api.finance.statements.pnl.path}${qs}`;
  return useQuery({
    queryKey: [key],
    queryFn: async () => {
      const res = await fetch(key, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch P&L statement");
      const json = await res.json();
      return parseWithLogging(api.finance.statements.pnl.responses[200], json, "finance.statements.pnl");
    },
  });
}

export function useCashFlow(input?: z.infer<typeof api.finance.statements.cashFlow.input>) {
  const qs = buildQueryString(input as any);
  const key = `${api.finance.statements.cashFlow.path}${qs}`;
  return useQuery({
    queryKey: [key],
    queryFn: async () => {
      const res = await fetch(key, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch cash flow statement");
      const json = await res.json();
      return parseWithLogging(api.finance.statements.cashFlow.responses[200], json, "finance.statements.cashFlow");
    },
  });
}

export function useBalanceSheet(input?: z.infer<typeof api.finance.statements.balanceSheet.input>) {
  const qs = buildQueryString(input as any);
  const key = `${api.finance.statements.balanceSheet.path}${qs}`;
  return useQuery({
    queryKey: [key],
    queryFn: async () => {
      const res = await fetch(key, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch balance sheet");
      const json = await res.json();
      return parseWithLogging(api.finance.statements.balanceSheet.responses[200], json, "finance.statements.balanceSheet");
    },
  });
}
