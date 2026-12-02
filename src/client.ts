/**
 * Sendly Client
 * @packageDocumentation
 */

import type { SendlyConfig, RateLimitInfo } from "./types";
import { HttpClient } from "./utils/http";
import { MessagesResource } from "./resources/messages";
import { WebhooksResource } from "./resources/webhooks";
import { AccountResource } from "./resources/account";
import { VerifyResource } from "./resources/verify";
import { TemplatesResource } from "./resources/templates";
import { CampaignsResource } from "./resources/campaigns";
import { ContactsResource } from "./resources/contacts";
import { MediaResource } from "./resources/media";
import { EnterpriseResource } from "./resources/enterprise";
import { ConversationsResource } from "./resources/conversations";
import { LabelsResource } from "./resources/labels";
import { DraftsResource } from "./resources/drafts";
import { RulesResource } from "./resources/rules";
import { BusinessUpgradeResource } from "./resources/businessUpgrade";
import { NumbersResource } from "./resources/numbers";
import { TenDlcResource } from "./resources/tendlc";
import { LinksResource } from "./resources/links";
import { WhatsAppResource } from "./resources/whatsapp";
import { RcsResource } from "./resources/rcs";
import { ShortCodesResource } from "./resources/shortCodes";
import { CallsResource } from "./resources/calls";
import { VoiceResource } from "./resources/voice";
import { EmbedResource } from "./resources/embed";

const DEFAULT_BASE_URL = "https://sendly.live/api/v1";
const DEFAULT_TIMEOUT = 30000;
const DEFAULT_MAX_RETRIES = 3;

/**
 * Sendly API Client
 *
 * The main entry point for interacting with the Sendly SMS API.
 *
 * @example
 * ```typescript
 * import Sendly from '@sendly/node';
 *
 * // Initialize with API key
 * const sendly = new Sendly('sk_live_v1_your_api_key');
 *
 * // Send an SMS
 * const message = await sendly.messages.send({
 *   to: '+15551234567',
 *   text: 'Hello from Sendly!'
 * });
 *
 * console.log(message.id);
 * ```
 *
 * @example
 * ```typescript
 * // Initialize with custom configuration
 * const sendly = new Sendly({
 *   apiKey: 'sk_live_v1_your_api_key',
 *   timeout: 60000,
 *   maxRetries: 5
 * });
 * ```
 */
export class Sendly {
  /**
   * Messages API resource
   *
   * @example
   * ```typescript
   * // Send a message
   * await sendly.messages.send({ to: '+1555...', text: 'Hello!' });
   *
   * // List messages
   * const { data } = await sendly.messages.list({ limit: 10 });
   *
   * // Get a message
   * const msg = await sendly.messages.get('msg_xxx');
   * ```
   */
  public readonly messages: MessagesResource;
  public readonly conversations: ConversationsResource;
  public readonly labels: LabelsResource;
  public readonly drafts: DraftsResource;
  public readonly rules: RulesResource;

  /**
   * Webhooks API resource
   *
   * @example
   * ```typescript
   * // Create a webhook
   * const webhook = await sendly.webhooks.create({
   *   url: 'https://example.com/webhooks',
   *   events: ['message.delivered', 'message.failed']
   * });
   *
   * // List webhooks
   * const webhooks = await sendly.webhooks.list();
   *
   * // Test a webhook
   * await sendly.webhooks.test('whk_xxx');
   * ```
   */
  public readonly webhooks: WebhooksResource;

  /**
   * Account API resource
   *
   * @example
   * ```typescript
   * // Get credit balance
   * const credits = await sendly.account.getCredits();
   *
   * // Get transaction history
   * const transactions = await sendly.account.getCreditTransactions();
   *
   * // List API keys
   * const keys = await sendly.account.listApiKeys();
   * ```
   */
  public readonly account: AccountResource;

  /**
   * Verify API resource - OTP verification
   *
   * @example
   * ```typescript
   * // Send an OTP
   * const verification = await sendly.verify.send({
   *   to: '+15551234567',
   *   appName: 'MyApp'
   * });
   *
   * // Check the OTP (user enters code)
   * const result = await sendly.verify.check(verification.id, {
   *   code: '123456'
   * });
   *
   * if (result.status === 'verified') {
   *   console.log('Phone verified!');
   * }
   * ```
   */
  public readonly verify: VerifyResource;

