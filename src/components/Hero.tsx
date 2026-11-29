import Link from "next/link";
import {
  getAllSectorMarquee,
  getYearsSinceFounding,
  heroGroups,
  routes,
  type SectorMarqueeItem,
} from "@/data/content";

const marqueeItems = getAllSectorMarquee();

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

export default function Hero() {
  return (
    <section id="hero">
      <div className="hero-main">
        <div className="hl">
          <div className="hl-eyebrow">Nepal&apos;s Leading Business Group</div>
          <h1>
            <span className="hl-accent">VOITH</span> Builds Nepal&apos;s Industries Across Four
            Sectors
          </h1>
          <div className="hl-badge">★&nbsp;Founded 1964</div>
          <p>
            From Toyota to Ather Energy to cement production, VOITH has been
            pioneering Nepal&apos;s industrial and economic growth for over six decades.
          </p>
          <Link href={routes.industries} className="btn-red">
            Explore Our Group &nbsp;→
          </Link>
        </div>
        <div className="hr-panel">
          <div className="hr-stat">
            <div className="hr-big">
              {getYearsSinceFounding()}
              <span>+</span>
            </div>
            <div className="hr-sub">
              Years pioneering Nepal&apos;s economy
              <br />
              across four industries
            </div>
          </div>
          <div className="hr-scroll">
            <div className="hr-items">
              <div className="hr-items-head">Our Companies</div>
              {heroGroups.map((group) => (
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
          <Link href={routes.contact} className="hr-contact">
            <div className="hr-contact-icon">✉</div>
            <div className="hr-contact-text">
              <strong>Contact VOITH</strong>
              <span>Explore partnership &amp; investment</span>
            </div>
          </Link>
        </div>
      </div>
      {marqueeItems.length > 0 ? (
        <div className="hero-marquee" role="region" aria-label="Featured VOITH brands">
          <div className="hero-marquee-label">
            <span className="hero-marquee-label-dot" aria-hidden="true" />
            <span>Featured In</span>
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
