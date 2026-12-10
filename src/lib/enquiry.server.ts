import { z } from "zod";

const enquirySchema = z.object({
  name: z.string().trim().min(1).max(120).refine((value) => !/[\r\n]/.test(value)),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(160),
  service: z.string().trim().max(160),
  message: z.string().trim().min(1).max(5000),
  website: z.string().max(160).optional(),
});

/** Server-only Gmail SMTP settings. Never expose these through a VITE_ variable. */
export type MailEnvironment = {
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  ENQUIRY_TO_EMAIL?: string;
};

export type MailMessage = { from: string; to: string; replyTo: string; subject: string; text: string };
export type MailSender = (config: SmtpConfig, message: MailMessage) => Promise<void>;
type SmtpConfig = { host: string; port: number; user: string; pass: string };

const DEFAULT_RECIPIENT = "info.quadtricks@gmail.com";

const sendWithNodemailer: MailSender = async (config, message) => {
  const { createTransport } = await import("nodemailer");
  const transporter = createTransport({
    host: config.host,
    port: config.port,
    // Port 465 uses implicit TLS; 587 upgrades with STARTTLS.
    secure: config.port === 465,
    requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.pass },
  });
  await transporter.sendMail(message);
};

export async function handleEnquiry(request: Request, env: MailEnvironment = {}, send: MailSender = sendWithNodemailer) {
  const respond = (status: number) => Response.json({ ok: status === 200 }, { status, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST") return respond(405);
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return respond(403);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return respond(415);
  if (Number(request.headers.get("content-length") || 0) > 16384) return respond(413);

  let data: z.infer<typeof enquirySchema>;
  try {
    const body = await request.text();
    if (body.length > 16384) return respond(413);
    const parsed = enquirySchema.safeParse(JSON.parse(body));
    if (!parsed.success) return respond(400);
    data = parsed.data;
  } catch {
    return respond(400);
  }

  // Honeypot: silently discard automated submissions that fill this hidden field.
  if (data.website) return respond(200);

  const localEnv = typeof process === "undefined" ? undefined : process.env;
  const read = (key: keyof MailEnvironment) => (env[key] ?? localEnv?.[key])?.trim() || undefined;
  const user = read("SMTP_USER");
  // Gmail shows app passwords in groups of four; spaces are not part of the password.
  const pass = read("SMTP_PASS")?.replace(/\s+/g, "");
  const host = read("SMTP_HOST") ?? "smtp.gmail.com";
  const port = Number(read("SMTP_PORT") ?? 465);
  const to = read("ENQUIRY_TO_EMAIL") ?? DEFAULT_RECIPIENT;
  if (!user || !pass || !Number.isInteger(port)) {
    console.error("Enquiry mail service is not configured: set SMTP_USER and SMTP_PASS.");
    return respond(503);
  }

  try {
    await send(
      { host, port, user, pass },
      {
        // Gmail only sends as the authenticated account; the visitor goes in Reply-To.
        from: `"QuadTricks Website" <${user}>`,
        to,
        replyTo: `"${data.name.replace(/["\\]/g, "")}" <${data.email}>`,
        subject: `New Project Enquiry \u2013 ${data.name}`,
        text: `Name: ${data.name}\nEmail: ${data.email}\nCompany: ${data.company || "Not provided"}\nService: ${data.service || "Not sure yet"}\n\nProject details:\n${data.message}`,
      },
    );
    return respond(200);
  } catch (error) {
    console.error("Enquiry SMTP delivery failed", error);
    return respond(502);
  }
}