  /**
   * Templates API resource - SMS template management
   *
   * @example
   * ```typescript
   * // List preset templates
   * const { templates } = await sendly.templates.presets();
   *
   * // Create a custom template
   * const template = await sendly.templates.create({
   *   name: 'My OTP',
   *   text: 'Your {{app_name}} code is {{code}}'
   * });
   *
   * // Publish for use
   * await sendly.templates.publish(template.id);
   * ```
   */
  public readonly templates: TemplatesResource;

  /**
   * Campaigns API resource - Bulk SMS campaign management
   *
   * @example
   * ```typescript
   * // Create a campaign
   * const campaign = await sendly.campaigns.create({
   *   name: 'Welcome Campaign',
   *   text: 'Hello {{name}}!',
   *   contactListIds: ['lst_xxx']
   * });
   *
   * // Preview cost
   * const preview = await sendly.campaigns.preview(campaign.id);
   * console.log(`Cost: ${preview.estimatedCredits} credits`);
   *
   * // Send or schedule
   * await sendly.campaigns.send(campaign.id);
   * ```
   */
  public readonly campaigns: CampaignsResource;

  /**
   * Contacts API resource - Contact and list management
   *
   * @example
   * ```typescript
   * // Create a contact
   * const contact = await sendly.contacts.create({
   *   phoneNumber: '+15551234567',
   *   name: 'John Doe'
   * });
   *
   * // Create a list and add contacts
   * const list = await sendly.contacts.lists.create({ name: 'VIPs' });
   * await sendly.contacts.lists.addContacts(list.id, [contact.id]);
   *
   * // List all contacts
   * const { contacts } = await sendly.contacts.list();
   * ```
   */
  public readonly contacts: ContactsResource;

  /**
   * Media API resource - Upload media for MMS
   *
   * @example
   * ```typescript
   * // Upload a file
   * const media = await sendly.media.upload(fileBuffer, {
   *   filename: 'photo.jpg',
   *   contentType: 'image/jpeg'
   * });
   *
   * // Send as MMS
   * await sendly.messages.send({
   *   to: '+15551234567',
   *   text: 'Check this out!',
   *   mediaUrls: [media.url]
   * });
   * ```
   */
  public readonly media: MediaResource;

  /**
   * Enterprise API resource - Multi-workspace management
   *
   * @example
   * ```typescript
   * // Get enterprise account
   * const account = await sendly.enterprise.getAccount();
   *
   * // Create a workspace
   * const workspace = await sendly.enterprise.workspaces.create({ name: 'New Workspace' });
   *
   * // Get analytics
   * const overview = await sendly.enterprise.analytics.overview();
   * ```
   */
  public readonly enterprise: EnterpriseResource;

  /**
   * Business Upgrade resource — toll-free entity-upgrade flow.
   *
   * @example
   * ```typescript
   * // Preview a candidate upgrade before submitting
   * const preview = await sendly.businessUpgrade.preflight({
   *   businessName: "Acme Holdings LLC",
   *   brn: "12-3456789",
   *   brnType: "EIN",
   *   brnCountry: "US",
   *   entityType: "PRIVATE_PROFIT",
   * });
   *
   * // Start an upgrade — auto-reserves a new toll-free number
   * const { pendingVerificationId } = await sendly.businessUpgrade.start("ws_abc", {
   *   businessName: "Acme Holdings LLC",
   *   brn: "12-3456789",
   *   brnType: "EIN",
   *   brnCountry: "US",
   *   entityType: "PRIVATE_PROFIT",
   * }, { einDoc: { buffer: pdfBuffer } });
   * ```
   */
  public readonly businessUpgrade: BusinessUpgradeResource;

  /**
   * Numbers API resource — discover, buy, and list phone numbers.
   *
   * @example
   * ```typescript
   * // Browse available numbers (already priced for your account)
   * const { numbers } = await sendly.numbers.listAvailable({
   *   country: "GB",
   *   type: "mobile",
   * });
   *
   * // Buy one
   * const result = await sendly.numbers.buy({
   *   phoneNumber: numbers[0].phoneNumber,
   *   countryCode: numbers[0].country,
   *   phoneNumberType: numbers[0].numberType,
   *   monthlyCost: numbers[0].monthlyCost,
   * });
   *
   * // List the numbers you own
   * const { numbers: owned } = await sendly.numbers.list();
   * ```
   */
  public readonly numbers: NumbersResource;

