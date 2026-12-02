/**
 * Calls Resource - Phone calls handled by your AI agents
 *
 * @packageDocumentation
 *
 * Place an outbound phone call that one of your workspace's AI agents
 * handles, list and inspect calls (including the transcript of an
 * agent-handled call), end a call, and fetch a recording.
 *
 * Calls are prepaid from the workspace balance per started minute: an
 * agent-handled outbound call costs 10 credits a minute (2 for the call,
 * 8 for the agent). Unanswered calls cost nothing. Destinations are US and
 * Canadian numbers; the `from` number must be voice-enabled and have an
 * emergency address registered, in the dashboard (Calls → Settings) or
 * with `sendly.voice.numbers`.
 *
 * Reads need the `calls:read` scope and writes `calls:write`. Writes need
 * a live API key and accept an optional
 * {@link IdempotentRequestOptions | idempotency key}; POST requests get
 * one automatically. Voice is enabled workspace by workspace; until it is,
 * every method responds `404 voice_not_enabled`.
 *
 * @see https://sendly.live/docs/voice
 */

import type { HttpClient } from "../utils/http";
import type { IdempotentRequestOptions } from "../types";
import { ValidationError } from "../errors";
import type { VoiceAgentKind } from "./voice";

/**
 * Where a call is in its lifecycle. `scheduled` is waiting for its
 * `scheduledAt`; `ringing` and `active` are live; the rest are terminal.
 * `suspended` can appear on an internal call whose media dropped and may
 * recover.
 */
export type CallStatus =
  | "scheduled"
  | "ringing"
  | "active"
  | "completed"
  | "no_answer"
  | "busy"
  | "cancelled"
  | "declined"
  | "failed"
  | "suspended"
  | (string & {});

/** Which way the call was placed. */
export type CallDirection = "inbound" | "outbound";

/** `pstn` is a phone call; `internal` is browser-to-browser between teammates. */
export type CallKind = "pstn" | "internal" | (string & {});

/**
 * How the far end reached the call: `phone` (the phone network),
 * `whatsapp` (a WhatsApp call) or `browser` (an in-app call). Other values
 * may be added.
 */
export type CallChannel = "phone" | "whatsapp" | "browser" | (string & {});

/** Who answered: an AI agent or the team in the dashboard. */
export type CallHandledBy = "agent" | "dashboard" | (string & {});

/**
 * Billing state of a call:
 * - `metered` - phone call in progress, charged per started minute
 * - `settled` - ended; `creditsCharged` is final
 * - `unbilled` - never charged (internal calls, rows from before metering)
 */
export type CallBilling = "metered" | "settled" | "unbilled";

/** Recording state on a call, or `null` when nothing was recorded. */
export type CallRecordingStatus =
  | "recording"
  | "ready"
  | "failed"
  | (string & {})
  | null;

/**
 * Why a call ended. A reason the API does not know is reported as `ended`,
 * and more values may be added.
 */
export type CallHangupClass =
  | "normal"
  | "caller_hung_up"
  | "callee_hung_up"
  | "caller_left"
  | "peer_left"
  | "agent_ended"
  | "agent_agent_hangup"
  | "agent_caller_left"
  | "ring_timeout"
  | "callee_declined"
  | "callee_busy"
  | "caller_cancelled"
  | "room_closed_unanswered"
  | "agent_left_unanswered"
  | "agent_caller_never_joined"
  | "invalid_number"
  | "destination_rejected"
  | "max_duration"
  | "credits_exhausted"
  | "media_aborted"
  | "peer_connection_lost"
  | "room_closed"
  | "agent_left"
  | "transferred"
  | "voicemail"
  | "voicemail_unavailable"
  | "setup_failed"
  | "agent_dispatch_failed"
  | "agent_api_unreachable"
  | "agent_already_ended"
  | "agent_remote_hangup"
  | "agent_byo_failed"
  | "silence_timeout"
  | "agent_error"
  | "schedule_cancelled"
  | "outside_calling_hours"
  | "do_not_call"
  | "insufficient_credits"
  | "lines_busy"
  | "daily_call_limit"
  | "calls_not_enabled"
  | "account_suspended"
  | "key_revoked"
  | "member_removed"
  | "permission_removed"
  | "ended"
  | (string & {});

/**
 * How a call ended on the phone network. More values may be added.
 */
export type CallEndReason =
  | "completed"
  | "busy"
  | "declined"
  | "no_answer"
  | "unavailable"
  | "invalid_number"
  | "blocked"
  | "rejected"
  | "network_error"
  | "cancelled"
  | "not_placed"
  | "ended"
  | (string & {});

/**
 * Why a transfer failed. `unknown` when no definite answer came back. More
 * values may be added.
 */
export type CallTransferFailureReason =
  | "busy"
  | "no_answer"
  | "declined"
  | "unavailable"
  | "unknown"
  | (string & {});

/**
 * The latest transfer on a call.
 */
export interface CallTransfer {
  /** The number the caller is transferred to, in E.164 */
  to: string;
  /**
   * `pending` while the number rings, `completed` once the caller was handed
   * over, `failed` when the transfer did not go through and the caller is
   * still on the call
   */
  status: "pending" | "completed" | "failed" | (string & {});
  /** Why the transfer failed; `null` unless `status` is `failed` */
  failureReason: CallTransferFailureReason | null;
}

/**
 * How the person on a call placed with {@link CallsResource.clickToCall}
 * joins it.
 */
export interface CallConnect {
  /**
   * `browser` when the person joins from a browser with a join token,
   * `phone` when Sendly rang their phone first and then dialled `to`
   */
  type: "browser" | "phone";
  /** The phone Sendly rang first (E.164); `null` for `browser` */
  number: string | null;
  /** When that phone picked up (ISO 8601); `null` until then, and always for `browser` */
  answeredAt: string | null;
}

