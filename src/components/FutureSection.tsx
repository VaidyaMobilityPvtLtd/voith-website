import Reveal from "./Reveal";
import type { FutureItem, FutureSection as FutureSectionContent } from "@/lib/cms-types";

type Props = { section: FutureSectionContent; items: FutureItem[] };

export default function FutureSection({ section, items }: Props) {
  return (
    <section id="future">
      <Reveal className="sh inv">
        <span className="sn">{section.eyebrow}</span>
        <h2>{section.title}</h2>
      </Reveal>
      <Reveal className="fut-grid">
        {items.map((f, i) => (
          <div className="fut-c" key={`${i}-${f.title}`}>
            <div className="fut-pill">
              {[f.category, f.status].filter(Boolean).join(", ")}
            </div>
            <h3>{f.title}</h3>
            <p>{f.description}</p>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
