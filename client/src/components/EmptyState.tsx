import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  testId,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  testId: string;
}) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "relative overflow-hidden rounded-3xl border bg-card p-8 shadow-sm",
        "ring-1 ring-border/60"
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
      <div className="pointer-events-none absolute inset-0 grain" />

      <div className="relative mx-auto flex max-w-xl flex-col items-center text-center">
        <div className="grid h-14 w-14 place-items-center rounded-3xl bg-background/70 ring-1 ring-border/70 shadow-sm">
          {icon}
        </div>
        <h3 className="mt-4 text-xl font-extrabold tracking-tight">{title}</h3>
        <p className="mt-2 text-sm text-muted-foreground md:text-base">{description}</p>

        {actionLabel && onAction ? (
          <Button
            onClick={onAction}
            data-testid={`${testId}-action`}
            className="mt-5 h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0 transition-all"
          >
            {actionLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
