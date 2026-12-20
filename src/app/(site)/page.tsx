import { Fragment, type ReactNode } from "react";
import BrandStatement from "@/components/BrandStatement";
import Businesses from "@/components/Businesses";
import Features from "@/components/Features";
import FutureSection from "@/components/FutureSection";
import Global from "@/components/Global";
import Hero from "@/components/Hero";
import History from "@/components/History";
import Milestones from "@/components/Milestones";
import Philosophy from "@/components/Philosophy";
import Testimonials from "@/components/Testimonials";
import { getContent } from "@/lib/cms";
import type { ContentBundle, HomeSectionKey } from "@/lib/cms-types";

export const revalidate = 86_400;

/** Landing page section key → its component, fed from the content bundle. */
const sectionRenderers: Record<HomeSectionKey, (c: ContentBundle) => ReactNode> = {
  hero: (c) => (
    <Hero hero={c.home.hero} sectors={c.sectors} foundedYear={c.site.foundedYear} />
  ),
  brandStatement: (c) => (
    <BrandStatement
      section={c.home.brandStatement}
      companyFullName={c.site.companyFullName}
    />
  ),
  founder: (c) => <Features founder={c.home.founder} />,
  philosophy: (c) => (
    <Philosophy
      section={c.home.philosophy}
      vision={c.site.vision}
      mission={c.site.mission}
      values={c.site.values}
    />
  ),
  businesses: (c) => <Businesses section={c.home.businesses} />,
  global: (c) => (
    <Global
      section={c.home.global}
      features={c.site.globalFeatures}
      footprint={c.footprint}
    />
  ),
  milestones: (c) => (
    <Milestones section={c.home.milestones} milestones={c.milestones} />
  ),
  history: (c) => (
    <History section={c.home.history} items={c.pages.impact.timeline.items} />
  ),
  future: (c) => (
    <FutureSection section={c.home.future} items={c.pages.future.items} />
  ),
  testimonials: (c) => <Testimonials section={c.home.testimonials} />,
};

export default async function HomePage() {
  const content = await getContent();
  const seen = new Set<string>();
  const sections = content.home.sections.filter((s) => {
    if (!s.enabled || !(s.key in sectionRenderers) || seen.has(s.key)) return false;
    seen.add(s.key);
    return true;
  });

  return (
    <>
      {sections.map((s) => (
        <Fragment key={s.key}>{sectionRenderers[s.key](content)}</Fragment>
      ))}
    </>
  );
}
