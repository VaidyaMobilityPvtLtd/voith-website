import Image from "next/image";
import type { FounderSection } from "@/lib/cms-types";

/** Home page founder spotlight (section key "founder"). */
export default function Features({ founder }: { founder: FounderSection }) {
  return (
    <section id="features">
      <div className="features-founder">
        <div className="founder-copy">
          <span className="founder-eyebrow">
            <span className="founder-eyebrow-dot" aria-hidden="true" />
            {founder.eyebrow}
          </span>
          <h2 className="founder-name">{founder.name}</h2>
          <div className="founder-rule" aria-hidden="true" />
          {founder.paragraphs.map((paragraph, i) => (
            <p key={`${i}-${paragraph.slice(0, 32)}`}>{paragraph}</p>
          ))}
          {founder.yatraPdf.href ? (
            <a
              className="founder-pdf"
              href={founder.yatraPdf.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {founder.yatraPdf.label}
              <span className="founder-pdf-icon" aria-hidden="true">
                ↗
              </span>
            </a>
          ) : null}
        </div>
        <div className="founder-photo">
          {founder.photo ? (
            <Image
              src={founder.photo}
              alt={founder.name}
              fill
              sizes="(max-width: 800px) 100vw, 42vw"
              className="founder-photo-img"
              priority
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
