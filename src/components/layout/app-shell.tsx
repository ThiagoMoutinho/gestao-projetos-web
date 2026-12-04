"use client";

import type { CSSProperties } from "react";

import { AccessibleProjectsProvider } from "./accessible-projects";
import { AppBreadcrumb } from "./app-breadcrumb";
import { AppHeader, type AppUser } from "./app-header";
import { AppSidebar } from "./app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { PageTransitionProvider } from "@/components/layout/page-transition";
import { AppearanceProvider } from "@/modules/appearance/appearance-provider";

export function AppShell({
  user,
  children,
  defaultOpen,
}: {
  user: AppUser;
  children: React.ReactNode;
  defaultOpen: boolean;
}) {
  return (
    <PageTransitionProvider>
    <AppearanceProvider userId={user.id}>
    <AccessibleProjectsProvider>
      <SidebarProvider
        defaultOpen={defaultOpen}
        style={{ "--header-height": "4.34rem", "--sidebar-width": "16.5rem", "--sidebar-width-icon": "4.5rem" } as CSSProperties}
        /*
         * fixed inset-0: ocupa exatamente a área visível do navegador (não depende de %/svh).
         * Cabeçalho sempre inteiro no topo; documento sem rolagem; rolagem só no inset.
         */
        className="fixed inset-0 flex min-h-0 w-full flex-col overflow-hidden bg-background"
      >
        <AppHeader user={user} />
        <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
          <AppSidebar className="top-(--header-height)! bottom-0! h-auto!" />
          <SidebarInset className="min-h-0 min-w-0 overflow-y-auto overflow-x-hidden bg-transparent">
            <AppBreadcrumb />
            <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 pt-2 md:px-6 md:pt-2 md:pb-6 xl:px-8">{children}</div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </AccessibleProjectsProvider>
    </AppearanceProvider>
    </PageTransitionProvider>
  );
}
