import { apiClient } from "../../lib/apiClient";
import type {
  CredentialAuditListResponse,
  ProviderConfigurePayload,
  ProviderListResponse,
  ProviderRotatePayload,
  ProviderStatusDTO,
  ProviderTestPayload,
  ProviderTestResponse,
} from "./types";

export const adminProvidersApi = {
  async listProviders(): Promise<ProviderListResponse> {
    const { data } = await apiClient.get<ProviderListResponse>("/admin/providers");
    return data;
  },

  async configureProvider(
    providerId: string,
    payload: ProviderConfigurePayload,
  ): Promise<ProviderStatusDTO> {
    const { data } = await apiClient.put<ProviderStatusDTO>(
      `/admin/providers/${encodeURIComponent(providerId)}/credential`,
      payload,
    );
    return data;
  },

  async rotateProviderKey(
    providerId: string,
    payload: ProviderRotatePayload,
  ): Promise<ProviderStatusDTO> {
    const { data } = await apiClient.post<ProviderStatusDTO>(
      `/admin/providers/${encodeURIComponent(providerId)}/rotate`,
      payload,
    );
    return data;
  },

  async revokeProviderKey(providerId: string): Promise<ProviderStatusDTO> {
    const { data } = await apiClient.delete<ProviderStatusDTO>(
      `/admin/providers/${encodeURIComponent(providerId)}/credential`,
    );
    return data;
  },

  async testConnection(
    providerId: string,
    payload?: ProviderTestPayload,
  ): Promise<ProviderTestResponse> {
    const { data } = await apiClient.post<ProviderTestResponse>(
      `/admin/providers/${encodeURIComponent(providerId)}/test`,
      payload ?? {},
    );
    return data;
  },

  async listAuditEvents(limit = 50): Promise<CredentialAuditListResponse> {
    const { data } = await apiClient.get<CredentialAuditListResponse>(
      "/admin/providers/audit",
      { params: { limit } },
    );
    return data;
  },
};
