import * as React from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Landmark,
  Boxes,
  Receipt,
  LineChart,
  Settings,
  Sparkles,
  PanelLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import ThemeToggle from "@/components/ThemeToggle";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  testId: string;
  accent?: "primary" | "accent";
};

const nav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, testId: "nav-dashboard", accent: "primary" },
  { href: "/financial", label: "Financial", icon: Landmark, testId: "nav-financial" },
  { href: "/inventory", label: "Inventory", icon: Boxes, testId: "nav-inventory" },
  { href: "/sales", label: "Sales", icon: Receipt, testId: "nav-sales" },
  { href: "/analytics", label: "Analytics", icon: LineChart, testId: "nav-analytics", accent: "accent" },
  { href: "/settings", label: "Settings", icon: Settings, testId: "nav-settings" },
];

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "relative grid h-10 w-10 place-items-center rounded-2xl",
          "bg-gradient-to-br from-primary/20 via-primary/10 to-accent/15",
          "shadow-sm ring-1 ring-border"
        )}
      >
        <Sparkles className="h-5 w-5 text-primary" />
        <div className="pointer-events-none absolute inset-0 rounded-2xl grain" />
      </div>
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-tight">Ledger & Stock</div>
        <div className="text-xs text-muted-foreground">Business OS</div>
      </div>
    </div>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const [loc] = useLocation();
  return (
    <nav className="mt-6 grid gap-2">
      {nav.map((item) => {
        const active = loc === item.href || (item.href !== "/dashboard" && loc.startsWith(item.href));
        const Icon = item.icon;

        const accent =
          item.accent === "accent"
            ? "from-accent/18 to-accent/8 text-accent"
            : "from-primary/18 to-primary/8 text-primary";

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            data-testid={item.testId}
            className={cn(
              "group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm",
              "transition-all duration-300 ease-out",
              "focus:outline-none focus-visible:ring-4 focus-visible:ring-ring/15",
              active
                ? cn(
                    "bg-gradient-to-br",
                    accent,
                    "shadow-sm ring-1 ring-border",
                    "translate-x-[1px]"
                  )
                : cn(
                    "text-sidebar-foreground/80 hover:text-sidebar-foreground",
                    "hover:bg-sidebar-accent/60"
                  )
            )}
          >
            <span
              className={cn(
                "grid h-9 w-9 place-items-center rounded-2xl",
                "transition-all duration-300 ease-out",
                active
                  ? "bg-background/35 ring-1 ring-white/10"
                  : "bg-background/0 group-hover:bg-background/10"
              )}
            >
              <Icon className={cn("h-4.5 w-4.5", active ? "opacity-100" : "opacity-80")} />
            </span>
            <span className={cn("font-medium", active ? "text-sidebar-foreground" : "")}>{item.label}</span>

            <span
              className={cn(
                "pointer-events-none absolute inset-0 rounded-2xl opacity-0",
                "bg-[radial-gradient(120px_80px_at_30%_20%,hsl(var(--primary)/0.18),transparent_60%)]",
                "transition-opacity duration-300",
                "group-hover:opacity-100",
                active && "opacity-100"
              )}
            />
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* Atmospheric background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-grid opacity-[0.25] dark:opacity-[0.18]" />
        <div className="absolute -top-24 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full blur-3xl"
             style={{
               background:
                 "radial-gradient(closest-side, hsl(var(--primary)/0.22), transparent 70%)",
             }}
        />
        <div className="absolute -bottom-24 left-1/3 h-[520px] w-[820px] -translate-x-1/2 rounded-full blur-3xl"
             style={{
               background:
                 "radial-gradient(closest-side, hsl(var(--accent)/0.20), transparent 72%)",
             }}
        />
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-0 px-4 sm:px-6 lg:grid-cols-[280px_1fr] lg:px-8">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen overflow-hidden py-6 lg:block">
          <div className="relative h-full rounded-3xl bg-sidebar text-sidebar-foreground shadow-lg ring-1 ring-sidebar-border/80">
            <div className="px-5 pt-5">
              <Brand />
              <div className="mt-5 flex items-center justify-between gap-3">
                <div className="text-xs text-sidebar-foreground/70">Workspace</div>
                <ThemeToggle />
              </div>
            </div>

            <div className="px-3">
              <Separator className="my-5 bg-sidebar-border/80" />
              <SideNav />
            </div>

            <div className="absolute inset-x-0 bottom-0 px-5 pb-5">
              <div className="rounded-2xl bg-sidebar-accent/70 p-4 ring-1 ring-sidebar-border/80">
                <div className="text-xs text-sidebar-foreground/80">Tip</div>
                <div className="mt-1 text-sm font-medium leading-snug text-sidebar-foreground">
                  Use Quick Actions to log expenses & restock in seconds.
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="py-6 lg:py-8">
          {/* Mobile top bar */}
          <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "h-11 rounded-2xl px-3",
                    "bg-card/70 backdrop-blur supports-[backdrop-filter]:bg-card/55",
                    "shadow-sm hover:shadow-md transition-all"
                  )}
                  data-testid="mobile-nav-open"
                >
                  <PanelLeft className="mr-2 h-4 w-4" />
                  Menu
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[320px] bg-sidebar text-sidebar-foreground p-0">
                <SheetHeader className="px-5 pt-5">
                  <SheetTitle className="text-sidebar-foreground">
                    <Brand />
                  </SheetTitle>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="text-xs text-sidebar-foreground/70">Theme</div>
                    <ThemeToggle />
                  </div>
                </SheetHeader>
                <div className="px-3 pb-6">
                  <Separator className="my-5 bg-sidebar-border/80" />
                  <SideNav onNavigate={() => {}} />
                </div>
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-2">
              <ThemeToggle />
            </div>
          </div>

          {/* Header */}
          <header className="animate-in">
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h1 className="text-balance text-3xl font-black leading-[1.05] md:text-4xl">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
                    {subtitle}
                  </p>
                ) : null}
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                {actions}
              </div>
            </div>
          </header>

          <div className="mt-6 md:mt-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
