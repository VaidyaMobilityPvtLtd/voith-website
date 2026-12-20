import Link from "next/link";
import type { ReactNode } from "react";
import type { PageHero } from "@/lib/cms-types";
import { withYears } from "@/lib/content-helpers";
import { routes } from "@/lib/routes";

type PageShellProps = {
  theme: "industries" | "impact" | "people" | "future" | "contact" | "why" | "legal";
  hero: PageHero;
  /** `site.foundedYear`, for the `{years}` token in `hero.stat`. */
  foundedYear: number;
  children: ReactNode;
};

export default function PageShell({
  theme,
  hero,
  foundedYear,
  children,
}: PageShellProps) {
  const { eyebrow, title, description, statLabel, heroImage } = hero;
  const stat = hero.stat ? withYears(hero.stat, foundedYear) : "";

  return (
    <div className={`pg pg-${theme}`}>
      <header className="pg-hero">
        <div
          className="pg-hero-bg"
          style={heroImage ? { backgroundImage: `url(${heroImage})` } : undefined}
          aria-hidden="true"
        />
        <div className="pg-hero-shade" aria-hidden="true" />
        <div className="pg-hero-content">
          <nav className="pg-crumb" aria-label="Breadcrumb">
            <Link href={routes.home}>Home</Link>
            <span aria-hidden="true">/</span>
            <span>{eyebrow}</span>
          </nav>
          <p className="pg-eyebrow">{eyebrow}</p>
          <h1 className="pg-title">{title}</h1>
          <p className="pg-lead">{description}</p>
          {stat && statLabel ? (
            <div className="pg-hero-badge">
              <span className="pg-hero-badge-rule" aria-hidden="true" />
              <span className="pg-hero-badge-n">{stat}</span>
              <span className="pg-hero-badge-l">{statLabel}</span>
              <span className="pg-hero-badge-rule" aria-hidden="true" />
            </div>
          ) : null}
        </div>
      </header>
      <div className="pg-body">{children}</div>
    </div>
  );
}