/**
 * One line of an agent call's transcript.
 */
export interface CallTranscriptLine {
  /** Who spoke */
  speaker: "caller" | "agent";
  /** What was said */
  text: string;
  /** Offset from the start of the call, in milliseconds */
  atMs: number;
}

/**
 * A phone call.
 */
export interface Call {
  /** Unique call identifier (uuid) */
  id: string;
  /** Always `"call"` */
  object: "call";
  /** `pstn` (a phone call) or `internal` (browser-to-browser) */
  kind: CallKind;
  /**
   * `phone`, `whatsapp` or `browser`. An inbound WhatsApp call can read
   * `phone` until the carrier labels it.
   */
  channel?: CallChannel;
  /** `inbound` or `outbound` */
  direction: CallDirection;
  /** Lifecycle status */
  status: CallStatus;
  /** Who answered: `agent` or `dashboard` */
  handledBy: CallHandledBy;
  /** The AI agent on the call, or `null` */
  agentId: string | null;
  /** Calling number in E.164, or `null` on internal calls */
  from: string | null;
  /** Called number in E.164, or `null` on internal calls */
  to: string | null;
  /** Display name of the calling side, or `null` */
  callerName: string | null;
  /** Display name of the called side, or `null` */
  calleeName: string | null;
  /** When the call started ringing (ISO 8601) */
  startedAt: string;
  /** When the call was answered (ISO 8601), or `null` */
  answeredAt: string | null;
  /** When the call ended (ISO 8601), or `null` while live */
  endedAt: string | null;
  /** Answered seconds; `0` until the call ends */
  durationSecs: number;
  /** Credits charged so far (final once `billing` is `settled`) */
  creditsCharged: number;
  /** `metered`, `settled` or `unbilled` */
  billing: CallBilling;
  /**
   * Why the call ended, or `null` while live. Normal endings: `normal`,
   * `caller_hung_up`, `callee_hung_up`, `caller_left`, `peer_left`,
   * `agent_ended`, `agent_agent_hangup`, `agent_caller_left`. Never
   * connected: `ring_timeout`, `callee_declined`, `callee_busy`,
   * `caller_cancelled`, `room_closed_unanswered`, `agent_left_unanswered`,
   * `agent_caller_never_joined`, `invalid_number`, `destination_rejected`.
   * Cut short by the platform: `max_duration`, `credits_exhausted`,
   * `media_aborted`, `peer_connection_lost`, `room_closed`, `agent_left`.
   * Agent outcomes: `transferred` (the agent connected the caller to its
   * `tools.transferTo` number), `voicemail` (an outbound agent call reached
   * voicemail and the agent left a message), `voicemail_unavailable` (an
   * outbound agent call reached a mailbox that could not take a message).
   * Your own agent: `agent_remote_hangup` (your agent ended the call),
   * `agent_byo_failed` (your agent could not be reached and nobody else
   * could take the call).
   * Setup problems: `setup_failed`, `agent_dispatch_failed`,
   * `agent_api_unreachable`, `agent_already_ended`. Anything unrecognised
   * is reported as `ended`.
   */
  hangupClass: CallHangupClass | null;
  /**
   * How the call ended on the phone network: `completed` (answered), `busy`,
   * `declined`, `no_answer`, `unavailable`, `invalid_number`, `blocked`
   * (refused by the called party's phone company, usually as suspected spam),
   * `rejected`, `network_error`, `cancelled`, `not_placed` or `ended`.
   * `null` while the call is live.
   */
  endReason?: CallEndReason | null;
  /**
   * The final response code the phone network sent when an outgoing call was
   * not answered, such as 486 (busy), 480 (unavailable) or 608 (refused as
   * suspected spam). `null` while live, once answered, or when none was received.
   */
  sipCode?: number | null;
  /**
   * Which kind of agent answered: `sendly`, or one of your own
   * (`custom_llm`, `sip`, `websocket`). `null` when no agent handled the call.
   */
  agentKind: VoiceAgentKind | null;
  /**
   * True when your own agent could not be reached, so Sendly said a short
   * line and transferred the caller or took a message.
   */
  agentFallback: boolean;
  /** The latest transfer on the call, or `null` when it was never transferred */
  transfer: CallTransfer | null;
  /** `recording`, `ready`, `failed`, or `null` when nothing was recorded */
  recordingStatus: CallRecordingStatus;
  /** The map you attached on create (`{}` when none) */
  metadata: Record<string, string>;
  /** How a call to a forwarding number went. Present only on those calls. */
  forwarding?: CallForwarding;
  /**
   * Present only on a call placed with {@link CallsResource.clickToCall}:
   * how the person joins it.
   */
  connect?: CallConnect;
  /**
   * When Sendly rings your phone for a call placed with
   * {@link CallsResource.schedule} (ISO 8601). Present only on such a call,
   * before and after it rings.
   */
  scheduledAt?: string;
  /**
   * Transcript of an agent-handled call, or of a voicemail. Only present on
   * {@link CallsResource.get}, and only for agent calls (an empty array
   * when nothing was said). Omitted for other calls.
   */
  transcript?: CallTranscriptLine[];
  /**
   * The call's AI notes. Only present on {@link CallsResource.get}, and
   * only once call summaries are switched on for the workspace (preview).
   */
  summary?: CallSummary;
  /**
   * The agent's warm handover to a person. Only present on
   * {@link CallsResource.get}, and only when the agent handed the call
   * over (preview).
   */
  handover?: CallHandover;
}

