import { describe, expect, it, vi } from "vitest";
import { handleEnquiry, type MailSender } from "../lib/enquiry.server";

const payload = { name: "Alex", email: "alex@example.com", company: "", service: "Web", message: "Please contact me." };
const request = (body: unknown = payload, origin = "https://example.com") => new Request("https://example.com/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body) });
const env = { SMTP_USER: "studio@gmail.com", SMTP_PASS: "abcd efgh ijkl mnop" };

describe("enquiry endpoint", () => {
  it("sends the enquiry through Gmail SMTP with the visitor as reply address", async () => {
    const send = vi.fn<MailSender>().mockResolvedValue();
    const response = await handleEnquiry(request(), env, send);
    expect(response.status).toBe(200);
    const [config, mail] = send.mock.calls[0]!;
    expect(config).toEqual({ host: "smtp.gmail.com", port: 465, user: "studio@gmail.com", pass: "abcdefghijklmnop" });
    expect(mail.from).toBe('"QuadTricks Website" <studio@gmail.com>');
    expect(mail.to).toBe("info.quadtricks@gmail.com");
    expect(mail.replyTo).toBe('"Alex" <alex@example.com>');
    expect(mail.subject).toBe("New Project Enquiry – Alex");
    expect(mail.text).toContain(payload.message);
  });

  it("uses the configured recipient, host and port", async () => {
    const send = vi.fn<MailSender>().mockResolvedValue();
    await handleEnquiry(request(), { ...env, SMTP_HOST: "smtp.example.com", SMTP_PORT: "587", ENQUIRY_TO_EMAIL: "team@example.com" }, send);
    const [config, mail] = send.mock.calls[0]!;
    expect(config).toMatchObject({ host: "smtp.example.com", port: 587 });
    expect(mail.to).toBe("team@example.com");
  });

  it("rejects invalid and cross-origin submissions without sending", async () => {
    const send = vi.fn<MailSender>();
    expect((await handleEnquiry(request({ ...payload, email: "invalid" }), env, send)).status).toBe(400);
    expect((await handleEnquiry(request({ ...payload, name: "   " }), env, send)).status).toBe(400);
    expect((await handleEnquiry(request({ ...payload, email: "" }), env, send)).status).toBe(400);
    expect((await handleEnquiry(request(payload, "https://other.example"), env, send)).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it("reports a missing SMTP configuration", async () => {
    const send = vi.fn<MailSender>();
    vi.stubEnv("SMTP_USER", "");
    vi.stubEnv("SMTP_PASS", "");
    expect((await handleEnquiry(request(), {}, send)).status).toBe(503);
    vi.unstubAllEnvs();
    expect(send).not.toHaveBeenCalled();
  });

  it("does not report success when SMTP delivery fails", async () => {
    const send = vi.fn<MailSender>().mockRejectedValue(new Error("Invalid login"));
    expect((await handleEnquiry(request(), env, send)).status).toBe(502);
  });

  it("silently discards submissions that fill the honeypot", async () => {
    const send = vi.fn<MailSender>();
    expect((await handleEnquiry(request({ ...payload, website: "https://spam.example" }), env, send)).status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });
});
