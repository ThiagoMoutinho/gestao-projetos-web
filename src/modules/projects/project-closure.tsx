"use client";

import { CircleCheck, Flag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/fetcher";
import { closeProject } from "@/lib/api/generated/projetos/projetos";
import { notifySuccess, reportFailure } from "@/lib/feedback";

/**
 * Encerramento formal na Visão Geral: mostra "Apto para encerramento" quando a API indica e, para quem
 * pode encerrar, o botão com confirmação. A API confere de novo a permissão e a elegibilidade.
 *
 * `readyForClosure` vem do mesmo `getScheduleMonitoring` já carregado na Visão Geral — evita uma segunda
 * ida à API só para ler esse flag.
 */
export function ProjectClosure({
  projectId,
  closed,
  canClose,
  readyForClosure = false,
}: {
  projectId: string;
  closed: boolean;
  canClose: boolean;
  /** Situação já calculada em `getScheduleMonitoring` (pai). */
  readyForClosure?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const response = await closeProject(projectId);
      if (response.status !== 200) {
        throw new ApiError(response.status, "HTTP_ERROR", "Não foi possível encerrar o projeto.");
      }
      notifySuccess("Projeto encerrado formalmente.");
      setOpen(false);
      router.refresh();
    } catch (caught) {
      reportFailure(caught, "Não foi possível encerrar o projeto.");
    } finally {
      setBusy(false);
    }
  }

  if (closed || !readyForClosure) {
    return null;
  }

  return (
    <div className="motion-fade flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 text-xs font-medium text-status-done-ink" title="Todas as fases concluídas; o encerramento depende de decisão formal">
        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        Apto para encerramento
      </span>
      {canClose ? (
        <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setOpen(true)}>
          <CircleCheck className="size-3.5" aria-hidden="true" /> Encerrar projeto
        </Button>
      ) : null}
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !busy) {
            setOpen(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-status-done-soft text-status-done-ink">
              <Flag />
            </AlertDialogMedia>
            <AlertDialogTitle>Encerrar o projeto?</AlertDialogTitle>
            <AlertDialogDescription>
              O projeto será formalmente concluído e sairá da lista de ativos, sem ser arquivado. A EAP, as datas, as evidências e as
              homologações são preservadas, e o encerramento fica registrado no histórico com o seu usuário.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>
              Cancelar
            </AlertDialogCancel>
            <Button type="button" className="h-10" loading={busy} onClick={() => void confirm()}>
              {busy ? "Encerrando…" : "Encerrar projeto"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
