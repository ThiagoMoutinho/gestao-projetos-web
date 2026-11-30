import type { Metadata } from "next";

import { AdministrationPage } from "@/modules/admin/administration-page";

export const metadata: Metadata = {
  title: "Administração · Gestão de Projetos",
  description: "Área administrativa da plataforma: usuários, calendário, notificações e catálogos",
};

export default function AdministracaoRoute() {
  return <AdministrationPage />;
}
