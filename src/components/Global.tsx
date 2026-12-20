import { Fragment } from "react";
import Reveal from "./Reveal";
import NepalFootprintMap from "./NepalFootprintMap";
import type {
  FootprintContent,
  GlobalFeature,
  GlobalSection,
} from "@/lib/cms-types";
import { lines } from "@/lib/content-helpers";

type Props = {
  section: GlobalSection;
  features: GlobalFeature[];
  footprint: FootprintContent;
};

export default function Global({ section, features, footprint }: Props) {
  return (
    <section id="global">
      <Reveal className="gl-top">
        <div>
          <div className="gl-eyebrow">{section.eyebrow}</div>
          <h2 className="gl-h2">
            {lines(section.title).map((line, i) => (
              <Fragment key={i}>
                {line}
                <br />
              </Fragment>
            ))}
            <span>{section.titleAccent}</span>
          </h2>
        </div>
        <p className="gl-desc">{section.description}</p>
      </Reveal>
      <hr className="gl-rule" />
      <Reveal className="gl-feats">
        {features.map((f, i) => (
          <div className="gl-feat" key={`${i}-${f.title}`}>
            <div className="gl-feat-ic">{f.icon}</div>
            <strong>{f.title}</strong>
            <p>{f.description}</p>
          </div>
        ))}
      </Reveal>
      <NepalFootprintMap footprint={footprint} />
    </section>
  );
}
