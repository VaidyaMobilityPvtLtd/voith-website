import Link from "next/link";
import { Fragment } from "react";
import type { HeroSection, SectorPage } from "@/lib/cms-types";
import {
  allSectorMarquee,
  heroGroups,
  lines,
  yearsSince,
  type SectorMarqueeItem,
} from "@/lib/content-helpers";

function MarqueeLane({
  items,
  hidden = false,
}: {
  items: SectorMarqueeItem[];
  hidden?: boolean;
}) {
  return (
    <div className="hero-marquee-group" aria-hidden={hidden || undefined}>
      {items.map((item) => {
        const body = (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.logo} alt="" loading="eager" />
        );

        return item.external ? (
          <a
            key={item.key}
            href={item.href}
            className="hero-marquee-chip"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={hidden ? undefined : item.name}
            title={item.name}
            tabIndex={hidden ? -1 : undefined}
          >
            {body}
          </a>
        ) : (
          <Link
            key={item.key}
            href={item.href}
            className="hero-marquee-chip"
            aria-label={hidden ? undefined : item.name}
            title={item.name}
            tabIndex={hidden ? -1 : undefined}
          >
            {body}
          </Link>
        );
      })}
    </div>
  );
}

type Props = {
  hero: HeroSection;
  /** Companies (panel list) and brand logos (marquee) are derived from these. */
  sectors: SectorPage[];
  foundedYear: number;
};

export default function Hero({ hero, sectors, foundedYear }: Props) {
  const groups = heroGroups(sectors);
  const marqueeItems = allSectorMarquee(sectors);
  const statLines = lines(hero.statLabel);

  return (
    <section id="hero">
      <div className="hero-main">
        <div className="hl">
          <div className="hl-eyebrow">{hero.eyebrow}</div>
          <h1>
            <span className="hl-accent">{hero.titleAccent}</span> {hero.title}
          </h1>
          <div className="hl-badge">★&nbsp;{hero.badgeLabel}</div>
          <p>{hero.lead}</p>
          <Link href={hero.ctaHref || "/"} className="btn-red">
            {hero.ctaLabel} &nbsp;→
          </Link>
        </div>
        <div className="hr-panel">
          <div className="hr-stat">
            <div className="hr-big">
              {yearsSince(foundedYear)}
              <span>+</span>
            </div>
            <div className="hr-sub">
              {statLines.map((line, i) => (
                <Fragment key={i}>
                  {i > 0 ? <br /> : null}
                  {line}
                </Fragment>
              ))}
            </div>
          </div>
          <div className="hr-scroll">
            <div className="hr-items">
              <div className="hr-items-head">{hero.panelHeading}</div>
              {groups.map((group) => (
                <div className="hr-group" key={group.slug}>
                  <div className="hr-group-head">
                    <span>{group.label}</span>
                    <span className="hr-group-count">{group.items.length}</span>
                  </div>
                  {group.items.map((item) => (
                    <Link key={item.href} href={item.href} className="hr-item">
                      <div className="hr-item-copy">
                        <div className="hr-item-title">{item.title}</div>
                        <div className="hr-item-sub">{item.sub}</div>
                        {item.status ? (
                          <span className="hr-item-badge">{item.status}</span>
                        ) : null}
                      </div>
                      <div className="hr-arrow">→</div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <Link href={hero.contactHref || "/"} className="hr-contact">
            <div className="hr-contact-icon">✉</div>
            <div className="hr-contact-text">
              <strong>{hero.contactTitle}</strong>
              <span>{hero.contactSub}</span>
            </div>
          </Link>
        </div>
      </div>
      {marqueeItems.length > 0 ? (
        <div className="hero-marquee" role="region" aria-label="Featured VOITH brands">
          <div className="hero-marquee-label">
            <span className="hero-marquee-label-dot" aria-hidden="true" />
            <span>{hero.marqueeLabel}</span>
          </div>
          <div className="hero-marquee-viewport">
            <div className="hero-marquee-track">
              <MarqueeLane items={marqueeItems} />
              <MarqueeLane items={marqueeItems} hidden />
              <MarqueeLane items={marqueeItems} hidden />
              <MarqueeLane items={marqueeItems} hidden />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
