/**
 * Sendly Node.js SDK
 *
 * Official SDK for the Sendly SMS API.
 *
 * @example
 * ```typescript
 * import Sendly from '@sendly/node';
 *
 * const sendly = new Sendly('sk_live_v1_your_api_key');
 *
 * // Send an SMS
 * const message = await sendly.messages.send({
 *   to: '+15551234567',
 *   text: 'Hello from Sendly!'
 * });
 *
 * console.log(`Message sent: ${message.id}`);
 * ```
 *
 * @packageDocumentation
 */

// Main client
export { Sendly, Sendly as default } from "./client";

// Types - Messages
export type {
  SendlyConfig,
  SendMessageRequest,
  Message,
  MessageStatus,
  MessageType,
  SenderType,
  ListMessagesOptions,
  MessageListResponse,
  ScheduleMessageRequest,
  ScheduledMessage,
  ScheduledMessageStatus,
  ListScheduledMessagesOptions,
  ScheduledMessageListResponse,
  CancelledMessageResponse,
  BatchMessageItem,
  BatchMessageRequest,
  BatchMessageResult,
  BatchStatus,
  BatchMessageResponse,
  BatchSendResponse,
  BatchSummary,
  BatchPreviewItem,
  BatchPreviewResponse,
  ListBatchesOptions,
  BatchListResponse,
  SendGroupMessageRequest,
  GroupMessageResponse,
  GroupRecipient,
  EnhanceMessageRequest,
  EnhanceMessageResponse,
  ApiErrorResponse,
  ApiFieldError,
  SendlyErrorCode,
  RateLimitInfo,
  PricingTier,
  IdempotentRequestOptions,
} from "./types";

// Types - WhatsApp (send)
export type {
  MessageChannel,
  SendWhatsAppMessageRequest,
  WhatsAppTemplateSendParams,
  WhatsAppTemplateButtonVariables,
  WhatsAppMessageKind,
  WhatsAppMessageCategory,
  WhatsAppMessageDetails,
  WhatsAppSmsFallback,
  WhatsAppMessage,
} from "./types";

// Types - WhatsApp (signup, senders, templates, window)
export type {
  WhatsAppSignupStatus,
  WhatsAppVerificationMethod,
  StartWhatsAppSignupRequest,
  AddWhatsAppNumberRequest,
  WhatsAppSignupSession,
  WhatsAppSignup,
  WhatsAppSenderStatus,
  WhatsAppSender,
  WhatsAppSendersList,
  WhatsAppSenderProfile,
  UpdateWhatsAppSenderProfileRequest,
  WhatsAppProfilePhotoOptions,
  WhatsAppCommand,
  WhatsAppConversationalComponents,
  UpdateWhatsAppConversationalComponentsRequest,
  UpdateWhatsAppCallingRequest,
  WhatsAppCallingSettings,
  WhatsAppTemplateCategory,
  WhatsAppTemplateStatus,
  WhatsAppTemplateButton,
  CreateWhatsAppTemplateRequest,
  UpdateWhatsAppTemplateRequest,
  WhatsAppTemplate,
  WhatsAppTemplateListResponse,
  WhatsAppTemplateDeletedResponse,
  WhatsAppWindowOptions,
  WhatsAppWindow,
} from "./resources/whatsapp";

// Types - RCS (send)
export type {
  SendRcsMessageRequest,
  RcsSuggestion,
  RcsReplySuggestion,
  RcsActionSuggestion,
  RcsCardOrientation,
  RcsCardParams,
  RcsMessageKind,
  RcsMessageDetails,
  RcsFallbackDetails,
  RcsFallbackReason,
  RcsSentMessage,
  RcsFallbackMessage,
  RcsMessage,
} from "./types";

// Types - RCS (agents, capability)
export type {
  RcsAgentStatus,
  RcsAgent,
  RcsAgentListResponse,
  RcsCapabilityOptions,
  RcsCapability,
} from "./resources/rcs";

