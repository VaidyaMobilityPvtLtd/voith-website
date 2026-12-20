import Link from "next/link";
import type {
  Business,
  GlobalFeature,
  IndustriesPageContent,
  Milestone,
  SectorPage,
} from "@/lib/cms-types";
import { findSector } from "@/lib/content-helpers";
import { routes } from "@/lib/routes";
import PageShell from "./PageShell";
import Reveal from "../Reveal";

type Props = {
  page: IndustriesPageContent;
  foundedYear: number;
  /** `home.businesses.items`: one stacked block per sector. */
  businesses: Business[];
  sectors: SectorPage[];
  globalFeatures: GlobalFeature[];
  milestones: Milestone[];
};

export default function IndustriesPageView({
  page,
  foundedYear,
  businesses,
  sectors,
  globalFeatures,
  milestones,
}: Props) {
  return (
    <PageShell theme="industries" hero={page.hero} foundedYear={foundedYear}>
      <section className="ind-sectors">
        <Reveal as="h2" className="pg-section-title">
          {page.sectorsHeading}
        </Reveal>
        <div className="ind-sector-stack">
          {businesses.map((b, i) => {
            const sector = b.sectorSlug
              ? findSector(sectors, b.sectorSlug)
              : undefined;
            const slug = sector?.slug;
            const companies = sector?.brands ?? [];
            const image = sector?.heroImage || b.image;
            return (
              <Reveal
                as="article"
                key={`${i}-${b.category}`}
                className={`ind-sector${i % 2 === 1 ? " ind-sector--flip" : ""}`}
                style={{ "--sector-color": b.color } as React.CSSProperties}
              >
                <div
                  className="ind-sector-media"
                  style={{ backgroundImage: `url(${image})` }}
                >
                  <span className="ind-sector-index" aria-hidden="true">
                    0{i + 1}
                  </span>
                  {companies.length > 0 ? (
                    <span className="ind-sector-count">
                      {companies.length}{" "}
                      {companies.length === 1 ? "company" : "companies"}
                    </span>
                  ) : null}
                </div>

                <div className="ind-sector-main">
                  <div className="ind-sector-head">
                    <h3 className="ind-sector-title">{b.category}</h3>
                    <p className="ind-sector-sub">{b.sub}</p>
                    <p className="ind-sector-desc">{b.description}</p>
                    {slug ? (
                      <Link
                        href={`${routes.industries}/${slug}`}
                        className="ind-sector-link"
                      >
                        Explore {b.category}
                        <span aria-hidden="true">→</span>
                      </Link>
                    ) : null}
                  </div>

                  {companies.length > 0 && slug ? (
                    <div className="ind-company-grid">
                      {companies.map((c) => {
                        const kids = c.children ?? [];
                        return (
                          <Link
                            key={c.slug}
                            href={`${routes.industries}/${slug}/${c.slug}`}
                            className="ind-company-card"
                          >
                            <div className="ind-company-body">
                              <h4 className="ind-company-name">
                                {c.name}
                                {c.comingSoon || c.status ? (
                                  <span className="ind-soon">Soon</span>
                                ) : null}
                              </h4>
                              <p className="ind-company-role">{c.role}</p>
                              {kids.length > 0 ? (
                                <div className="ind-chips">
                                  {kids.slice(0, 4).map((k) => (
                                    <span key={k.slug} className="ind-chip">
                                      {k.name}
                                    </span>
                                  ))}
                                  {kids.length > 4 ? (
                                    <span className="ind-chip ind-chip--more">
                                      +{kids.length - 4}
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                            <span className="ind-company-arrow" aria-hidden="true">
                              →
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="pg-partners">
        <Reveal as="h2" className="pg-section-title pg-section-title--light">
          {page.globalHeading}
        </Reveal>
        <div className="pg-partner-grid">
          {globalFeatures.map((f, i) => (
            <Reveal
              key={`${i}-${f.title}`}
              delay={((i % 3) + 1) as 1 | 2 | 3}
              className="pg-partner-card"
            >
              <span className="pg-partner-icon">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.description}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="pg-timeline-block">
        <Reveal as="h2" className="pg-section-title">
          {page.milestonesHeading}
        </Reveal>
        <ol className="pg-milestone-track">
          {milestones.map((m, i) => (
            <Reveal
              as="li"
              key={m.slug}
              delay={((i % 3) + 1) as 1 | 2 | 3}
              className="pg-milestone-item"
            >
              <time>{m.date}</time>
              <h3>{m.title}</h3>
              <p>{m.description}</p>
            </Reveal>
          ))}
        </ol>
      </section>
    </PageShell>
  );
}
