import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SectorPageView from "@/components/pages/SectorPageView";
import { getContent } from "@/lib/cms";
import { findSector } from "@/lib/content-helpers";

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  const { sectors } = await getContent();
  return sectors.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { sectors } = await getContent();
  const data = findSector(sectors, slug);
  if (!data) return { title: "Industries · VOITH" };
  return {
    title: `${data.label} · VOITH`,
    description: data.description,
  };
}

export default async function SectorPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const { sectors } = await getContent();
  const data = findSector(sectors, slug);
  if (!data) notFound();
  return <SectorPageView data={data} sectors={sectors} />;
}