  /**
   * 10DLC API resource — register your business for carrier review and
   * text from local US numbers.
   *
   * @example
   * ```typescript
   * // Register a brand, then poll until it's verified
   * const { data: brand } = await sendly.tenDlc.createBrand({
   *   legalName: "Acme Holdings LLC",
   *   ein: "12-3456789",
   *   website: "https://acme.example",
   * });
   *
   * // Create a campaign under the verified brand
   * const { data: campaign } = await sendly.tenDlc.createCampaign({
   *   brandId: brand.id,
   *   useCase: "MIXED",
   *   description: "Order updates and support replies",
   *   messageFlow: "Customers opt in at checkout",
   *   sampleMessages: ["Your order #123 has shipped!"],
   * });
   *
   * // Once the campaign is active, assign a number you own
   * await sendly.tenDlc.assignNumber(campaign.id, "+15551234567");
   * ```
   */
  public readonly tenDlc: TenDlcResource;

  /**
   * Links API resource — branded URL shortening.
   *
   * @example
   * ```typescript
   * // Shorten a URL for use in outbound messages
   * const link = await sendly.links.create({
   *   url: "https://example.com/spring-sale",
   * });
   * console.log(link.shortUrl); // https://sendly.live/l/Ab3xY7
   *
   * // List links with click counts, then kill one
   * const { links } = await sendly.links.list({ limit: 20 });
   * await sendly.links.disable(links[0].code);
   * ```
   */
  public readonly links: LinksResource;

  /**
   * WhatsApp API resource — connect senders, manage templates, check
   * 24-hour windows.
   *
   * Connecting a number costs a one-time $9.99 fee (no monthly fee) and ends
   * with a human step: hand the returned `connectUrl` to your user — they
   * open it in a browser and log in with Facebook to link their WhatsApp
   * Business Account.
   *
   * @example
   * ```typescript
   * // Connect a number, then hand the URL to a human
   * const signup = await sendly.whatsapp.signup.create({
   *   phoneNumber: '+15559876543',
   * });
   * console.log(`Have your user open: ${signup.connectUrl}`);
   *
   * // Poll until active
   * const status = await sendly.whatsapp.signup.get(signup.id);
   *
   * // Create a template (Meta reviews it, usually 24-48h)
   * await sendly.whatsapp.templates.create({
   *   sender: '+15559876543',
   *   name: 'order_shipped',
   *   language: 'en_US',
   *   category: 'UTILITY',
   *   body: 'Hi {{1}}, your order {{2}} has shipped!',
   *   examples: { '1': 'Sam', '2': '#4821' },
   * });
   *
   * // Send via messages.send with channel: 'whatsapp'
   * await sendly.messages.send({
   *   channel: 'whatsapp',
   *   to: '+15551234567',
   *   from: '+15559876543',
   *   template: { name: 'order_shipped', language: 'en_US',
   *     variables: { '1': 'Sam', '2': '#4821' } },
   * });
   * ```
   */
  public readonly whatsapp: WhatsAppResource;

  /**
   * RCS API resource — register your brand and agent, discover agents,
   * and pre-flight recipient capability.
   *
   * Sending as your brand requires an RCS agent (the verified sender
   * identity recipients see). Registration is self-serve from the
   * dashboard or this API: draft a brand and an agent, submit for
   * review (Sendly first, then the carrier network), test on invited
   * devices, then request launch. Logo, hero, and call-to-action media
   * must be public https:// URLs; uploading assets is dashboard-only.
   * Sends go through `messages.send` with `channel: 'rcs'`; text
   * messages fall back to SMS automatically when the recipient doesn't
   * support RCS.
   *
   * @example
   * ```typescript
   * // Register: brand -> agent -> submit for review
   * const { brand } = await sendly.rcs.brands.create({
   *   displayName: 'Acme Coffee',
   *   legalName: 'Acme Coffee LLC',
   *   ein: '12-3456789',
   *   address: { line1: '100 Main St', city: 'Chicago', state: 'IL',
   *     postalCode: '60601', countryCode: 'US' },
   * });
   * const { agent } = await sendly.rcs.agents.create({
   *   brandId: brand.id,
   *   displayName: 'Acme Coffee',
   *   useCase: 'MULTI_USE',
   *   basics: { logoUrl: 'https://acme.example/rcs/logo.png' },
   * });
   * await sendly.rcs.agents.submit(agent.id);
   *
   * // Find your sendable agent
   * const { agents } = await sendly.rcs.agents.list();
   *
   * // Optionally pre-flight the recipient
   * const { capable } = await sendly.rcs.capability({ to: '+15551234567' });
   *
   * // Send via messages.send with channel: 'rcs'
   * const message = await sendly.messages.send({
   *   channel: 'rcs',
   *   to: '+15551234567',
   *   text: 'Your table is ready!',
   * });
   * if (message.channel === 'sms') {
   *   console.log('Recipient not RCS-capable — delivered as SMS');
   * }
   * ```
   */
  public readonly rcs: RcsResource;

