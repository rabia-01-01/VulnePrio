import React, { useState } from "react";
import { KeyRound, ShieldAlert, TestTube2, X } from "lucide-react";
import type {
  ProviderConfigurePayload,
  ProviderStatusDTO,
  ProviderTestResponse,
} from "./types";

interface ProviderConfigModalProps {
  provider: ProviderStatusDTO;
  mode: "configure" | "rotate";
  onClose: () => void;
  onSave: (payload: ProviderConfigurePayload) => Promise<void>;
  onRotate: (newApiKey: string) => Promise<void>;
  onTestCandidate: (candidateKey?: string) => Promise<ProviderTestResponse>;
}

export const ProviderConfigModal: React.FC<ProviderConfigModalProps> = ({
  provider,
  mode,
  onClose,
  onSave,
  onRotate,
  onTestCandidate,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [timeoutSeconds, setTimeoutSeconds] = useState(
    String(provider.timeout_seconds),
  );
  const [rateRequests, setRateRequests] = useState(
    String(provider.rate_limit_requests),
  );
  const [rateWindow, setRateWindow] = useState(
    String(provider.rate_limit_window_seconds),
  );
  const [baseUrlOverride, setBaseUrlOverride] = useState(provider.probe_url);
  const [allowExternal, setAllowExternal] = useState(provider.allow_external_llm);
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ProviderTestResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleClose = () => {
    setApiKeyInput("");
    onClose();
  };

  const handleTest = async () => {
    setTesting(true);
    setErrorMsg(null);
    try {
      const trimmed = apiKeyInput.trim();
      const result = await onTestCandidate(trimmed ? trimmed : undefined);
      setTestResult(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to test connection.",
      );
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const trimmedKey = apiKeyInput.trim();
      if (mode === "rotate") {
        if (!trimmedKey) {
          setErrorMsg("Enter a new API key to rotate.");
          setSubmitting(false);
          return;
        }
        await onRotate(trimmedKey);
      } else {
        const payload: ProviderConfigurePayload = {
          timeout_seconds: Number(timeoutSeconds),
          rate_limit_requests: Number(rateRequests),
          rate_limit_window_seconds: Number(rateWindow),
        };
        if (trimmedKey) {
          payload.api_key = trimmedKey;
        }
        if (provider.requires_external_opt_in) {
          payload.base_url_override = baseUrlOverride.trim() || undefined;
          payload.allow_external_override = allowExternal;
        }
        await onSave(payload);
      }
      setApiKeyInput("");
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to save configuration.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="provider-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#4263EB]" />
            <h3
              id="provider-modal-title"
              className="text-base font-semibold text-[#20242C] dark:text-slate-100"
            >
              {mode === "rotate" ? "Rotate API Key" : "Configure Provider"}:{" "}
              {provider.display_name}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {provider.auth_requirement !== "none" && (
            <div>
              <label
                htmlFor="provider-api-key"
                className="block text-sm font-medium text-[#20242C] dark:text-slate-200"
              >
                {mode === "rotate" ? "New API Key / Token" : "API Key / Token"}
              </label>
              <input
                id="provider-api-key"
                type="password"
                autoComplete="new-password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  provider.masked_preview
                    ? `Current: ${provider.masked_preview} (leave blank to keep)`
                    : "Enter API key (stored encrypted on backend)"
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#20242C] focus:border-[#4263EB] focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
              <p className="mt-1 text-xs text-[#64748B]">
                Existing keys are never returned by the server. Credentials are encrypted at rest and masked in logs.
              </p>
            </div>
          )}

          {mode === "configure" && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="provider-timeout"
                    className="block text-xs font-medium text-[#64748B]"
                  >
                    Timeout (s)
                  </label>
                  <input
                    id="provider-timeout"
                    type="number"
                    min={1}
                    max={120}
                    step="0.5"
                    value={timeoutSeconds}
                    onChange={(e) => setTimeoutSeconds(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label
                    htmlFor="provider-rate-req"
                    className="block text-xs font-medium text-[#64748B]"
                  >
                    Max Requests
                  </label>
                  <input
                    id="provider-rate-req"
                    type="number"
                    min={1}
                    max={100000}
                    value={rateRequests}
                    onChange={(e) => setRateRequests(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label
                    htmlFor="provider-rate-win"
                    className="block text-xs font-medium text-[#64748B]"
                  >
                    Window (s)
                  </label>
                  <input
                    id="provider-rate-win"
                    type="number"
                    min={1}
                    max={86400}
                    value={rateWindow}
                    onChange={(e) => setRateWindow(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
                  />
                </div>
              </div>

              {provider.requires_external_opt_in && (
                <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-800 dark:bg-amber-950/30">
                  <div>
                    <label
                      htmlFor="llm-base-url"
                      className="block text-xs font-medium text-[#20242C] dark:text-slate-200"
                    >
                      Provider Endpoint URL
                    </label>
                    <input
                      id="llm-base-url"
                      type="url"
                      value={baseUrlOverride}
                      onChange={(e) => setBaseUrlOverride(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-800"
                    />
                  </div>
                  <label className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                    <input
                      type="checkbox"
                      checked={allowExternal}
                      onChange={(e) => setAllowExternal(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300"
                    />
                    <span className="flex items-center gap-1">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      Allow external hosted LLM endpoint (disabled by default for on-premise privacy).
                    </span>
                  </label>
                </div>
              )}
            </>
          )}

          {testResult && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs ${
                testResult.ok
                  ? "border-emerald-200 bg-[#E8F5EF] text-emerald-900"
                  : "border-red-200 bg-[#FCEBEC] text-red-900"
              }`}
            >
              <p className="font-medium">{testResult.message}</p>
              {testResult.latency_ms !== null && (
                <p className="mt-0.5 opacity-80">
                  Latency: {testResult.latency_ms} ms
                  {testResult.rate_limit_remaining !== null
                    ? ` · Local quota remaining: ${testResult.rate_limit_remaining}`
                    : ""}
                </p>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-[#FCEBEC] px-3 py-2 text-xs text-red-900">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-700">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-[#20242C] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <TestTube2 className="h-3.5 w-3.5" />
              {testing ? "Testing..." : "Test Connection"}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg px-3 py-2 text-xs font-medium text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#4263EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting
                  ? "Saving..."
                  : mode === "rotate"
                    ? "Rotate Key"
                    : "Save Configuration"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
