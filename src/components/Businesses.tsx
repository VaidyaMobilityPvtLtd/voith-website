import Link from "next/link";
import Reveal from "./Reveal";
import type { BusinessesSection } from "@/lib/cms-types";
import { routes } from "@/lib/routes";

export default function Businesses({ section }: { section: BusinessesSection }) {
  return (
    <section id="businesses">
      <div className="biz-wrap">
        <Reveal className="biz-head">
          <span className="biz-eyebrow">
            <span className="biz-eyebrow-dot" aria-hidden="true" />
            {section.eyebrow}
          </span>
          <h2 className="biz-title">{section.title}</h2>
          <p className="biz-lead">{section.lead}</p>
        </Reveal>

        <div className="biz-grid">
          {section.items.map((b, i) => {
            const href = b.sectorSlug
              ? `${routes.industries}/${b.sectorSlug}`
              : routes.industries;
            return (
              <Reveal
                key={`${i}-${b.category}`}
                className="biz-card"
                delay={((i % 4) + 1) as 1 | 2 | 3 | 4}
              >
                <div
                  className="biz-card-media"
                  style={{ backgroundImage: `url(${b.image})` }}
                  aria-hidden="true"
                />
                <div className="biz-card-body">
                  <h3 className="biz-card-title">{b.category}</h3>
                  <p className="biz-card-sub">{b.sub}</p>
                  <Link href={href} className="biz-card-link">
                    {section.linkLabel} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
