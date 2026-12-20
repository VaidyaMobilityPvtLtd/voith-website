import type { Metadata } from "next";
import PeoplePageView from "@/components/pages/PeoplePageView";
import { getContent } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.people.metaTitle,
    description: pages.people.hero.description,
  };
}

// Refresh the page (and the fetched employee directory) at most once a day.
export const revalidate = 86_400;

export default async function PeoplePage() {
  const c = await getContent();
  return <PeoplePageView page={c.pages.people} foundedYear={c.site.foundedYear} />;
}