  /**
   * Short codes — apply for a 5 or 6 digit US sender and track the
   * application through review, the carrier forms, and certification.
   *
   * @example
   * ```typescript
   * const view = await sendly.shortCodes.application.get();
   * const { shortCodes } = await sendly.shortCodes.list();
   * ```
   */
  public readonly shortCodes: ShortCodesResource;

  /**
   * Calls API resource - phone calls handled by your AI agents.
   *
   * Place an outbound call that one of your workspace's AI agents talks
   * on, follow it while it rings and runs, read the transcript once it
   * ends, hang up early, and fetch the recording. Calls are prepaid per
   * started minute (an agent-handled outbound call is 10 credits a minute);
   * unanswered calls cost nothing. The `from` number must be voice-enabled
   * (in the dashboard or with {@link Sendly.voice}), and writes need a live
   * API key.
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
   * // Follow it
   * const current = await sendly.calls.get(call.id);
   * if (current.status === 'completed') {
   *   console.log(current.durationSecs, current.creditsCharged, current.transcript);
   * }
   *
   * // List recent completed calls
   * const { data, pagination } = await sendly.calls.list({ status: 'completed', limit: 20 });
   *
   * // End a call early
   * await sendly.calls.hangup(call.id);
   *
   * // Fetch the recording once call.recording.ready fires
   * const recording = await sendly.calls.recording(call.id);
   * if (recording.status === 'ready') console.log(recording.url, recording.expiresAt);
   * ```
   */
  public readonly calls: CallsResource;

  /**
   * Voice API resource - configure numbers, AI agents and voices for phone
   * calls.
   *
   * Switch voice on for a number and choose how it answers (ring the team
   * in the dashboard, or have an AI agent answer real callers), register
   * the number's emergency address, and create, update and delete the
   * agents that talk on calls. Uses the `calls:read` and `calls:write`
   * scopes; writes need a live API key. A number is addressed by its id or
   * its E.164 phone number.
   *
   * @example
   * ```typescript
   * // Create an agent with one of the available voices
   * const { data: voices } = await sendly.voice.voices.list();
   * const agent = await sendly.voice.agents.create({
   *   name: 'Front desk',
   *   voice: voices[0].id,
   *   greeting: 'Thanks for calling Acme, how can I help?',
   *   instructions: 'Answer questions about opening hours and take a message for anything else.',
   * });
   *
   * // Register the emergency address ($1.50 a month, required before the number places calls)
   * await sendly.voice.numbers.registerEmergencyAddress('+15555550188', {
   *   street: '500 Example Ave',
   *   city: 'Austin',
   *   state: 'TX',
   *   zip: '78701',
   * });
   *
   * // Have the agent answer the number
   * const number = await sendly.voice.numbers.update('+15555550188', {
   *   voiceEnabled: true,
   *   voiceMode: 'agent',
   *   agentId: agent.id,
   * });
   * console.log(number.voiceMode, number.ratePerMinute.agent); // "agent", 10
   *
   * // Hand the number back to the team, then delete the agent
   * await sendly.voice.numbers.update(number.id, { voiceMode: 'ring_dashboard' });
   * await sendly.voice.agents.delete(agent.id);
   * ```
   */
  public readonly voice: VoiceResource;

  /**
   * Embed API resource: Sendly components inside your own app
   *
   * @example
   * ```typescript
   * const session = await sendly.embed.createSession({
   *   components: ['conversation'],
   *   contactPhone: '+15555550123',
   *   allowedOrigins: ['https://crm.example.com'],
   * });
   * // <iframe src={session.urls.conversation} />
   * ```
   */
  public readonly embed: EmbedResource;

