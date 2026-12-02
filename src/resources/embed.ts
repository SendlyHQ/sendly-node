/**
 * Embed Resource - Sendly components inside your own app
 *
 * @packageDocumentation
 *
 * Create a short-lived, signed session that shows Sendly components (a
 * conversation, an inbox, the verification status) inside your app in an
 * iframe. Create one on your server for each page view and hand the token
 * or a URL from `urls` to the browser. The token works for one workspace
 * and the listed components until it expires, and never reveals your API
 * key. Sends from the components pass the same checks, credits and
 * opt-outs as `messages.send`.
 *
 * Needs the `sms:read` and `sms:send` scopes. Embedded components are
 * enabled account by account; until they are, `createSession` responds
 * `404 embed_not_enabled`.
 *
 * @see https://sendly.live/docs/embed
 */

import type { HttpClient } from "../utils/http";
import { ValidationError } from "../errors";

/**
 * A component a session may show. `call-button` is shown disabled until
 * calling from an embed is available.
 */
export type EmbedComponent =
  | "conversation"
  | "inbox"
  | "verification-status"
  | "call-button";

/** `light`, `dark`, or `system` to follow the viewer's setting. */
export type EmbedAppearance = "light" | "dark" | "system";

/** Corner rounding of the components. */
export type EmbedRadius = "none" | "sm" | "md" | "lg" | "full";

/** How the components look. */
export interface EmbedThemeInput {
  /** Hex color like `#2563eb`. */
  accentColor?: string;
  /** Defaults to `system`. */
  appearance?: EmbedAppearance;
  /** Defaults to `md`. */
  radius?: EmbedRadius;
}

/** The theme a session resolved. */
export interface EmbedTheme {
  accentColor: string | null;
  appearance: EmbedAppearance;
  radius: EmbedRadius;
}

/** Request for {@link EmbedResource.createSession}. */
export interface CreateEmbedSessionRequest {
  /** The components the session may show. At least one. */
  components: EmbedComponent[];
  /** The https origins that may frame the components, like `https://crm.example.com`. 1 to 5. */
  allowedOrigins: string[];
  /** The contact the `conversation` component shows, in E.164. Required with `conversation`. */
  contactPhone?: string;
  /** With an enterprise master key, a workspace the enterprise owns. */
  workspaceId?: string;
  /** How long the token works, 1 to 60 minutes. Defaults to 15. */
  expiresInMinutes?: number;
  /** Hide the composer and refuse sends. Defaults to `false`. */
  readOnly?: boolean;
  /** How the components look. */
  theme?: EmbedThemeInput;
}

/** A short-lived session for showing Sendly components inside your own app. */
export interface EmbedSession {
  object: "embed_session";
  /** The session's id, `embs_...`. */
  id: string;
  /** The signed token the components use. Hand it to the browser, never your API key. */
  token: string;
  workspaceId: string;
  components: EmbedComponent[];
  allowedOrigins: string[];
  contactPhone: string | null;
  readOnly: boolean;
  theme: EmbedTheme;
  /** A ready-to-frame page for each component, with the token in its query. */
  urls: Partial<Record<EmbedComponent, string>>;
  /** `true` when a test key created the session: only simulated messages. */
  testMode: boolean;
  expiresAt: string;
  createdAt: string;
}

export class EmbedResource {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Create an embed session.
   *
   * @example
   * ```typescript
   * const session = await sendly.embed.createSession({
   *   components: ['conversation'],
   *   contactPhone: '+15555550123',
   *   allowedOrigins: ['https://crm.example.com'],
   *   theme: { accentColor: '#2563eb', appearance: 'system' },
   * });
   * // <iframe src={session.urls.conversation} />
   * ```
   */
  async createSession(request: CreateEmbedSessionRequest): Promise<EmbedSession> {
    if (!request || !Array.isArray(request.components) || request.components.length === 0) {
      throw new ValidationError("At least one component is required");
    }
    if (!Array.isArray(request.allowedOrigins) || request.allowedOrigins.length === 0) {
      throw new ValidationError("At least one allowed origin is required");
    }
    if (request.components.includes("conversation") && !request.contactPhone) {
      throw new ValidationError("contactPhone is required for the conversation component");
    }
    return this.http.request<EmbedSession>({
      method: "POST",
      path: "/embed/sessions",
      body: {
        components: request.components,
        allowedOrigins: request.allowedOrigins,
        ...(request.contactPhone !== undefined && { contactPhone: request.contactPhone }),
        ...(request.workspaceId !== undefined && { workspaceId: request.workspaceId }),
        ...(request.expiresInMinutes !== undefined && { expiresInMinutes: request.expiresInMinutes }),
        ...(request.readOnly !== undefined && { readOnly: request.readOnly }),
        ...(request.theme !== undefined && { theme: request.theme }),
      },
    });
  }
}
