import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { formatPhone, isValidPhone, normalizePhone, phoneKey } from "../phone";
import { extractTextMessages, isValidSignature } from "../webhook";

describe("phone", () => {
  it("normalizes typed numbers, assuming Brazil without country code", () => {
    expect(normalizePhone("(51) 99501-6805")).toBe("5551995016805");
    expect(normalizePhone("+55 51 99501-6805")).toBe("5551995016805");
    expect(normalizePhone("51 3333-4444")).toBe("555133334444");
    expect(normalizePhone("+1 (555) 147-4157")).toBe("15551474157");
    expect(normalizePhone("5551995016805")).toBe("5551995016805");
  });

  it("matches Brazilian mobiles with or without the ninth digit", () => {
    expect(phoneKey("5551995016805")).toBe("555195016805");
    expect(phoneKey("555195016805")).toBe("555195016805");
    expect(phoneKey(normalizePhone("(51) 99501-6805"))).toBe(phoneKey("555195016805"));
    // non-Brazilian numbers are left alone
    expect(phoneKey("15551474157")).toBe("15551474157");
  });

  it("validates and formats", () => {
    expect(isValidPhone("5551995016805")).toBe(true);
    expect(isValidPhone("55519950")).toBe(false);
    expect(isValidPhone("15551474157")).toBe(true);
    expect(formatPhone("5551995016805")).toBe("+55 51 99501-6805");
    expect(formatPhone("555133334444")).toBe("+55 51 3333-4444");
    expect(formatPhone("15551474157")).toBe("+15551474157");
  });
});

describe("isValidSignature", () => {
  const secret = "s3cret";
  const body = '{"entry":[]}';
  const sign = (b: string, s = secret) => `sha256=${createHmac("sha256", s).update(b).digest("hex")}`;

  it("accepts Meta's signature and rejects anything else", () => {
    expect(isValidSignature(body, sign(body), secret)).toBe(true);
    expect(isValidSignature(body + " ", sign(body), secret)).toBe(false);
    expect(isValidSignature(body, sign(body, "other"), secret)).toBe(false);
    expect(isValidSignature(body, null, secret)).toBe(false);
    expect(isValidSignature(body, "sha256=zz", secret)).toBe(false);
    expect(isValidSignature(body, sign(body), "")).toBe(false);
  });
});

describe("extractTextMessages", () => {
  it("returns text messages and skips statuses and media", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              field: "messages",
              value: {
                messages: [
                  { id: "wamid.1", from: "555195016805", type: "text", text: { body: " viezzer 22 credito " } },
                  { id: "wamid.2", from: "555195016805", type: "image", image: {} },
                  { id: "wamid.3", from: "555195016805", type: "text", text: { body: "   " } },
                ],
              },
            },
            { field: "messages", value: { statuses: [{ id: "wamid.0", status: "failed" }] } },
          ],
        },
      ],
    };
    expect(extractTextMessages(payload)).toEqual([
      { id: "wamid.1", from: "555195016805", text: "viezzer 22 credito" },
    ]);
  });

  it("tolerates garbage", () => {
    expect(extractTextMessages(null)).toEqual([]);
    expect(extractTextMessages({ entry: "x" })).toEqual([]);
  });
});