  private readonly http: HttpClient;
  private readonly config: Required<Pick<SendlyConfig, "apiKey" | "baseUrl" | "timeout" | "maxRetries">> & Pick<SendlyConfig, "organizationId">;

  /**
   * Create a new Sendly client
   *
   * @param configOrApiKey - API key string or configuration object
   */
  constructor(configOrApiKey: string | SendlyConfig) {
    // Parse configuration
    if (typeof configOrApiKey === "string") {
      this.config = {
        apiKey: configOrApiKey,
        baseUrl: DEFAULT_BASE_URL,
        timeout: DEFAULT_TIMEOUT,
        maxRetries: DEFAULT_MAX_RETRIES,
      };
    } else {
      this.config = {
        apiKey: configOrApiKey.apiKey,
        baseUrl: configOrApiKey.baseUrl || DEFAULT_BASE_URL,
        timeout: configOrApiKey.timeout || DEFAULT_TIMEOUT,
        maxRetries: configOrApiKey.maxRetries ?? DEFAULT_MAX_RETRIES,
      };
    }

    // Holds the API key: non-enumerable keeps it out of logs, JSON.stringify,
    // spreads and error-reporter payloads.
    Object.defineProperty(this, "config", {
      value: this.config,
      enumerable: false,
      writable: false,
      configurable: false,
    });

    // Initialize HTTP client
    this.http = new HttpClient({
      apiKey: this.config.apiKey,
      baseUrl: this.config.baseUrl,
      timeout: this.config.timeout,
      maxRetries: this.config.maxRetries,
      organizationId: typeof configOrApiKey === "string" ? undefined : configOrApiKey.organizationId,
    });

    // Initialize resources
    this.messages = new MessagesResource(this.http);
    this.conversations = new ConversationsResource(this.http);
    this.labels = new LabelsResource(this.http);
    this.drafts = new DraftsResource(this.http);
    this.rules = new RulesResource(this.http);
    this.webhooks = new WebhooksResource(this.http);
    this.account = new AccountResource(this.http);
    this.verify = new VerifyResource(this.http);
    this.templates = new TemplatesResource(this.http);
    this.campaigns = new CampaignsResource(this.http);
    this.contacts = new ContactsResource(this.http);
    this.media = new MediaResource(this.http);
    this.enterprise = new EnterpriseResource(this.http);
    this.businessUpgrade = new BusinessUpgradeResource(this.http);
    this.numbers = new NumbersResource(this.http);
    this.tenDlc = new TenDlcResource(this.http);
    this.links = new LinksResource(this.http);
    this.whatsapp = new WhatsAppResource(this.http);
    this.rcs = new RcsResource(this.http);
    this.shortCodes = new ShortCodesResource(this.http);
    this.calls = new CallsResource(this.http);
    this.voice = new VoiceResource(this.http);
    this.embed = new EmbedResource(this.http);
  }

  /**
   * Check if the client is using a test API key
   *
   * @returns true if using a test key (sk_test_v1_xxx)
   *
   * @example
   * ```typescript
   * if (sendly.isTestMode()) {
   *   console.log('Running in test mode');
   * }
   * ```
   */
  isTestMode(): boolean {
    return this.http.isTestMode();
  }

  /**
   * Get current rate limit information
   *
   * Returns the rate limit info from the most recent API request.
   *
   * @returns Rate limit info or undefined if no requests have been made
   *
   * @example
   * ```typescript
   * await sendly.messages.send({ to: '+1555...', text: 'Hello!' });
   *
   * const rateLimit = sendly.getRateLimitInfo();
   * if (rateLimit) {
   *   console.log(`${rateLimit.remaining}/${rateLimit.limit} requests remaining`);
   *   console.log(`Resets in ${rateLimit.reset} seconds`);
   * }
   * ```
   */
  getRateLimitInfo(): RateLimitInfo | undefined {
    return this.http.getRateLimitInfo();
  }

  /**
   * Get the configured base URL
   */
  getBaseUrl(): string {
    return this.config.baseUrl;
  }

  setOrganizationId(id: string): void {
    this.http.organizationId = id;
  }
}

// Default export
export default Sendly;
