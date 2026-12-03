import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { ProviderConfigModal } from "./ProviderConfigModal";
import { adminProvidersApi } from "./providersApi";
import type {
  CredentialAuditItem,
  ProviderConfigurePayload,
  ProviderStatusDTO,
} from "./types";

interface ProviderCredentialsSectionProps {
  currentUserRole: string;
}

const STATUS_STYLES: Record<string, string> = {
  active: "bg-[#E8F5EF] text-[#319B78] border-emerald-200",
  public_feed: "bg-[#EAF0FF] text-[#4263EB] border-blue-200",
  unconfigured: "bg-[#FFF3E5] text-[#E9943A] border-amber-200",
  invalid: "bg-[#FCEBEC] text-[#DC5555] border-red-200",
  revoked: "bg-[#FCEBEC] text-[#DC5555] border-red-200",
};

export const ProviderCredentialsSection: React.FC<
  ProviderCredentialsSectionProps
> = ({ currentUserRole }) => {
  const isAdmin = currentUserRole.toLowerCase() === "admin";
  const [providers, setProviders] = useState<ProviderStatusDTO[]>([]);
  const [auditEvents, setAuditEvents] = useState<CredentialAuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    provider: ProviderStatusDTO;
    mode: "configure" | "rotate";
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [provRes, auditRes] = await Promise.all([
        adminProvidersApi.listProviders(),
        adminProvidersApi.listAuditEvents(20),
      ]);
      setProviders(provRes.providers);
      setAuditEvents(auditRes.events);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load API provider configuration.",
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const authenticatedProviders = useMemo(
    () => providers.filter((p) => p.auth_requirement !== "none"),
    [providers],
  );
  const publicProviders = useMemo(
    () => providers.filter((p) => p.auth_requirement === "none"),
    [providers],
  );

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
        <Lock className="mx-auto h-8 w-8 text-[#64748B]" />
        <h2 className="mt-2 text-base font-semibold text-[#20242C] dark:text-slate-100">
          Administrator Access Required
        </h2>
        <p className="mt-1 text-sm text-[#64748B]">
          API credential management and provider connection testing are restricted to administrators.
        </p>
      </div>
    );
  }

  const handleTest = async (providerId: string) => {
    setTestingId(providerId);
    setBannerMsg(null);
    try {
      const res = await adminProvidersApi.testConnection(providerId);
      setBannerMsg(`${providerId}: ${res.message}`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Connection probe failed.",
      );
    } finally {
      setTestingId(null);
    }
  };

  const handleRevoke = async (provider: ProviderStatusDTO) => {
    if (
      !window.confirm(
        `Revoke and wipe the stored API credential for ${provider.display_name}?`,
      )
    ) {
      return;
    }
    try {
      await adminProvidersApi.revokeProviderKey(provider.provider_id);
      setBannerMsg(`Revoked credential for ${provider.display_name}.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to revoke credential.",
      );
    }
  };

  const renderProviderCard = (provider: ProviderStatusDTO) => (
    <div
      key={provider.provider_id}
      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-[#20242C] dark:text-slate-100">
              {provider.display_name}
            </h4>
            <p className="mt-0.5 text-xs text-[#64748B]">{provider.description}</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              STATUS_STYLES[provider.status] ?? "bg-slate-100 text-slate-700"
            }`}
          >
            {provider.status.replace("_", " ")}
          </span>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          <div>
            <dt className="text-[#64748B]">Credential</dt>
            <dd className="font-mono text-[#20242C] dark:text-slate-200">
              {provider.auth_requirement === "none"
                ? "Not required"
                : provider.masked_preview ?? "Not configured"}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Source / Version</dt>
            <dd className="text-[#20242C] dark:text-slate-200">
              {provider.credential_source.replace("_", " ")} (v{provider.key_version})
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Rate Limit / Timeout</dt>
            <dd className="text-[#20242C] dark:text-slate-200">
              {provider.rate_limit_requests} req/{provider.rate_limit_window_seconds}s ·{" "}
              {provider.timeout_seconds}s
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Last Sync</dt>
            <dd className="text-[#20242C] dark:text-slate-200">
              {provider.last_sync_at
                ? new Date(provider.last_sync_at).toLocaleString()
                : "Never"}
            </dd>
          </div>
        </dl>

        {provider.last_validated_at && (
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            {provider.last_validation_ok ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#319B78]" />
            ) : (
              <XCircle className="h-3.5 w-3.5 text-[#DC5555]" />
            )}
            <span className="text-[#64748B]">
              {provider.last_validation_ok
                ? `Verified ${new Date(provider.last_validated_at).toLocaleString()}`
                : provider.last_validation_error ?? "Validation failed"}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => void handleTest(provider.provider_id)}
          disabled={testingId === provider.provider_id}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-[#20242C] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-100"
        >
          <RefreshCw
            className={`h-3 w-3 ${
              testingId === provider.provider_id ? "animate-spin" : ""
            }`}
          />
          Test
        </button>

        <button
          type="button"
          onClick={() => setModalState({ provider, mode: "configure" })}
          className="inline-flex items-center gap-1 rounded-md bg-[#4263EB] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
        >
          <KeyRound className="h-3 w-3" />
          Configure
        </button>

        {provider.auth_requirement !== "none" && provider.masked_preview && (
          <>
            <button
              type="button"
              onClick={() => setModalState({ provider, mode: "rotate" })}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-[#20242C] hover:bg-slate-50 dark:border-slate-600 dark:text-slate-100"
            >
              <RotateCw className="h-3 w-3" />
              Rotate
            </button>
            <button
              type="button"
              onClick={() => void handleRevoke(provider)}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-[#DC5555] hover:bg-[#FCEBEC]"
            >
              <Trash2 className="h-3 w-3" />
              Revoke
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#20242C] dark:text-slate-100">
            <ShieldCheck className="h-5 w-5 text-[#4263EB]" />
            API Keys & External Provider Configuration
          </h2>
          <p className="text-sm text-[#64748B]">
            Credentials are encrypted at rest on the backend and masked in UI responses and logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#20242C] hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Status
        </button>
      </div>

      {bannerMsg && (
        <div className="rounded-lg border border-blue-200 bg-[#EAF0FF] px-4 py-2.5 text-xs font-medium text-[#20242C]">
          {bannerMsg}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-[#FCEBEC] px-4 py-2.5 text-xs font-medium text-[#DC5555]">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#64748B]">Loading provider status...</p>
      ) : (
        <>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#20242C] dark:text-slate-200">
              Authenticated & Key-Supported Providers
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {authenticatedProviders.map(renderProviderCard)}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#20242C] dark:text-slate-200">
              Public Threat-Intelligence Feeds (No API Key Required)
            </h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {publicProviders.map(renderProviderCard)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#20242C] dark:text-slate-100">
              <Clock className="h-4 w-4 text-[#64748B]" />
              Recent Credential Lifecycle Events
            </h3>
            {auditEvents.length === 0 ? (
              <p className="mt-2 text-xs text-[#64748B]">No credential events recorded yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[#64748B] dark:border-slate-700">
                    <tr>
                      <th className="py-1.5 pr-3">Time</th>
                      <th className="py-1.5 pr-3">Provider</th>
                      <th className="py-1.5 pr-3">Action</th>
                      <th className="py-1.5 pr-3">Actor</th>
                      <th className="py-1.5 pr-3">Key Ver.</th>
                      <th className="py-1.5">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {auditEvents.map((ev) => (
                      <tr key={ev.audit_id}>
                        <td className="py-1.5 pr-3 text-[#64748B]">
                          {new Date(ev.created_at).toLocaleString()}
                        </td>
                        <td className="py-1.5 pr-3 font-medium">{ev.provider_id}</td>
                        <td className="py-1.5 pr-3">{ev.action}</td>
                        <td className="py-1.5 pr-3">{ev.actor}</td>
                        <td className="py-1.5 pr-3">{ev.key_version ?? "—"}</td>
                        <td className="py-1.5 text-[#64748B]">{ev.detail ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {modalState && (
        <ProviderConfigModal
          provider={modalState.provider}
          mode={modalState.mode}
          onClose={() => setModalState(null)}
          onSave={async (payload: ProviderConfigurePayload) => {
            await adminProvidersApi.configureProvider(
              modalState.provider.provider_id,
              payload,
            );
            setBannerMsg(`Updated configuration for ${modalState.provider.display_name}.`);
            await loadData();
          }}
          onRotate={async (newKey: string) => {
            await adminProvidersApi.rotateProviderKey(
              modalState.provider.provider_id,
              { new_api_key: newKey },
            );
            setBannerMsg(`Rotated API key for ${modalState.provider.display_name}.`);
            await loadData();
          }}
          onTestCandidate={(candidateKey?: string) =>
            adminProvidersApi.testConnection(modalState.provider.provider_id, {
              candidate_api_key: candidateKey,
            })
          }
        />
      )}
    </section>
  );
};
