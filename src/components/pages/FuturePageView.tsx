import type { FuturePageContent } from "@/lib/cms-types";
import Reveal from "../Reveal";
import PageShell from "./PageShell";

type Props = { page: FuturePageContent; foundedYear: number };

export default function FuturePageView({ page, foundedYear }: Props) {
  return (
    <PageShell theme="future" hero={page.hero} foundedYear={foundedYear}>
      <section className="pg-initiatives">
        <Reveal className="pg-init-intro">
          <span className="pg-init-eyebrow">{page.eyebrow}</span>
          <h2 className="pg-init-heading">{page.title}</h2>
        </Reveal>

        <div className="pg-init-rows">
          {page.items.map((item, i) => (
            <Reveal
              as="article"
              key={`${i}-${item.title}`}
              className={`pg-init-row${i % 2 === 1 ? " pg-init-row--flip" : ""}`}
            >
              <div className="pg-init-figure">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt={item.title} loading="lazy" />
                <span className="pg-init-index" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="pg-init-copy">
                <div className="pg-init-tags">
                  <span className="pg-init-cat">{item.category}</span>
                  {item.status ? (
                    <span className="pg-init-status">
                      <span className="pg-init-status-dot" aria-hidden="true" />
                      {item.status}
                    </span>
                  ) : null}
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
