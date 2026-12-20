import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { ComponentType } from "react";
import Markdown from "@/components/Markdown";
import { getContent } from "@/lib/cms";
import { routes } from "@/lib/routes";

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  const { milestones } = await getContent();
  return milestones.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { milestones } = await getContent();
  const m = milestones.find((x) => x.slug === slug);
  if (!m) return { title: "Milestones · VOITH" };
  return {
    title: `${m.title} · VOITH`,
    description: m.description,
  };
}

/** The bundled MDX article for a milestone, if one exists. */
async function loadMdx(slug: string): Promise<ComponentType | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const mod = (await import(
      `../../../../content/milestones/${slug}.mdx`
    )) as { default: ComponentType };
    return mod.default;
  } catch {
    return null;
  }
}

export default async function MilestonePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const { milestones } = await getContent();
  const m = milestones.find((x) => x.slug === slug);
  if (!m) notFound();

  // CMS markdown body wins; otherwise fall back to the bundled MDX article.
  const body = m.body.trim();
  const MDXContent = body ? null : await loadMdx(slug);

  return (
    <div className="pg ms-article">
      <header className="pg-hero ms-article-hero">
        <div
          className="pg-hero-bg"
          style={m.heroImage ? { backgroundImage: `url(${m.heroImage})` } : undefined}
          aria-hidden="true"
        />
        <div className="pg-hero-shade" aria-hidden="true" />
        <div className="pg-hero-content">
          <nav className="pg-crumb" aria-label="Breadcrumb">
            <Link href={routes.home}>Home</Link>
            <span aria-hidden="true">/</span>
            <Link href={`${routes.home}#milestones`}>Milestones</Link>
            <span aria-hidden="true">/</span>
            <span>{m.title}</span>
          </nav>
          <p className="pg-eyebrow">{m.category}</p>
          <h1 className="pg-title">{m.title}</h1>
          <p className="pg-lead">{m.description}</p>
          <p className="ms-article-date">{m.date}</p>
        </div>
      </header>

      <div className="ms-article-body">
        <article className="ms-prose">
          {body ? <Markdown source={body} /> : MDXContent ? <MDXContent /> : null}
        </article>

        <footer className="ms-article-foot">
          <Link href={`${routes.home}#milestones`} className="ms-back">
            <span aria-hidden="true">←</span> Back to milestones
          </Link>
          <Link href={routes.contact} className="ms-article-cta">
            Get in touch
          </Link>
        </footer>
      </div>
    </div>
  );
}
