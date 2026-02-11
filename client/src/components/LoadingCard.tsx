import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingCard({ testId }: { testId: string }) {
  return (
    <div
      data-testid={testId}
      className="rounded-3xl border bg-card p-5 shadow-sm ring-1 ring-border/60"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-3">
          <Skeleton className="h-3 w-32 rounded-full" />
          <Skeleton className="h-8 w-52 rounded-2xl" />
          <Skeleton className="h-3 w-40 rounded-full" />
        </div>
        <Skeleton className="h-12 w-12 rounded-2xl" />
      </div>
      <Skeleton className="mt-5 h-10 w-full rounded-2xl" />
    </div>
  );
}
