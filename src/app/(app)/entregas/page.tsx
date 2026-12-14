import type { Metadata } from "next";

import { ApiError } from "@/lib/api/fetcher";
import { getServerSession } from "@/modules/auth/session";
import { DeliveriesPage } from "@/modules/deliveries/deliveries-page";
import { DeliveriesPageError } from "@/modules/deliveries/deliveries-page-error";
import { loadDeliveries } from "@/modules/deliveries/load-deliveries";

export const metadata: Metadata = {
  title: "Entregas e Homologações · Gestão de Projetos",
  description: "Entregas dos projetos visíveis para o acesso atual",
};

export default async function DeliveriesRoute({
  searchParams,
}: {
  searchParams: Promise<{ projeto?: string }>;
}) {
  const { projeto } = await searchParams;
  let snapshot: Awaited<ReturnType<typeof loadDeliveries>> | null = null;
  let message = "";
  try {
    snapshot = await loadDeliveries();
  } catch (error) {
    message = error instanceof ApiError ? error.message : "A consulta das entregas falhou.";
  }
  if (snapshot) {
    const role = (await getServerSession()).data?.user?.role;
    const initialProjectId =
      typeof projeto === "string" && snapshot.projects.some((project) => project.id === projeto) ? projeto : "";
    return (
      <DeliveriesPage
        snapshot={snapshot}
        viewerRole={typeof role === "string" ? role : ""}
        initialProjectId={initialProjectId}
      />
    );
  }
  return <DeliveriesPageError message={message || "A consulta das entregas falhou."} />;
}
