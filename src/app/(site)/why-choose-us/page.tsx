import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/pages/PageShell";
import Reveal from "@/components/Reveal";
import { getContent } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.why.metaTitle,
    description: pages.why.hero.description,
  };
}

export default async function WhyChooseUsPage() {
  const { pages, site } = await getContent();
  const page = pages.why;

  return (
    <PageShell theme="why" hero={page.hero} foundedYear={site.foundedYear}>
      <section className="why-reasons">
        <Reveal className="why-intro">
          <span className="why-eyebrow">{page.eyebrow}</span>
          <h2 className="why-heading">{page.title}</h2>
          {page.lead ? <p className="why-lead">{page.lead}</p> : null}
        </Reveal>

        <ol className="why-grid">
          {page.reasons.map((r, i) => (
            <Reveal
              as="li"
              key={`${i}-${r.title}`}
              className="why-card"
              delay={((i % 3) + 1) as 1 | 2 | 3}
            >
              <span className="why-card-index" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              {r.stat ? <p className="why-card-stat">{r.stat}</p> : null}
              <h3 className="why-card-title">{r.title}</h3>
              <p className="why-card-desc">{r.description}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {page.closing || page.ctaLabel ? (
        <div className="pg-future-cta why-cta">
          {page.closing ? <p>{page.closing}</p> : null}
          {page.ctaLabel && page.ctaHref ? (
            <Link href={page.ctaHref} className="pg-cta-btn">
              {page.ctaLabel}
            </Link>
          ) : null}
        </div>
      ) : null}
    </PageShell>
  );
}
