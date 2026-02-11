import * as React from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function DataToolbar({
  title,
  description,
  searchValue,
  onSearchChange,
  filtersSlot,
  onClear,
  primaryAction,
  testIdPrefix,
}: {
  title: string;
  description?: string;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  filtersSlot?: React.ReactNode;
  onClear?: () => void;
  primaryAction?: React.ReactNode;
  testIdPrefix: string;
}) {
  return (
    <div className="rounded-3xl border bg-card/70 p-4 shadow-sm ring-1 ring-border/60 backdrop-blur supports-[backdrop-filter]:bg-card/55">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="text-lg font-extrabold tracking-tight">{title}</div>
          {description ? (
            <div className="mt-1 text-sm text-muted-foreground">{description}</div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {primaryAction}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchValue ?? ""}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search…"
              type="search"
              data-testid={`${testIdPrefix}-search`}
              className={cn(
                "h-11 rounded-2xl pl-9",
                "bg-background/60 backdrop-blur supports-[backdrop-filter]:bg-background/40",
                "border-2 border-border/70",
                "focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
              )}
            />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => onClear?.()}
            data-testid={`${testIdPrefix}-clear`}
            className="h-11 rounded-2xl px-3 bg-background/50 hover:bg-background/70 transition-all"
          >
            <X className="mr-2 h-4 w-4" />
            Clear
          </Button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </div>
          <div className="flex flex-wrap items-center gap-2">{filtersSlot}</div>
        </div>
      </div>
    </div>
  );
}
