import { html } from "lit";
import { ConnectErrorDetailCodes } from "../../../../src/gateway/protocol/connect-error-details.js";
import { t } from "../../i18n/index.ts";
import { buildExternalLinkRel, EXTERNAL_LINK_TARGET } from "../external-link.ts";
import { normalizeBasePath } from "../navigation.ts";
import type { UiSettings } from "../storage.ts";

export type LoginProps = {
  basePath: string;
  settings: UiSettings;
  lastError: string | null;
  lastErrorCode: string | null;
  onConnect: (token: string) => void;
};

const AUTH_FAILURE_CODES = new Set<string>([
  ConnectErrorDetailCodes.AUTH_REQUIRED,
  ConnectErrorDetailCodes.AUTH_UNAUTHORIZED,
  ConnectErrorDetailCodes.AUTH_TOKEN_MISSING,
  ConnectErrorDetailCodes.AUTH_TOKEN_MISMATCH,
  ConnectErrorDetailCodes.AUTH_TOKEN_NOT_CONFIGURED,
  ConnectErrorDetailCodes.AUTH_PASSWORD_MISSING,
  ConnectErrorDetailCodes.AUTH_PASSWORD_MISMATCH,
  ConnectErrorDetailCodes.AUTH_PASSWORD_NOT_CONFIGURED,
  ConnectErrorDetailCodes.AUTH_DEVICE_TOKEN_MISMATCH,
  ConnectErrorDetailCodes.AUTH_RATE_LIMITED,
  ConnectErrorDetailCodes.AUTH_TAILSCALE_IDENTITY_MISSING,
  ConnectErrorDetailCodes.AUTH_TAILSCALE_PROXY_MISSING,
  ConnectErrorDetailCodes.AUTH_TAILSCALE_WHOIS_FAILED,
  ConnectErrorDetailCodes.AUTH_TAILSCALE_IDENTITY_MISMATCH,
]);

/** Whether the login page should be shown instead of the full dashboard. */
export function isAuthGateActive(
  connected: boolean,
  lastError: string | null,
  lastErrorCode: string | null,
  token: string,
): boolean {
  if (connected) {
    return false;
  }
  if (!lastError) {
    return false;
  }
  if (lastErrorCode && AUTH_FAILURE_CODES.has(lastErrorCode)) {
    return true;
  }
  const lower = lastError.toLowerCase();
  if (lower.includes("unauthorized") || lower.includes("connect failed")) {
    return !token.trim();
  }
  return false;
}

export function renderLogin(props: LoginProps) {
  const basePath = normalizeBasePath(props.basePath ?? "");
  const faviconSrc = basePath ? `${basePath}/favicon.svg` : "/favicon.svg";

  const errorMessage = props.lastError ? t("login.error", { reason: props.lastError }) : null;

  return html`
    <div class="login-backdrop">
      <div class="card login-card">
        <div class="login-brand">
          <img class="login-logo" src=${faviconSrc} alt="OpenClaw" />
          <div>
            <div class="brand-title">OPENCLAW</div>
            <div class="brand-sub">${t("login.title")}</div>
          </div>
        </div>

        ${errorMessage ? html`<div class="callout danger login-error">${errorMessage}</div>` : ""}

        <form
          class="login-form"
          @submit=${(e: Event) => {
            e.preventDefault();
            const form = e.target as HTMLFormElement;
            const input = form.querySelector("input") as HTMLInputElement;
            props.onConnect(input.value.trim());
          }}
        >
          <label class="field">
            <span>${t("login.tokenLabel")}</span>
            <input
              type="password"
              .value=${props.settings.token}
              placeholder=${t("login.tokenPlaceholder")}
              autocomplete="off"
              autofocus
            />
          </label>
          <button class="btn login-submit" type="submit">${t("login.connect")}</button>
        </form>

        <div class="login-help muted">
          ${t("login.help", { command: "openclaw dashboard --no-open" })}
          <div style="margin-top: 8px">
            <a
              class="session-link"
              href="https://docs.openclaw.ai/web/dashboard"
              target=${EXTERNAL_LINK_TARGET}
              rel=${buildExternalLinkRel()}
              title="Control UI auth docs (opens in new tab)"
            >${t("login.docsLink")}</a>
          </div>
        </div>
      </div>
    </div>
  `;
}
