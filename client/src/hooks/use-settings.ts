import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { UpdateBusinessProfileRequest } from "@shared/schema";
import { z } from "zod";

function parseWithLogging<T extends z.ZodTypeAny>(schema: T, data: unknown, label: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useBusinessProfile() {
  return useQuery({
    queryKey: [api.settings.businessProfile.get.path],
    queryFn: async () => {
      const res = await fetch(api.settings.businessProfile.get.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch business profile");
      return parseWithLogging(api.settings.businessProfile.get.responses[200], await res.json(), "settings.businessProfile.get");
    },
  });
}

export function useUpdateBusinessProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: UpdateBusinessProfileRequest) => {
      const validated = api.settings.businessProfile.update.input.parse(updates);
      const res = await fetch(api.settings.businessProfile.update.path, {
        method: api.settings.businessProfile.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.settings.businessProfile.update.responses[400], await res.json(), "settings.businessProfile.update.400");
          throw new Error((err as any).message);
        }
        throw new Error("Failed to update business profile");
      }
      return parseWithLogging(api.settings.businessProfile.update.responses[200], await res.json(), "settings.businessProfile.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.settings.businessProfile.get.path] });
    },
  });
}