/**
 * Where a call's notes are:
 * - `none` - none were asked for (summaries off, or the call was never answered)
 * - `pending` - being written
 * - `ready` - written
 * - `failed` - could not be written
 * - `skipped` - nothing to summarise (no AI agent was on the call, or nothing was said)
 */
export type CallSummaryStatus = "none" | "pending" | "ready" | "failed" | "skipped" | (string & {});

/** How the other party seemed overall. More values may be added. */
export type CallSummarySentiment = "positive" | "neutral" | "negative" | "mixed" | (string & {});

/**
 * AI-written notes on an answered call, ready for a CRM. Returned by
 * {@link CallsResource.summary} and carried by the `call.summarized`
 * webhook.
 */
export interface CallSummary {
  object: "call_summary";
  /** The call the notes belong to */
  callId: string;
  status: CallSummaryStatus;
  /** Two or three sentences on what happened. Set only when `ready`. */
  summary: string | null;
  /** What the other party wanted. Set only when `ready`. */
  callerIntent: string | null;
  /** How the call ended for them. Set only when `ready`. */
  outcome: string | null;
  /** Up to 5 follow-up actions, in order. Empty unless `ready`. */
  nextSteps: string[];
  /** Set only when `ready`. */
  sentiment: CallSummarySentiment | null;
  /** When they asked to be contacted again (ISO 8601), when they named a time */
  followUpAt: string | null;
  /**
   * Why there are no notes, when `failed` or `skipped`: `no_transcript`,
   * `empty_transcript`, `model_error`, `model_unavailable` or `no_notes`.
   */
  failureReason: string | null;
  /** When the notes were written or given up on (ISO 8601) */
  completedAt: string | null;
}

/**
 * A warm handover: the agent put the caller on hold, rang a person,
 * briefed them and connected them.
 */
export interface CallHandover {
  /** The person's number, in E.164 */
  to: string;
  /** `dialing`, `connected`, or `failed` when the caller went back to the agent */
  status: "dialing" | "connected" | "failed" | (string & {});
  /** Why the agent handed over */
  reason: string;
  /** What the agent told the person before connecting them */
  briefing: string;
  /** `declined`, `no_answer`, `voicemail`, `failed` or `caller_left`; `null` unless `failed` */
  failureReason: string | null;
  /** `keypad` (pressed 1) or `voice`; `null` until the person accepts */
  acceptedBy: "keypad" | "voice" | (string & {}) | null;
  /** When the handover started (ISO 8601) */
  startedAt: string;
  /** When the caller was connected (ISO 8601) */
  connectedAt: string | null;
}

/**
 * How a call to a forwarding number went.
 */
export interface CallForwarding {
  /** The phone the call was forwarded to, in E.164 */
  to: string;
  /** `ringing`, `answered`, `no_answer`, `busy`, `failed`, `caller_hung_up` or `skipped` */
  outcome: "ringing" | "answered" | "no_answer" | "busy" | "failed" | "caller_hung_up" | "skipped" | (string & {});
  /** True when the caller reached voicemail */
  voicemailTaken: boolean;
  /** The text back to the caller, or `null` when none was attempted */
  missedCallText: {
    status: "sent" | "skipped" | "failed" | (string & {});
    reason: string | null;
    messageId: string | null;
  } | null;
  /** The forwarded phone's final SIP code when it did not answer, or `null` */
  sipCode: number | null;
}

/**
 * The kind of consent the person you are calling gave. `prior_express_written`
 * for telemarketing calls, `prior_express` for informational calls.
 */
export type CallConsentType = "prior_express_written" | "prior_express";

/**
 * Your attestation that the person agreed to be called. Stored with the call.
 */
export interface CallConsent {
  /** The kind of consent the person gave */
  type: CallConsentType;
  /** When the consent was captured, as an ISO 8601 timestamp. Must not be in the future. */
  capturedAt: string;
  /**
   * Up to 500 characters saying where or how consent was captured, such as a
   * form URL, a CRM record id or a recording id.
   */
  source?: string;
}

/**
 * Request to place a call handled by an AI agent.
 */
export interface CreateCallRequest {
  /** Number to call, in E.164 (US or Canada) */
  to: string;
  /** The AI agent that talks on the call */
  agentId: string;
  /**
   * Required, because an AI agent (Sendly's or your own) handles every call
   * placed through the API. Your attestation that the person agreed to be
   * called. A call without it is refused with `consent_required` (400).
   */
  consent: CallConsent;
  /**
   * Voice-enabled number in your workspace to call from. Optional when the
   * workspace has one local number that can place calls, or none and one
   * toll-free voice number; required otherwise.
   */
  from?: string;
  /**
   * Record this call (`true`) or not (`false`). Defaults to the workspace's
   * "Record calls" setting.
   */
  record?: boolean;
  /**
   * When the call is recorded, the agent says "This call is recorded." before
   * its opening line. Defaults to the workspace's "Announce recording" setting.
   */
  announceRecording?: boolean;
  /**
   * Longest the call may run once answered, 60 to 3600 seconds. The agent
   * says goodbye and the call ends with hangup class `max_duration`.
   * @default 3600
   */
  maxDurationSecs?: number;
  /**
   * Seconds of silence from the other party, 10 to 300, before the agent asks
   * if they are still there. If the silence lasts as long again, the agent
   * hangs up with hangup class `silence_timeout`.
   * @default 30
   */
  silenceTimeoutSecs?: number;
  /**
   * Up to 2000 characters appended to the agent's instructions for this
   * call only (for example who is being called and why). Not echoed back.
   */
  context?: string;
  /**
   * Up to 20 string values keyed by 1-40 character names matching
   * `^[A-Za-z0-9_.:-]+$`; values up to 500 characters. Echoed on every
   * read and in every `call.*` webhook.
   */
  metadata?: Record<string, string>;
}

