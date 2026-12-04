"use client";

import { Settings } from "lucide-react";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import { AdminCalendarPanel } from "./admin-calendar-panel";
import { AdminCatalogPanel } from "./admin-catalog-panel";
import { AdminGrantsPanel } from "./admin-grants-panel";
import { AdminNotificationsPanel } from "./admin-notifications-panel";
import { AdminUsersPanel } from "./admin-users-panel";
import { useAdminCapabilities } from "./use-admin-capabilities";

type TabId = "users" | "grants" | "catalogs" | "calendar" | "notifications";

export function AdministrationPage() {
  const caps = useAdminCapabilities();
  const tabs = useMemo(() => {
    const items: Array<{ id: TabId; label: string; visible: boolean }> = [
      { id: "users", label: "Usuários", visible: caps.canManageUsers },
      { id: "grants", label: "Capacidades", visible: caps.canManageUsers },
      { id: "catalogs", label: "Catálogos", visible: caps.canViewConfiguration },
      { id: "calendar", label: "Calendário", visible: caps.canManageCalendar },
      { id: "notifications", label: "Notificações", visible: caps.canManageNotifications },
    ];
    return items.filter((item) => item.visible);
  }, [caps]);

  const [tab, setTab] = useState<TabId>("users");
  const active = tabs.some((item) => item.id === tab) ? tab : tabs[0]?.id;

  if (caps.loading) {
    return <p className="text-sm text-muted-foreground">Verificando permissões…</p>;
  }

  if (!caps.canViewAdmin) {
    return (
      <div className="rounded-lg border border-border/70 bg-card p-6">
        <h1 className="text-lg font-semibold">Administração</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Você não tem a capacidade VIEW_ADMIN_AREA. Solicite ao administrador da plataforma a atribuição nominal.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/25 ring-inset">
          <Settings className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Administração</h1>
          <p className="text-sm text-muted-foreground">
            Usuários, calendário, notificações e catálogos dinâmicos — com capacidades nominais de plataforma.
          </p>
        </div>
      </header>

      <nav className="flex flex-wrap gap-1 border-b" aria-label="Seções da administração">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-t-md px-3 py-2 text-sm font-medium transition-colors",
              active === item.id
                ? "border-b-2 border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <section className="motion-fade">
        {active === "users" ? <AdminUsersPanel /> : null}
        {active === "grants" ? <AdminGrantsPanel /> : null}
        {active === "catalogs" ? <AdminCatalogPanel canManage={caps.canManageConfiguration} /> : null}
        {active === "calendar" ? <AdminCalendarPanel /> : null}
        {active === "notifications" ? <AdminNotificationsPanel canManage={caps.canManageNotifications} /> : null}
      </section>
    </div>
  );
}
