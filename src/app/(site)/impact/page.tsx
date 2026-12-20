import type { Metadata } from "next";
import ImpactPageView from "@/components/pages/ImpactPageView";
import { getContent } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.impact.metaTitle,
    description: pages.impact.hero.description,
  };
}

export default async function ImpactPage() {
  const c = await getContent();
  return (
    <ImpactPageView
      page={c.pages.impact}
      site={c.site}
      testimonials={c.home.testimonials.items}
    />
  );
}
