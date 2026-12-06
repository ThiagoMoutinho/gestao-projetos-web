"use client";

import { useEffect, useState } from "react";

/**
 * Fica `true` (e permanece) quando o elemento chega perto da área visível. Serve para adiar consultas de cartões que
 * abrem abaixo da dobra: a carga começa um pouco antes de o cartão aparecer, sem depender de clique.
 */
export function useNearViewport(element: Element | null, rootMargin = "300px") {
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!element || near) {
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, near, rootMargin]);

  return near;
}
