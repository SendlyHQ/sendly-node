import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { Sendly } from "../src/client";
import { SendlyError, ValidationError } from "../src/errors";
import { mockFetchResponse } from "./fixtures/responses";
import type { EmbedSession } from "../src/resources/embed";

const session: EmbedSession = {
  object: "embed_session",
  id: "embs_0123456789abcdef0123456789abcdef",
  token: "emb_payload.signature",
  workspaceId: "ws_1",
  components: ["conversation"],
  allowedOrigins: ["https://crm.example.com"],
  contactPhone: "+15555550123",
  readOnly: false,
  theme: { accentColor: "#2563eb", appearance: "system", radius: "md" },
  urls: { conversation: "https://sendly.live/embed/conversation?token=emb_payload.signature" },
  testMode: false,
  expiresAt: "2026-12-01T18:15:00.000Z",
  createdAt: "2026-12-01T18:00:00.000Z",
};

describe("Embed Resource", () => {
  let client: Sendly;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    client = new Sendly({ apiKey: "sk_live_v1_valid_key", maxRetries: 0 });
    fetchMock = vi.fn();
    global.fetch = fetchMock;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a session with POST /embed/sessions", async () => {
    fetchMock.mockResolvedValueOnce(mockFetchResponse(session, 201));

    const result = await client.embed.createSession({
      components: ["conversation"],
      contactPhone: "+15555550123",
      allowedOrigins: ["https://crm.example.com"],
      expiresInMinutes: 30,
      theme: { accentColor: "#2563eb" },
    });

    expect(result).toEqual(session);
    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(url as string).pathname).toBe("/api/v1/embed/sessions");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      components: ["conversation"],
      contactPhone: "+15555550123",
      allowedOrigins: ["https://crm.example.com"],
      expiresInMinutes: 30,
      theme: { accentColor: "#2563eb" },
    });
  });

  it("sends only the fields given", async () => {
    fetchMock.mockResolvedValueOnce(mockFetchResponse({ ...session, components: ["inbox"] }, 201));

    await client.embed.createSession({ components: ["inbox"], allowedOrigins: ["https://crm.example.com"] });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      components: ["inbox"],
      allowedOrigins: ["https://crm.example.com"],
    });
  });

  it("refuses a conversation without a contact before calling the API", async () => {
    await expect(
      client.embed.createSession({ components: ["conversation"], allowedOrigins: ["https://crm.example.com"] }),
    ).rejects.toThrow(ValidationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses an empty component or origin list", async () => {
    await expect(
      client.embed.createSession({ components: [], allowedOrigins: ["https://crm.example.com"] }),
    ).rejects.toThrow(ValidationError);
    await expect(client.embed.createSession({ components: ["inbox"], allowedOrigins: [] })).rejects.toThrow(
      ValidationError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("raises embed_not_enabled while embedded components are off", async () => {
    fetchMock.mockResolvedValue(
      mockFetchResponse(
        { error: "embed_not_enabled", message: "Embedded components are not enabled for your account." },
        404,
      ),
    );
    await expect(
      client.embed.createSession({ components: ["inbox"], allowedOrigins: ["https://crm.example.com"] }),
    ).rejects.toMatchObject({ statusCode: 404, sendlyCode: "embed_not_enabled" });
    await expect(
      client.embed.createSession({ components: ["inbox"], allowedOrigins: ["https://crm.example.com"] }),
    ).rejects.toBeInstanceOf(SendlyError);
  });
});