// Types - RCS (registration)
export type {
  RcsCustomerStage,
  RcsReviewStatus,
  RcsLegalEntityType,
  RcsOrganizationType,
  RcsAgentUseCase,
  RcsInteractionType,
  RcsOptInMethodType,
  RcsBrandAddressInput,
  RcsBrandContactInput,
  RcsBrandInput,
  RcsAgentPhoneContactInput,
  RcsAgentWebsiteContactInput,
  RcsAgentEmailContactInput,
  RcsAgentBasicsInput,
  RcsInteractionInput,
  RcsOptInMethodInput,
  RcsConsentSettingsInput,
  RcsCampaignInput,
  RcsTestingInput,
  CreateRcsAgentRequest,
  UpdateRcsAgentRequest,
  RcsTestDeviceInput,
  RcsRequestLaunchRequest,
  RcsBrandAddress,
  RcsBrandContact,
  RcsBrand,
  RcsTestDevice,
  RcsAgentBasics,
  RcsAgentDetail,
  RcsRegistration,
  RcsDossierSource,
  RcsBusinessVerification,
  RcsDossier,
  RcsBrandResponse,
  RcsAgentResponse,
  RcsAgentDetailResponse,
  RcsTestDeviceListResponse,
  RcsAgentReviewResponse,
} from "./resources/rcs";

// Types - Voice calls
export type {
  Call,
  CallStatus,
  CallDirection,
  CallKind,
  CallChannel,
  CallHandledBy,
  CallBilling,
  CallRecordingStatus,
  CallHangupClass,
  CallEndReason,
  CallTranscriptLine,
  CallTransfer,
  CallForwarding,
  CallTransferFailureReason,
  CallConnect,
  CallConnectTarget,
  CallJoin,
  ClickToCallRequest,
  ScheduleCallRequest,
  HumanCall,
  TransferCallRequest,
  CallConsent,
  CallConsentType,
  CreateCallRequest,
  ListCallsOptions,
  CallListResponse,
  CallRecording,
  CallSummary,
  CallSummaryStatus,
  CallSummarySentiment,
  CallHandover,
} from "./resources/calls";

// Types - Voice configuration (numbers, agents, voices)
export type {
  VoiceMode,
  VoiceNumber,
  VoiceNumberEmergencyAddress,
  VoiceNumberRates,
  EmergencyAddress,
  RegisterEmergencyAddressRequest,
  UpdateVoiceNumberRequest,
  VoiceNumberListResponse,
  VoiceAgent,
  VoiceAgentWithSecret,
  TestVoiceAgentRequest,
  VoiceAgentTest,
  VoiceAgentTestOutcome,
  VoiceAgentTestStep,
  VoiceAgentTools,
  VoiceAgentKind,
  VoiceAgentConnection,
  VoiceAgentCustomLlmConnection,
  VoiceAgentSipConnection,
  VoiceAgentWebSocketConnection,
  VoiceAgentConnectionInput,
  VoiceAgentCustomLlmConnectionInput,
  VoiceAgentSipConnectionInput,
  VoiceAgentWebSocketConnectionInput,
  SipTransport,
  SipMediaEncryption,
  WebSocketAudioFormat,
  CreateVoiceAgentRequest,
  UpdateVoiceAgentRequest,
  VoiceAgentListResponse,
  DeletedVoiceAgent,
  Voice,
  VoiceListResponse,
  VoiceDoNotCallSource,
  VoiceDoNotCallEntry,
  ListVoiceDoNotCallOptions,
  VoiceDoNotCallListResponse,
  AddVoiceDoNotCallRequest,
  RemovedVoiceDoNotCallEntry,
  VoiceForwarding,
  VoiceForwardingCallerId,
  SetVoiceForwardingRequest,
  VoiceAgentHandover,
  VoiceAgentHandoverInput,
  VoiceCallSummarySettings,
} from "./resources/voice";

// Types - Embed (Sendly components inside your app)
export type {
  EmbedComponent,
  EmbedAppearance,
  EmbedRadius,
  EmbedThemeInput,
  EmbedTheme,
  CreateEmbedSessionRequest,
  EmbedSession,
} from "./resources/embed";

// Types - Links (URL shortening)
export type {
  CreateShortLinkRequest,
  ShortLink,
  ListShortLinksOptions,
  ShortLinkListItem,
  ShortLinkListResponse,
  ShortLinkDisabledResponse,
} from "./types";

