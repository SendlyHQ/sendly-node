/**
 * Tests for the Enterprise resource against the bodies the API sends
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Sendly } from "../src/client";
import type {
  CreditAnalytics,
  CreatedApiKey,
  EnterpriseWebhook,
  EnterpriseWebhookSecretRotation,
  InheritVerificationResult,
  ProvisionWorkspaceOptions,
  ProvisionWorkspaceResult,
} from "../src/types";
import { mockFetchResponse } from "./fixtures/responses";

function sentBody(fetchMock: ReturnType<typeof vi.fn>, index = 0): unknown {
  return JSON.parse(fetchMock.mock.calls[index][1].body);
}

describe("Enterprise resource", () => {
  let client: Sendly;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    client = new Sendly({ apiKey: "sk_live_v1_valid_key", maxRetries: 0 });
    fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("externalId and account paging", () => {
    it("sends externalId on create and provision", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({ id: "ws_1", name: "A", slug: "a", externalId: "crm-1", existing: true }),
      );

      const created = await client.enterprise.workspaces.create({ name: "A", externalId: "crm-1" });
      await client.enterprise.provision({ name: "A", externalId: "crm-1" });

      expect(sentBody(fetchMock, 0)).toEqual({ name: "A", externalId: "crm-1" });
      expect(sentBody(fetchMock, 1)).toEqual({ name: "A", externalId: "crm-1" });
      expect(created.existing).toBe(true);
    });

    it("pages the account's workspaces", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({ id: "ent_1", maxWorkspaces: 10, workspaceCount: 0, workspaces: [], metadata: {} }),
      );

      await client.enterprise.getAccount({ limit: 200, offset: 400 });

      const url = new URL(String(fetchMock.mock.calls[0][0]));
      expect(url.pathname).toMatch(/\/v1\/enterprise\/account$/);
      expect(Object.fromEntries(url.searchParams)).toEqual({ limit: "200", offset: "400" });
    });
  });

  describe("settings opt-out sharing", () => {
    it("reads the setting", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse({ shareAcrossWorkspaces: false }));

      const result = await client.enterprise.settings.getOptOutSharing();

      expect(fetchMock.mock.calls[0][0]).toContain("/enterprise/settings/opt-outs");
      expect(fetchMock.mock.calls[0][1].method).toBe("GET");
      expect(result).toEqual({ shareAcrossWorkspaces: false });
    });

    it("turns sharing on", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse({ shareAcrossWorkspaces: true }));

      const result = await client.enterprise.settings.updateOptOutSharing(true);

      expect(fetchMock.mock.calls[0][1].method).toBe("PUT");
      expect(sentBody(fetchMock)).toEqual({ shareAcrossWorkspaces: true });
      expect(result.shareAcrossWorkspaces).toBe(true);
    });
  });

  describe("workspaces.list()", () => {
    const listed = {
      workspaces: [],
      max_workspaces: 10,
      workspaces_used: 0,
      pagination: { page: 2, limit: 25, total: 0, total_pages: 0 },
    };

    it("sends the filters the API reads", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(listed));

      await client.enterprise.workspaces.list({
        limit: 25,
        page: 2,
        search: "acme",
        status: "active",
        verification: "unverified",
        sort: "name_asc",
        tags: ["tag_1", "tag_2"],
        compact: true,
      });

      const url = new URL(String(fetchMock.mock.calls[0][0]));
      expect(url.pathname).toMatch(/\/v1\/enterprise\/workspaces$/);
      expect(Object.fromEntries(url.searchParams)).toEqual({
        limit: "25",
        page: "2",
        search: "acme",
        status: "active",
        verification: "unverified",
        sort: "name_asc",
        tags: "tag_1,tag_2",
        compact: "true",
      });
    });

    it("sends no query without filters", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(listed));

      await client.enterprise.workspaces.list();

      const url = new URL(String(fetchMock.mock.calls[0][0]));
      expect(url.search).toBe("");
    });

    it("reads paging with hasMore", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({ ...listed, pagination: { ...listed.pagination, has_more: true } }),
      );

      const page = await client.enterprise.workspaces.list({ page: 2, limit: 25 });

      expect(page.pagination).toEqual({ page: 2, limit: 25, total: 0, totalPages: 0, hasMore: true });
    });

    it("reads the compact list", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({
          workspaces: [{ id: "org_1", name: "Acme", creditBalance: 1200 }],
          maxWorkspaces: 10,
          workspacesUsed: 1,
        }),
      );

      const compact = await client.enterprise.workspaces.list({ compact: true });

      expect(compact.workspaces[0]).toEqual({ id: "org_1", name: "Acme", creditBalance: 1200 });
      expect(compact.workspacesUsed).toBe(1);
    });
  });

  describe("uploadVerificationDocument()", () => {
    const uploaded = { url: "https://cdn.example/doc.pdf", id: "upload_1" };

    function sentFile(): File {
      const form = fetchMock.mock.calls[0][1].body as FormData;
      return form.get("file") as File;
    }

    it("sends a Buffer with the content type its filename names", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(uploaded));

      await client.enterprise.uploadVerificationDocument(Buffer.from("%PDF-1.4"), {
        filename: "registration.PDF",
        verificationId: "bv_1",
      });

      const form = fetchMock.mock.calls[0][1].body as FormData;
      expect(sentFile().type).toBe("application/pdf");
      expect(sentFile().name).toBe("registration.PDF");
      expect(form.get("verificationId")).toBe("bv_1");
      expect(fetchMock.mock.calls[0][0]).toContain("/v1/enterprise/verification-document/upload");
    });

    it("sends the contentType it is given", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(uploaded));

      await client.enterprise.uploadVerificationDocument(Buffer.from("png"), {
        contentType: "image/png",
      });

      expect(sentFile().type).toBe("image/png");
      expect(sentFile().name).toBe("document");
    });

    it("keeps a Blob's own type", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(uploaded));

      await client.enterprise.uploadVerificationDocument(
        new Blob(["jpg"], { type: "image/jpeg" }),
        { filename: "scan" },
      );

      expect(sentFile().type).toBe("image/jpeg");
    });
  });

  describe("workspaces.inheritVerification()", () => {
    const inherited = {
      verificationId: "bv_2",
      status: "pending",
      type: "toll_free",
      tollFreeNumber: null,
      inheritedFrom: "org_src",
      newNumber: true,
    };

    it("sends purchaseNewNumber with the source workspace", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(inherited, 201));

      const result: InheritVerificationResult =
        await client.enterprise.workspaces.inheritVerification("org_ws", {
          sourceWorkspaceId: "org_src",
          purchaseNewNumber: true,
        });

      expect(sentBody(fetchMock)).toEqual({
        sourceWorkspaceId: "org_src",
        purchaseNewNumber: true,
      });
      expect(fetchMock.mock.calls[0][0]).toContain(
        "/v1/enterprise/workspaces/org_ws/verification/inherit",
      );
      expect(result.verificationId).toBe("bv_2");
      expect(result.newNumber).toBe(true);
    });

    it("omits purchaseNewNumber by default", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({ ...inherited, newNumber: undefined }, 201),
      );

      await client.enterprise.workspaces.inheritVerification("org_ws", {
        sourceWorkspaceId: "org_src",
      });

      expect(sentBody(fetchMock)).toEqual({ sourceWorkspaceId: "org_src" });
    });
  });

  describe("workspaces.transferCredits()", () => {
    it("sends the source as sourceWorkspaceId, the key the API reads", async () => {
      fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
        const { sourceWorkspaceId, amount } = JSON.parse(init.body as string);
        if (!sourceWorkspaceId || typeof sourceWorkspaceId !== "string") {
          return mockFetchResponse({ error: "sourceWorkspaceId is required" }, 400);
        }
        return mockFetchResponse({
          success: true,
          amount,
          sourceBalance: 400,
          targetBalance: 100,
        });
      });

      const result = await client.enterprise.workspaces.transferCredits("org_target", {
        sourceWorkspaceId: "org_source",
        amount: 100,
      });

      expect(sentBody(fetchMock)).toEqual({
        sourceWorkspaceId: "org_source",
        amount: 100,
      });
      expect(fetchMock.mock.calls[0][0]).toContain(
        "/v1/enterprise/workspaces/org_target/transfer-credits",
      );
      expect(result.success).toBe(true);
      expect(result.sourceBalance).toBe(400);
      expect(result.targetBalance).toBe(100);
    });
  });

  describe("analytics.credits()", () => {
    it("returns the credit totals", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({
          period: "30d",
          totalBalance: 500,
          totalLifetime: 1200,
          totalUsed: 700,
          workspaceCount: 3,
        }),
      );

      const credits: CreditAnalytics = await client.enterprise.analytics.credits({
        period: "30d",
      });

      expect(credits.totalBalance).toBe(500);
      expect(credits.totalLifetime).toBe(1200);
      expect(credits.totalUsed).toBe((credits.totalLifetime ?? 0) - (credits.totalBalance ?? 0));
      expect(credits.workspaceCount).toBe(3);
      expect(credits.data).toEqual([]);
    });
  });

  describe("webhooks", () => {
    it("set() returns the signing secret on first registration", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({
          url: "https://hooks.example.com/sendly",
          events: null,
          workspaces: null,
          signingSecret: "3f2a9c",
        }),
      );

      const webhook: EnterpriseWebhook = await client.enterprise.webhooks.set({
        url: "https://hooks.example.com/sendly",
      });

      expect(webhook.signingSecret).toBe("3f2a9c");
      expect(webhook.events).toBeNull();
    });

    it("set() sends the events and workspaces filters", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({
          url: "https://hooks.example.com/sendly",
          events: ["message.delivered"],
          workspaces: ["org_1"],
        }),
      );

      const webhook = await client.enterprise.webhooks.set({
        url: "https://hooks.example.com/sendly",
        events: ["message.delivered"],
        workspaces: ["org_1"],
      });

      expect(sentBody(fetchMock)).toEqual({
        url: "https://hooks.example.com/sendly",
        events: ["message.delivered"],
        workspaces: ["org_1"],
      });
      expect(webhook.events).toEqual(["message.delivered"]);
      expect(webhook.workspaces).toEqual(["org_1"]);
      expect(webhook.signingSecret).toBeUndefined();
    });

    it("rotateSecret() returns the new secret and when it was rotated", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({
          success: true,
          secret: "9b1d7e",
          rotated_at: "2026-09-25T10:00:00.000Z",
          message:
            "Webhook signing secret rotated. Save this secret - it won't be shown again.",
        }),
      );

      const rotation: EnterpriseWebhookSecretRotation =
        await client.enterprise.webhooks.rotateSecret();

      expect(rotation.success).toBe(true);
      expect(rotation.secret).toBe("9b1d7e");
      expect(rotation.rotatedAt).toBe("2026-09-25T10:00:00.000Z");
    });
  });

  describe("provision()", () => {
    const result = {
      workspace: { id: "org_new", name: "Acme East", slug: "acme-east" },
      verification: {
        id: "bv_9",
        status: "pending",
        tollFreeNumber: null,
        inherited: false,
      },
      optInPage: { id: "oip_1", slug: "acme-7f3a", url: "https://sendly.live/opt-in/acme-7f3a" },
      legalPages: {
        privacyUrl: "https://sendly.live/legal/acme-7f3a-privacy",
        termsUrl: "https://sendly.live/legal/acme-7f3a-terms",
        privacyPageId: "lp_1",
        termsPageId: "lp_2",
      },
      businessPage: { id: "bp_1", slug: "acme-9k2b", url: "https://sendly.live/biz/acme-9k2b" },
      key: {
        id: "key_1",
        name: "Primary",
        key: "sk_test_v1_abc",
        keyPrefix: "sk_test_v1_a",
        type: "test",
      },
      webhook: { url: "https://hooks.example.com/acme" },
      credits: { error: "Insufficient credits" },
      apiBaseUrl: "https://sendly.live",
      dashboardUrl: "https://sendly.live/enterprise/workspaces/org_new",
    };

    it("provisions a workspace with a generated business page and no website", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(result, 201));

      const options: ProvisionWorkspaceOptions = {
        name: "Acme East",
        generateBusinessPage: true,
        keyName: "Primary",
        webhookUrl: "https://hooks.example.com/acme",
        verification: {
          businessName: "Acme East LLC",
          doingBusinessAs: "Acme",
          entityType: "PRIVATE_PROFIT",
          address: { street: "1 Main St", city: "Austin", state: "TX", zip: "78701" },
          contact: {
            firstName: "Ada",
            lastName: "Lovelace",
            email: "ada@acme.example",
            phone: "+15125550100",
          },
          brn: "12-3456789",
          brnType: "EIN",
          useCase: "Order Notifications",
          useCaseSummary: "Order and delivery updates for customers who opt in at checkout.",
          sampleMessages: "Acme: your order #123 has shipped. Reply STOP to opt out.",
          additionalInformation: "Customers opt in at checkout.",
          ageGatedContent: false,
        },
      };
      const provisioned: ProvisionWorkspaceResult =
        await client.enterprise.provision(options);

      expect(provisioned.verification?.inherited).toBe(false);
      expect(provisioned.verification?.type).toBeUndefined();
      expect(provisioned.businessPage?.url).toBe("https://sendly.live/biz/acme-9k2b");
      expect(provisioned.optInPage?.id).toBe("oip_1");
      expect(provisioned.webhook?.url).toBe("https://hooks.example.com/acme");
      expect(provisioned.credits?.error).toBe("Insufficient credits");
      expect(provisioned.legalPages?.privacyPageId).toBe("lp_1");

      const body = sentBody(fetchMock) as Record<string, any>;
      expect(body.generateBusinessPage).toBe(true);
      expect(body.verification.entityType).toBe("PRIVATE_PROFIT");
      expect(body.verification.website).toBeUndefined();
    });

    it("forwards verificationOverrides when inheriting with a new number", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(result, 201));

      await client.enterprise.provision({
        name: "Acme West",
        sourceWorkspaceId: "org_src",
        inheritWithNewNumber: true,
        verificationOverrides: {
          businessName: "Acme West LLC",
          contact: { email: "west@acme.example" },
          address: { addr1: "9 Side St", city: "Denver", state: "CO", zip: "80202" },
        },
      });

      expect(sentBody(fetchMock)).toEqual({
        name: "Acme West",
        sourceWorkspaceId: "org_src",
        inheritWithNewNumber: true,
        verificationOverrides: {
          businessName: "Acme West LLC",
          contact: { email: "west@acme.example" },
          address: { addr1: "9 Side St", city: "Denver", state: "CO", zip: "80202" },
        },
      });
    });
  });

  describe("workspaces.createKey()", () => {
    const created = {
      id: "key_ws",
      name: "API key",
      key: "sk_test_v1_ws",
      keyPrefix: "sk_test_v1_w",
      type: "test",
      scopes: ["sms:send", "sms:read"],
      createdAt: "2026-09-25T10:00:00.000Z",
    };

    it("sends a name when none is given, because the API requires one", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(created, 201));

      const key: CreatedApiKey = await client.enterprise.workspaces.createKey("org_ws");

      const body = sentBody(fetchMock) as { name?: unknown };
      expect(typeof body.name).toBe("string");
      expect((body.name as string).length).toBeGreaterThan(0);
      expect(key.type).toBe("test");
      expect(key.scopes).toEqual(["sms:send", "sms:read"]);
    });

    it("sends the name, type and scopes it is given", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(created, 201));

      await client.enterprise.workspaces.createKey("org_ws", {
        name: "Ops",
        type: "live",
        scopes: ["sms:send"],
      });

      expect(sentBody(fetchMock)).toEqual({
        name: "Ops",
        type: "live",
        scopes: ["sms:send"],
      });
    });
  });
  describe("workspaces.provisionBulk", () => {
    it("sends up to 100 workspaces, the API's limit", async () => {
      fetchMock.mockResolvedValueOnce(
        mockFetchResponse({ results: [], summary: { total: 100, succeeded: 100, failed: 0 } }),
      );
      const workspaces = Array.from({ length: 100 }, (_, i) => ({ name: `Shop ${i}` }));

      await client.enterprise.workspaces.provisionBulk(workspaces);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect((sentBody(fetchMock) as { workspaces: unknown[] }).workspaces).toHaveLength(100);
    });

    it("refuses more than 100 workspaces before sending anything", async () => {
      const workspaces = Array.from({ length: 101 }, (_, i) => ({ name: `Shop ${i}` }));

      await expect(
        client.enterprise.workspaces.provisionBulk(workspaces),
      ).rejects.toThrow("Maximum 100 workspaces per bulk provision");
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
  describe("workspaces.delete()", () => {
    it("sends no release flag by default", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse({ success: true }));

      await client.enterprise.workspaces.delete("org_ws");

      const url = String(fetchMock.mock.calls[0][0]);
      expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
      expect(url).toContain("/v1/enterprise/workspaces/org_ws");
      expect(url).not.toContain("release_numbers");
    });

    it("asks the API to release the workspace's numbers when told to", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse({ success: true }));

      await client.enterprise.workspaces.delete("org_ws", { releaseNumbers: true });

      const url = new URL(String(fetchMock.mock.calls[0][0]));
      expect(url.pathname).toContain("/v1/enterprise/workspaces/org_ws");
      expect(url.searchParams.get("release_numbers")).toBe("true");
    });
  });

  describe("agents", () => {
    const onboarding = {
      id: "onb_0123456789abcdef0123456789abcdef",
      externalId: "crm-agent-42",
      status: "running",
      workspaceId: "org_agent",
      optInPageUrl: "https://sendly.live/opt-in/ada-insurance-7f3a",
      tollFreeNumber: "+18885550123",
      verificationId: "bv_1",
      verificationStatus: "submitted",
      invitationId: null,
      inviteAcceptUrl: null,
      apiKey: null,
      steps: [
        { name: "workspace", status: "completed", startedAt: "2026-12-01T10:00:00.000Z", completedAt: "2026-12-01T10:00:01.000Z", error: null },
        { name: "verification", status: "failed", startedAt: "2026-12-01T10:00:02.000Z", completedAt: "2026-12-01T10:00:05.000Z", error: { code: "verification_filing_refused", message: "The carrier network did not accept the verification" } },
      ],
      error: null,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:05.000Z",
      completedAt: null,
    };

    const business = {
      businessName: "Ada Insurance LLC",
      website: "https://ada-insurance.example.com",
      address: { street: "1 Main St", city: "Austin", state: "TX", zip: "78701" },
      contact: { firstName: "Ada", lastName: "Lovelace", email: "ada@example.com", phone: "+15125550100" },
      brn: "12-3456789",
      useCase: "Insurance Services",
      useCaseSummary: "Policy reminders for clients who opt in.",
      sampleMessages: "Ada Insurance: your renewal is due Friday. Reply STOP to opt out.",
    };

    it("posts the agent with the idempotency key and keeps step names as sent", async () => {
      fetchMock.mockResolvedValue(mockFetchResponse(onboarding, 202));

      const result = await client.enterprise.agents.onboard(
        {
          externalId: "crm-agent-42",
          name: "Ada Lovelace",
          business,
          invite: { email: "ada@example.com" },
          apiKey: { name: "CRM" },
        },
        { idempotencyKey: "onboard-crm-agent-42" },
      );

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toMatch(/\/v1\/enterprise\/agents$/);
      expect(init.method).toBe("POST");
      expect(init.headers["Idempotency-Key"]).toBe("onboard-crm-agent-42");
      expect(sentBody(fetchMock)).toEqual({
        externalId: "crm-agent-42",
        name: "Ada Lovelace",
        business,
        invite: { email: "ada@example.com" },
        apiKey: { name: "CRM" },
      });
      expect(result.steps[1].name).toBe("verification");
      expect(result.steps[1].error?.code).toBe("verification_filing_refused");
      expect(result.tollFreeNumber).toBe("+18885550123");
    });

    it("refuses an onboarding without an externalId before calling the API", async () => {
      await expect(
        client.enterprise.agents.onboard({ externalId: " ", name: "Ada", business }),
      ).rejects.toThrow("externalId is required");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("reads an onboarding by id", async () => {
      fetchMock.mockResolvedValue(
        mockFetchResponse({
          ...onboarding,
          status: "completed",
          apiKey: { keyId: "key_1", name: "CRM", keyPrefix: "sk_test_v1_a", type: "test", key: "sk_test_v1_abc" },
        }),
      );

      const result = await client.enterprise.agents.get(onboarding.id);

      const [url, init] = fetchMock.mock.calls[0];
      expect(new URL(String(url)).pathname).toMatch(/\/v1\/enterprise\/agents\/onb_0123456789abcdef0123456789abcdef$/);
      expect(init.method).toBe("GET");
      expect(result.apiKey?.key).toBe("sk_test_v1_abc");
      expect(result.status).toBe("completed");
    });
  });
});
