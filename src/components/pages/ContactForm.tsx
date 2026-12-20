"use client";

import { useState, type FormEvent } from "react";

type Props = {
  /** Shown under the button and used for the `mailto:` fallback. */
  destinationEmail: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  /** Line under the button, followed by the email as a link. */
  note: string;
};

type Status = "idle" | "sending" | "sent" | "mailto";

/** Inquiries go to the CMS API (stored in the admin Inbox). */
const API_BASE = (process.env.NEXT_PUBLIC_CMS_API_URL ?? "").replace(/\/+$/, "");

/** Off-screen, out of the tab order and hidden from assistive tech. */
const honeypotStyle = {
  position: "absolute",
  left: "-10000px",
  top: "auto",
  width: "1px",
  height: "1px",
  overflow: "hidden",
} as const;

export default function ContactForm({
  destinationEmail,
  title,
  subtitle,
  submitLabel,
  note,
}: Props) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  /** Today's behaviour: open the visitor's email client with a draft. */
  function openMailto() {
    const fullName = [firstName, lastName].filter(Boolean).join(" ");
    const subject = `[VOITH Contact] ${fullName || "Web inquiry"}`;
    const body = [`Name: ${fullName}`, `Email / Phone: ${contact}`, "", message]
      .filter(Boolean)
      .join("\n");
    const href = `mailto:${destinationEmail}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
    setStatus("mailto");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    setError(null);

    if (!firstName.trim() || !contact.trim() || !message.trim()) {
      setError("Please add your first name, an email or phone number, and a message.");
      return;
    }

    if (!API_BASE) {
      openMailto();
      return;
    }

    setStatus("sending");
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/public/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          contact: contact.trim(),
          message: message.trim(),
          website,
        }),
      });
    } catch {
      // API unreachable: fall back to the visitor's email client.
      openMailto();
      return;
    }

    if (res.ok) {
      setStatus("sent");
      setFirstName("");
      setLastName("");
      setContact("");
      setMessage("");
      return;
    }

    if (res.status === 429) {
      setStatus("idle");
      setError("Too many messages — please try again in a minute.");
      return;
    }

    if (res.status === 400 || res.status === 422) {
      let msg = "Please check your details and try again.";
      try {
        const body = (await res.json()) as { error?: unknown };
        if (typeof body.error === "string" && body.error.trim()) msg = body.error;
      } catch {
        // keep the generic message
      }
      setStatus("idle");
      setError(msg);
      return;
    }

    // 5xx / unexpected: fall back to the visitor's email client.
    openMailto();
  }

  const sending = status === "sending";

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      <header className="cf-head">
        <h2 className="cf-title">{title}</h2>
        <p className="cf-subtitle">{subtitle}</p>
      </header>

      <div className="cf-row">
        <label className="cf-field">
          <input
            type="text"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="First Name"
            aria-label="First name"
            autoComplete="given-name"
          />
        </label>
        <label className="cf-field">
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Last Name"
            aria-label="Last name"
            autoComplete="family-name"
          />
        </label>
      </div>

      <label className="cf-field cf-field--full">
        <input
          type="text"
          required
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Email or Phone Number"
          aria-label="Email or phone number"
          autoComplete="email"
        />
      </label>

      <label className="cf-field cf-field--full">
        <textarea
          required
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write Message Here..."
          aria-label="Message"
        />
      </label>

      <div style={honeypotStyle} aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      <div className="cf-actions">
        <button
          type="submit"
          className="cf-submit"
          disabled={sending}
          aria-busy={sending || undefined}
        >
          {sending ? "Sending…" : submitLabel}
        </button>
        <p className="cf-note">
          {note} <a href={`mailto:${destinationEmail}`}>{destinationEmail}</a>.
        </p>
      </div>

      {error ? (
        <p className="cf-confirm cf-error" role="alert">
          {error}
        </p>
      ) : null}

      {status === "sent" ? (
        <p className="cf-confirm" role="status">
          Thank you, your message has been sent. We&apos;ll reply within one
          business day.
        </p>
      ) : null}

      {status === "mailto" ? (
        <p className="cf-confirm" role="status">
          Your email draft is ready, send it from your client and we&apos;ll reply
          within one business day.
        </p>
      ) : null}
    </form>
  );
}
