import { apiFetcher } from "./fetcher";

export type AdminCapability =
  | "VIEW_ADMIN_AREA"
  | "MANAGE_USERS"
  | "MANAGE_CALENDAR"
  | "MANAGE_NOTIFICATIONS"
  | "VIEW_CONFIGURATION"
  | "MANAGE_CONFIGURATION"
  | "VIEW_CONFIGURATION_AUDIT";

export type ConfigurationGroupCode =
  | "OPERATIONAL_PAUSE_REASON"
  | "OPERATIONAL_PARALYSIS_REASON"
  | "PROJECT_ARCHIVE_REASON"
  | "EAP_EVIDENCE_KIND"
  | "RESOLUTION_OWNER_KIND";

export type ConfigurationOption = {
  id: string;
  groupCode: ConfigurationGroupCode;
  code: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
  metadata: Record<string, unknown>;
  protected: boolean;
};

export type ConfigurationGroup = {
  id: string;
  code: ConfigurationGroupCode;
  label: string;
  description: string | null;
  isActive: boolean;
  optionCount: number;
  activeOptionCount: number;
};

type Envelope<T> = { data: T; status: number; headers: Headers };

export async function getMyAdminCapabilities() {
  const res = await apiFetcher<Envelope<{ role: string; capabilities: AdminCapability[] }>>("/admin/capabilities");
  return res.data;
}

export async function listConfigurationGroups() {
  const res = await apiFetcher<Envelope<{ data: ConfigurationGroup[] }>>("/admin/configuration/groups");
  return res.data.data;
}

export async function listConfigurationOptions(groupCode: ConfigurationGroupCode, includeInactive = false) {
  const q = includeInactive ? "?includeInactive=true" : "";
  const res = await apiFetcher<Envelope<{ data: ConfigurationOption[] }>>(
    `/admin/configuration/${groupCode}/options${q}`,
  );
  return res.data.data;
}

export async function createConfigurationOption(
  groupCode: ConfigurationGroupCode,
  body: { code: string; label: string; sortOrder?: number },
) {
  const res = await apiFetcher<Envelope<ConfigurationOption>>(`/admin/configuration/${groupCode}/options`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.data;
}

export async function updateConfigurationOption(
  groupCode: ConfigurationGroupCode,
  optionId: string,
  body: { label?: string; sortOrder?: number; isActive?: boolean },
) {
  const res = await apiFetcher<Envelope<ConfigurationOption>>(
    `/admin/configuration/${groupCode}/options/${optionId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  return res.data;
}
