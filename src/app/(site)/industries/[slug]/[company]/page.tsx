import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CompanyPageView from "@/components/pages/CompanyPageView";
import { getContent } from "@/lib/cms";
import {
  allCompanyParams,
  findCompany,
  findSector,
} from "@/lib/content-helpers";

type Params = { slug: string; company: string };

export async function generateStaticParams(): Promise<Params[]> {
  const { sectors } = await getContent();
  return allCompanyParams(sectors);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug, company } = await params;
  const { sectors } = await getContent();
  const data = findCompany(sectors, slug, company);
  if (!data) return { title: "Industries · VOITH" };
  return {
    title: `${data.name} · VOITH`,
    description: data.description,
  };
}

export default async function CompanyPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug, company } = await params;
  const { sectors } = await getContent();
  const sector = findSector(sectors, slug);
  const data = findCompany(sectors, slug, company);
  if (!sector || !data) notFound();
  return <CompanyPageView sector={sector} company={data} />;
}
