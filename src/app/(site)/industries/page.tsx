import type { Metadata } from "next";
import IndustriesPageView from "@/components/pages/IndustriesPageView";
import { getContent } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.industries.metaTitle,
    description: pages.industries.hero.description,
  };
}

export default async function IndustriesPage() {
  const c = await getContent();
  return (
    <IndustriesPageView
      page={c.pages.industries}
      foundedYear={c.site.foundedYear}
      businesses={c.home.businesses.items}
      sectors={c.sectors}
      globalFeatures={c.site.globalFeatures}
      milestones={c.milestones}
    />
  );
}