/**
 * Who takes a call placed with {@link CallsResource.clickToCall}, and how.
 *
 * - `{ type: "browser" }` - join from your own web app with the token in
 *   the response's `join`
 * - `{ type: "phone", number }` - Sendly rings `number` first, then dials
 *   `to` from the workspace number once it picks up
 */
export type CallConnectTarget =
  | {
      type: "browser";
      /** Up to 100 characters shown as the caller's name */
      name?: string;
    }
  | {
      type: "phone";
      /**
       * Your own phone in E.164: US or Canadian, not `to`, not `from`, and
       * not a number that answers calls on Sendly
       */
      number: string;
      /** Up to 100 characters shown as the caller's name */
      name?: string;
    };

/**
 * Request for {@link CallsResource.clickToCall}: a call a person takes
 * instead of an AI agent.
 */
export interface ClickToCallRequest {
  /** Number to call, in E.164 (US or Canada) */
  to: string;
  /** Who takes the call and how they join */
  connect: CallConnectTarget;
  /**
   * Local voice-enabled number in your workspace to call from. Optional when
   * the workspace has one number that can place calls.
   */
  from?: string;
  /**
   * Record this call (`true`) or not (`false`). Defaults to the workspace's
   * "Record calls" setting. Nothing announces the recording, so tell the
   * other person.
   */
  record?: boolean;
  /**
   * Longest the call may run once answered, 60 to 3600 seconds.
   * @default 3600
   */
  maxDurationSecs?: number;
  /** Optional consent attestation, checked and stored with the call */
  consent?: CallConsent;
  /**
   * Up to 20 string values keyed by 1-40 character names matching
   * `^[A-Za-z0-9_.:-]+$`; values up to 500 characters. Echoed on every
   * read and in every `call.*` webhook.
   */
  metadata?: Record<string, string>;
}

/**
 * Request for {@link CallsResource.schedule}: a call that rings your phone
 * first, at a time you choose.
 */
export interface ScheduleCallRequest {
  /** Number to call, in E.164 (US or Canada) */
  to: string;
  /** Your own phone, rung first at `scheduledAt` */
  connect: {
    type: "phone";
    /**
     * Your own phone in E.164: US or Canadian, not `to`, not `from`, and
     * not a number that answers calls on Sendly
     */
    number: string;
    /** Up to 100 characters shown as the caller's name */
    name?: string;
  };
  /**
   * When to ring your phone (ISO 8601 with a time zone), from 2 minutes to
   * 30 days ahead. Both numbers must be inside calling hours then.
   */
  scheduledAt: string;
  /**
   * Text your phone a reminder from the `from` number when it doesn't pick
   * up at the scheduled time. Sent only when that number can text yours,
   * and charged like any SMS.
   * @default false
   */
  remindBySms?: boolean;
  /**
   * Local voice-enabled number in your workspace to call from. Optional when
   * the workspace has one number that can place calls.
   */
  from?: string;
  /** Record this call (`true`) or not (`false`) */
  record?: boolean;
  /** Longest the call may run once answered, 60 to 3600 seconds */
  maxDurationSecs?: number;
  /** Optional consent attestation, checked and stored with the call */
  consent?: CallConsent;
  /** Up to 20 string values echoed on every read and in every `call.*` webhook */
  metadata?: Record<string, string>;
}

/**
 * What a browser needs to join a call placed with `connect` type `browser`.
 */
export interface CallJoin {
  /** A signed token that lets one browser join this call only */
  token: string;
  /** The address the calling client connects to with `token` */
  url: string;
  /** When `token` stops working (ISO 8601), ten minutes after it was issued */
  expiresAt: string;
}

/**
 * A call placed with {@link CallsResource.clickToCall}, as that method and
 * {@link CallsResource.joinToken} return it.
 */
export interface HumanCall extends Call {
  /** How to join from a browser; `null` when `connect.type` is `phone` */
  join: CallJoin | null;
}

/**
 * Options for {@link CallsResource.list}.
 */
export interface ListCallsOptions {
  /**
   * Maximum number of calls to return (1-100)
   * @default 50
   */
  limit?: number;
  /**
   * Number of calls to skip for pagination
   * @default 0
   */
  offset?: number;
  /** Only calls with this status */
  status?: CallStatus;
  /** Only calls in this direction */
  direction?: CallDirection;
  /** Only calls of this kind */
  kind?: CallKind;
  /** Only calls handled by this agent */
  agentId?: string;
  /**
   * Only calls answered by this kind of agent. Calls from before agent kinds
   * existed count as `sendly`.
   */
  agentKind?: VoiceAgentKind;
  /** Only calls to this E.164 number (exact match) */
  to?: string;
  /** Only calls from this E.164 number (exact match) */
  from?: string;
}

/**
 * Response from {@link CallsResource.list}.
 */
export interface CallListResponse {
  /** Calls, newest first */
  data: Call[];
  pagination: {
    /** Total calls matching the filters */
    total: number;
    /** The page size that was applied */
    limit: number;
    /** The offset that was applied */
    offset: number;
    /** True when `offset + data.length < total` */
    hasMore: boolean;
  };
}

/**
 * Request for {@link CallsResource.transfer}.
 */
export interface TransferCallRequest {
  /**
   * The number to transfer the caller to, in E.164: US or Canadian, not
   * premium-rate, not the number the caller dialled, and not a number the
   * agent answers. Left out, the agent's transfer number
   * (`tools.transferTo`) is used. Any other number needs calling out
   * switched on for the workspace.
   */
  to?: string;
}

