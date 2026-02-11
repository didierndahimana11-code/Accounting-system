import * as React from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Building2, Save, Shield, Database } from "lucide-react";

import AppShell from "@/components/AppShell";
import EmptyState from "@/components/EmptyState";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";

import { api } from "@shared/routes";
import { useBusinessProfile, useUpdateBusinessProfile } from "@/hooks/use-settings";

const schema = api.settings.businessProfile.update.input;
type FormValues = z.infer<typeof schema>;

export default function SettingsPage() {
  const { toast } = useToast();
  const profile = useBusinessProfile();
  const update = useUpdateBusinessProfile();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {},
  });

  React.useEffect(() => {
    if (profile.data) {
      form.reset({
        name: profile.data.name,
        currencyCode: profile.data.currencyCode,
      });
    }
  }, [profile.data, form]);

  return (
    <AppShell
      title="Settings"
      subtitle="Business profile, currency preferences, and basic system controls."
      actions={
        <Button
          type="button"
          onClick={form.handleSubmit(async (values) => {
            try {
              await update.mutateAsync(values);
              toast({ title: "Saved", description: "Settings updated." });
            } catch (e) {
              toast({ title: "Save failed", description: (e as Error).message, variant: "destructive" });
            }
          })}
          data-testid="settings-save"
          disabled={update.isPending || profile.isLoading}
          className="h-11 rounded-2xl bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 transition-all disabled:opacity-60"
        >
          <Save className="mr-2 h-4 w-4" />
          {update.isPending ? "Saving…" : "Save changes"}
        </Button>
      }
    >
      {profile.isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="settings-loading">
          <div className="h-64 rounded-3xl bg-muted/60 animate-pulse" />
          <div className="h-64 rounded-3xl bg-muted/60 animate-pulse" />
        </div>
      ) : profile.isError ? (
        <EmptyState
          testId="settings-error"
          icon={<Building2 className="h-6 w-6 text-destructive" />}
          title="Settings couldn’t load"
          description={(profile.error as Error)?.message ?? "Please try again."}
          actionLabel="Retry"
          onAction={() => profile.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
            <div className="pointer-events-none absolute inset-0 grain" />
            <div className="relative">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Business profile
                  </div>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Identity & currency</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Used across statements and receipts.</p>
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-background/60 ring-1 ring-border/70 shadow-sm">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
              </div>

              <Separator className="my-5" />

              <form className="grid gap-4" data-testid="settings-form">
                <div className="grid gap-2">
                  <Label>Business name</Label>
                  <Input
                    data-testid="settings-business-name"
                    {...form.register("name")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    placeholder="e.g. Moonlight Mart"
                  />
                </div>

                <div className="grid gap-2">
                  <Label>Currency code</Label>
                  <Input
                    data-testid="settings-currency"
                    {...form.register("currencyCode")}
                    className="h-11 rounded-2xl border-2 focus:ring-4 focus:ring-primary/10"
                    placeholder="USD"
                    maxLength={3}
                  />
                  <p className="text-xs text-muted-foreground">ISO-4217 (e.g. USD, EUR, GBP).</p>
                </div>
              </form>
            </div>
          </Card>

          <div className="grid gap-4">
            <Card className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/10" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Access control
                    </div>
                    <h2 className="mt-2 text-2xl font-extrabold tracking-tight">User roles</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      UI placeholder: wire roles once backend supports accounts.
                    </p>
                  </div>
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-background/60 ring-1 ring-border/70 shadow-sm">
                    <Shield className="h-5 w-5 text-accent" />
                  </div>
                </div>

                <Separator className="my-5" />

                <div className="grid gap-3" data-testid="settings-roles">
                  <RoleRow name="Owner" desc="Full access to finance + inventory." />
                  <RoleRow name="Manager" desc="Inventory + sales, limited finance." />
                  <RoleRow name="Staff" desc="Sales only." />

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      toast({
                        title: "Roles UI ready",
                        description: "No backend endpoint yet. Add routes to persist roles.",
                      });
                    }}
                    data-testid="settings-roles-manage"
                    className="mt-2 h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
                  >
                    Manage roles
                  </Button>
                </div>
              </div>
            </Card>

            <Card className="relative overflow-hidden rounded-3xl border bg-card/70 p-6 shadow-sm ring-1 ring-border/60">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
              <div className="pointer-events-none absolute inset-0 grain" />
              <div className="relative">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Resilience
                    </div>
                    <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Backups</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Export your data locally. Restore once endpoint exists.
                    </p>
                  </div>
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-background/60 ring-1 ring-border/70 shadow-sm">
                    <Database className="h-5 w-5 text-primary" />
                  </div>
                </div>

                <Separator className="my-5" />

                <div className="grid gap-2" data-testid="settings-backup">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      // Placeholder backup: downloads business profile JSON
                      const blob = new Blob([JSON.stringify(profile.data ?? {}, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `backup-business-profile-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    data-testid="settings-backup-export"
                    className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
                  >
                    Export backup
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      toast({
                        title: "Restore not connected",
                        description: "Add an /api/settings/restore endpoint to enable this.",
                      });
                    }}
                    data-testid="settings-backup-restore"
                    className="h-11 rounded-2xl bg-background/60 hover:bg-background/80 shadow-sm hover:shadow-md transition-all"
                  >
                    Restore backup
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function RoleRow({ name, desc }: { name: string; desc: string }) {
  return (
    <div className="rounded-2xl border bg-background/55 px-4 py-3 ring-1 ring-border/60">
      <div className="text-sm font-semibold">{name}</div>
      <div className="mt-1 text-xs text-muted-foreground">{desc}</div>
    </div>
  );
}
