import ImpactTimeline from "@/components/ImpactTimeline";
import type { ImpactPageContent, SiteContent, Testimonial } from "@/lib/cms-types";
import PageShell from "./PageShell";

type Props = {
  page: ImpactPageContent;
  site: SiteContent;
  /** `home.testimonials.items`: the first is featured beside the video. */
  testimonials: Testimonial[];
};

export default function ImpactPageView({ page, site, testimonials }: Props) {
  const featured = testimonials[0];
  const rest = testimonials.slice(1);

  return (
    <>
      <PageShell theme="impact" hero={page.hero} foundedYear={site.foundedYear}>
        <section className="pg-mvv">
          <article className="pg-mvv-card" data-num="01">
            <div className="pg-mvv-head">
              <span className="pg-mvv-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="4.5" />
                  <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <h3 className="pg-mvv-tag">{page.missionLabel}</h3>
            </div>
            <p>{site.mission}</p>
          </article>
          <article className="pg-mvv-card" data-num="02">
            <div className="pg-mvv-head">
              <span className="pg-mvv-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
              <h3 className="pg-mvv-tag">{page.visionLabel}</h3>
            </div>
            <p>{site.vision}</p>
          </article>
          <article className="pg-mvv-card pg-mvv-card--values" data-num="03">
            <div className="pg-mvv-head">
              <span className="pg-mvv-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3l2.6 5.7 6.2.6-4.6 4.2 1.3 6.1L12 17l-5.5 2.8 1.3-6.1L3.2 9.3l6.2-.6z" />
                </svg>
              </span>
              <h3 className="pg-mvv-tag">{page.valuesLabel}</h3>
            </div>
            <div className="pg-value-chips">
              {site.values.map((v, i) => (
                <span key={`${i}-${v}`}>{v}</span>
              ))}
            </div>
          </article>
        </section>

        <section className="pg-voices">
          <h2 className="pg-section-title">{page.voices.heading}</h2>
          {featured ? (
            <blockquote className="pg-quote-featured">
              <div className="pg-quote-video">
                <video
                  className="pg-quote-video-el"
                  src={page.voices.video || undefined}
                  poster={page.voices.videoPoster || undefined}
                  controls
                  playsInline
                  preload="none"
                  controlsList="nodownload"
                />
              </div>
              <div className="pg-quote-featured-main">
                <p>&ldquo;{featured.quote}&rdquo;</p>
                <footer>
                  <strong>{featured.author}</strong>
                  <span>{featured.role}</span>
                </footer>
              </div>
            </blockquote>
          ) : null}
          <div className="pg-voices-more">
            <div className="vm-side">
              <span className="vm-eyebrow">
                <span className="vm-eyebrow-dot" aria-hidden="true" />
                {page.voices.moreEyebrow}
              </span>
              <h3 className="vm-title">{page.voices.moreTitle}</h3>
              <p className="vm-lead">{page.voices.moreLead}</p>
            </div>
            <ol className="vm-list">
              {rest.map((t, i) => (
                <li className="vm-item" key={`${i}-${t.author}`}>
                  <span className="vm-num">{String(i + 2).padStart(2, "0")}</span>
                  <div className="vm-content">
                    <p className="vm-quote">&ldquo;{t.quote}&rdquo;</p>
                    <p className="vm-meta">
                      <strong>{t.author}</strong>
                      <span>{t.role}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </PageShell>
      {page.timeline.items.length > 0 ? (
        <ImpactTimeline timeline={page.timeline} />
      ) : null}
    </>
  );
}
