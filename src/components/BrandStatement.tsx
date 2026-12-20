import Image from "next/image";
import Reveal from "./Reveal";
import type { BrandStatementSection } from "@/lib/cms-types";

type Props = {
  section: BrandStatementSection;
  companyFullName: string;
};

export default function BrandStatement({ section, companyFullName }: Props) {
  return (
    <section id="brand-statement">
      <div className="bs-wrap">
        <Reveal className="bs-mark">
          {section.logo ? (
            <Image
              src={section.logo}
              alt={section.logoAlt}
              width={264}
              height={264}
              className="bs-mark-img"
            />
          ) : null}
        </Reveal>
        <Reveal className="bs-name" delay={1}>
          <p className="bs-full-name">{companyFullName}</p>
        </Reveal>
        <Reveal className="bs-copy" delay={2}>
          <p>
            <span className="bs-accent">{section.accent}</span> {section.body}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
