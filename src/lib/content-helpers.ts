/**
 * Pure helpers that derive render-time values from CMS content. Nothing here
 * is stored in the bundle: hero company groups, brand marquees, lookups and
 * years-since-founding are always computed from the content passed in.
 */

import type {
  ChildBrand,
  SectorBrand,
  SectorPage,
} from "./cms-types";
import { routes } from "./routes";

/* ──────────────────────────── lookups ──────────────────────────── */

export function findSector(
  sectors: SectorPage[],
  slug: string,
): SectorPage | undefined {
  return sectors.find((s) => s.slug === slug);
}

/** An operating company within a sector. */
export function findCompany(
  sectors: SectorPage[],
  slug: string,
  company: string,
): SectorBrand | undefined {
  return findSector(sectors, slug)?.brands.find((b) => b.slug === company);
}

/** A child brand within a company. */
export function findBrand(
  sectors: SectorPage[],
  slug: string,
  company: string,
  brand: string,
): ChildBrand | undefined {
  return findCompany(sectors, slug, company)?.children?.find(
    (c) => c.slug === brand,
  );
}

/** Card / fallback imagery for a sector: always its hero image. */
export function sectorPlaceholderImage(
  sectors: SectorPage[],
  slug: string,
): string | undefined {
  return findSector(sectors, slug)?.heroImage || undefined;
}

/** Every sector + company slug pair, for /industries/[slug]/[company]. */
export function allCompanyParams(
  sectors: SectorPage[],
): Array<{ slug: string; company: string }> {
  return sectors.flatMap((s) =>
    s.brands.map((b) => ({ slug: s.slug, company: b.slug })),
  );
}

/** Every sector + company + child-brand triple, for the brand route. */
export function allChildBrandParams(
  sectors: SectorPage[],
): Array<{ slug: string; company: string; brand: string }> {
  return sectors.flatMap((s) =>
    s.brands.flatMap((b) =>
      (b.children ?? []).map((c) => ({
        slug: s.slug,
        company: b.slug,
        brand: c.slug,
      })),
    ),
  );
}

/* ───────────────────────────── time ───────────────────────────── */

/** Full calendar years since `foundedYear`; increments each January 1. */
export function yearsSince(foundedYear: number): number {
  if (!Number.isFinite(foundedYear)) return 0;
  return new Date().getFullYear() - foundedYear;
}

/** Replaces `{years}` in a content string with the years since founding. */
export function withYears(text: string, foundedYear: number): string {
  return text.replace(/\{years\}/g, String(yearsSince(foundedYear)));
}

/* ───────────────────────────── hero ───────────────────────────── */

export type HeroItem = {
  title: string;
  sub: string;
  href: string;
  /** Optional badge, e.g. "Coming Soon", mirrors the company's `status`. */
  status?: string;
};

/** One sector's operating companies, as rendered in the hero panel list. */
export type HeroGroup = {
  slug: string;
  label: string;
  items: HeroItem[];
};

/**
 * Every operating company across the sectors, grouped by sector and linked
 * to its own page. Uses a company's `heroTitle` when it has one.
 */
export function heroGroups(sectors: SectorPage[]): HeroGroup[] {
  return sectors.map((s) => ({
    slug: s.slug,
    label: s.label,
    items: s.brands.map((company) => ({
      title: company.heroTitle || company.name,
      sub: company.role,
      href: `${routes.industries}/${s.slug}/${company.slug}`,
      status:
        company.status || (company.comingSoon ? "Coming Soon" : undefined),
    })),
  }));
}

/* ─────────────────────────── marquees ─────────────────────────── */

/**
 * One entry in a brand marquee: the product-level entity a visitor
 * recognises, e.g. Toyota rather than United Traders Syndicate. Only brands
 * with a logo of their own appear.
 */
export type SectorMarqueeItem = {
  /** Stable React key, unique within the marquee. */
  key: string;
  /** Carried on the link, not drawn: the logo already spells the name. */
  name: string;
  logo: string;
  /** The brand's own site when it has one, otherwise its page on this site. */
  href: string;
  external: boolean;
};

function toMarqueeItem(
  brand: SectorBrand | ChildBrand,
  key: string,
  internalHref: string,
): SectorMarqueeItem | null {
  if (!brand.logo) return null;
  return {
    key,
    name: brand.name,
    logo: brand.logo,
    href: brand.website || internalHref,
    external: Boolean(brand.website),
  };
}

/** Every logo-bearing brand in one sector, in company order. */
export function sectorMarquee(
  sectors: SectorPage[],
  slug: string,
): SectorMarqueeItem[] {
  const sector = findSector(sectors, slug);
  if (!sector) return [];
  return sector.brands
    .flatMap((company) => {
      const companyHref = `${routes.industries}/${slug}/${company.slug}`;
      const children = company.children ?? [];
      if (children.length === 0) {
        return [toMarqueeItem(company, company.slug, companyHref)];
      }
      return children.map((child) =>
        toMarqueeItem(
          child,
          `${company.slug}/${child.slug}`,
          `${companyHref}/${child.slug}`,
        ),
      );
    })
    .filter((item): item is SectorMarqueeItem => item !== null);
}

/** Every logo-bearing brand across all sectors, in sector and company order. */
export function allSectorMarquee(sectors: SectorPage[]): SectorMarqueeItem[] {
  return sectors.flatMap((s) =>
    s.brands.flatMap((company) => {
      const companyHref = `${routes.industries}/${s.slug}/${company.slug}`;
      const selfItem = toMarqueeItem(
        company,
        `${s.slug}/${company.slug}`,
        companyHref,
      );
      const childItems = (company.children ?? [])
        .map((child) =>
          toMarqueeItem(
            child,
            `${s.slug}/${company.slug}/${child.slug}`,
            `${companyHref}/${child.slug}`,
          ),
        )
        .filter((item): item is SectorMarqueeItem => item !== null);
      return [...(selfItem ? [selfItem] : []), ...childItems];
    }),
  );
}

/* ───────────────────────────── text ───────────────────────────── */

/** Splits a content string on "\n" into lines (for `<br />` rendering). */
export function lines(text: string | undefined): string[] {
  return (text ?? "").split(/\r?\n/);
}
