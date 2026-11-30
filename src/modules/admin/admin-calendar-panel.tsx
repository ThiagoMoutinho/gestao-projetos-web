"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "@/lib/api/fetcher";
import { listBusinessCalendarYears } from "@/lib/api/generated/calendário-institucional/calendário-institucional";
import type { ListBusinessCalendarYears200DataItem } from "@/lib/api/generated/model/listBusinessCalendarYears200DataItem";

export function AdminCalendarPanel() {
  const [years, setYears] = useState<ListBusinessCalendarYears200DataItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await listBusinessCalendarYears();
      if (res.status !== 200) {
        setError("Não foi possível carregar o calendário.");
        setYears([]);
        return;
      }
      setYears(res.data.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao carregar o calendário.");
      setYears([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (years === null) {
    return <p className="text-sm text-muted-foreground">Carregando calendário…</p>;
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Anos do calendário institucional (feriados e dias úteis). A manutenção detalhada de dias usa as APIs já
        existentes; esta visão consolida a situação na área administrativa.
      </p>
      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-[12px] text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Ano</th>
              <th className="px-4 py-2.5 font-medium">Situação</th>
              <th className="px-4 py-2.5 font-medium">Checagens</th>
              <th className="px-4 py-2.5 font-medium">Validado em</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {years.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  Nenhum ano cadastrado ainda.
                </td>
              </tr>
            ) : (
              years.map((year) => (
                <tr key={year.year}>
                  <td className="px-4 py-3 font-medium">{year.year}</td>
                  <td className="px-4 py-3">{year.status}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {[
                      year.nationalChecked ? "Nacional" : null,
                      year.stateChecked ? "Estadual" : null,
                      year.municipalChecked ? "Municipal" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {year.validatedAt ? new Date(year.validatedAt).toLocaleString("pt-BR") : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
