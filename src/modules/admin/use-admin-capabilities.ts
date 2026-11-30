"use client";

import { useEffect, useState } from "react";

import { type AdminCapability, getMyAdminCapabilities } from "@/lib/api/platform-admin";

export function useAdminCapabilities() {
  const [capabilities, setCapabilities] = useState<AdminCapability[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getMyAdminCapabilities()
      .then((data) => {
        if (!cancelled) setCapabilities(data.capabilities);
      })
      .catch(() => {
        if (!cancelled) setCapabilities([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const has = (cap: AdminCapability) => Boolean(capabilities?.includes(cap));

  return {
    loading,
    capabilities: capabilities ?? [],
    canViewAdmin: has("VIEW_ADMIN_AREA"),
    canManageUsers: has("MANAGE_USERS"),
    canManageCalendar: has("MANAGE_CALENDAR"),
    canManageNotifications: has("MANAGE_NOTIFICATIONS"),
    canViewConfiguration: has("VIEW_CONFIGURATION"),
    canManageConfiguration: has("MANAGE_CONFIGURATION"),
  };
}
