import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Sendly } from "../src/client";
import { mockFetchResponse } from "./fixtures/responses";

describe("contact consent provenance", () => {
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

  it("sends consent on create and reads it back", async () => {
    fetchMock.mockResolvedValue(
      mockFetchResponse({
        id: "cnt_1",
        phone_number: "+15555550100",
        name: null,
        email: null,
        metadata: {},
        opted_in_at: "2026-11-29T15:04:05.000Z",
        opted_in_method: "web_form",
        opted_in_source: "https://quotes.example.com/auto",
        opted_out_at: null,
        created_at: "2026-11-30T00:00:00.000Z",
      }),
    );

    const contact = await client.contacts.create({
      phoneNumber: "+15555550100",
      optedInAt: "2026-11-29T15:04:05Z",
      optedInMethod: "web_form",
      optedInSource: "https://quotes.example.com/auto",
    });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      phone_number: "+15555550100",
      opted_in_at: "2026-11-29T15:04:05Z",
      opted_in_method: "web_form",
      opted_in_source: "https://quotes.example.com/auto",
    });
    expect(contact).toMatchObject({
      optedInAt: "2026-11-29T15:04:05.000Z",
      optedInMethod: "web_form",
      optedInSource: "https://quotes.example.com/auto",
      optedOutAt: null,
    });
  });

  it("sends only the consent fields given on update, and null to clear one", async () => {
    fetchMock.mockResolvedValue(
      mockFetchResponse({ id: "cnt_1", phone_number: "+15555550100", created_at: "2026-11-30T00:00:00.000Z" }),
    );

    const contact = await client.contacts.update("cnt_1", { optedInMethod: "verbal", optedInSource: null });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      opted_in_method: "verbal",
      opted_in_source: null,
    });
    expect(contact.optedInAt).toBeNull();
  });
});