/**
 * Response from {@link CallsResource.recording}.
 */
export interface CallRecording {
  /** The call the recording belongs to */
  callId: string;
  /**
   * `none` when there is no recording for this call (recording off, or
   * never answered), `recording` while the call runs, `ready` when `url`
   * can be fetched, `failed` when the recording could not be produced.
   */
  status: "none" | "recording" | "ready" | "failed";
  /** Signed download URL, valid for five minutes. Non-null only when `ready`. */
  url: string | null;
  /** When `url` stops working (ISO 8601). Non-null only when `ready`. */
  expiresAt: string | null;
  /**
   * `audio/ogg` when `ready`, else `null`. Agent calls are recorded in
   * stereo: the agent on the left channel, the other party on the right.
   */
  contentType: string | null;
}

/**
 * Calls resource - place, list, inspect and end phone calls handled by
 * your AI agents, and fetch their recordings.
 *
 * @example
 * ```typescript
 * // Have an agent call someone
 * const call = await sendly.calls.create({
 *   to: '+15555550123',
 *   agentId: '3c4d5e6f-7081-4293-a4b5-c6d7e8f90a1b',
 *   context: 'You are calling Jordan to confirm the 3pm appointment on Tuesday.',
 *   metadata: { crmId: 'lead_8812' },
 * });
 * console.log(call.status); // "ringing"
 *
 * // Watch it, then read the transcript once it ends
 * const current = await sendly.calls.get(call.id);
 * console.log(current.status, current.hangupClass, current.transcript);
 *
 * // Hand the caller on an incoming call to a person
 * await sendly.calls.transfer(call.id, { to: '+15125550142' });
 *
 * // Fetch the recording when it is ready
 * const recording = await sendly.calls.recording(call.id);
 * if (recording.status === 'ready') console.log(recording.url);
 * ```
 */
export class CallsResource {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Place a phone call that an AI agent handles. Requires the `calls:write`
   * scope and a live API key.
   *
   * The call is returned while it rings (`status: "ringing"`,
   * `creditsCharged: 0`); the first minute is charged when it is answered.
   * Poll {@link CallsResource.get} or subscribe to the `call.started` and
   * `call.completed` webhooks to follow it.
   *
   * @param request - Who to call, which agent talks, and optional context and metadata
   * @param options - Optional idempotency key
   * @returns The new call
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.create({
   *   to: '+15555550123',
   *   agentId: '3c4d5e6f-7081-4293-a4b5-c6d7e8f90a1b',
   *   from: '+15555550188',
   *   consent: {
   *     type: 'prior_express_written',
   *     capturedAt: '2026-11-02T15:04:05Z',
   *     source: 'https://example.com/quote-form',
   *   },
   * });
   * console.log(call.id, call.status); // "6f1c2d3e-...", "ringing"
   * ```
   *
   * @throws {ValidationError} If `to`, `agentId` or `consent` is missing
   * @throws {SendlyError} `consent_required` (400) when `consent` is missing
   * @throws {SendlyError} `do_not_call` (409) when `to` is on the workspace's do-not-call list
   * @throws {SendlyError} `outside_calling_hours` (422) before 8am or after 9pm at the recipient's local time; `retryAt` says when calls open
   * @throws {SendlyError} `voice_not_enabled` (404) when voice isn't switched on for the workspace
   * @throws {SendlyError} `agent_not_found` (404) / `agent_disabled` (409)
   * @throws {SendlyError} `agent_kind_unsupported` (409) when the agent's `kind` is `sip` or `websocket`, which answer incoming calls only
   * @throws {SendlyError} `from_number_required` (400) when the workspace has several voice-enabled numbers and `from` is missing
   * @throws {SendlyError} `e911_required` (428) when the number has no emergency address
   * @throws {InsufficientCreditsError} When the balance is below one minute at the agent rate
   * @throws {SendlyError} `lines_busy` (409) / `daily_call_limit` (429), with `limit` naming the cap that was hit; `from_number` when the `from` number has placed its calls for today, with `retryAt`
   * @throws {RateLimitError} `rate_limit_exceeded` (429) with `limit` `calls_per_second` or `concurrent_dials` when the workspace's calling guardrails hold the call back; retried automatically after `retryAfter`
   */
  async create(
    request: CreateCallRequest,
    options?: IdempotentRequestOptions,
  ): Promise<Call> {
    if (!request || typeof request.to !== "string" || !request.to.trim()) {
      throw new ValidationError("A destination 'to' is required");
    }
    if (typeof request.agentId !== "string" || !request.agentId.trim()) {
      throw new ValidationError("An 'agentId' is required");
    }
    if (!request.consent || typeof request.consent !== "object") {
      throw new ValidationError("A 'consent' attestation is required");
    }

    return this.http.request<Call>({
      method: "POST",
      path: "/calls",
      idempotencyKey: options?.idempotencyKey,
      body: {
        to: request.to,
        agentId: request.agentId,
        consent: request.consent,
        ...(request.from !== undefined && { from: request.from }),
        ...(request.context !== undefined && { context: request.context }),
        ...(request.metadata !== undefined && { metadata: request.metadata }),
        ...(request.record !== undefined && { record: request.record }),
        ...(request.announceRecording !== undefined && {
          announceRecording: request.announceRecording,
        }),
        ...(request.maxDurationSecs !== undefined && {
          maxDurationSecs: request.maxDurationSecs,
        }),
        ...(request.silenceTimeoutSecs !== undefined && {
          silenceTimeoutSecs: request.silenceTimeoutSecs,
        }),
      },
    });
  }

  /**
   * Place a call that a person takes instead of an AI agent: from a browser,
   * or on their own phone, which Sendly rings first. Requires the
   * `calls:write` scope, a live API key, and click-to-call switched on for
   * the workspace.
   *
   * The same calling hours (8am to 9pm at the recipient's local time),
   * do-not-call list, lines and daily minutes apply as for any call, and it
   * is charged at the phone call rate.
   * Ringing your phone first uses two lines, so that call costs twice the
   * rate from the moment the lead answers, and counts as two lines and
   * twice its minutes toward the daily limit.
   *
   * @param request - Who to call, and who takes the call
   * @param options - Optional idempotency key
   * @returns The ringing call, with `join` set for a browser call
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.clickToCall({
   *   to: '+15555550123',
   *   connect: { type: 'browser', name: 'Dana' },
   *   metadata: { leadId: 'lead_8812' },
   * });
   * // Hand call.join.token and call.join.url to the calling client in your web app
   *
   * const bridged = await sendly.calls.clickToCall({
   *   to: '+15555550123',
   *   connect: { type: 'phone', number: '+15555550142' },
   * });
   * console.log(bridged.status); // "ringing": your phone rings first
   * ```
   *
   * @throws {ValidationError} If `to` or `connect` is missing, or `connect.type` is not `browser` or `phone`
   * @throws {SendlyError} `human_calls_not_enabled` (404) when click-to-call isn't switched on for the workspace
   * @throws {SendlyError} `do_not_call` (409) when `to` or `connect.number` is on the do-not-call list
   * @throws {SendlyError} `outside_calling_hours` (422) before 8am or after 9pm at the recipient's local time, or outside the recipient state's stricter hours when calling guardrails are on; `retryAt` says when calls open
   * @throws {SendlyError} `e911_required` (428) when the `from` number has no emergency address
   * @throws {InsufficientCreditsError} When the balance is below one minute at the call rate
   * @throws {SendlyError} `lines_busy` (409) / `daily_call_limit` (429), with `limit` naming the cap that was hit; `from_number` when the `from` number has placed its calls for today, with `retryAt`
   * @throws {RateLimitError} `rate_limit_exceeded` (429) with `limit` `calls_per_second` or `concurrent_dials` when the workspace's calling guardrails hold the call back; retried automatically after `retryAfter`
   */
  async clickToCall(
    request: ClickToCallRequest,
    options?: IdempotentRequestOptions,
  ): Promise<HumanCall> {
    if (!request || typeof request.to !== "string" || !request.to.trim()) {
      throw new ValidationError("A destination 'to' is required");
    }
    const connect = request.connect as CallConnectTarget | undefined;
    if (
      !connect ||
      typeof connect !== "object" ||
      (connect.type !== "browser" && connect.type !== "phone")
    ) {
      throw new ValidationError(
        "'connect' must be { type: 'browser' } or { type: 'phone', number }",
      );
    }
    if (
      connect.type === "phone" &&
      (typeof connect.number !== "string" || !connect.number.trim())
    ) {
      throw new ValidationError(
        "'connect.number' is required for a phone connect",
      );
    }

    return this.http.request<HumanCall>({
      method: "POST",
      path: "/calls",
      idempotencyKey: options?.idempotencyKey,
      body: {
        to: request.to,
        connect,
        ...(request.from !== undefined && { from: request.from }),
        ...(request.record !== undefined && { record: request.record }),
        ...(request.maxDurationSecs !== undefined && {
          maxDurationSecs: request.maxDurationSecs,
        }),
        ...(request.consent !== undefined && { consent: request.consent }),
        ...(request.metadata !== undefined && { metadata: request.metadata }),
      },
    });
  }

