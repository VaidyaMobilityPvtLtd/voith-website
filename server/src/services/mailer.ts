import nodemailer, { type Transporter } from "nodemailer";
import { config } from "../config.js";
import type { Inquiry } from "../db/schema.js";

let transport: Transporter | undefined;

/** Email the team about a new contact-form message, when SMTP is configured. Never throws. */
export async function notifyNewInquiry(inquiry: Inquiry): Promise<void> {
  const smtp = config.smtp;
  if (!smtp) return;
  try {
    transport ??= nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    });
    const name = [inquiry.firstName, inquiry.lastName].filter(Boolean).join(" ");
    await transport.sendMail({
      from: smtp.from,
      to: smtp.notify,
      replyTo: inquiry.contact.includes("@") ? inquiry.contact : undefined,
      subject: `[VOITH website] ${inquiry.topic ? `${inquiry.topic}: ` : ""}${name}`,
      text: [
        `Name: ${name}`,
        `Email / phone: ${inquiry.contact}`,
        inquiry.topic ? `Topic: ${inquiry.topic}` : "",
        "",
        inquiry.message,
      ]
        .filter((l) => l !== undefined)
        .join("\n"),
    });
  } catch (err) {
    console.warn(`[mailer] could not send inquiry notification: ${(err as Error).message}`);
  }
}
