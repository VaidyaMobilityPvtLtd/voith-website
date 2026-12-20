import type { Metadata } from "next";
import FuturePageView from "@/components/pages/FuturePageView";
import { getContent } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.future.metaTitle,
    description: pages.future.hero.description,
  };
}

export default async function FuturePage() {
  const c = await getContent();
  return <FuturePageView page={c.pages.future} foundedYear={c.site.foundedYear} />;
}
