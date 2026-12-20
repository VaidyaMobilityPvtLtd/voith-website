import Link from "next/link";
import Reveal from "./Reveal";
import type { Milestone, MilestonesSection } from "@/lib/cms-types";

type Props = {
  section: MilestonesSection;
  milestones: Milestone[];
};

export default function Milestones({ section, milestones }: Props) {
  return (
    <section id="milestones">
      <div className="mile-l">
        <Reveal className="mile-l-inner">
          <div className="mile-l-tag">{section.eyebrow}</div>
          <h2>{section.title}</h2>
          <p>{section.lead}</p>
        </Reveal>
      </div>
      <Reveal className="mile-r">
        {milestones.map((m) => (
          <div className="ms-item" key={m.slug}>
            <div className="ms-date">{m.date}</div>
            <Link href={`/milestones/${m.slug}`} className="ms-title-link">
              <div className="ms-title">{m.title}</div>
            </Link>
            <p className="ms-desc">{m.description}</p>
            <Link href={`/milestones/${m.slug}`} className="ms-more">
              {section.readMoreLabel} →
            </Link>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