// Types - Media
export type { MediaFile, MediaUploadOptions } from "./types";

// Types - Webhooks
export type {
  WebhookEventType,
  ListHealthEventSource,
  CircuitState,
  DeliveryStatus,
  Webhook,
  WebhookCreatedResponse,
  CreateWebhookOptions,
  UpdateWebhookOptions,
  WebhookDelivery,
  WebhookTestResult,
  WebhookTestDelivery,
  WebhookSecretRotation,
  WebhookEventTypeDetail,
  WebhookRecoveryPreview,
  WebhookRecoveryPreviewOptions,
} from "./types";

// Types - Short codes
export type {
  ShortCode,
  ShortCodeIssue,
  ShortCodeDocument,
  ShortCodeApplication,
  ShortCodeApplicationView,
  ShortCodePrefill,
  ShortCodeStatus,
  ShortCodeReviewStatus,
  ShortCodeApplicationInput,
  ShortCodeSubmitInput,
  ShortCodePreflight,
  ShortCodeBilling,
  ShortCodeListBilling,
  ShortCodeLease,
  ShortCodeLeasePastDue,
  ShortCodeLeaseState,
  ShortCodeCharge,
  ShortCodeSetupFeeStatus,
} from "./types";

// Types - Account & Credits
export type {
  Account,
  Credits,
  CreditTransaction,
  ApiKey,
  ApiKeyUsage,
  RotatedApiKey,
  RotateApiKeyResponse,
} from "./types";

// Types - Verify (OTP)
export type {
  VerificationStatus,
  VerificationDeliveryStatus,
  SendVerificationRequest,
  SendVerificationResponse,
  CheckVerificationRequest,
  CheckVerificationResponse,
  Verification,
  ListVerificationsOptions,
  VerificationListResponse,
  VerifySessionStatus,
  CreateVerifySessionRequest,
  VerifySession,
  ValidateSessionTokenRequest,
  ValidateSessionTokenResponse,
} from "./types";

// Types - Templates
export type {
  TemplateVariable,
  TemplateStatus,
  Template,
  CreateTemplateRequest,
  UpdateTemplateRequest,
  TemplateListResponse,
  TemplatePreview,
} from "./types";

// Types - Campaigns
export type {
  CampaignStatus,
  Campaign,
  CreateCampaignRequest,
  UpdateCampaignRequest,
  ScheduleCampaignRequest,
  CampaignPreview,
  CampaignSendResult,
  ListCampaignsOptions,
  CampaignListResponse,
} from "./types";

// Types - Contacts
export type {
  Contact,
  ContactList,
  CreateContactRequest,
  OptInMethod,
  UpdateContactRequest,
  CreateContactListRequest,
  UpdateContactListRequest,
  ListContactsOptions,
  ContactListResponse,
  ContactListsResponse,
  ImportContactItem,
  ImportContactsRequest,
  ImportContactsError,
  ImportContactsResponse,
  CheckNumbersResponse,
  BulkMarkValidOptions,
  BulkMarkValidResponse,
} from "./types";

