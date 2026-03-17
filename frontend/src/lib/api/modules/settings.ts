import { useApiMutation, useApiQuery, getRequest, patchRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type SettingRecord = {
  key: string;
  value: string | number | boolean | null;
  module?: string | null;
  description?: string | null;
};

export type SettingsPayload = {
  settings: SettingRecord[];
};

export function getSettings() {
  return getRequest<SettingRecord[]>("/settings");
}

export function updateSettings(payload: SettingsPayload) {
  return patchRequest<SettingRecord[], SettingsPayload>("/settings", payload);
}

export function useSettingsQuery() {
  return useApiQuery({
    queryKey: queryKeys.settings.all,
    queryFn: async () => {
      const response = await getSettings();
      return response.data;
    }
  });
}

export function useSettingsMutation() {
  return useApiMutation({
    mutationFn: async (payload: SettingsPayload) => {
      const response = await updateSettings(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.settings.all })
  });
}