  /**
   * Schedule a call that rings your phone first, then dials `to` once you
   * pick up, at `scheduledAt`. Requires the `calls:write` scope, a live API
   * key, and click-to-call switched on for the workspace.
   *
   * The call is returned with `status: "scheduled"` and nothing is dialled
   * until then. At that time every check runs again (calling hours,
   * do-not-call list, credits, lines and daily minutes); one that fails ends
   * the call `failed` or `cancelled` with a `hangupClass` naming it, and it
   * is not retried. It is also cancelled (`account_suspended`,
   * `key_revoked`, `member_removed` or `permission_removed`) if, by then,
   * the account was suspended, the key that scheduled it was revoked, or the
   * person who scheduled it left the workspace or lost permission to place
   * calls. Like any call that rings your phone first, it uses two lines and
   * costs twice the phone call rate from the moment `to` answers.
   *
   * @param request - Who to call, your phone, and when
   * @param options - Optional idempotency key
   * @returns The scheduled call
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.schedule({
   *   to: '+15555550123',
   *   connect: { type: 'phone', number: '+15555550142' },
   *   scheduledAt: '2026-12-02T15:00:00Z',
   *   remindBySms: true,
   * });
   * console.log(call.status, call.scheduledAt); // "scheduled", "2026-12-02T15:00:00.000Z"
   * ```
   *
   * @throws {ValidationError} If `to`, `connect.number` or `scheduledAt` is missing
   * @throws {SendlyError} `invalid_request` (400) when `scheduledAt` is not 2 minutes to 30 days ahead
   * @throws {SendlyError} `outside_calling_hours` (422) when either number is outside calling hours at `scheduledAt`
   * @throws {SendlyError} `human_calls_not_enabled` (404) when click-to-call isn't switched on for the workspace
   */
  async schedule(
    request: ScheduleCallRequest,
    options?: IdempotentRequestOptions,
  ): Promise<HumanCall> {
    if (!request || typeof request.to !== "string" || !request.to.trim()) {
      throw new ValidationError("A destination 'to' is required");
    }
    if (
      !request.connect ||
      request.connect.type !== "phone" ||
      typeof request.connect.number !== "string" ||
      !request.connect.number.trim()
    ) {
      throw new ValidationError(
        "'connect' must be { type: 'phone', number } for a scheduled call",
      );
    }
    if (typeof request.scheduledAt !== "string" || !request.scheduledAt.trim()) {
      throw new ValidationError("'scheduledAt' is required");
    }

    return this.http.request<HumanCall>({
      method: "POST",
      path: "/calls",
      idempotencyKey: options?.idempotencyKey,
      body: {
        to: request.to,
        connect: request.connect,
        scheduledAt: request.scheduledAt,
        ...(request.remindBySms !== undefined && { remindBySms: request.remindBySms }),
        ...(request.from !== undefined && { from: request.from }),
        ...(request.record !== undefined && { record: request.record }),
        ...(request.maxDurationSecs !== undefined && {
          maxDurationSecs: request.maxDurationSecs,
        }),
        ...(request.consent !== undefined && { consent: request.consent }),
        ...(request.metadata !== undefined && { metadata: request.metadata }),
      },
    });
  }

