import Reveal from "./Reveal";
import type { PhilosophySection } from "@/lib/cms-types";

type Props = {
  section: PhilosophySection;
  vision: string;
  mission: string;
  values: string[];
};

export default function Philosophy({ section, vision, mission, values }: Props) {
  const blocks = [
    { label: section.visionLabel, body: vision },
    { label: section.missionLabel, body: mission },
  ];

  return (
    <section id="philosophy">
      <div className="phi-wrap">
        <div className="phi-grid">
          <Reveal className="phi-side">
            <span className="phi-eyebrow">
              <span className="phi-eyebrow-dot" aria-hidden="true" />
              {section.eyebrow}
            </span>
            <h2 className="phi-side-title">{section.title}</h2>
            <p className="phi-side-lead">{section.lead}</p>
          </Reveal>

          <div className="phi-rail">
            {blocks.map((b, i) => (
              <Reveal
                key={i}
                as="article"
                className="phi-block"
                delay={(i + 1) as 1 | 2}
              >
                <span className="phi-block-marker" aria-hidden="true" />
                <h3 className="phi-block-title">{b.label}</h3>
                <p className="phi-block-body">{b.body}</p>
              </Reveal>
            ))}

            <Reveal as="article" className="phi-block phi-block--values" delay={3}>
              <span className="phi-block-marker" aria-hidden="true" />
              <h3 className="phi-block-title">{section.valuesLabel}</h3>
              <ul className="phi-values-list">
                {values.map((v, i) => (
                  <li className="phi-value" key={`${i}-${v}`}>
                    <span className="phi-value-num">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="phi-value-name">{v}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