// Types - Enterprise
export type {
  EnterpriseAccount,
  GetEnterpriseAccountOptions,
  EnterpriseWorkspaceSummary,
  EnterpriseWorkspace,
  ListEnterpriseWorkspacesOptions,
  EnterpriseWorkspaceList,
  EnterpriseWorkspaceCompactList,
  EnterpriseWorkspacesSummary,
  EnterpriseWorkspaceDetail,
  CreateWorkspaceOptions,
  ProvisionWorkspaceOptions,
  ProvisionWorkspaceResult,
  ProvisionVerificationOverrides,
  VerificationEntityType,
  InheritVerificationResult,
  TransferCreditsOptions,
  TransferCreditsResult,
  CreateKeyOptions,
  CreatedApiKey,
  WorkspaceCredits,
  EnterpriseWebhook,
  EnterpriseWebhookSecretRotation,
  EnterpriseWebhookTestResult,
  AnalyticsOverview,
  MessageAnalyticsDataPoint,
  MessageAnalytics,
  DeliveryAnalyticsItem,
  CreditAnalyticsDataPoint,
  CreditAnalytics,
  AnalyticsPeriod,
  OptInPage,
  CreateOptInPageOptions,
  CreateOptInPageResult,
  UpdateOptInPageOptions,
  WorkspaceWebhook,
  SetWorkspaceWebhookOptions,
  SetWorkspaceWebhookResult,
  SuspendWorkspaceOptions,
  SuspendWorkspaceResult,
  ResumeWorkspaceResult,
  AutoTopUpSettings,
  UpdateAutoTopUpOptions,
  OptOutSharingSettings,
  BillingBreakdownOptions,
  WorkspaceBillingItem,
  BillingBreakdown,
  BulkProvisionWorkspace,
  BulkProvisionResultItem,
  BulkProvisionResult,
  DnsRecord,
  SetCustomDomainResult,
  SendInvitationOptions,
  Invitation,
  QuotaSettings,
  UpdateQuotaOptions,
  GenerateBusinessPageOptions,
  GenerateBusinessPageResponse,
  AgentBusinessDetails,
  OnboardAgentOptions,
  AgentOnboarding,
  AgentOnboardingStatus,
  AgentOnboardingStep,
  AgentOnboardingStepName,
  AgentOnboardingStepStatus,
} from "./types";

// Types - Conversations
export type {
  ConversationStatus,
  Conversation,
  ListConversationsOptions,
  ConversationListResponse,
  ConversationWithMessages,
  GetConversationOptions,
  UpdateConversationRequest,
  ReplyToConversationRequest,
  SuggestedReply,
  SuggestRepliesResponse,
  Label,
  LabelListResponse,
  CreateLabelRequest,
  AddLabelsRequest,
  DraftStatus,
  MessageDraft,
  CreateDraftRequest,
  UpdateDraftRequest,
  DraftListResponse,
  ListDraftsOptions,
} from "./types";

// Types - Numbers
export type {
  NumberCountry,
  ListNumberCountriesResponse,
  AvailableNumber,
  ListAvailableNumbersOptions,
  ListAvailableNumbersResponse,
  OwnedNumber,
  ListNumbersResponse,
  BuyNumberRequest,
  BuyNumberStatus,
  NumberBuyAction,
  BuyNumberResponse,
  UpdateNumberRequest,
  ReleaseNumberResponse,
} from "./resources/numbers";

// Types - 10DLC
export type {
  TenDlcBrandStatus,
  TenDlcBrand,
  TenDlcBrandListResponse,
  TenDlcBrandResponse,
  CreateTenDlcBrandRequest,
  TenDlcThroughputTier,
  TenDlcThroughput,
  TenDlcQualifyResult,
  TenDlcQualifyResponse,
  TenDlcCampaignStatus,
  TenDlcCampaign,
  TenDlcCampaignListResponse,
  TenDlcCampaignResponse,
  CreateTenDlcCampaignRequest,
  TenDlcAssignmentStatus,
  TenDlcAssignment,
  TenDlcAssignmentResponse,
  TenDlcAssignmentListResponse,
} from "./resources/tendlc";

// Constants
export {
  CREDITS_PER_SMS,
  SUPPORTED_COUNTRIES,
  ALL_SUPPORTED_COUNTRIES,
  SANDBOX_TEST_NUMBERS,
  MAX_BATCH_MESSAGES,
} from "./types";

// Errors
export {
  SendlyError,
  AuthenticationError,
  RateLimitError,
  InsufficientCreditsError,
  ValidationError,
  NotFoundError,
  NetworkError,
  TimeoutError,
} from "./errors";

// Utilities (for advanced usage)
export {
  validatePhoneNumber,
  validateMessageText,
  validateSenderId,
  getCountryFromPhone,
  isCountrySupported,
  calculateSegments,
} from "./utils/validation";

// Webhooks
export {
  Webhooks,
  WebhookSignatureError,
  verifyWebhookSignature,
  verifyEnterpriseWebhookSignature,
  parseWebhookEvent,
  webhookObject,
  generateWebhookSignature,
  type WebhookEvent,
  type WebhookMessageData,
  type WebhookMessageStatus,
} from "./utils/webhooks";
