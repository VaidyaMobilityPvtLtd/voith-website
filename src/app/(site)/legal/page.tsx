import type { Metadata } from "next";
import PageShell from "@/components/pages/PageShell";
import { getContent } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getContent();
  return {
    title: pages.legal.metaTitle,
    description: pages.legal.hero.description,
  };
}

export default async function LegalPage() {
  const { pages, site } = await getContent();
  const page = pages.legal;

  return (
    <PageShell theme="legal" hero={page.hero} foundedYear={site.foundedYear}>
      <section className="legal-wrap">
        {page.sections.length > 1 ? (
          <nav className="legal-toc" aria-label="On this page">
            <p className="legal-toc-label">On this page</p>
            <ul>
              {page.sections.map((s, i) => (
                <li key={`${i}-${s.id}`}>
                  <a href={`#${s.id}`}>{s.title}</a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="legal-body">
          {page.updated ? <p className="legal-updated">{page.updated}</p> : null}
          {page.sections.map((s, i) => (
            <article
              key={`${i}-${s.id}`}
              id={s.id || undefined}
              className="legal-section ms-prose"
            >
              <h2>{s.title}</h2>
              {s.paragraphs.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </article>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
