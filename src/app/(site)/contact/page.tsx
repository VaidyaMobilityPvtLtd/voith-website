import type { Metadata } from "next";
import ContactPageView from "@/components/pages/ContactPageView";
import { getContent } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.contact.metaTitle,
    description: pages.contact.hero.description,
  };
}

export default async function ContactPage() {
  const c = await getContent();
  return <ContactPageView page={c.pages.contact} site={c.site} />;
}
