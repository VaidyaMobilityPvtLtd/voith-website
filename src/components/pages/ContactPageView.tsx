import type { ContactPageContent, SiteContent } from "@/lib/cms-types";
import ContactForm from "./ContactForm";
import PageShell from "./PageShell";

type Props = { page: ContactPageContent; site: SiteContent };

export default function ContactPageView({ page, site }: Props) {
  const { channels, form, map } = page;

  return (
    <PageShell theme="contact" hero={page.hero} foundedYear={site.foundedYear}>
      <section className="contact-channels">
        <header className="contact-section-head">
          <p className="contact-eyebrow">{channels.eyebrow}</p>
          <h2 className="pg-section-title">{channels.title}</h2>
          <p className="contact-lead">{channels.lead}</p>
        </header>

        <article className="contact-desk">
          <div className="contact-desk-body">
            <div className="contact-desk-block">
              <p className="contact-desk-label">{channels.emailLabel}</p>
              <ul className="contact-desk-list">
                {channels.emails.map((e, i) => (
                  <li key={`${i}-${e.address}`}>
                    <span className="contact-desk-key">{e.label}</span>
                    <a
                      href={`mailto:${e.address}`}
                      className="contact-desk-email"
                    >
                      {e.address}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="contact-desk-block">
              <p className="contact-desk-label">{channels.phoneLabel}</p>
              <ul className="contact-desk-list">
                {channels.phones.map((ph, i) => (
                  <li key={`${i}-${ph.number}`}>
                    {channels.phones.length > 1 ? (
                      <span className="contact-desk-key">{ph.label}</span>
                    ) : null}
                    <a
                      href={`tel:${ph.number.replace(/[^+0-9]/g, "")}`}
                      className="contact-desk-phone"
                    >
                      {ph.number}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="contact-desk-hours">
                <span className="contact-desk-hours-days">
                  {channels.hoursDays}
                </span>
                <span className="contact-desk-hours-time">
                  {channels.hoursTime}
                </span>
              </p>
            </div>
          </div>
        </article>
      </section>

      <section className="contact-form-section">
        <div className="contact-form-shell">
          <aside className="contact-form-intro">
            <p className="contact-eyebrow contact-eyebrow--light">
              {form.eyebrow}
            </p>
            <h2 className="contact-form-heading">{form.title}</h2>
            <p className="contact-form-sub">{form.lead}</p>
            <ul className="contact-quick">
              <li>
                <span>{form.emailLabel}</span>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </li>
              <li>
                <span>{form.hoursLabel}</span>
                <span className="contact-quick-val">{form.hours}</span>
              </li>
              <li>
                <span>{form.followLabel}</span>
                <div className="contact-social">
                  {site.social.map((s, i) => (
                    <a
                      key={`${i}-${s.label}`}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </li>
            </ul>
          </aside>
          <ContactForm
            destinationEmail={site.email}
            title={form.formTitle}
            subtitle={form.formSubtitle}
            submitLabel={form.submitLabel}
            note={form.note}
          />
        </div>
      </section>

      <section className="contact-map">
        <header className="contact-section-head">
          <p className="contact-eyebrow">{map.eyebrow}</p>
          <h2 className="pg-section-title">{map.title}</h2>
        </header>
        {map.embedUrl ? (
          <div className="contact-map-frame">
            <iframe
              className="contact-map-embed"
              title={map.embedTitle}
              src={map.embedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        ) : null}
      </section>
    </PageShell>
  );
}
