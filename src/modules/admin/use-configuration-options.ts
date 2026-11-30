"use client";

import { useEffect, useRef, useState } from "react";

import {
  type ConfigurationGroupCode,
  listConfigurationOptions,
} from "@/lib/api/platform-admin";

export type ConfigOptionItem = { value: string; label: string };

/**
 * Carrega opções ativas do catálogo; em falha usa o fallback estático (seed espelhado no frontend).
 */
export function useConfigurationOptions(
  groupCode: ConfigurationGroupCode,
  fallback: ReadonlyArray<ConfigOptionItem>,
) {
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;
  const [options, setOptions] = useState<ConfigOptionItem[]>(() => [...fallback]);
  const [source, setSource] = useState<"api" | "fallback">("fallback");

  useEffect(() => {
    let cancelled = false;
    listConfigurationOptions(groupCode, false)
      .then((rows) => {
        if (cancelled || rows.length === 0) return;
        setOptions(rows.map((row) => ({ value: row.code, label: row.label })));
        setSource("api");
      })
      .catch(() => {
        if (!cancelled) {
          setOptions([...fallbackRef.current]);
          setSource("fallback");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [groupCode]);

  return { options, source };
}
