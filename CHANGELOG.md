# @sendly/node

## 4.9.0

### Minor Changes

- [#349](https://github.com/SendlyHQ/sendly/pull/349) [`213a911`](https://github.com/SendlyHQ/sendly/commit/213a911a9bc73d6bfcd8541764bca2280c88217c) Thanks [@sendly-live](https://github.com/sendly-live)! - Call notes and handover to a person, both in preview and off until switched on for a workspace.
  - **Call notes.** `sendly.calls.summary(id)` returns `CallSummary` (`status`, `summary`, `callerIntent`, `outcome`, `nextSteps`, `sentiment`, `followUpAt`, `failureReason`, `completedAt`). `calls.get(id)` also carries `summary` and `handover` where the workspace has the preview. `sendly.voice.callSummaries.get()` and `.update({ enabled })` read and switch the workspace setting. Writing notes costs nothing. Until the preview is on, these answer 404 `call_summaries_not_enabled`. Calls a person answered have no transcript, so they get no notes.
  - **Handover to a person.** Voice agents take `handover: { enabled, number, whenToHandOver }` on create and update (`null` removes it) and return it on reads. The agent puts the caller on hold, rings the number, briefs the person and connects the call once they press 1 or say yes; if nobody takes it, the agent offers a call back or a text. Sending `handover` before the preview is on is refused with 403 `handover_not_enabled`. The existing transfer (`tools.transferTo`, `calls.transfer`) is unchanged.
  - **Webhooks.** `call.summarized` fires when notes are ready and `call.transferred` when a handover connects.
  - **MCP.** New tools `get_call_summary`, `get_call_summary_settings` and `update_call_summary_settings` (180 tools); `create_voice_agent` and `update_voice_agent` take `handover`.
  - Python, Ruby, Go, Java, .NET, PHP and Rust (9.2.0) have the same methods and fields, and the CLI adds `sendly calls summary`, `sendly voice call-summaries` and the `--handover`, `--handover-to` and `--handover-when` flags on `sendly voice agents create` and `update`.

- [#349](https://github.com/SendlyHQ/sendly/pull/349) [`f0121f8`](https://github.com/SendlyHQ/sendly/commit/f0121f8a092bfa8f488128f4ff8bee187367362c) Thanks [@sendly-live](https://github.com/sendly-live)! - Embed sessions (preview): show a conversation, the inbox or the verification status inside your own app. `POST /embed/sessions` returns a short-lived signed token and a ready-to-frame URL per component. It answers `embed_not_enabled` (404) until embedded components are on for the workspace.
  - Node: `sendly.embed.createSession({ components, allowedOrigins, contactPhone?, workspaceId?, expiresInMinutes?, readOnly?, theme? })` returns `EmbedSession` (`token`, `urls`, `expiresAt`, `testMode`, ...). `CreateEmbedSessionRequest`, `EmbedSession`, `EmbedComponent`, `EmbedTheme` and `EmbedThemeInput` are exported.
  - MCP: the new `create_embed_session` tool (178 tools).

- [#349](https://github.com/SendlyHQ/sendly/pull/349) [`da1259b`](https://github.com/SendlyHQ/sendly/commit/da1259b999077767bff265a6fdd3eebd16207b16) Thanks [@sendly-live](https://github.com/sendly-live)! - Add an agent in one request (preview). `POST /enterprise/agents` creates the agent's workspace, a hosted opt-in page, a toll-free number, the toll-free verification, and optionally an invitation and an API key, as a background run with per-step status. `GET /enterprise/agents/:id` returns each step's status and exact error. Leaving out `tollFreeNumber` buys a toll-free number, which costs money. The same `externalId` always returns the same onboarding, and restarts it from the failed step when it failed. Accounts need the feature turned on; until then both routes answer 403 `feature_disabled`.
  - Node: `sendly.enterprise.agents.onboard(options, { idempotencyKey? })` and `sendly.enterprise.agents.get(id)` return `AgentOnboarding`. `OnboardAgentOptions`, `AgentBusinessDetails`, `AgentOnboarding`, `AgentOnboardingStep`, `AgentOnboardingStatus`, `AgentOnboardingStepName` and `AgentOnboardingStepStatus` are exported.
  - MCP: the new `enterprise_onboard_agent` and `enterprise_get_agent_onboarding` tools (179 tools).
  - CLI: `sendly enterprise agents onboard --external-id <id> --name <name> --business <file.json>` and `sendly enterprise agents get <id>`.

- [#349](https://github.com/SendlyHQ/sendly/pull/349) [`98e7f7c`](https://github.com/SendlyHQ/sendly/commit/98e7f7c76bb1dc7978784e5b72bf4f7e79f6ace3) Thanks [@sendly-live](https://github.com/sendly-live)! - Click-to-call: place a call that a person takes instead of an AI agent.
  - **Node SDK.** `calls.clickToCall({ to, connect: { type: "browser" } })` returns a `HumanCall` whose `join` (`token`, `url`, `expiresAt`) lets your own web app join the call for ten minutes. `connect: { type: "phone", number }` rings that phone first and dials `to` once it picks up. `from`, `record`, `maxDurationSecs`, `consent` and `metadata` are optional. `calls.joinToken(id)` gets a new join token for a browser call. `Call` gains `connect` (`type`, `number`, `answeredAt`) on click-to-call calls. New types: `CallConnect`, `CallConnectTarget`, `ClickToCallRequest`, `CallJoin`, `HumanCall`. New error codes: `human_calls_not_enabled` (404), `call_not_joinable` (409), `call_ended` (409).
  - **MCP.** New `click_to_call` and `schedule_call` tools ring the user's own phone first, now or at a set time, then dial the other person; `cancel_scheduled_call` cancels a scheduled one (180 tools). There is no browser mode, so a join token never reaches the model.
  - **CLI.** `sendly calls click-to-call --to <e164> --ring <your phone>` or `--browser`, and `sendly calls join-token <callId>`.
  - The same calling hours (8am to 9pm in the recipient's local time), do-not-call list, lines and daily minutes apply as for any call, and a click-to-call call is charged at the phone call rate. Ringing your phone first uses two lines, so that call costs twice the rate from the moment the lead answers, and counts as two lines and twice its minutes toward the daily limit. Click-to-call is switched on workspace by workspace; until then these answer `human_calls_not_enabled` (404).
  - **Scheduled calls.** Add `scheduledAt` (2 minutes to 30 days ahead) to a `connect: { type: "phone" }` call to ring your phone at that time: Node `calls.schedule({ to, connect, scheduledAt, remindBySms })`. The call comes back `scheduled` and nothing is dialled until then; every check runs again at that time, and one that fails ends the call `failed` or `cancelled` with a `hangupClass` naming it, never retried. `remindBySms` texts your phone a reminder if nobody picks up. `Call` gains `scheduledAt`; status `scheduled`; new hangup classes `schedule_cancelled`, `outside_calling_hours`, `do_not_call`, `insufficient_credits`, `lines_busy`, `daily_call_limit`, `calls_not_enabled`, `account_suspended`, `key_revoked`, `member_removed`, `permission_removed`.
  - **Cancel and reschedule.** `POST /api/v1/calls/{id}/cancel` (`calls.cancel(id)`) and `PATCH /api/v1/calls/{id}` with `scheduledAt` (`calls.reschedule(id, scheduledAt)`). New error code `call_not_scheduled` (409) once the call has rung or ended. List waiting calls with `status=scheduled`.
  - **Webhooks.** `call.scheduled` (scheduled or moved, with `scheduled_at`) and `call.schedule_cancelled` (ended before it rang, `hangup_class` says why).

- [#352](https://github.com/SendlyHQ/sendly/pull/352) [`fd1931b`](https://github.com/SendlyHQ/sendly/commit/fd1931b989300e0e914860efbb48f2c8e50ceb35) Thanks [@sendly-live](https://github.com/sendly-live)! - How a call ended on the phone network, and the health of each calling number.
  - **`Call.endReason` and `Call.sipCode`.** `endReason` says how the call ended on the phone network: `completed`, `busy`, `declined`, `no_answer`, `unavailable`, `invalid_number`, `blocked` (the called party's phone company refused it, usually as suspected spam), `rejected`, `network_error`, `cancelled`, `not_placed` or `ended`; `null` while the call is live. `sipCode` is the network's final response code when an outgoing call was not answered, such as 486, 480 or 608. Call webhooks carry them as `end_reason` and `sip_code`. `CallEndReason` is exported.
  - **Webhooks.** `number.health_changed` (preview, behind the `number_health` flag) fires when a calling number moves between `healthy`, `at_risk` and `likely_flagged`, judged from its last 3 days of outbound calls, with `reasons` and the `window` stats.
  - **MCP.** `list_calls` and `get_call` describe `endReason` and `sipCode`.
  - Python, Ruby, Go, Java, .NET, PHP and Rust (9.2.0) have the same fields and the new webhook event, and `sendly calls get` shows the end reason and SIP code.

- [#349](https://github.com/SendlyHQ/sendly/pull/349) [`aa01ef8`](https://github.com/SendlyHQ/sendly/commit/aa01ef8e6809019142218e4850ca138d9f6783c0) Thanks [@sendly-live](https://github.com/sendly-live)! - Forward a number's calls to another phone, with voicemail and a text back for callers nobody answers. Call forwarding is switched on workspace by workspace; until it is on, these return `forwarding_not_enabled` (404).
  - Node: `sendly.voice.numbers.getForwarding(number)`, `setForwarding(number, { forwardTo, ringTimeoutSecs?, callerId?, voicemail?, missedCallText? }, options?)` and `deleteForwarding(number, options?)`. `VoiceMode` gains `forward`, `Call` gains `forwarding` (`to`, `outcome`, `voicemailTaken`, `missedCallText`), and the webhook event types gain `call.forwarded`, `call.missed` and `call.voicemail`. `VoiceForwarding`, `SetVoiceForwardingRequest` and `CallForwarding` are exported.
  - MCP: the new `get_number_forwarding`, `set_number_forwarding` and `remove_number_forwarding` tools (180 tools).

### Patch Changes

- [#350](https://github.com/SendlyHQ/sendly/pull/350) [`f8f78f1`](https://github.com/SendlyHQ/sendly/commit/f8f78f1e1d71aec91757be8e2befad98eb4bc474) Thanks [@sendly-live](https://github.com/sendly-live)! - Calling guardrails, a per-workspace switch that is off by default, add three refusals to placing a call. The SDKs already handle them: `rate_limit_exceeded` is retried after `retryAfter`, and `daily_call_limit` is final.
  - `429 rate_limit_exceeded` with `limit` `calls_per_second` or `concurrent_dials` and `retryAfter`, when calls go out faster than the workspace allows.
  - `429 daily_call_limit` with `limit` `from_number` and `retryAt`, when the `from` number has placed its calls for the UTC day.
  - `422 outside_calling_hours` also covers the recipient state's stricter calling hours.
  - Node: the error's `limit` type adds `from_number`, `calls_per_second` and `concurrent_dials`.
  - MCP: `create_call` and `click_to_call` describe the new refusals.
  - Python, Go, Java and .NET document them on their call errors, and the CLI explains both with a hint.

## 4.8.0

### Minor Changes

- [#331](https://github.com/SendlyHQ/sendly/pull/331) [`d83ca40`](https://github.com/SendlyHQ/sendly/commit/d83ca40f5e84995acec1a5aab7fe885aebe1d9db) Thanks [@sendly-live](https://github.com/sendly-live)! - Enterprise provisioning is safe to retry, and toll-free filing reports what really happened.
  - Workspace names no longer need to be unique. A name whose slug another workspace on Sendly already has gets a suffixed slug (`acme-corp-3f9a1c`) instead of a 409. Before this change, a retried create without an `Idempotency-Key` usually failed with that 409, which happened to stop duplicates. It now creates a second workspace. Send `externalId` (Node: `workspaces.create({ externalId })`, `provision({ externalId })`, bulk items' `externalId`; Python: `external_id`) or an `Idempotency-Key` to make a create or provision safe to retry: a repeat with the same `externalId` returns the first workspace with `existing: true`.
  - `enterprise.getAccount({ limit, offset })` pages the workspaces and adds `pagination`. Without them it still returns every workspace.
  - In pooled credit mode, `creditBalance` and `balance` stay each workspace's own balance. The account, workspace, credits and list responses add `pooled: true` and `poolBalance`.
  - Verification submit answers 422 `verification_filing_refused` when the carrier refuses the content (final), 503 `verification_filing_failed` when it could not be filed for now (retry), and 409 `verification_filing_in_progress` while another request is filing it. The first submission answers 201 with `filed: false` and `filingError` when it was not filed, and buys a number only when it files.

- [#341](https://github.com/SendlyHQ/sendly/pull/341) [`9450db8`](https://github.com/SendlyHQ/sendly/commit/9450db8df87f5553e06c720b8f175c6059af02c4) Thanks [@sendly-live](https://github.com/sendly-live)! - Voice calling rules, contact consent, opt-out sharing and signed enterprise webhooks.
  - **Consent on agent calls (breaking for the API, not the SDK types).** `POST /api/v1/calls` now requires `consent` because an AI agent handles every call placed over the API. Pass it with `calls.create({ ..., consent: { type: "prior_express_written", capturedAt } })` (Python: `consent={"type": ..., "captured_at": ...}`). A call without it is refused with `consent_required` (400) and costs nothing. New types: `CallConsent`, `CallConsentType`.
  - **Calling hours and do-not-call.** Agent calls ring only between 8am and 9pm in the recipient's local time; outside that window the API answers `outside_calling_hours` (422) and the error carries `retryAt`. `voice.doNotCall` lists, adds and removes numbers on the workspace's do-not-call list; a listed number answers `do_not_call` (409).
  - **Per-call options.** `record`, `announceRecording`, `maxDurationSecs` and `silenceTimeoutSecs` on `calls.create`.
  - **Error codes.** `SendlyError` gains `sendlyCode`, the registered code for an error whose `error` is a sentence.
  - **Contact consent.** Contacts take and return `optedInAt`, `optedInMethod` and `optedInSource`, and return `optedOutAt`.
  - **Enterprise.** `enterprise.settings.getOptOutSharing()` and `updateOptOutSharing(true)` share opt-outs across every workspace. `enterprise.getAccount({ limit, offset })` pages workspaces. `verifyEnterpriseWebhookSignature()` checks the `t=`-style signature on enterprise webhooks, and `verifyWebhookSignature()` routes to it automatically.
  - **Credit transfers.** `/api/v1/credits/transfer` needs the `credits:write` scope for keys created after 30 November 2026, and refuses a transfer to or from a workspace on the enterprise credit pool with 400.

### Patch Changes

- [#329](https://github.com/SendlyHQ/sendly/pull/329) [`c80244b`](https://github.com/SendlyHQ/sendly/commit/c80244b72736fb970e60d5375e904ffdd648f335) Thanks [@sendly-live](https://github.com/sendly-live)! - `enterprise.credits.get()` is typed with the pool's `overageCredits` (credits of overage owed) and `maxOverageCredits` (how far below zero the pool may go).

- [#329](https://github.com/SendlyHQ/sendly/pull/329) [`c80244b`](https://github.com/SendlyHQ/sendly/commit/c80244b72736fb970e60d5375e904ffdd648f335) Thanks [@sendly-live](https://github.com/sendly-live)! - `calculateSegments()` now counts segments the way the API bills them: GSM-7 extension characters (`€ [ ] { } ~ ^ | \`) count twice, accented GSM-7 letters (é, ñ, ü) stay GSM-7 instead of being treated as Unicode, and a UCS-2 message is counted in UTF-16 units. Python's `calculate_segments()` follows the same rules in the next fleet release.

## 4.7.0

### Minor Changes

- [#321](https://github.com/SendlyHQ/sendly/pull/321) [`fb9e096`](https://github.com/SendlyHQ/sendly/commit/fb9e0966eba81a6bb04ee746345650e8628af7f4) Thanks [@sendly-live](https://github.com/sendly-live)! - Close SDK gaps the docs audit found, so every SDK reads and calls what the API already offers. Node and MCP already had nearly all of these; the fleet release ships the other SDKs.
  - Node: `SuggestRepliesResponse` gains `disabled` and `reason`, set when the workspace's enterprise account turned AI suggestions off (`suggestions` is then empty and `reason` is `"enterprise_policy"`).
  - Python: `conversations.suggest_replies(id)` (sync and async) posts to `/conversations/:id/suggest-replies` and returns `SuggestRepliesResponse` (`suggestions` of `SuggestedReply` with `text` and `tone`, `based_on_message_id`, `model`, and `disabled` with `reason` when the enterprise turned AI suggestions off).
  - Ruby: `templates.preview(id, variables: {...})` posts to `/templates/:id/preview` and returns `Sendly::TemplatePreview` (`template_id`, `original_text`, `rendered_text`, `character_count`, `segment_count`). `Message` gains `batch_id`, and `SuggestRepliesResponse` gains `disabled`, `disabled?` and `reason`.
  - Rust 9.0.0 (a major: `CreateWebhookRequest`, `UpdateWebhookRequest`, `ScheduleMessageRequest`, `ListConversationsOptions` and `RecoveryPreviewOptions` are now `#[non_exhaustive]` and built with `::new()` and setters; `Webhook`, `ScheduledMessage` and `SuggestRepliesResponse` are `#[non_exhaustive]` too): `templates().preview(id, PreviewTemplateRequest::new().variable(...))` returns `TemplatePreview`, and `Message` gains `message_format`, `batch_id` and `media_urls`. Webhook create and update send `description` and `metadata` (`clear_description()` and `clear_metadata()` send `null`), and `Webhook` reads `description`, `metadata`, `last_failure_at` and `circuit_opened_at`. `ScheduleMessageRequest::timezone()` sends the schedule's time zone label (stored and returned as `ScheduledMessage::timezone`; it does not change how `scheduledAt` is read). `ListConversationsOptions::label()` filters by label id. `SuggestRepliesResponse` gains `disabled` and `reason`.
  - Go: `Account.Organization` (`*AccountOrganization`: `ID`, `Name`, `IsPersonal`; nil for a key without a workspace), `Account.Verification` (`*AccountVerification`: `Status`, `Type`, `Region`, `SubmittedAt`, `UpdatedAt`; nil when there is none), `Message` gains `MessageFormat`, `BatchID` and `MediaUrls`, and `SuggestRepliesResponse` gains `Disabled` and `Reason`.
  - Java: `Account.getOrganization()` (`AccountOrganization`: `getId()`, `getName()`, `isPersonal()`; null for a key without a workspace), `Account.getVerification()` (`AccountVerification`: `getStatus()`, `getType()`, `getRegion()`, `getSubmittedAt()`, `getUpdatedAt()`; null when there is none), and `Message` gains `getMessageFormat()` (with `FORMAT_` constants) and `getBatchId()`. `suggestReplies()` documents the `disabled` and `reason` keys of its `JsonObject`.
  - .NET: `Message` gains `MessageFormat` (with `Message.Formats` constants), `BatchId` and `MediaUrls`, and `SuggestRepliesResponse` gains `Disabled` and `Reason`.
  - PHP: `conversations()->suggestReplies()` documents the `disabled` and `reason` keys of its array.
  - Node: `whatsapp.signup.create()`, `whatsapp.templates.create()`, `shortCodes.application.update()` and `shortCodes.application.submit()` take `{ idempotencyKey }` as their last argument. `messages.schedule()` sends `timezone`, which is stored and returned as sent (`ScheduledMessage.timezone`) and does not change how `scheduledAt` is read. `conversations.list({ label })` filters by label id. `enterprise.workspaces.list(options)` takes `limit`, `page`, `search`, `status`, `verification`, `sort`, `tags` and `compact` (`ListEnterpriseWorkspacesOptions`).
  - Node fix: `enterprise.uploadVerificationDocument()` sent a `Buffer` as `application/octet-stream`, which the API refuses. It now takes `contentType`, and otherwise uses a Blob's own type or the one `filename`'s extension names.
  - Short codes in every SDK: Python `client.short_codes`, Go `client.ShortCodes`, Ruby `client.short_codes`, Java `client.shortCodes()`, PHP `shortCodes()`, .NET `client.ShortCodes` and Rust `short_codes()` list short codes and get, update, check and submit the application, with an idempotency key on update and submit.
  - WhatsApp idempotency keys: Python and Ruby `idempotency_key:` on `whatsapp.signup.create` and `whatsapp.templates.create`; Go `WhatsApp.Templates.Create(ctx, req, WithIdempotencyKey(...))`; Java and .NET `IdempotentRequestOptions` overloads; PHP an `$idempotencyKey` argument; Rust `templates().create_with_options()` and `signup().create_with_idempotency()`. Adding a number by code is still never retried.
  - Message schedule `timezone`: Python, Go, Ruby, Java, PHP and .NET send it (stored and returned as sent; it does not change how `scheduledAt` is read). PHP `campaigns()->schedule($id, $at, $timezone)` sends the campaign schedule's `timezone`.
  - Conversations `label` filter: Python, Go, Ruby, Java (`list(status, labelId, limit, offset)`), PHP and .NET.
  - Enterprise workspace list filters (`limit`, `page`, `search`, `status`, `verification`, `sort`, `tags`, `compact`): Python, Ruby and PHP on `workspaces.list`, Go `Workspaces.ListWithOptions`, Java `list(ListWorkspacesOptions)`, .NET `ListAsync(ListEnterpriseWorkspacesOptions)` (reads `GET /enterprise/workspaces`; the no-argument `ListAsync()` is unchanged). Python's `EnterpriseWorkspace.slug` and `created_at` become optional so the compact list parses.
  - Webhooks: Java `create(url, events, description, mode, metadata)` and `update(..., mode, metadata)`; .NET `CreateWebhookOptions` and `UpdateWebhookOptions` gain `Description` and `Metadata`, and `Webhook` reads them.
  - Verification document content type: Python and Ruby `content_type:`, PHP `['contentType' => ...]`, Java an overload, Rust `upload_verification_document_with_content_type()`.
  - Clearing a WhatsApp template's footer, header or buttons: Go `UpdateWhatsAppTemplateRequest` gains `ClearFooter` and `ClearHeader`, and an empty non-nil `Buttons` now sends `[]`; Java gains `clearFooter()`, `clearHeader()` and `clearButtons()`. The other SDKs already sent `""` and `[]` and now document it.
  - Turning a rule off: Go `UpdateRuleRequest` gains `Enabled` and Ruby `rules.update` takes `enabled:`; Go `Rule.Enabled` and Ruby `Rule#enabled` read it back.

- [#321](https://github.com/SendlyHQ/sendly/pull/321) [`fb9e096`](https://github.com/SendlyHQ/sendly/commit/fb9e0966eba81a6bb04ee746345650e8628af7f4) Thanks [@sendly-live](https://github.com/sendly-live)! - Preview a webhook recovery from every SDK, the CLI and MCP: `GET /webhooks/:id/recovery-preview` counts what `redeliver` and `backfill` would send for a window of at most 7 days, without sending anything, and works while the circuit is open. The preview's keys are camelCase, unlike the other webhook responses.
  - Node: `sendly.webhooks.recoveryPreview(id, { since?, until?, eventTypes? })` returns `WebhookRecoveryPreview` (`circuitState`, `circuitOpenedAt`, `failureCount`, `auditFailures`, `missingFromMessages`, `histogram`, `samples`, `windowSuggestion`, `since`, `until`). `eventTypes` goes as one comma-separated `event_types`. The keys come back unchanged, so event-type keys such as `message.opt_out` keep their underscores. `WebhookRecoveryPreview` and `WebhookRecoveryPreviewOptions` are exported.
  - MCP: the new read-only `preview_webhook_recovery` tool (177 tools) takes `webhookId` and optional `since`, `until` and `eventTypes`.
  - Python: `webhooks.recovery_preview(id, since=, until=, event_types=)` (sync and async) returns `WebhookRecoveryPreview`.
  - Go: `Webhooks.RecoveryPreview(ctx, id, *RecoveryPreviewOptions)` returns `*WebhookRecoveryPreview`.
  - Ruby: `webhooks.recovery_preview(id, since:, until_:, event_types:)` returns `Sendly::WebhookRecoveryPreview`.
  - Java: `webhooks().recoveryPreview(id, RecoveryPreviewOptions)` and `recoveryPreview(id)` return `WebhookRecoveryPreview`.
  - PHP: `webhooks()->recoveryPreview($id, ['since', 'until', 'event_types'])` returns `Sendly\WebhookRecoveryPreview`.
  - .NET: `Webhooks.RecoveryPreviewAsync(id, RecoveryPreviewOptions?)` returns `WebhookRecoveryPreview`.
  - Rust 9.0.0: `webhooks().recovery_preview(id, RecoveryPreviewOptions::new().since(...).until(...).event_types([...]))` returns `WebhookRecoveryPreview`.
  - CLI: `sendly webhooks recovery-preview <id> [--since] [--until] [--event-types] [--json]`.

## 4.6.0

### Minor Changes

- [#313](https://github.com/SendlyHQ/sendly/pull/313) [`9bc4974`](https://github.com/SendlyHQ/sendly/commit/9bc4974c2fc5a8e3d5e86a5073f1ae46ba72622a) Thanks [@sendly-live](https://github.com/sendly-live)! - Bring your own voice agent, in every SDK, the CLI and MCP: answer calls with your own model (`custom_llm`), SIP address (`sip`) or WebSocket server (`websocket`), and transfer a caller from your own server.
  - Node: `sendly.voice.agents.create()` and `update()` take `kind` and `connection` (typed per kind; secrets are write-only, a secret left out is kept and `null` removes it), `update()` takes `rotateSigningSecret: true`, and both return `VoiceAgentWithSecret`, whose `signingSecret` is present only when one was just made. `VoiceAgent` gains `kind`, `connection` and `hasSigningSecret`. `Call` gains `agentKind`, `agentFallback` and `transfer`, `calls.list()` takes `agentKind`, and the new `sendly.calls.transfer(id, { to? })` posts to `/calls/:id/transfer` (202). The `agent_remote_hangup` and `agent_byo_failed` hangup classes and the `byo_agents_not_enabled`, `agent_kind_unsupported`, `transfer_to_required`, `outbound_not_enabled`, `call_not_active`, `call_not_transferable` and `transfer_in_progress` error codes are typed. Before this, `agents.create()` and `update()` dropped `kind` and `connection` from the request.
  - MCP: `create_voice_agent` and `update_voice_agent` take `kind` and a per-kind `connection`, `update_voice_agent` takes `rotateSigningSecret`, `list_calls` takes `agentKind`, and the new `transfer_call` tool (175 tools) transfers a caller.

- [#316](https://github.com/SendlyHQ/sendly/pull/316) [`f012423`](https://github.com/SendlyHQ/sendly/commit/f01242357d5d44c150cc35e470e6f76772cbec77) Thanks [@sendly-live](https://github.com/sendly-live)! - Test a voice agent's connection from every SDK, the CLI and MCP: `POST /voice/agents/:id/test` reaches your own agent (`custom_llm`, `sip` or `websocket`) the way a call would, without placing one, and reports what happened.
  - Node: `sendly.voice.agents.test(id, { kind?, connection?, instructions? })` returns `VoiceAgentTest` (`ok`, `outcome`, `message`, `status`, `latencyMs`, `signed`, `steps`). Pass `connection` to test settings before saving them. A failed test is still a successful request: check `ok`. `TestVoiceAgentRequest`, `VoiceAgentTest`, `VoiceAgentTestOutcome` and `VoiceAgentTestStep` are exported.
  - MCP: the new `test_voice_agent` tool (176 tools) takes `agentId` and optional `kind`, `connection` and `instructions`, and sends no idempotency key.

## 4.5.1

### Patch Changes

- [#295](https://github.com/SendlyHQ/sendly/pull/295) [`9f72bf8`](https://github.com/SendlyHQ/sendly/commit/9f72bf8525b0aa81cd260fa82e75194402013c9a) Thanks [@sendly-live](https://github.com/sendly-live)! - WhatsApp connection fee: the docs describe the one-time $9.99 fee per number again. It is charged to your card when a connection starts, refunded automatically if the connection fails, and not refundable once the number is connected.
  - Node: the WhatsApp signup docs (starting a connection, adding a number by code, the signup status and its failure reasons, and the verification errors) mention the $9.99 fee and its refund again. Nothing changes at runtime.
  - MCP: `start_whatsapp_signup`, `get_whatsapp_signup_status` and `verify_whatsapp_signup_code` describe the $9.99 fee, `payment_method_required` (402) and `setup_fee_payment_failed` again.

## 4.5.0

### Minor Changes

- [#291](https://github.com/SendlyHQ/sendly/pull/291) [`6d26b52`](https://github.com/SendlyHQ/sendly/commit/6d26b52688a453b3d67a2e4fcdf0e6710fe4beb6) Thanks [@sendly-live](https://github.com/sendly-live)! - WhatsApp to SMS fallback in every SDK: Java, .NET, Go, Rust and PHP now send `fallbackToSms` on WhatsApp sends and expose the `fallback` result and `fallbackOf`, matching Node, Python and Ruby. The Node README gains a fallback example.
  - Node: `ApiErrorResponse.fallback` is typed as `WhatsAppSmsFallback`, so `error.response?.fallback` on a 422 `whatsapp_window_closed` or a refused `whatsapp_send_failed` needs no cast. There is no `fellBack()` helper: responses are plain objects, so check `message.fallback?.status === "sent"`.
  - Node: docs give 503, the status the API sends, instead of 502 for the WhatsApp and voice errors raised when WhatsApp or the carrier couldn't be reached (`whatsapp_send_failed` when the message never reached WhatsApp, the WhatsApp signup, profile, template, conversational-components and calling errors, `voice_attach_failed` and `carrier_refused`). The API answers every 502 as a 503 with a `Sendly-Upstream-Status: 502` header. Nothing changes at runtime.
  - MCP: `get_message` says a WhatsApp message sent with `fallbackToSms` carries `fallback` and the SMS sent in its place carries `fallbackOf`. `register_emergency_address` gives `carrier_refused` as 503, not 502.

## 4.4.0

### Minor Changes

- [#255](https://github.com/SendlyHQ/sendly/pull/255) [`a5f70de`](https://github.com/SendlyHQ/sendly/commit/a5f70de2d059e164e28267ace3975795c5cdb67b) Thanks [@sendly-live](https://github.com/sendly-live)! - **RCS, short codes and voice: what the API sends, typed and described.**
  - RCS: `messages.send({ channel: 'rcs', messageType })` sends `transactional` (the default for RCS) or `marketing`; it applies to the RCS message and to an SMS fallback. `RcsFallbackDetails` gains `fallbackReason` (`not_rcs_capable` or `capability_check_failed`, as `RcsFallbackReason`), RCS and WhatsApp send results gain `messageFormat` and `direction`, `RcsAgent` gains `displayName` and `customerStage`, and `RcsRegistration` and `RcsDossier` gain `verification` (`RcsBusinessVerification`), which `agents.submit()` needs: it throws `verification_required` (403) until the business is verified.
  - Short codes: the types match the wire. `ShortCode.reviewStatus` and `billing`, `ShortCodeApplication.reviewedAt` and `registryRevettingDueAt`, and the whole `quote` (`setupUsd` included, `monthlyUsd` never null) are always present; `ShortCodeApplicationView` gains `prefill` (`ShortCodePrefill`), `generatedDefaults` and, on submit, `notified`, and `payment.status` takes every setup fee status. New `ShortCodeStatus` and `ShortCodeReviewStatus`. `shortCodes.list()` says it lists every application, drafts with no code included. A message sent from a short code carries `shortCode: true`.
  - Errors: `SendlyErrorCode` gains `rcs_send_unconfirmed` and `short_code_send_unconfirmed` (409: the message may still arrive, so check before sending again; never retried), `rcs_carrier_rejected`, `rcs_carrier_unavailable`, `short_code_send_failed`, `short_code_requires_live_key`, `short_code_not_ready`, `short_code_suspended`, `short_code_application_exists`, `short_code_internal_error`, `whatsapp_profile_fetch_failed` and the WhatsApp `template_*` codes. `ApiErrorResponse` types `errorCode` and `id`.
  - Voice: `Call.hangupClass` is a `CallHangupClass`, which names the agent outcomes `transferred`, `voicemail` and `voicemail_unavailable`. `VoiceAgentTools` gains `backgroundAudio`, and `transferTo` is documented as working: a caller who confirms is connected to it. `CallStatus`, `CallKind`, `CallHandledBy` and `CallRecordingStatus` accept values added later.
  - WhatsApp: `WhatsAppTemplate` gains `body`, `header`, `footer` and `examples`.
  - MCP: new `short_codes_list` tool (174 tools). `send_rcs` takes `messageType` and `fallbackToSms`, and `send_rcs_card` takes `messageType`; both explain `rcs_send_unconfirmed` and the fallback reason. `send_sms` explains sending from a short code and its refusals. The short code tools describe `verification`, `prefill`, `generatedDefaults`, `setupUsd`, `notified`, `verification_required`, `short_code_refund_pending` and `short_code_payment_not_recorded`; the RCS registration tools describe `verification`. Voice agent tools take `tools.backgroundAudio`, describe call transfer as available, and `get_call` names the new hangup classes.
  - CLI: `sendly rcs send --type`, and the fallback output says why. `sendly voice agents create|update --transfer-to` and `--background-audio`. `sendly short-codes application` shows the business verification and wording Sendly suggested, `sendly short-codes list` shows the review status and says drafts are listed, the new hangup classes have labels, a short code send from a test key asks for a live key, and an unconfirmed send says it may still arrive.
  - .NET `CallHangupClass`, Ruby `Call::HANGUP_CLASSES` and the Go `Call.HangupClass` doc gain `transferred`, `voicemail` and `voicemail_unavailable`.

- [#220](https://github.com/SendlyHQ/sendly/pull/220) [`4b5955e`](https://github.com/SendlyHQ/sendly/commit/4b5955ec0c9c4cec9ce423cf076fce09cb0fd531) Thanks [@sendly-live](https://github.com/sendly-live)! - **Short code billing: the setup fee, the lease and their webhooks.**
  - `shortCodes.application.submit({ acceptTerms: true })`: submitting charges the one-time $999 setup fee to the workspace's card on file, and the API refuses a submit without `acceptTerms: true` (`short_code_invalid_application`, path `acceptTerms`). The new `ShortCodeSubmitInput` type carries it beside the answers. The result's `payment` says whether this call charged the fee.
  - `ShortCodeApplicationView` gains `billing` (`ShortCodeBilling`: the setup fee's `status`, the lease's `state`, `nextChargeAt`, `paidThrough`, `termEndsAt`, `endsAt` and `pastDue`, the accepted terms, `exempt`, and every charge), and `quote` gains `setupCents`, `monthlyCents`, `minimumTermMonths`, `setupChargedAt` and `leaseStartsAt`.
  - `shortCodes.list()` returns each code's `billing` (`ShortCodeListBilling`).
  - `SendlyErrorCode` gains `payment_method_required`, `payment_failed`, `payment_requires_authentication`, `short_code_payment_in_progress`, `short_code_payment_unconfirmed`, `short_code_payment_not_recorded`, `short_code_refund_pending` and the other short code codes. `ApiErrorResponse` types `nextStep`, `amountCents` and `checkoutUrl`, the secure payment page for a payment the bank wants confirmed.
  - `WebhookEventType` gains `short_code.payment_succeeded` and `short_code.payment_failed`.
  - The short code types (`ShortCode`, `ShortCodeApplicationView`, `ShortCodeBilling` and the rest) are exported from the package root.

### Patch Changes

- [#236](https://github.com/SendlyHQ/sendly/pull/236) [`ba0b1ef`](https://github.com/SendlyHQ/sendly/commit/ba0b1eff0a201aa9953948df2893a5de1aff0ba4) Thanks [@sendly-live](https://github.com/sendly-live)! - **Short links: the hardened API's scopes, errors and paging.**
  - `SendlyErrorCode` gains `business_verification_required`, `daily_link_limit_reached`, `link_destination_not_allowed`, `destination_too_long`, `invalid_url`, `already_short`, `link_disabled_by_sendly`, `link_not_found`, `short_links_disabled`, `workspace_required` and `disabled_boolean_required`. `ApiErrorResponse` types `verificationUrl`, `resetsAt`, `limit` and `reason`.
  - The `links` resource docs name the `links:read` and `links:write` scopes (and the `sms:read` / `sms:send` fallback for older keys), the live key and business verification needed to create a link, the 1,000 a day limit, paging with `limit`, `offset` and `total`, and that a disabled link's redirect answers 410, not 404.
  - MCP: `shorten_url`, `list_short_links` and `set_short_link_disabled` describe the refusal codes and paging, and a refusal keeps `verificationUrl`, `resetsAt` and `reason` in the error text.

- [#255](https://github.com/SendlyHQ/sendly/pull/255) [`097285c`](https://github.com/SendlyHQ/sendly/commit/097285c1b032c8748dbf736cd1ecf7609cd65bf3) Thanks [@sendly-live](https://github.com/sendly-live)! - `WebhookEventType` gains `short_code.cancelled`, sent when a short code is cancelled and can no longer send. `reason` is `admin` or `lease_ended`.

- [#283](https://github.com/SendlyHQ/sendly/pull/283) [`bb70db9`](https://github.com/SendlyHQ/sendly/commit/bb70db9e6f1a789b36a1261035ec67b158eee963) Thanks [@sendly-live](https://github.com/sendly-live)! - A WhatsApp send that WhatsApp accepted but Sendly couldn't fully record answers 201 without `whatsapp`, `text`, `creditsUsed` or `createdAt`; those fields are now optional on `WhatsAppMessage`, so code that reads them checks first instead of assuming they're there. That message is in flight and was charged: don't send it again. `Message` now types `fallback` (the SMS fallback of a WhatsApp message) and `fallbackOf` (on the SMS, the WhatsApp message it replaced).

- [#273](https://github.com/SendlyHQ/sendly/pull/273) [`32eaf9b`](https://github.com/SendlyHQ/sendly/commit/32eaf9b283e09275412351134dd3431cf700ecfe) Thanks [@sendly-live](https://github.com/sendly-live)! - **WhatsApp to SMS fallback.**
  - Node: `messages.send({ channel: 'whatsapp', fallbackToSms: true })`. When WhatsApp can't deliver the message (the 24-hour window is closed, WhatsApp refuses it, or reports it undeliverable later), it goes as an SMS from the same number, billed as an SMS. `WhatsAppMessage.fallback` (`WhatsAppSmsFallback`: `status`, `reason`, `messageId`, `creditsUsed`, `error`, `contentDropped`) says what happened. When the SMS went in place of the WhatsApp message, `status` is `failed` and `fallback.status` is `sent`. The number must already be able to send SMS to the recipient (US and Canada), or the API answers 403 `sms_fallback_unavailable`; marketing and authentication templates, and media without a caption, get 422 `sms_fallback_not_supported`.
  - MCP: `send_whatsapp` and `send_whatsapp_template` take `fallbackToSms`.

## 4.3.0

### Minor Changes

- [#190](https://github.com/SendlyHQ/sendly/pull/190) [`8fb9363`](https://github.com/SendlyHQ/sendly/commit/8fb9363b11a3d451e234b459af170dce77a402c9) Thanks [@sendly-live](https://github.com/sendly-live)! - **WhatsApp sender extras, adding a number by code, and the call channel.**
  - `whatsapp.senders.uploadProfilePhoto(phoneNumber, file, { contentType, filename })` uploads a JPEG or PNG of up to 5 MB as the sender's profile photo (a Buffer, Uint8Array or Blob, sent as the multipart field `file`), and `deleteProfilePhoto(phoneNumber)` removes it. Both return the business profile.
  - `whatsapp.senders.getConversationalComponents(phoneNumber)` and `updateConversationalComponents(phoneNumber, { iceBreakers, commands })` read and replace the ice breakers (up to 4) and "/" commands (up to 30). Each list you pass replaces the stored one and `[]` clears it.
  - `whatsapp.senders.setCalling(phoneNumber, { enabled })` switches WhatsApp calling on or off and returns `WhatsAppCallingSettings`. Turning it on needs calls switched on for the number (`voice_not_enabled` otherwise). There is no API for placing WhatsApp calls.
  - `WhatsAppSender` gains `businessAccountId`, `businessName` (null while `pending`, or when the account has no business name on file), `callingEnabled` and `outboundCallingAllowed` (false for +1, +20, +84 and +234 numbers).
  - `whatsapp.signup.create({ phoneNumber, businessAccountId, verificationMethod, displayName })` adds a number to a WhatsApp Business Account the workspace already connected, without the Facebook step. Same $19 fee, refunded if it fails. It resolves to a `WhatsAppSignup` with status `verifying` and no `connectUrl`; `create({ phoneNumber })` still resolves to a `WhatsAppSignupSession`, as does a call whose argument is typed `any`. An empty `businessAccountId`, or `verificationMethod` or `displayName` without one, throws a `ValidationError` before anything is sent.
  - `whatsapp.signup.verify(id, code)` submits the 6-digit code and resolves to the `active` signup; `whatsapp.signup.resend(id, verificationMethod?)` asks for a new code (at least 30 seconds apart; leaving out the method sends a text).
  - `WhatsAppSignup` gains `verificationMethod`, `verificationAttemptsRemaining` and, on `get()`, `verificationCode`, the code read from the number's texts or null. `WhatsAppSignupStatus` gains `verifying`, and the failure reasons include `verification_start_failed`, `verification_failed` and `verification_expired`. New types: `AddWhatsAppNumberRequest`, `WhatsAppVerificationMethod`, `WhatsAppConversationalComponents`, `WhatsAppCommand`, `UpdateWhatsAppConversationalComponentsRequest`, `UpdateWhatsAppCallingRequest`, `WhatsAppCallingSettings` and `WhatsAppProfilePhotoOptions`.
  - `signup.create()` with a `businessAccountId`, `signup.verify()` and `senders.uploadProfilePhoto()` throw a 5xx, a timeout or a network error at once instead of retrying it: a retried add-by-code start can begin a new $19 signup, every code submission uses one of the 5 attempts (and a 502 `whatsapp_activation_pending` means WhatsApp already accepted the code), and the API keeps no idempotency record for a code submission or a photo upload. Only a 429 the API never ran (`too_many_concurrent_verifications`) is retried. `signup.resend()` and every other call keep the usual retry policy.
  - `Call` gains `channel` (`CallChannel`: `phone`, `whatsapp` or `browser`, and any other string), and the `call.started`, `call.completed` and `call.recording.ready` webhook objects carry it too.
  - `SendlyErrorCode` lists `whatsapp_send_unconfirmed` and the codes these methods return, and `ApiErrorResponse` types `attemptsRemaining`.

  **WhatsApp send failures.** A 502 `whatsapp_send_failed` now means the message provably never reached the carrier, so it was not sent and is safe to send again; the SDK still retries it under the same idempotency key. The new 409 `whatsapp_send_unconfirmed` means the outcome is unknown: the message was marked failed and refunded but may still be delivered, so check before sending it again (it could arrive twice). It is not retried automatically. The `messages.send` docs and the README say so.

- [#190](https://github.com/SendlyHQ/sendly/pull/190) [`8fb9363`](https://github.com/SendlyHQ/sendly/commit/8fb9363b11a3d451e234b459af170dce77a402c9) Thanks [@sendly-live](https://github.com/sendly-live)! - **Options and fields the API already supported, now in the Node SDK.**
  - `account.createApiKey(name, { type, scopes, expiresAt })`: pass `type: 'live'` for a live key (the default is `'test'`) and the scopes to grant. `expiresAt` needs the API update paired with this release; before it, the key is created without an expiry and without an error, so check `apiKey.expiresAt` in the result, which is `null` for a key that never expires.
  - `account.getCreditTransactions({ type })` filters by transaction type. `CreditTransaction.type` lists `transfer`, `admin_grant` and `admin_seed`, and accepts any other string.
  - `account.get()` returns the key's `organization`, `credits`, `verification`, `apiKey` and `limits`.
  - `webhooks.getDeliveries(id, { limit, offset, status })`, and `WebhookDelivery` gains `success`, `httpStatus` and `responseBody`. The new `webhooks.listEventTypeDetails()` returns each event type with its description; like `listEventTypes`, it needs the API update paired with this release. `webhooks.test()` returns `message` and the test `delivery`, and `webhooks.rotateSecret()` returns `secret`, `newSecretVersion`, `rotatedAt` and `gracePeriodHours`.
  - `messages.sendBatch` and `messages.previewBatch` accept up to 10,000 messages, the API's limit (`MAX_BATCH_MESSAGES`), instead of 1,000. Batches carry `delivered`, `creditsReserved`, `creditsRefunded`, and on a send `optedOutSkipped`, `invalidSkipped` and `retrying`. `previewBatch` returns `total`, `sendable`, `creditBalance`, `hasSufficientCredits`, `hasWriteScope`, `byCountry`, `blockedMessages`, `compliance` and `warnings`.
  - `messages.list` returns `pagination` (`total`, `hasMore` and the rest). `Message` gains `simulated`, `simulatedReason` and `actionUrl`, set on a simulated send; `messageFormat`, `mediaUrls` and `batchId`, which `messages.send`, `get`, `list` and `listAll` fill from the `message_format`, `media_urls` and `batch_id` keys the API sends (those keys stay on the object); and `aiMetadata.summary`. `SenderType` gains `explicit`.
  - `campaigns.preview` returns `optedOutCount`, `invalidCount`, `invalidNumberCount`, `landlineCount` and `sampleRecipients`. `CampaignStatus` gains `completed`, which is what a sent campaign becomes; `sent` and `paused` are never returned.
  - `templates.preview` returns `characterCount` and `segmentCount`.
  - Enterprise: `workspaces.inheritVerification(id, { sourceWorkspaceId, purchaseNewNumber })` orders the workspace its own toll-free number and returns an `InheritVerificationResult`; `workspaces.createKey(id, { scopes })`; `webhooks.set({ url, events, workspaces })`, with the `signingSecret` returned on the first registration; `analytics.credits()` returns `totalBalance`, `totalLifetime`, `totalUsed` and `workspaceCount`; `provision()` accepts `entityType`, `doingBusinessAs`, `additionalInformation`, `ageGatedContent`, `privacyUrl`, `termsUrl` and `verificationOverrides`, needs `website` only without `generateBusinessPage` and never needs `optInWorkflow`, and returns `businessPage`, `optInPage.id` and a per-step `error`.
  - `enterprise.workspaces.provisionBulk` accepts up to 100 workspaces, the API's limit. It refused more than 50 before sending anything.
  - 10DLC: `TenDlcBrandStatus` gains `awaiting_review`, `changes_requested` and `provisioning`, and `TenDlcCampaignStatus` gains `awaiting_review` and `changes_requested`. Campaigns carry `reviewNote`, `resubmissionCount`, `resubmissionLimitReached` and `deletable`; brands carry `smsOtpStatus`, `mobileLast4`, `vetting` and `einDocument`.
  - Short codes: the quote carries `setupUsd`, the application `reviewedAt` and `registryRevettingDueAt`, the view the business `verification` summary and `carriers.byCarrier`, and a listed code its `reviewStatus`.
  - `businessUpgrade.start` returns `status: "provisioning"`.
  - `SendlyErrorCode` gains `invalid_code`, `expired`, `max_attempts_exceeded`, `validation_error`, `conflict`, `verification_required`, `credits_required`, `invalid_number` and `from_number_not_supported`, and accepts any other string. `ApiErrorResponse` types `remaining_attempts`, the attempts left after a wrong verification code. `SendlyError.fromResponse(statusCode, response, body)` takes an optional third argument, the body to keep on `error.response` when it differs from the one the code and message come from.

  **Worth knowing before you upgrade.** Three methods resolve to a new type, because the old one described a response the endpoint never sends:
  - `campaigns.send()` resolves to `CampaignSendResult`, the batch the messages went out in, instead of `Campaign`. `id`, `status`, `recipientCount`, `sentCount`, `failedCount` and `creditsUsed` keep their names and now carry values; `batchId`, `creditsRefunded`, `optedOutSkipped`, `invalidSkipped` and `messages` are new. The other `Campaign` fields were always undefined or 0 here and are gone from the type: call `campaigns.get(id)` for them.
  - `messages.sendBatch()` resolves to `BatchSendResponse`, where `queued` and `createdAt` (never returned by a send) are optional and deprecated; read them from `messages.getBatch()`. `messages.listBatches()` items are `BatchSummary`, where `messages` (never returned by the list) is optional and deprecated. `getBatch()` still returns `BatchMessageResponse`.
  - `enterprise.webhooks.rotateSecret()` resolves to `EnterpriseWebhookSecretRotation`; read `secret`, since `url` was always undefined.

  Fields that no endpoint returns are now optional and deprecated, so code that assigned them to a non-optional type needs a fallback: `ApiKey.lastFour`, `TemplatePreview.name`, `CampaignPreview.estimatedSegments`, `WebhookSecretRotation.webhook` and `oldSecretExpiresAt`, `BatchPreviewResponse.messages` and `blockReasons`, `ProvisionWorkspaceResult.optInPage.pageId` and `webhook.id`, and the four fields of `StartUpgradeResponse` other than `success`, `pendingVerificationId` and `message`.

  `SendlyErrorCode`, `CreditTransaction.type` and several status unions gained members, and `SendlyErrorCode` and `CreditTransaction.type` now accept any string. A `switch` over either of those two that ends in a `never` check no longer compiles, whatever members it lists: give it a `default` branch that handles unknown strings. A `switch` over a status union or `SenderType` needs the new members or a `default` branch. Errors from sentence-shaped bodies carry a code derived from the status instead of the sentence, and so do errors from bodies with no `error` field, which were `internal_error`; `validation_error` and `invalid_code` errors are `ValidationError`s. Every error is still a `SendlyError`, and `error.response` is unchanged.

  The static `Webhooks.verifySignature` and `Webhooks.parseEvent` are deprecated. They take no timestamp, so they cannot verify a delivery from Sendly, which signs `<X-Sendly-Timestamp>.<raw body>`. Use `verifyWebhookSignature` or `parseWebhookEvent` with the timestamp, or `new Webhooks(secret).verify()` / `.parse()`. Their behaviour is unchanged.

  **WhatsApp values the API may add.** `WhatsAppSignupStatus`, `WhatsAppSenderStatus`, `WhatsAppTemplateCategory` and `WhatsAppTemplateStatus` accept any string as well as the listed values, so comparing one to a status the API starts sending, such as a carrier template status, compiles. The values themselves always came through unchanged at runtime. A `switch` over any of these four types that ends in a `never` check, or an assignment of one to your own union of literal strings, no longer compiles: give it a `default` branch that handles unknown strings. `SendlyErrorCode` lists `whatsapp_unavailable`. `whatsapp.templates.create` and `update` document that pre-flight failures throw a `SendlyError` with a `template_*` code, not a `ValidationError`.

  **WhatsApp docs match the API.** `SendlyErrorCode` lists `whatsapp_signup_limit_reached`, the 429 a signup gets after 5 failed, charged attempts in 24 hours. The doc comments now say that the API never sends the `expired` signup status (the member stays for compatibility), that a closed window returns its past `expiresAt` rather than `null`, that a media send returns its caption as `text`, how in-window replies are priced (1 credit for the first 1,000 per sending number each month, then the destination's utility price), which roles and scopes connecting and editing need, the `waba_mismatch` and `registration_timeout` failure reasons, `template_header_variable_unsupported`, `whatsapp_unavailable` (503), and `whatsapp_send_failed` as a final 422 or a retried 502. Nothing changes at runtime.

### Patch Changes

- [#190](https://github.com/SendlyHQ/sendly/pull/190) [`8fb9363`](https://github.com/SendlyHQ/sendly/commit/8fb9363b11a3d451e234b459af170dce77a402c9) Thanks [@sendly-live](https://github.com/sendly-live)! - **Methods that failed or returned the wrong data on every call now work.** Each was checked against the handler it calls.
  - `webhooks.delete`, `labels.delete`, `conversations.removeLabel`, `contacts.delete`, `contacts.lists.delete`, `templates.delete` and `campaigns.delete` rejected with `invalid_response` after the delete had succeeded. Those routes answer 204 No Content, which the non-JSON guard added in 3.40.0 mistook for a response from something other than the API. They resolve again; every other non-JSON response still throws `invalid_response`.
  - `account.createApiKey` never sent `type`, which the API requires, so it failed with a 400.
  - `account.getCreditTransactions` returned the `{ transactions }` envelope typed as an array, so iterating it threw, and every item was snake_case. It returns the array with `balanceAfter` and `createdAt`.
  - `account.get` left `id`, `email` and `createdAt` undefined, because the API nests them under `user`.
  - `account.getApiKey` and `account.rotateApiKey` returned keys without `permissions` or `isRevoked`, and rotated keys without `prefix`. Keys from `getApiKey`, `rotateApiKey`, `renameApiKey` and `listApiKeys` now have all three. The key `createApiKey` returns has `prefix` and `isRevoked`, and has `permissions` when the API returns the key's scopes or you pass `scopes`; otherwise `permissions` is undefined.
  - `webhooks.getDeliveries` threw a TypeError on every call. `webhooks.listEventTypes` returned an object instead of the list of names; it also needs the API update paired with this release, before which the endpoint answered 404 `Webhook not found`. `webhooks.test` left `statusCode` and `responseTimeMs` undefined.
  - `templates.preview` threw a TypeError on every call, and read the preview text from a key the API does not send.
  - Every campaign method read snake_case keys the API never sends, so each count was 0, each date undefined and `text` missing. They read the campaign as the API returns it. `campaigns.preview` read nothing at all; it now returns the recipient count, credit estimate, balance and per-country breakdown.
  - `campaigns.create` failed with a 500 on every call, which the SDK retried three times, and `campaigns.update` answered 200 without saving a new `text` or contact list. The API read the text from `messageText` and the list from `targetListId`, and neither method sent them. Both now send them next to `text` and `contactListIds`. A campaign targets one list, so more than one ID in `contactListIds` throws a `ValidationError` before any request is made.
  - `messages.getBatch` and `messages.listBatches` left `batchId` undefined, because the API calls it `id`. `messages.previewBatch` returned only `blocked` and `creditsNeeded` of the fields it declared; it now returns what the API sends, and fills `canSend`, `totalMessages`, `willSend`, `currentBalance` and `hasEnoughCredits` from it. `canSend` is false when any message is blocked for a reason other than an opt-out, because a live send then rejects the whole batch, and it does not ask for a balance with a test key, whose sends are free.
  - `messages.listAll` ignored `status` and `offset`, and it now stops when the API says there are no more pages.
  - `messages.sendGroup` returned each recipient of a live send in `to` as a `{ phoneNumber, status }` object, though `to` is typed as a list of numbers, so reading an entry as a string gave `[object Object]` or threw. `to` lists the numbers, as on a simulated send, and the new `recipients` lists each `GroupRecipient` with its delivery status. A simulated send is unchanged and has no `recipients`.
  - `enterprise.workspaces.transferCredits` and `enterprise.workspaces.inheritVerification` sent `source_workspace_id`, which the API does not read, so every call failed with a 400 `sourceWorkspaceId is required`. Both send `sourceWorkspaceId`.
  - `enterprise.workspaces.createKey` failed with a 400 when called without a name; it now sends "API key". `enterprise.analytics.credits` returned no `data` series (the API sends totals); `data` is now an empty array instead of undefined.

  **An id of `..`, `.` or an empty string is refused before anything is sent.** Encoding an id leaves its dots alone, so the URL resolved `..` as a step up a level and sent the request to the parent endpoint: `enterprise.workspaces.revokeKey('ws_1', '..')` sent `DELETE /enterprise/workspaces/ws_1/` and deleted the workspace, and `contacts.lists.removeContact(listId, '..')` deleted the list. Every method now throws a `ValidationError` for such an id without making a request. Ids that merely contain dots, such as `tpl.v2` or `...`, are sent as before.

  **A final answer is no longer retried.** Any 4xx other than 408, and the key-check 429 below, is surfaced on the first attempt. A 409 conflict, a 410 expired code or a 429 `max_attempts_exceeded` from `verify.check` used to be sent three more times over about 7 seconds. Network failures, timeouts, 408 and 5xx responses are retried as before. Multipart uploads no longer retry a response that is not JSON either.

  **A retried 5xx keeps its idempotency key.** After a 5xx the client used to send the retry with a new auto-generated key, a leftover from when the API recorded server errors under the key. The API has not recorded a 5xx since August, so the retry runs again under the same key either way. A new key only lost protection in one case: when the API had finished the request and recorded its answer but a gateway returned the 5xx, a retry with a new key sent the message again. The retry now carries the same key, so that case returns the recorded answer instead. This applies to uploads too.

  **The two 429s from API key checks.** A 429 `too_many_concurrent_verifications`, which the API returns while too many first-time key checks run at once from one address, is retried after its `Retry-After` (1 second; never a wait over a minute) with the same idempotency key, because the request never ran, and it is a `RateLimitError` if the retries run out, where it was a plain `SendlyError`. A 429 `too_many_failed_key_attempts` means repeated wrong API keys from one address locked the account out for a while: it is thrown at once as a `RateLimitError` whose `code` is `too_many_failed_key_attempts` and whose `retryAfter` says when the lockout ends. Fix the key, then wait `retryAfter` seconds: until the lockout ends, requests from that address can be refused even with the right key. `RateLimitError` takes an optional `code` as its last constructor argument, and both codes are in `SendlyErrorCode`. An ordinary `rate_limit_exceeded` is still thrown on the first attempt.

  **Errors say what went wrong.** Many endpoints answer `{ "error": "<sentence>" }` with no message, which surfaced as message "HTTP 400" with the sentence as the code. The sentence is now the message, and the code comes from the status (`invalid_request`, `unauthorized`, `insufficient_credits`, `forbidden`, `not_found`, `conflict`, `rate_limit_exceeded`, otherwise `internal_error`), so a 400 of this kind is a `ValidationError` and a 404 a `NotFoundError`. A body with no `error` at all, such as the 400 a failed `webhooks.test` returns, was `internal_error` whatever its status; its code now comes from the status the same way. `validation_error` and `invalid_code` errors are now `ValidationError`s too. Codes the API sends as codes are unchanged, and `error.response` holds the body as before, so its `error` is still the sentence. `webhooks.create` throws a `ValidationError`, as documented, rather than a plain `Error` when the URL is missing or not HTTPS or `events` is empty, and so does `webhooks.update` for a URL that is not HTTPS.

  **Docs that described behaviour the API does not have.** `webhooks.rotateSecret` no longer says the old secret keeps working for 24 hours: deliveries are signed with the new secret as soon as the rotation returns, so let your endpoint accept both secrets while you deploy the new one. `webhooks.backfill` no longer says to dedupe on `data.object.id`: synthesized events reuse the original event id, so dedupe on `event.id`. `verify.check` documents that only a correct code resolves; a wrong, expired or exhausted code throws. `verifyWebhookSignature`, `parseWebhookEvent` and the `Webhooks` instance methods document that the `X-Sendly-Timestamp` header is required to verify a delivery.

## 4.2.0

### Minor Changes

- [#128](https://github.com/SendlyHQ/sendly/pull/128) [`59087e3`](https://github.com/SendlyHQ/sendly/commit/59087e3f32653e6bd32dc67a957cae4684eca442) Thanks [@sendly-live](https://github.com/sendly-live)! - Added voice configuration over the API: `voice.numbers.list/get/update/registerEmergencyAddress`, `voice.agents.list/create/get/update/delete` and `voice.voices.list` in the Node SDK (with the `VoiceNumber`, `VoiceAgent`, `Voice` and request types, and the new voice configuration error codes), plus the nine voice configuration tools in the MCP server.

## 4.1.0

### Minor Changes

- [#103](https://github.com/SendlyHQ/sendly/pull/103) [`221fa0a`](https://github.com/SendlyHQ/sendly/commit/221fa0ac020144c345dcae01fb645df371c8e112) Thanks [@sendly-live](https://github.com/sendly-live)! - Added the Voice Calls API: `calls.create/list/get/hangup/recording` in the Node SDK (with the `Call`, `CallListResponse`, `CallRecording` and transcript types, `voiceEnabled`/`voiceMode` on owned numbers, and the new voice error codes), plus the five `*_call` tools in the MCP server.
- [#101](https://github.com/SendlyHQ/sendly/pull/101) Added `sendly.shortCodes` for applying for a US short code: `application.get`, `application.update`, `application.check` and `application.submit`, plus `list()` for the workspace's codes, with the `ShortCode`, `ShortCodeApplicationView`, `ShortCodeApplicationInput` and `ShortCodePreflight` types. The application calls need the `short_codes:read` and `short_codes:write` scopes.
- Webhook types: `WebhookMessageStatus` now lists every status the API emits (read, bounced, retrying, received, undelivered).

## 4.0.0

### Major Changes

- Every Sendly SDK, the CLI and the MCP server now share one version. No public API was removed or changed in this package; the major aligns the fleet and carries the behaviour changes below.
  - **Path parameters are percent-encoded.** Every id you pass is now encoded before it goes into the request path. An id containing `/`, `?` or `#` used to change which endpoint the request reached: an id of `../../account/keys` left its collection and hit another endpoint carrying your API key. Ordinary ids are sent byte-for-byte as before.
  - **Plain HTTP is accepted only for this machine.** A `baseUrl` that is not `https://` must now be `localhost`, a `*.localhost` name, an address in `127.0.0.0/8`, or `[::1]`. The old check accepted any hostname that merely contained `localhost`, so `http://localhost.attacker.example` sent a live API key in cleartext. Any other `http://` base URL now throws when the client is constructed.
  - **The API key is no longer an enumerable property of the client.** It no longer appears in `console.log(client)`, `JSON.stringify(client)`, object spreads or error-reporter payloads.

### Patch Changes

- A response that did not come from the API (`invalid_response`: a wrong `baseUrl`, a proxy, a captive portal) is no longer retried. It carried that response's status, so a non-JSON `200` fell through to the retry path and re-sent the request, POSTs included, to whatever answered.

## 3.40.0

### Minor Changes

- [`2a03a5d`](https://github.com/SendlyHQ/sendly/commit/2a03a5d177d430b804001487f6ea257c04f6ff59) Thanks [@sendly-live](https://github.com/sendly-live)! - **Python, Ruby and PHP now reach lifecycle webhook payloads too**, completing the fleet. Their `parse_event` built a message object out of every `data.object` and discarded the rest, so `rcs_*`, `whatsapp_*`, `call.*`, `brand.*`, `campaign.*`, `assignment.*`, `number.*` and `port*` events lost their payload — the same defect already fixed in the typed SDKs, and not one dynamic typing protected them from.

  Three worse behaviours went with it, now fixed in all three:
  - **Wrong-record risk.** On `contact.auto_flagged` the SDK reported the _contact_ id as the message id, so a handler keyed on it acted on the wrong row.
  - **Invented values.** `segments=1`, `credits_used=0`, `direction="outbound"`, `to=""`, `from=""` were fabricated for events that never carried them. An absent field is now absent.
  - **`null` no longer becomes `""`.** In-app calls legitimately have no `from`/`to`, and that is now distinguishable from an empty string.

  Also: `message.opt_in` / `message.opt_out` are no longer treated as messages — they carry an opt-out record, and the message view for them was entirely null.

- [`a477324`](https://github.com/SendlyHQ/sendly/commit/a4773240f95ac61bbd7478e5df6bf1a7c2d025ec) Thanks [@sendly-live](https://github.com/sendly-live)! - **Lifecycle webhook payloads are now reachable.** `WebhookEvent.data.object` is typed as a message, which is correct for `message.*` events and wrong for every other one: `rcs_*`, `whatsapp_*`, `call.*`, `brand.*`, `campaign.*`, `assignment.*`, `number.*` and `port*` carry a different object entirely, so reading `agent_id`, `stage` or `brand_id` through those fields gave `undefined`. A new `webhookObject<T>(event)` returns `data.object` as the shape you expect, and the type's docs now say which events it applies to.

  The same gap is closed across the other SDKs: Go gains `RawObject` and `DecodeObject`, .NET `RawObject` and `ObjectAs<T>()`, Java `getRawObject()` and `objectAs(Class)`. In Rust — where this was a hard failure rather than a silent one — `data` becomes `Option` and a new `object` field carries the payload, shipping as 4.0.0.

- [`3003ce8`](https://github.com/SendlyHQ/sendly/commit/3003ce8908e5519f1bb074f3a6a16edc57332091) Thanks [@sendly-live](https://github.com/sendly-live)! - **A response that isn't JSON now raises a diagnosable error instead of being returned as the result.** If `baseUrl` pointed at the origin rather than `https://sendly.live/api/v1`, or a proxy or security product answered instead of the API, the SDK returned the HTML page cast to the method's return type and the failure surfaced much later as a confusing type error. It now throws a `SendlyError` with code `invalid_response` naming the likely cause and quoting the start of the body, so an intercepted request is identifiable from the message alone.

- [`c62b632`](https://github.com/SendlyHQ/sendly/commit/c62b632ecc4703f906e7abe3426523158812115d) Thanks [@sendly-live](https://github.com/sendly-live)! - **Every webhook event type the API emits is now in the SDK.** The typed event lists had drifted: `conversation.*`, `draft.*`, `rcs_brand.*`, `rcs_agent.*`, `whatsapp_account.*`, `whatsapp_template.*` and `call.*` were all missing, so there was no typed way to subscribe to RCS, WhatsApp or voice events. `message.queued` and `message.undelivered` are **deprecated, not removed** (restored in [`5f2b7e8`](https://github.com/SendlyHQ/sendly/commit/5f2b7e805764255fd429497da38ead898daf8f0f) so this stays a clean minor). The API has never emitted either one and rejects both with a 400 when you subscribe, so drop them from any webhook's `events` array now; they leave `WebhookEventType` in the next major.

  `WebhookEvent.type` is now `WebhookEventType | (string & {})` instead of `WebhookEventType | string`, so unknown future types are still accepted but you keep autocomplete on the known ones.

  `scripts/check-webhook-event-parity.mjs` runs in CI and fails if any SDK's list drifts from the server's again.

- **Worth knowing before you upgrade.** Nothing was removed or renamed and there is no runtime change, but two type-level details can surface at compile time:
  - `WebhookEventType` gained nineteen members (`conversation.*`, `draft.*`, `rcs_brand.*`, `rcs_agent.*`, `whatsapp_account.*`, `whatsapp_template.*`, `call.*`). An exhaustive `switch` over it, or a `Record<WebhookEventType, ...>`, now needs the new members or a `default` branch.
  - `webhookObject<T>(event)` is an unchecked cast, not a validator: it returns `data.object` under the type you name without verifying the payload matches. It is the supported way to read a lifecycle event, but the shape is yours to get right.

## 3.39.0

### Minor Changes

- [#64](https://github.com/SendlyHQ/sendly/pull/64) [`31df97f`](https://github.com/SendlyHQ/sendly/commit/31df97f78416800cff492b7543549673cd1ee829) Thanks [@sendly-live](https://github.com/sendly-live)! - Added self-serve RCS registration: `rcs.registration.get`, `rcs.dossier.get`, `rcs.brands.create/update`, and `rcs.agents.create/get/update/setTestDevices/submit/requestLaunch` in the Node SDK (with the matching types, `ApiErrorResponse.errors`, and new `rcs_*` error codes), plus the ten `rcs_*` registration tools in the MCP server.

## Unreleased

### Minor Changes

- **`SendlyErrorCode` gained nine members**: `rcs_not_found`, `rcs_field_locked`, `rcs_us_only`, `rcs_brand_not_verified`, `rcs_launch_not_ready`, `rcs_internal_error`, `forbidden`, `invalid_idempotency_key` and `idempotency_key_mismatch`. Nothing was removed or renamed, and there is no runtime change. If you have an exhaustive `switch` over `SendlyErrorCode` or a `Record<SendlyErrorCode, ...>`, add the new members or a default branch. The last three are not RCS-specific: the API could already return them on any endpoint, so this is a type-correctness fix as much as an addition.

## 3.38.0

### Minor Changes

- [`8f49d1c`](https://github.com/SendlyHQ/sendly/commit/8f49d1c6f5fb33702ec208415ce61bb24749f82d) Thanks [@sendly-live](https://github.com/sendly-live)! - Automatic idempotency keys on POST requests. Every POST now carries a generated `Idempotency-Key` that is reused across the SDK's internal retry attempts, so on endpoints with idempotency support the server can recognize a retry of a request that already reached it and return the original result instead of executing it again, narrowing the duplicate-send and double-charge window that timeout retries used to open. It narrows that window rather than closing it: the server records a key only once the original request has finished, so a retry that fires while the first request is still executing is not recognized as a repeat and can still go through. Keys rotate after a 5xx response (the outcome is known, so the retry re-executes) and are preserved across timeouts and network errors (the outcome is unknown, so the server dedupes). Exception: `messages.sendBatch` sends no automatic key, because the batch endpoint already dedupes header-less retries server-side by request content and an automatic key would bypass that protection.

  `messages.send`, `messages.sendGroup`, `messages.sendBatch`, and `messages.schedule` accept an optional `{ idempotencyKey }` second argument for callers who need idempotency across process restarts or their own retry loops. Repeating a request with the same key within 24 hours returns the original response instead of executing again. Keys are validated client-side (1-255 printable ASCII); empty values are ignored.

  Fixes four account methods that requested paths the API does not serve, so they could never have worked. `account.listApiKeys`, `account.getApiKey` and `account.getApiKeyUsage` asked for `/keys...`, which has no route at all; they now use `/account/keys...`. `account.revokeApiKey` issued a `DELETE` against a path registered only for `GET`; revocation is now `PATCH /account/keys/{id}/revoke`. `listApiKeys` also unwraps the response envelope, so it returns the `ApiKey[]` its signature promises rather than a raw object, and `getApiKeyUsage` returns the fields the endpoint actually sends (`keyId`, `keyName`, `summary`, `recentRequests`, `endpointBreakdown`) instead of a set that never existed.

  Also: the `User-Agent` header now reports the actual package version, a legacy internal reference field on `Message` is deprecated (use `id` to track messages — see the `@deprecated` marker in the type), and the `direction` and `isSandbox` fields are documented as not populated by every endpoint. No runtime breaking changes; all existing method signatures remain callable as before. Type-level notes: `Parameters<>` tuples of the four send/schedule methods gain an optional second element, and the `ApiKeyUsage` return type changed to match the wire — code reading the old fields was reading `undefined`.

## 3.37.0

### Minor Changes

- [`4987b39`](https://github.com/SendlyHQ/sendly/commit/4987b39e176a5d62fa8b2a5780eac7f20ec8f6a1) Thanks [@sendly-live](https://github.com/sendly-live)! - Add group messaging support: `messages.sendGroup` sends a single message to 2-8 US/Canada recipients as one conversation thread, available across every SDK and the CLI. Also ships an animated `sendly upgrade` flow in the CLI and corrects the per-language documentation snippets.

## 3.36.0

### Minor Changes

- [`d78f40f`](https://github.com/SendlyHQ/sendly/commit/d78f40f01be3ed8d98e8f392bf6f7cc149c4fd03) Thanks [@sendly-live](https://github.com/sendly-live)! - 10DLC: register your business for carrier review and text from local (10-digit) US numbers, now programmatic. The new `tenDlc` resource covers the full flow — register a brand (`createBrand`), poll it to `verified` (`getBrand`), pre-check a use case (`qualify`), create a campaign (`createCampaign`), poll it to `active` (`getCampaign`), then attach a number you own (`assignNumber`); `listBrands` / `listCampaigns` / `listAssignments` round out the surface. Statuses, throughput tiers, and failure reasons come back in plain language. Writes require a live API key with the `tendlc:write` scope.

## 3.35.0

### Minor Changes

- [`4aa6a7b`](https://github.com/SendlyHQ/sendly/commit/4aa6a7b0cc779e89577d7624d75cca2c059bde72) Thanks [@sendly-live](https://github.com/sendly-live)! - Numbers: the programmatic buy flow now supports document-required countries end to end. `buy()` returns `documents_required` with a hosted-page action — relay the URL + code to the user to provide their business details and upload documents — and a re-buy with `actionCode` returns the new `under_review` status: the number is reserved and being verified + registered, and cannot send until it is `active`. The `buy_number` MCP tool description now spells out the agent hand-off and never reveals carrier/provider names.

- [`855083a`](https://github.com/SendlyHQ/sendly/commit/855083a5e6771cf882520fed2c464afd1b25ba85) Thanks [@sendly-live](https://github.com/sendly-live)! - Numbers: the owned-number listing now surfaces lifecycle fields — `requirementsSubmittedAt`, `pendingCancellation`, and `scheduledReleaseAt` — alongside the existing `status` and `monthlyCostCents`. You can now tell an active number from one that still needs documents, is under carrier review, or is scheduled for release. The `list_numbers` MCP tool and `sendly numbers list` reflect the same fields.

- [`c01cef9`](https://github.com/SendlyHQ/sendly/commit/c01cef9c2c620d21c7882b91f1c0f64a0908315a) Thanks [@sendly-live](https://github.com/sendly-live)! - Numbers: send from a number you own. Pass an owned, active number in E.164 as `from` on the single-message send and the message goes out from that number — now supported across every SDK and the `send` MCP tool. `from` can also be an alphanumeric sender ID for international destinations. It's optional and backward-compatible: omit it to use your default sender.

## 3.34.0

### Minor Changes

- [`e3896af`](https://github.com/SendlyHQ/sendly/commit/e3896affcc382482039cd98ee062274b7571c31d) Thanks [@sendly-live](https://github.com/sendly-live)! - Numbers API across the SDK family, plus contacts/conversations fixes.

  **New — buy and manage phone numbers programmatically.** Adds a `numbers` resource (`list`, `listAvailable`, `listCountries`, `buy`) to every SDK (Node, Python, PHP, Ruby, Go, Java, .NET, Rust), `numbers list/search/buy` commands to the CLI, and `list_numbers`, `search_available_numbers`, `list_number_countries`, and `buy_number` tools to the MCP server. When a country needs registration documents or a payment method, `buy` returns a secure hosted-action hand-off: open the returned link, prove terminal access with the short code, complete the step on the Sendly dashboard, then re-call `buy` with the `actionCode` to provision.

  **Fixes:**
  - Python: contacts, campaigns, templates, and webhook writes now send the request body correctly (previously raised on every write).
  - PHP: added `contacts.import()` and `conversations.suggestReplies()`.
  - Ruby, Go, .NET: added the missing `conversations` suggested-replies method.

## 3.33.0

### Minor Changes

- [`8d4fbf0`](https://github.com/SendlyHQ/sendly/commit/8d4fbf03dae2467b00f0e21a316ccb313c5ba53a) Thanks [@sendly-live](https://github.com/sendly-live)! - # Entity-upgrade SDK + CLI + MCP coverage (Part 2)

  Adds the customer-facing entity-upgrade ("fork-with-new-number") flow to
  the programmatic surfaces alongside the existing UI in
  `/settings/business/upgrade`.

  ## What's new across surfaces

  **Node SDK (`@sendly/node` → 3.32.0):**
  New `sendly.businessUpgrade` resource with 7 methods that mirror the
  customer-facing API endpoints (`preflight`, `bestPrefill`, `start`,
  `status`, `cancel`, `resubmit`, `setDisposition`). Multipart EIN doc
  upload via the existing `requestFormData` helper.

  **MCP server (`@sendly/mcp` → 2.4.0):**
  7 new tools (`preflight_business_upgrade`,
  `get_business_upgrade_best_prefill`, `start_business_upgrade`,
  `get_business_upgrade_status`, `cancel_business_upgrade`,
  `resubmit_business_upgrade`,
  `set_business_upgrade_old_number_disposition`). EIN docs round-trip
  via base64. Tool descriptions written for AI agent reasoning. Total
  tool count 91 → 98.

  **CLI (`@sendly/cli` → 3.36.0):**
  New `sendly business-upgrade` topic with 6 subcommands (`preflight`,
  `start`, `status`, `cancel`, `resubmit`, `disposition`). Multipart
  upload via `--ein-doc <path>`. Hyphenated topic name avoids collision
  with the existing `sendly upgrade` self-updater.

  **Backend (server/routes.ts):**
  Customer endpoints (`/api/v1/workspaces/:id/upgrade*`,
  `/api/v1/verification/preflight`, `/api/v1/verification/best-prefill`)
  now use `cliAuthMiddleware` — accept ANY of session cookies, live
  API keys, or CLI tokens. Same ownership check inside each handler.

  ## Out of scope (next session — pattern is the same as Node):
  - Python SDK
  - Ruby SDK
  - Go SDK
  - Rust SDK
  - Java SDK
  - C# SDK
  - PHP SDK
  - Agent skill (`packages/agent-skills/skills/upgrading-business-entity`)
  - Divio four-quadrant docs
  - README updates per SDK

## 3.31.0

### Patch Changes

- Version bump for unified release. No Node SDK code changes — this release exists for parity with sibling SDKs that shipped fixes in this cycle (PHP doc/code mismatch, Ruby positional constructor, Rust + Java added `suggest_replies` / `suggestReplies`).

## 3.30.0

### Minor Changes

- `enterprise.workspaces.submitVerification(workspaceId, data)`: rewritten to match the actual API shape (camelCase top-level, nested `address`/`contact` objects, `entityType` + `brn`/`brnType`/`brnCountry` instead of `businessType`/`ein`). The previous shape didn't match the server endpoint.
- **Partial-update friendly:** for resubmits on existing workspaces, send only the fields you want to change — everything else is filled from the existing record. Hosted page URLs (`/biz/`, `/opt-in/`, `/legal/`) generated during provision are auto-preserved.
- `enterprise.workspaces.resubmitVerification(workspaceId, partialUpdates)`: convenience alias for resubmits — same as `submitVerification` but reads more naturally for one-field-change use cases.
- New `VerificationSubmitInput` exported type — type-safe payload shape with all fields documented.

### Server-side fixes paired with this release

- `/api/v1/enterprise/workspaces/:id/verification/submit` now returns specific missing-field errors (e.g. `"Missing required fields: website"`) instead of listing every required field whether present or not.
- Endpoint accepts both flat and `{ verification: {...} }` wrapped shapes (matches `/enterprise/provision`).
- `useCase` validation expanded from 23 entries to the full 43-value carrier use-case enum.

## 3.29.0

### Minor Changes

- `contacts.bulkMarkValid({ ids? | listId? })`: clear the invalid flag on many contacts at once (up to 10,000 per call). Escape hatch for when auto-mark misclassifies at scale.
- `WebhookEventType` gains four list-health literals: `contact.auto_flagged`, `contact.marked_valid`, `contacts.lookup_completed`, `contacts.bulk_marked_valid`. Subscribe to these to drive your server off webhook events instead of polling `/contacts`.
- New `ListHealthEventSource` exported type — frozen enum for the `source` field on auto-flag and mark-valid events (`send_failure | carrier_lookup | user_action | bulk_mark_valid`).
- `Contact` type gains `userMarkedValidAt` — when the user manually cleared an auto-flag. Carrier re-checks respect this timestamp and leave the contact clean.
- `CheckNumbersResponse` gains `alreadyRunning?: boolean` so the client knows when a rapid re-trigger was collapsed against an in-flight lookup.

## 3.28.0

### Minor Changes

- `contacts.markValid(id)`: clear the auto-exclusion flag on a contact.
- `contacts.checkNumbers({ listId?, force? })`: trigger a background carrier lookup that flags landlines and non-SMS-capable numbers before you send.
- `Contact` type gains `lineType`, `carrierName`, `lineTypeCheckedAt`, `invalidReason`, `invalidatedAt`. Field transform now accepts either snake_case or camelCase from the server defensively.

## 3.27.2

### Patch Changes

- [`343d1e2`](https://github.com/SendlyHQ/sendly/commit/343d1e2ba452e4280a386f29e56577d03eb8af11) Thanks [@sendly-live](https://github.com/sendly-live)! - Verify API contract fixes — server response fields, resend profile lookup, and broken non-Node SDKs.

  **Server fixes:**
  - `POST /verify/:id/check` now returns `remaining_attempts` on `invalid_code` errors (was missing — SDKs already typed it as expected)
  - `POST /verify/:id/resend` now respects verify profile settings (`code_length`, `timeout_secs`, `max_attempts`, `app_name`) instead of silently downgrading to defaults
  - `GET /verify/:id` and `GET /verify` (list) now return `app_name`, `template_id`, `profile_id`

  **SDK fixes (pre-existing bugs since launch):**
  - Ruby: rewritten — was sending camelCase params and fake fields (`channel`, `locale`, `expiresIn`, `metadata`), expected wrapper response server never sent
  - Rust: rewritten — same camelCase serde renames and wrapper response issues
  - C# (.NET): rewritten Models — `Phone` instead of `To`, fake fields, expected wrapper, missing `RemainingAttempts`
  - PHP: docblock cleanup — were documenting camelCase keys and fake fields

  **CLI:**
  - `verify list`/`status`: add missing optional fields (`app_name`, `template_id`, `profile_id`)
  - `verify list`: fix pagination shape mismatch, remove non-functional `--page`/`--offset` flags

  All response shapes now match the documented REST API. Verified live in production. 142 existing verifications unchanged.

## 3.27.0

### Minor Changes

- [`86a30de`](https://github.com/SendlyHQ/sendly/commit/86a30de1d43fafa7afb2601d17228f50ef1a3c08) Thanks [@sendly-live](https://github.com/sendly-live)! - AI features: conversation context API, auto-labeling rules, template generation.
  All 8 SDKs updated with getContext(), rules CRUD, templates.generate().
  MCP server: 29 tools, security hardened, v1.2.0.
  Enterprise dashboard: burn rate, segment breakdown, transaction log.
  CLI: natural language scheduling, interactive prompts, rules/events/context commands.
  Docs: full Divio-structured AI documentation with 9 sub-pages.

## 3.26.0

### Minor Changes

- Auto-label rules UI, natural language scheduling in CLI, interactive prompts for SMS send/schedule, MCP tool updates (29 tools), and documentation for Labels, Drafts, and AI Features.

## 3.25.0

### Minor Changes

- [`80ca04c`](https://github.com/SendlyHQ/sendly/commit/80ca04c91ba51f4c292c6373cd0325e890525a67) Thanks [@sendly-live](https://github.com/sendly-live)! - EIN/BRN document upload for verification, business page generation on provisioning, AI integration (badges, template generation, conversation summaries), verification document upload across all SDKs + CLI.

## 3.24.0

### Minor Changes

- [`6f2406e`](https://github.com/SendlyHQ/sendly/commit/6f2406e6da409798cef11ef18ccfc50302ab443d) Thanks [@sendly-live](https://github.com/sendly-live)! - Conversations API, AI intelligence, Labels, and Drafts across all SDKs.
  - Conversations: list, get, reply, update, close, reopen, markRead, suggestReplies, addLabels, removeLabel
  - AI classification (aiMetadata) on Message type — intent + sentiment on inbound messages
  - AI suggested replies — 2-3 tone-varied suggestions per conversation
  - Labels: create, list, delete — categorize conversations and messages
  - Drafts: create, list, get, update, approve, reject — human-in-the-loop message approval
  - CLI: `sendly conversations`, `sendly labels`, `sendly drafts` command groups
  - MCP Server: 25 tools (messaging, conversations, labels, drafts, OTP, account)

## 3.20.0

### Minor Changes

- [`bec79af`](https://github.com/SendlyHQ/sendly/commit/bec79af3df211f3dce5e5e43b8dabad6138b1c3d) Thanks [@sendly-live](https://github.com/sendly-live)! - Enterprise credits pool, SDK endpoint fixes, and security hardening
  - Added `enterprise.credits.get()` to retrieve pool balance
  - Added `enterprise.credits.deposit(amount, description)` to deposit credits into enterprise pool
  - Fixed credits endpoint paths across all 8 SDKs (`/credits/pool` → `/credits`)
  - Fixed CLI quota commands to use `monthlyMessageQuota` field (was incorrectly sending `monthlyLimit`)
  - Stripped webhook signing secret and invitation tokens from API responses

## 3.19.1

### Patch Changes

- [`c3c412c`](https://github.com/SendlyHQ/sendly/commit/c3c412c02c4f0d8b6ccee21d70add9c3a83c3220) Thanks [@sendly-live](https://github.com/sendly-live)! - Fix enterprise provision response types to match actual API response shape (workspace/key fields)

## 3.19.0

### Minor Changes

- [`ccd8f05`](https://github.com/SendlyHQ/sendly/commit/ccd8f05c0e7b9576ef38748ef7667b24e0d7db11) Thanks [@sendly-live](https://github.com/sendly-live)! - Add organization support to all SDKs with X-Organization-Id header, setOrganizationId() method, and SENDLY_ORG_ID environment variable fallback

## 3.18.2

### Patch Changes

- [`d14f11b`](https://github.com/SendlyHQ/sendly/commit/d14f11b67e076a050fc5c1d1f95c00b7078243b1) Thanks [@sendly-live](https://github.com/sendly-live)! - fix: webhook signature verification and payload parsing across all SDKs
  - All 7 non-Node SDKs now correctly verify webhook signatures using `timestamp.payload` HMAC format
  - Webhook payload parsing handles `data.object` nesting (with flat `data` fallback)
  - Added `livemode` field to WebhookEvent across all SDKs
  - Added `direction`, `organizationId`, `text`, `messageFormat` fields to WebhookMessageData
  - Backwards compatible: old 3-arg verify_signature() still works, message_id aliased to id
  - Documentation fixes: webhook payloads, signature verification, opt-out events, PHP imports, Java namespaces
  - Added 8 missing pages to docs search, updated llms.txt

## 3.18.1

### Patch Changes

- fix: webhook verification and payload parsing across all 7 non-Node SDKs (Python, PHP, Go, Ruby, Java, Rust, .NET)
  - Signature verification now uses `timestamp.payload` HMAC format matching server
  - Payload parsing handles `data.object` nesting with flat `data` fallback
  - Added `livemode`, `direction`, `organizationId`, `text`, `messageFormat` fields
  - Documentation: fixed webhook payloads, signature docs, opt-out events, PHP imports, Java namespaces
  - Added 8 missing pages to docs search, updated llms.txt

## 3.18.0

### Minor Changes

- Add MMS support for US/CA domestic messaging
  - New `media` resource for uploading images (JPEG, PNG, GIF up to 600KB)
  - `mediaUrls` parameter on `messages.send()` for sending MMS
  - New `--media-url` flag on `sendly sms send` CLI command
  - Supports up to 10 media attachments per message at 4 credits per MMS

## 3.17.0

### Minor Changes

- [`ecbc76c`](https://github.com/SendlyHQ/sendly/commit/ecbc76ccf9d86faf02df0d5a78787bf063e49cc8) Thanks [@sendly-live](https://github.com/sendly-live)! - Add structured error classification and automatic message retry
  - Messages that fail with transient errors (sending_failed, timeout, rate limit) now auto-retry up to 3 times with exponential backoff (30s, 2min, 8min)
  - New `errorCode` field classifies errors into 13 structured codes (E001-E013, E099)
  - New `retryCount` field tracks retry attempts
  - New "bounced" and "retrying" message statuses with badges across all UIs
  - All 8 SDKs updated with `retrying` status, `errorCode`, `retryCount` fields, and `message.retrying` webhook event
  - CLI: `webhooks listen` defaults now include `message.retrying`, trigger command supports it
  - v1 API responses include `error`, `errorCode`, `retryCount` for both list and single-message endpoints
  - No credit re-charge on retries — original deduction covers all attempts

## 3.16.0

### Minor Changes

- [`53f3a3c`](https://github.com/SendlyHQ/sendly/commit/53f3a3c1e291cb35ff235291a2e4942dfef40ded) Thanks [@sendly-live](https://github.com/sendly-live)! - Add credit transfer support to all SDKs and circuit breaker half-open recovery
  - All 8 SDKs now support `transferCredits()` / `transfer_credits()` for moving credits between workspaces
  - Circuit breaker auto-recovers after 5 minutes via half-open state
  - Manual circuit reset via API and dashboard UI
  - CLI version bump with credits transfer command

## 3.15.2

### Patch Changes

- [`5124b19`](https://github.com/SendlyHQ/sendly/commit/5124b19ddec4c927ee7b57abfb794dbb93575380) Thanks [@sendly-live](https://github.com/sendly-live)! - feat(sdks): add metadata support consistency across all SDKs
  - Add metadata field to BatchMessageItem for per-message metadata in batch operations
  - Add metadata to Python SDK request/response types and fix sync docstrings
  - Add metadata to PHP Message class
  - Add metadata to Ruby Message class with YARD docs
  - Add metadata usage examples to all SDK READMEs
  - Fix flaky Rust test for network errors

## 3.15.1

### Patch Changes

- [`a4d42ea`](https://github.com/SendlyHQ/sendly/commit/a4d42ea64f546a1267ee40d857f5447885a4bbf5) Thanks [@sendly-live](https://github.com/sendly-live)! - fix: pass metadata field through to API in send(), schedule(), and sendBatch() methods

## 3.13.1

### Patch Changes

- [`130551c`](https://github.com/SendlyHQ/sendly/commit/130551c66748e019970a352f2f09986f1d5253e3) Thanks [@sendly-live](https://github.com/sendly-live)! - CLI: Add contacts import, campaigns update/clone, contacts update, contacts lists get/update commands. Fix campaign preview and send display output to match API response fields. Fix contact list field mapping for snake_case API responses.

  Server: Add POST /api/v1/contacts/import endpoint for bulk CSV import with dedup. Fix campaign send route to pass isTestKey for sandbox mode. Fix campaign preview to return hasEnoughCredits: true for test keys.

## 3.13.0

### Minor Changes

- [`c2181c8`](https://github.com/SendlyHQ/sendly/commit/c2181c8f2a07e7d8b17e7262fcbc423c52f4b46c) Thanks [@sendly-live](https://github.com/sendly-live)! - SDK Feature Parity Update - Campaigns, Contacts & Template Clone

  ### Added

  **Server:**
  - Campaigns API v1: 10 endpoints with API key auth at `/api/v1/campaigns/*`
  - Contacts API v1: 13 endpoints at `/api/v1/contacts/*` and `/api/v1/contact-lists/*`
  - New scopes: `contacts:read`, `contacts:write`

  **Node.js SDK:**
  - Campaigns resource with full CRUD + send/schedule/cancel/clone
  - Contacts resource with full CRUD
  - Contact Lists sub-resource for list management
  - Template clone method (`templates.clone()`)
  - API key rotate and rename methods

  **CLI:**
  - 8 campaign commands: list, get, create, preview, send, schedule, cancel, delete
  - 9 contacts commands: list, get, create, delete + lists subcommands
  - Template clone command (`sendly templates clone <id>`)
  - Key rotate/rename commands

  ### All Other SDKs (Python, Ruby, Java, PHP, Go, Rust, .NET)
  - Campaigns resource with full CRUD + send/schedule/cancel/clone
  - Contacts resource with full CRUD
  - Contact Lists sub-resource for list management
  - Template clone method

  ### Fixed
  - **Campaign Builder Compliance**: Opted-out contacts are now ALWAYS excluded from campaigns (TCPA compliance)
  - **Draft State Restoration**: Campaign timezone is now properly restored when reopening drafts
  - DELETE endpoints now return 204 (no content) consistently across all SDKs

## 3.12.3

### Patch Changes

- [`d5e9722`](https://github.com/SendlyHQ/sendly/commit/d5e972221bb63febc6fb48978e15a5c0afd97f2b) Thanks [@sendly-live](https://github.com/sendly-live)! - ### Documentation & SDK Improvements

  **SDK Code Examples**
  - Added all 9 SDK variants (Node.js, Python, cURL, Go, PHP, Ruby, Java, C#, Rust) to API Reference Overview section
  - Fixed PHP SDK naming consistency: `Sendly\\SendlyClient` → `Sendly\\Sendly` across 25 code examples
  - Fixed Java SDK naming: `com.sendly.SendlyClient` → `com.sendly.Sendly` in 3 API key examples
  - Fixed Rust SDK naming: `sendly::SendlyClient` → `sendly::Sendly` in 1 example

  **CLI Updates**
  - Updated CLI version references from v3.6.0 to v3.12.2 in documentation
  - Fixed example output showing correct version number

  **Templates**
  - Fixed templates page category filtering (OTP, 2FA, Signup, Transaction, General filters now work correctly)
  - Server endpoints now properly return `category` field for preset templates

## 3.12.2

### Patch Changes

- [`3da909d`](https://github.com/SendlyHQ/sendly/commit/3da909d05c0d9b57cf9f31849f050f2f9f44ea44) Thanks [@sendly-live](https://github.com/sendly-live)! - Add Credits and API Key resources to SDKs
  - PHP SDK: Add Credits resource with balance, history, purchase methods
  - PHP SDK: Add ApiKey and CreditTransaction models
  - Python SDK: Improve type hints across types module
  - Minor fixes and improvements across Go, Rust, .NET SDKs

## 3.12.1

### Patch Changes

- [`6966b6e`](https://github.com/SendlyHQ/sendly/commit/6966b6e3588671d05360cbb2587311285add47c9) Thanks [@sendly-live](https://github.com/sendly-live)! - fix: SDK bug fixes for OTP verification and URL handling
  - C# SDK: Fix URL path construction - strip leading `/` to prevent paths becoming absolute and ignoring BaseAddress
  - PHP SDK: Fix OTP verify endpoint to use `to` instead of `phone` parameter
  - Ruby SDK: Fix OTP verify endpoint to use `to` instead of `phone` parameter
  - Rust SDK: Add serde rename for `phone` field to serialize as `to` in OTP requests
  - Documentation: Add ES module setup instructions for Node.js tutorials
  - Documentation: Fix Go import paths to use `github.com/SendlyHQ/sendly-go/v3/sendly`

## 3.12.0

### Minor Changes

- feat: add `bounced` message status for carrier rejection tracking

  **New Status: `bounced`**

  Messages that are permanently rejected by carriers (invalid numbers, landlines, blocked recipients) now return a dedicated `bounced` status instead of generic `failed`.

  ```typescript
  // MessageStatus type now includes 'bounced'
  type MessageStatus = "queued" | "sent" | "delivered" | "failed" | "bounced";

  // Check for bounced messages
  if (message.status === "bounced") {
    // Handle permanent delivery failure
    // Consider removing this number from your list
  }
  ```

  **Webhook Event: `message.bounced`**

  Subscribe to `message.bounced` events to detect carrier rejections in real-time:

  ```typescript
  await sendly.webhooks.create({
    url: "https://yourapp.com/webhook",
    events: ["message.delivered", "message.failed", "message.bounced"],
  });
  ```

  **When does a message bounce?**
  - Invalid or disconnected phone numbers
  - Numbers that cannot receive SMS (landlines, VoIP)
  - Carrier-level blocks or blacklists
  - Unallocated or unroutable numbers

  **All 8 SDKs Updated:**
  - Node.js: `MessageStatus` type includes `"bounced"`
  - Python: `MessageStatus.BOUNCED` enum value
  - Ruby: `STATUSES` includes `"bounced"`
  - Go: `MessageStatusBounced` constant
  - Rust: `MessageStatus::Bounced` variant
  - Java: `Message.STATUS_BOUNCED` constant
  - PHP: `Message::STATUS_BOUNCED` constant
  - .NET: `MessageStatus.Bounced` enum value

## 3.11.0

### Minor Changes

- [`687e717`](https://github.com/SendlyHQ/sendly/commit/687e717fa507dbfc45cf724241d443a1c55e5566) Thanks [@sendly-live](https://github.com/sendly-live)! - feat: add Hosted Verification Flow for simplified phone verification

  **New Feature: Hosted Verification Flow**

  Reduce phone verification integration from ~300 lines to ~20 lines with Sendly's hosted UI.

  **Node.js SDK:**

  ```javascript
  // Create session, redirect user to session.url
  const session = await sendly.verify.sessions.create({
    successUrl: "https://yourapp.com/verified",
    cancelUrl: "https://yourapp.com/signup",
    brandName: "YourApp",
    brandColor: "#f59e0b",
    metadata: { userId: "123" },
  });

  // After redirect, validate the token
  const result = await sendly.verify.sessions.validate({ token });
  if (result.valid) {
    console.log("Verified phone:", result.phone);
  }
  ```

  **CLI:**
  - No CLI changes in this release (hosted flow is web-based)

  **Also Updated (separate packages):**
  - Python SDK: `sendly.verify.sessions.create()` / `.validate()`
  - Go SDK: `client.Verify.Sessions.Create()` / `.Validate()`
  - Ruby SDK: `sendly.verify.sessions.create()` / `.validate()`
  - PHP SDK: `$sendly->verify->sessions->create()` / `->validate()`
  - Java SDK: `sendly.verify().sessions().create()` / `.validate()`
  - .NET SDK: `sendly.Verify.Sessions.CreateAsync()` / `.ValidateAsync()`
  - Rust SDK: `client.verify().sessions().create()` / `.validate()`

  **Security:**
  - Sessions expire in 30 minutes
  - Tokens are one-time use (48 hex chars, 192 bits entropy)
  - Tokens scoped to originating API key
  - HTTPS required for success_url (localhost allowed for dev)

## 3.8.2

### Patch Changes

- [`3384e3d`](https://github.com/SendlyHQ/sendly/commit/3384e3d2fd34bc38708408eed6e9eeddbcad4cc8) Thanks [@sendly-live](https://github.com/sendly-live)! - chore: migrate repository URLs to SendlyHQ organization

## 3.8.1

### Patch Changes

- fix: update marketing copy and documentation
  - Fix docs logo to use hexagon instead of lightning bolt
  - Fix docs right panel spacing
  - Remove misleading claims from landing page (fake metrics, inflated numbers)
  - Remove fake download/star counts from SDKs page
  - Fix about page - remove infrastructure provider mention
  - Consistent country count (40+) across all pages
  - Clarify API response time vs SMS delivery time

## 3.8.0

### Minor Changes

- [`a3cd711`](https://github.com/SendlyHQ/sendly/commit/a3cd711454b002d78c924e81421c9b129dbbb546) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - ## New Features
  - **Batch Preview (Dry Run)**: New `previewBatch()` method across all 8 SDKs to validate batch messages before sending - returns per-country credit breakdown, blocked messages, and validation errors without consuming credits
  - **Programmatic API Key Management**: New `createApiKey()` and `revokeApiKey()` methods across all 8 SDKs for full API key lifecycle management
  - **Webhook Event Discovery**: New `listEventTypes()` method (Java, PHP, Rust, .NET) to enumerate available webhook event types

  ## Bug Fixes
  - **Endpoint Path Corrections**: Fixed incorrect API paths in PHP, Rust, and .NET SDKs (`/account/api-keys` → `/account/keys`)
  - **Java SDK Completeness**: Added 4 missing methods to Java `AccountResource` (`getApiKey`, `getApiKeyUsage`, `createApiKey`, `revokeApiKey`)
  - **API Key Retrieval**: Added `getApiKey()` and `getApiKeyUsage()` to PHP, Rust, and .NET SDKs for parity with Node/Python/Ruby/Go

  ## Documentation
  - Updated all 8 SDK READMEs with comprehensive examples for new methods
  - Fixed outdated version numbers in installation examples (Java: 3.0.1→3.7.0, Rust: 0.9.5→3.7.0, .NET: 1.0.5→3.7.0)
  - Security audit passed: all code examples use placeholder API keys (`sk_live_v1_xxx`)

## 3.6.0

### Minor Changes

- feat: WebSocket-based CLI webhook listener

  **CLI Changes:**
  - `sendly webhooks listen` now uses WebSocket instead of localtunnel
  - Real-time event delivery (no more 2-second polling delay)
  - No third-party tunnel dependencies
  - Events are HMAC-SHA256 signed

  **New Command:**
  - `sendly trigger <event>` - Send test webhook events to your listener
  - Supported events: message.sent, message.delivered, message.failed, message.bounced, message.received

  **Example:**

  ```bash
  # Terminal 1
  sendly webhooks listen --forward http://localhost:3000/webhook

  # Terminal 2
  sendly trigger message.delivered
  ```

## 3.5.4

### Patch Changes

- [`17e3435`](https://github.com/SendlyHQ/sendly/commit/17e343517764981741cfbae521cf5a5251895d36) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - ## Critical Bug Fixes

  ### Toll-Free Verification Status
  - Fixed: Carrier returns `"Verified"` status but code only checked for `"approved"`
  - Impact: Toll-free verified users can now send SMS correctly

  ### SDK Fixes
  - Node SDK: Fixed `messageType` parameter not being sent in API requests
  - Python SDK: Added missing `message_type` parameter

  ### API & Dashboard
  - Added `GET /api/v1/credits` endpoint for SDK compatibility
  - Dashboard live mode now properly rejects sandbox test numbers

  ### Documentation
  - All 8 SDK READMEs updated with schedule, batch, webhooks, account docs
  - Fixed URL inconsistencies in API documentation

## 3.5.3

### Patch Changes

- [`19bad0a`](https://github.com/SendlyHQ/sendly/commit/19bad0a44fef3ebbffe1478cd3c736d5e845cd1d) - ## Documentation Improvements

  ### New: Going Live Guide
  - Added `/docs/going-live` page with step-by-step verification flow
  - Explains International (instant) vs US/Canada (toll-free) vs Global options
  - Documents why live keys require credits

  ### CLI Environment Switching
  - Added `sendly config set environment live/test` documentation
  - Replaces confusing `testMode true/false` with clearer environment switching

  ### Sandbox Testing
  - Unified all sandbox test numbers to `+1500555xxxx` pattern
  - Added missing `+15005550006` (carrier violation) to docs
  - Fixed descriptions: "Queue full error" for `+15005550003`

  ### API Reference
  - Fixed endpoint paths: `/api/messages` → `/api/v1/messages`
  - Added Sender ID logic explanation (international vs US/CA behavior)
  - Added CSV format documentation for batch messages

  ### SDK READMEs
  - All 8 SDKs updated with consistent sandbox numbers
  - Fixed Go SDK path: `github.com/SendlyHQ/sendly-go`
  - Fixed domain references: `sendly.dev` → `sendly.live`

## 3.5.2

### Patch Changes

- [`b503f48`](https://github.com/SendlyHQ/sendly/commit/b503f48140b00a4d4bc3cf5227a7c96baa1b36b1) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - Improved error handling and authentication fixes

  ### CLI Improvements
  - **API Key Required Errors**: When using CLI session tokens for operations that require an API key (like sending messages), the CLI now displays a clear error with instructions on how to set up an API key
  - **Login Code Paste Fix**: Fixed an issue where pasting login codes with hyphens (e.g., `8FV3-PAT2`) would fail validation. Codes can now be pasted directly from the terminal

  ### SDK Updates
  - **Node.js**: Added `api_key_required` to recognized authentication error codes
  - **Python**: Added `api_key_required` to recognized authentication error codes

  ### Security
  - CLI session tokens are now explicitly rejected for message sending operations, enforcing the use of proper API keys with audit trails

## 3.4.0

### Minor Changes

- feat: Add messageType parameter for SMS compliance

  All SDKs now support `messageType` parameter for SMS compliance handling:
  - **Marketing** (default): Subject to quiet hours restrictions (8am-9pm recipient local time)
  - **Transactional**: 24/7 delivery for OTPs, order confirmations, appointment reminders

  ### API Changes

  **Send Message:**

  ```javascript
  // Node.js
  await sendly.messages.send('+1234567890', 'Your code is 123456', { messageType: 'transactional' });

  // CLI
  sendly sms send --to +1234567890 --text "Your code is 123456" --type transactional
  ```

  **Batch Send:**

  ```javascript
  await sendly.messages.sendBatch(["+1...", "+2..."], "Sale!", {
    messageType: "marketing",
  });
  ```

  **Schedule:**

  ```javascript
  await sendly.messages.schedule("+1234567890", "Reminder", new Date(), {
    messageType: "transactional",
  });
  ```

  ### SDK Updates

  All 8 SDKs updated with `messageType` support:
  - Node.js: `messageType` option in send/batch/schedule
  - Python: `message_type` parameter
  - Ruby: `message_type:` keyword argument
  - Go: `MessageType` field in request structs
  - PHP: `$messageType` parameter
  - Java: `messageType()` builder method
  - .NET: `MessageType` property
  - Rust: `message_type` field with `MessageType` enum

  ### Compliance Features
  - SHAFT content filtering (Sex, Hate, Alcohol, Firearms, Tobacco/Cannabis)
  - Quiet hours enforcement for 48 countries with timezone detection
  - US state-specific rules (FL, OK, WA, CT have stricter hours)
  - Automatic rescheduling option for quiet hours violations

## 3.1.0

### Minor Changes

- Add webhook mode filtering support

  **Node SDK:**
  - Added `WebhookMode` type (`'all' | 'test' | 'live'`)
  - Added `mode` parameter to `CreateWebhookOptions` and `UpdateWebhookOptions`
  - Added `mode` property to `Webhook` type
  - Webhooks can now filter events by mode:
    - `all`: Receive all events (default)
    - `test`: Receive only sandbox/test events
    - `live`: Receive only production events (requires business verification)

  **CLI:**
  - Added `--mode` flag to `sendly webhooks create` command
  - Added `--mode` flag to `sendly webhooks update` command
  - Mode is now displayed in `sendly webhooks list` and `sendly webhooks get` output

## 3.0.0

### Patch Changes

- [`c5a261b`](https://github.com/SendlyHQ/sendly/commit/c5a261b8306e53be9d0cf37cd35827f1ec709817) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - feat: complete CLI authentication system with OAuth device flow and secure onboarding

  ## 🔐 Major CLI Authentication Overhaul

  This release introduces a **complete CLI authentication system** with enterprise-grade security and user experience.

  ### ✨ New Features

  **CLI Authentication System:**
  - OAuth device flow for secure browser-based authentication
  - CLI session tokens with 7-day expiration
  - Progressive permission system (CLI sessions → API keys)
  - CLI-first onboarding with strict collision detection

  **Developer Experience:**
  - `sendly login` - Secure browser-based authentication
  - `sendly onboarding --dev-mode` - Quick development setup
  - Automatic API key creation for immediate productivity
  - Clear error messages and upgrade paths

  **Security & Protection:**
  - CLI sessions limited to test SMS numbers only
  - Strict blocking prevents duplicate onboarding attempts
  - Test SMS sandbox (`+15005550000`, etc.) for development
  - Real SMS requires business verification and live API keys

  ### 🛠 Technical Implementation

  **Authentication Architecture:**
  - Dual authentication: Clerk sessions (UI) + CLI tokens (CLI)
  - CLI tokens: `cli_` prefix with base64-encoded JWT payload
  - API key compatibility maintained (`sk_test_` / `sk_live_`)
  - Enhanced middleware supporting both authentication methods

  **API Endpoints:**
  - `POST /api/cli/auth/device` - Initiate device authorization
  - `GET /api/cli/auth/validate-code` - Validate device codes
  - `POST /api/cli/auth/verify` - User authorization
  - `POST /api/cli/auth/token` - Token exchange
  - `POST /api/cli/quick-start` - Development environment setup

  ### 🧪 Comprehensive Testing

  **Test Suite (431+ test cases):**
  - Unit tests for CLI token validation
  - Integration tests for OAuth device flow
  - Edge case testing (race conditions, malicious inputs)
  - SMS protection verification
  - Manual testing scripts for end-to-end flows

  ### 🔧 Database Changes

  **Schema additions:**

  ```typescript
  cliOnboardingCompleted: boolean("cli_onboarding_completed").default(false);
  source: text("source").default("manual"); // "cli_quickstart", "manual", "onboarding"
  ```

  ### ⚡ Migration Guide

  **For existing users:**
  - No breaking changes to existing API keys or authentication
  - CLI authentication is additive - existing flows preserved
  - Users can choose between web onboarding or CLI quick-start

  **For new users:**
  - `sendly login` for authentication
  - `sendly onboarding --dev-mode` for instant development setup
  - Automatic guidance to production verification when needed

  ### 🚨 Breaking Changes
  - CLI now requires authentication before use
  - Previous unauthenticated CLI usage no longer supported
  - `sendly login` must be run before other commands

  ### 📈 Benefits
  - **Faster developer onboarding** - 2 minutes to production-ready development
  - **Enhanced security** - No more API key copy-paste from browser
  - **Better UX** - Progressive permissions with clear upgrade paths
  - **Safer testing** - Automatic test SMS protection
  - **Production ready** - Enterprise-grade authentication flow

  This release establishes Sendly CLI as a **world-class developer tool** with security, usability, and scalability at its core.

## 2.3.0

### Minor Changes

- [`ed8ebb5`](https://github.com/SendlyHQ/sendly/commit/ed8ebb5ede1ba9ba624906e8ce348711a2b513ea) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - Complete webhook system implementation with full SDK and CLI support.

  **🚀 New Features:**

  **Node.js SDK:**
  - Fixed critical webhook path bug that caused 404 errors on all webhook endpoints
  - All 10 webhook methods now work correctly with proper `/api/v1/webhooks` paths

  **CLI:**
  - Added complete webhook command suite (7 new commands):
    - `sendly webhooks create` - Create webhooks with URL, events, and description
    - `sendly webhooks get <id>` - View webhook details and status
    - `sendly webhooks delete <id>` - Delete webhooks with confirmation
    - `sendly webhooks test <id>` - Send test events and view responses
    - `sendly webhooks deliveries <id>` - View delivery history and failed attempts
    - `sendly webhooks update <id>` - Update webhook URL, events, or settings
    - `sendly webhooks rotate-secret <id>` - Rotate webhook secrets with grace period

  **Improvements:**
  - Full feature parity between CLI and web dashboard
  - Comprehensive error handling and user-friendly output
  - JSON mode support for all webhook commands
  - Interactive confirmation prompts for destructive operations
  - Colored terminal output with status indicators

  This completes the webhook ecosystem with production-ready tools across all platforms.

## 2.2.0

### Major Changes

- [`18380b7`](https://github.com/SendlyHQ/sendly/commit/18380b7f6f4fa043d85204e0d6477ef72860e750) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - ## Version Alignment

  Bump all SDKs to v2.2.0 to align version numbers across all registries.

  ### Why 2.2.0?

  Some registries had higher version numbers from earlier manual publishes:
  - RubyGems: 1.5.1
  - Packagist: 2.1.0

  By releasing 2.2.0 across all 8 SDKs, we ensure:
  - Consistent version numbers everywhere
  - Clear indication of the "latest" version
  - Simplified documentation and support

  ### No Breaking Changes

  Despite the major version bump, this release contains no breaking changes from 1.1.0. The version bump is purely for registry alignment.

## 1.1.0

### Minor Changes

- [`3fdfec0`](https://github.com/SendlyHQ/sendly/commit/3fdfec09413fd09a8ceb6cd793c35f851fb43db7) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - ## Comprehensive SDK Alignment

  ### API Consistency
  - Fixed webhook API response to use consistent snake_case naming convention (REST API standard)
  - All delivery stats fields now use snake_case: `total_deliveries`, `successful_deliveries`, `success_rate`, `last_delivery_at`

  ### Node SDK
  - Added transformation layer to convert snake_case API responses to camelCase SDK types
  - Added `WebhooksResource` with full CRUD operations, test, rotate secret, and delivery management
  - Added `AccountResource` with credits, transactions, and API key management
  - Fixed Message type: removed invalid "sending" status, added `direction`, `senderType`, `telnyxMessageId`, `warning`, `senderNote` fields

  ### All SDKs Updated (8 languages)

  The following SDKs have been updated with consistent types, webhook management, and account resources:
  - **Node SDK** (`@sendly/node`) - TypeScript
  - **Python SDK** (`sendly`) - PyPI
  - **Go SDK** (`sendly`) - pkg.go.dev
  - **Ruby SDK** (`sendly`) - RubyGems
  - **Java SDK** (`com.sendly`) - Maven Central
  - **PHP SDK** (`sendly/sendly`) - Packagist
  - **.NET SDK** (`Sendly`) - NuGet
  - **Rust SDK** (`sendly`) - crates.io

  ### New Features Across All SDKs
  - `webhooks.create()` - Create webhook with events subscription
  - `webhooks.list()` - List all webhooks
  - `webhooks.get(id)` - Get webhook by ID
  - `webhooks.update(id, options)` - Update webhook settings
  - `webhooks.delete(id)` - Delete webhook
  - `webhooks.test(id)` - Test webhook endpoint
  - `webhooks.rotateSecret(id)` - Rotate webhook secret
  - `webhooks.listDeliveries(id)` - List delivery attempts
  - `account.get()` - Get account information
  - `account.credits()` - Get credit balance
  - `account.transactions()` - List credit transactions
  - `account.apiKeys()` - List API keys
  - `account.createApiKey(name)` - Create new API key
  - `account.revokeApiKey(id)` - Revoke API key

  ### Type Fixes
  - MessageStatus: Removed invalid "sending" status (only: queued, sent, delivered, failed)
  - Message: Added direction, senderType, telnyxMessageId, warning, senderNote fields
  - Webhook: All stats fields use consistent snake_case
  - Credits: Added availableBalance field, ensured numeric types

## 1.0.8

### Patch Changes

- [`8de8872`](https://github.com/SendlyHQ/sendly/commit/8de887212e68645abeb53f33992ba62087aba711) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - fix: correct API path construction to avoid path duplication

## 1.0.7

### Patch Changes

- [`8917c36`](https://github.com/SendlyHQ/sendly/commit/8917c36e8d8e303261f5c27c0809c0d5554e1b03) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - fix: SDK consistency fixes - base URLs, BatchStatus enums, and versions

  **Critical Fixes:**
  - Node.js/Python SDK base URL: `/api` → `/api/v1` (was causing 404 errors)

  **BatchStatus Enum Alignment (matches server):**
  - Rust/Go/.NET/Java: `partially_completed` → `partial_failure`
  - Node.js/Python: Added missing `failed` status

  **Version Alignment:**
  - All SDKs now use version 1.0.5 in VERSION constants and User-Agent headers

## 1.0.6

### Patch Changes

- [`d39d1e9`](https://github.com/SendlyHQ/sendly/commit/d39d1e975e05e3608a9e2c271febe5db5bb4921c) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - fix: complete SDK release pipeline automation
  - Fixed Ruby SDK Gemfile.lock frozen mode issue
  - Fixed .NET SDK project paths and skipped failing tests
  - Fixed PHP SDK versioning for Packagist compatibility
  - Added version tagging to SDK sync workflow
  - Configured Packagist webhook for auto-updates

## 1.0.5

### Patch Changes

- [`5441597`](https://github.com/SendlyHQ/sendly/commit/544159770fd326b095fe1c55b0a9507d21fb4297) Thanks [@SendlyHQ](https://github.com/SendlyHQ)! - chore: verify automated SDK release pipeline

  This is a test release to verify the full automated SDK release pipeline works end-to-end:
  - npm: @sendly/node, @sendly/cli
  - PyPI: sendly
  - RubyGems: sendly
  - crates.io: sendly
  - NuGet: Sendly
  - Maven Central: live.sendly:sendly-java
  - Go: github.com/SendlyHQ/sendly-go
  - Packagist: sendly/sendly-php
  - Homebrew: SendlyHQ/tap/sendly

## 1.0.4

### Patch Changes

- chore: sync all SDK versions

## 1.0.3

### Patch Changes

- fix: improve release workflow reliability for Java and .NET SDKs

## 1.0.2

### Patch Changes

- Release pipeline improvements and bug fixes

## 1.0.1

### Patch Changes

- ## URL State Management & Shareable Links

  Added comprehensive URL state management for shareable links across the platform:

  ### New Features
  - **Shareable URLs**: All key pages now support URL query parameters for sharing specific views
  - **Copy Link Button**: Easy-to-use button appears when URL has meaningful state
  - **Scroll-to-Top**: Smooth navigation with automatic scroll on route changes

  ### Pages with Shareable URLs
  - `/pricing?credits=5500` - Share specific pricing tier
  - `/sdks?sdk=python` - Link to specific SDK
  - `/docs/*#section-id` - Anchor links to doc sections
  - `/changelog?category=api&search=webhook` - Share filtered changelog
  - `/messages?tab=scheduled&status=sent` - Share message filters
  - `/webhooks?id=wh_xxx` - Deep link to specific webhook

  ### Developer Experience
  - New `useUrlState` hook for easy URL state management
  - Browser back/forward navigation works correctly
  - URLs stay clean (default values omitted)

  This prepares the platform for future team collaboration features.
