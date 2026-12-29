import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const handleIncomingText = vi.fn();
vi.mock("@/modules/whatsapp/server/handle", () => ({ handleIncomingText }));

const { GET, POST } = await import("../route");

const SECRET = "app-secret";

function signed(body: string, secret = SECRET) {
  return new NextRequest("http://localhost/api/whatsapp/webhook", {
    method: "POST",
    body,
    headers: { "x-hub-signature-256": `sha256=${createHmac("sha256", secret).update(body).digest("hex")}` },
  });
}

const payload = JSON.stringify({
  entry: [
    {
      changes: [
        {
          field: "messages",
          value: { messages: [{ id: "wamid.1", from: "555195016805", type: "text", text: { body: "viezzer 22" } }] },
        },
      ],
    },
  ],
});

beforeEach(() => {
  vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "verify-me");
  vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
  handleIncomingText.mockReset();
});

afterEach(() => vi.unstubAllEnvs());

describe("GET (Meta verification)", () => {
  const url = (token: string) =>
    new NextRequest(
      `http://localhost/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=12345`
    );

  it("echoes the challenge for the right token", async () => {
    const res = GET(url("verify-me"));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("12345");
  });

  it("refuses a wrong token, or any token when none is configured", async () => {
    expect(GET(url("nope")).status).toBe(403);
    vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "");
    expect(GET(url("")).status).toBe(403);
  });
});

describe("POST (messages)", () => {
  it("handles each text message of a signed payload", async () => {
    handleIncomingText.mockResolvedValue("saved");
    const res = await POST(signed(payload));
    expect(res.status).toBe(200);
    expect(handleIncomingText).toHaveBeenCalledWith({ id: "wamid.1", from: "555195016805", text: "viezzer 22" });
  });

  it("rejects unsigned or wrongly signed requests without handling them", async () => {
    expect((await POST(signed(payload, "other"))).status).toBe(401);
    const unsigned = new NextRequest("http://localhost/api/whatsapp/webhook", { method: "POST", body: payload });
    expect((await POST(unsigned)).status).toBe(401);
    expect(handleIncomingText).not.toHaveBeenCalled();
  });

  it("still answers 200 when handling fails, so Meta does not retry forever", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    handleIncomingText.mockRejectedValue(new Error("db down"));
    expect((await POST(signed(payload))).status).toBe(200);
  });
});