  /**
   * Cancel a scheduled call before it rings. It becomes `cancelled` with
   * `hangupClass: "schedule_cancelled"`; cancelling it again returns it as
   * it is. Requires the `calls:write` scope and a live API key.
   *
   * @param id - Call identifier
   * @param options - Optional idempotency key
   * @returns The cancelled call
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.cancel('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f');
   * console.log(call.status, call.hangupClass); // "cancelled", "schedule_cancelled"
   * ```
   *
   * @throws {ValidationError} If `id` is missing
   * @throws {SendlyError} `call_not_found` (404) when the call isn't in this workspace
   * @throws {SendlyError} `call_not_scheduled` (409) when the call has already rung or ended
   */
  async cancel(id: string, options?: IdempotentRequestOptions): Promise<Call> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }

    return this.http.request<Call>({
      method: "POST",
      path: `/calls/${encodeURIComponent(id)}/cancel`,
      idempotencyKey: options?.idempotencyKey,
      body: {},
    });
  }

  /**
   * Move a scheduled call to a new time, while it is still `scheduled`.
   * Requires the `calls:write` scope and a live API key.
   *
   * @param id - Call identifier
   * @param scheduledAt - The new time (ISO 8601 with a time zone), 2 minutes to 30 days ahead
   * @param options - Optional idempotency key
   * @returns The call, still scheduled, with the new `scheduledAt`
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.reschedule(
   *   '6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
   *   '2026-12-03T16:30:00Z',
   * );
   * console.log(call.scheduledAt);
   * ```
   *
   * @throws {ValidationError} If `id` or `scheduledAt` is missing
   * @throws {SendlyError} `call_not_scheduled` (409) when the call has already rung or ended
   * @throws {SendlyError} `outside_calling_hours` (422) when either number is outside calling hours at the new time
   */
  async reschedule(
    id: string,
    scheduledAt: string,
    options?: IdempotentRequestOptions,
  ): Promise<Call> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }
    if (typeof scheduledAt !== "string" || !scheduledAt.trim()) {
      throw new ValidationError("'scheduledAt' is required");
    }

    return this.http.request<Call>({
      method: "PATCH",
      path: `/calls/${encodeURIComponent(id)}`,
      idempotencyKey: options?.idempotencyKey,
      body: { scheduledAt },
    });
  }

  /**
   * Get a new join token for a call placed with `connect` type `browser`,
   * for a browser that didn't join before its token expired. Once a browser has joined, leaving ends the call. Each token
   * lets one browser join this call only and stops working after ten
   * minutes. Requires the `calls:write` scope and a live API key.
   *
   * @param id - Call identifier
   * @returns The call, with a new `join`
   *
   * @example
   * ```typescript
   * const { join } = await sendly.calls.joinToken('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f');
   * console.log(join?.url, join?.expiresAt);
   * ```
   *
   * @throws {ValidationError} If `id` is missing
   * @throws {SendlyError} `call_not_found` (404) when the call isn't in this workspace
   * @throws {SendlyError} `call_not_joinable` (409) when the call was not placed with `connect` type `browser`
   * @throws {SendlyError} `call_ended` (409) when the call has already ended
   */
  async joinToken(id: string): Promise<HumanCall> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }

    return this.http.request<HumanCall>({
      method: "POST",
      path: `/calls/${encodeURIComponent(id)}/token`,
      body: {},
    });
  }

  /**
   * List calls, newest first. Requires the `calls:read` scope.
   *
   * @param options - Pagination and filters (`status`, `direction`, `kind`, `agentId`, `agentKind`, `to`, `from`)
   * @returns The page and pagination info
   *
   * @example
   * ```typescript
   * const { data, pagination } = await sendly.calls.list({
   *   status: 'completed',
   *   limit: 20,
   * });
   * for (const call of data) {
   *   console.log(`${call.to} ${call.durationSecs}s ${call.creditsCharged} credits`);
   * }
   * if (pagination.hasMore) console.log("more at offset", pagination.offset + pagination.limit);
   * ```
   */
  async list(options: ListCallsOptions = {}): Promise<CallListResponse> {
    return this.http.request<CallListResponse>({
      method: "GET",
      path: "/calls",
      query: {
        limit: options.limit,
        offset: options.offset,
        status: options.status,
        direction: options.direction,
        kind: options.kind,
        agentId: options.agentId,
        agentKind: options.agentKind,
        to: options.to,
        from: options.from,
      },
    });
  }

  /**
   * Retrieve a call. Agent-handled calls include the `transcript`.
   * Requires the `calls:read` scope.
   *
   * @param id - Call identifier
   * @returns The call
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.get('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f');
   * for (const line of call.transcript ?? []) {
   *   console.log(`${line.speaker}: ${line.text}`);
   * }
   * ```
   *
   * @throws {ValidationError} If `id` is missing
   * @throws {SendlyError} `call_not_found` (404) when the call isn't in this workspace
   */
  async get(id: string): Promise<Call> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }

    return this.http.request<Call>({
      method: "GET",
      path: `/calls/${encodeURIComponent(id)}`,
    });
  }

  /**
   * End a call. Requires the `calls:write` scope and a live API key.
   *
   * A ringing call becomes `cancelled` (`hangupClass: "caller_cancelled"`),
   * an active one `completed` (`hangupClass: "normal"`). Calling this on a
   * call that has already ended returns it unchanged.
   *
   * @param id - Call identifier
   * @param options - Optional idempotency key
   * @returns The call after hanging up
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.hangup('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f');
   * console.log(call.status, call.hangupClass); // "completed", "normal"
   * ```
   *
   * @throws {ValidationError} If `id` is missing
   * @throws {SendlyError} `call_not_found` (404) when the call isn't in this workspace
   */
  async hangup(id: string, options?: IdempotentRequestOptions): Promise<Call> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }

    return this.http.request<Call>({
      method: "POST",
      path: `/calls/${encodeURIComponent(id)}/hangup`,
      idempotencyKey: options?.idempotencyKey,
      body: {},
    });
  }

  /**
   * Transfer the caller on an incoming phone call to another number,
   * whatever kind of agent is on the call. Requires the `calls:write` scope
   * and a live API key.
   *
   * Resolves at once (HTTP 202) with `transfer.status: "pending"`. Follow
   * the outcome with {@link CallsResource.get}: `transfer.status` becomes
   * `completed`, and the call ends with `hangupClass: "transferred"`, or
   * `failed` with a `failureReason`, leaving the caller on the call. The
   * workspace needs credits left.
   *
   * @param id - Call identifier
   * @param request - `to`; leave it out to use the agent's transfer number
   * @param options - Optional idempotency key
   * @returns The call, with `transfer.status` `pending`
   *
   * @example
   * ```typescript
   * const call = await sendly.calls.transfer('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f', {
   *   to: '+15125550142',
   * });
   * console.log(call.transfer); // { to: '+15125550142', status: 'pending', failureReason: null }
   * ```
   *
   * @throws {ValidationError} If `id` is missing, or `invalid_request` (400) when `to` is not a US or Canadian number in E.164, is premium-rate, is the number the caller dialled, or is a number the agent answers
   * @throws {SendlyError} `transfer_to_required` (400) when `to` is left out and the agent has no transfer number
   * @throws {InsufficientCreditsError} When the workspace has no credits left
   * @throws {SendlyError} `outbound_not_enabled` (403) when `to` is not the agent's transfer number and calling out is not switched on for the workspace
   * @throws {SendlyError} `call_not_found` (404) when the call isn't in this workspace
   * @throws {SendlyError} `call_not_active` (409) when the call is not in progress, `call_not_transferable` (409) when it is not an incoming phone call, `transfer_in_progress` (409) when a transfer is already under way or the call has had 3 transfer attempts
   */
  async transfer(
    id: string,
    request: TransferCallRequest = {},
    options?: IdempotentRequestOptions,
  ): Promise<Call> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }

    return this.http.request<Call>({
      method: "POST",
      path: `/calls/${encodeURIComponent(id)}/transfer`,
      idempotencyKey: options?.idempotencyKey,
      body: {
        ...(request?.to !== undefined && { to: request.to }),
      },
    });
  }

  /**
   * Fetch a call's recording. Requires the `calls:read` scope.
   *
   * `url` is a signed download link valid for five minutes and is only set
   * while `status` is `ready`. Subscribe to `call.recording.ready` to know
   * when to call this.
   *
   * @param id - Call identifier
   * @returns The recording status and, when ready, a signed URL
   *
   * @example
   * ```typescript
   * const recording = await sendly.calls.recording('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f');
   * if (recording.status === 'ready') {
   *   const audio = await fetch(recording.url!); // audio/ogg, until recording.expiresAt
   * }
   * ```
   *
   * @throws {ValidationError} If `id` is missing
   * @throws {SendlyError} `call_not_found` (404) when the call isn't in this workspace
   */
  async recording(id: string): Promise<CallRecording> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }

    return this.http.request<CallRecording>({
      method: "GET",
      path: `/calls/${encodeURIComponent(id)}/recording`,
    });
  }

  /**
   * Fetch a call's AI notes: summary, what the caller wanted, outcome, next
   * steps, sentiment and any follow-up time. Requires the `calls:read`
   * scope. Notes are written shortly after an answered agent call ends,
   * once call summaries are switched on (see
   * `sendly.voice.callSummaries`). Subscribe to `call.summarized` to know
   * when they are ready. Preview.
   *
   * @param id - Call identifier
   * @returns The notes, or their state while they are not ready
   *
   * @example
   * ```typescript
   * const notes = await sendly.calls.summary('6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f');
   * if (notes.status === 'ready') console.log(notes.summary, notes.nextSteps);
   * ```
   *
   * @throws {ValidationError} If `id` is missing
   * @throws {SendlyError} `call_not_found` (404) when the call isn't in this workspace, `call_summaries_not_enabled` (404) while the preview is off
   */
  async summary(id: string): Promise<CallSummary> {
    if (!id || typeof id !== "string") {
      throw new ValidationError("A call 'id' is required");
    }

    return this.http.request<CallSummary>({
      method: "GET",
      path: `/calls/${encodeURIComponent(id)}/summary`,
    });
  }
}
