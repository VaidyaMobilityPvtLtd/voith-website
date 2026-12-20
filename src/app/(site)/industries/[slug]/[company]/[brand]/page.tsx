import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BrandPageView from "@/components/pages/BrandPageView";
import { getContent } from "@/lib/cms";
import {
  allChildBrandParams,
  findBrand,
  findCompany,
  findSector,
} from "@/lib/content-helpers";

type Params = { slug: string; company: string; brand: string };

export async function generateStaticParams(): Promise<Params[]> {
  const { sectors } = await getContent();
  return allChildBrandParams(sectors);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug, company, brand } = await params;
  const { sectors } = await getContent();
  const data = findBrand(sectors, slug, company, brand);
  if (!data) return { title: "Industries · VOITH" };
  return {
    title: `${data.name} · VOITH`,
    description: data.description,
  };
}

export default async function BrandPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug, company, brand } = await params;
  const { sectors } = await getContent();
  const sector = findSector(sectors, slug);
  const companyData = findCompany(sectors, slug, company);
  const data = findBrand(sectors, slug, company, brand);
  if (!sector || !companyData || !data) notFound();
  return <BrandPageView sector={sector} company={companyData} brand={data} />;
}
