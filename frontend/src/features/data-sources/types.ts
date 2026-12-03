export type AuthRequirement = "required" | "optional" | "none";

export type CredentialSource =
  | "database_encrypted"
  | "env_fallback"
  | "unconfigured"
  | "not_required"
  | "revoked";

export type ProviderStatus =
  | "active"
  | "revoked"
  | "invalid"
  | "unconfigured"
  | "public_feed";

export interface ProviderStatusDTO {
  provider_id: string;
  display_name: string;
  category: string;
  auth_requirement: AuthRequirement;
  requires_credential: boolean;
  env_var: string | null;
  credential_source: CredentialSource;
  status: ProviderStatus;
  masked_preview: string | null;
  key_version: number;
  timeout_seconds: number;
  rate_limit_requests: number;
  rate_limit_window_seconds: number;
  unauthenticated_rate_limit_note: string;
  requires_external_opt_in: boolean;
  allow_external_llm: boolean;
  probe_url: string;
  docs_url: string;
  description: string;
  rotated_at: string | null;
  revoked_at: string | null;
  last_validated_at: string | null;
  last_validation_ok: boolean | null;
  last_validation_error: string | null;
  last_sync_at: string | null;
}

export interface ProviderListResponse {
  providers: ProviderStatusDTO[];
  total: number;
}

export interface ProviderConfigurePayload {
  api_key?: string;
  timeout_seconds?: number;
  rate_limit_requests?: number;
  rate_limit_window_seconds?: number;
  base_url_override?: string;
  allow_external_override?: boolean;
}

export interface ProviderRotatePayload {
  new_api_key: string;
}

export interface ProviderTestPayload {
  candidate_api_key?: string;
  probe_url_override?: string;
  allow_external_override?: boolean;
}

export interface ProviderTestResponse {
  provider_id: string;
  ok: boolean;
  status_code: number | null;
  latency_ms: number | null;
  message: string;
  rate_limit_remaining: number | null;
}

export interface CredentialAuditItem {
  audit_id: number;
  provider_id: string;
  action: string;
  actor: string;
  key_version: number | null;
  secret_fingerprint: string | null;
  detail: string | null;
  created_at: string;
}

export interface CredentialAuditListResponse {
  events: CredentialAuditItem[];
  total: number;
}
