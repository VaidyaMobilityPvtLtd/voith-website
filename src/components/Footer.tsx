import Image from "next/image";
import Link from "next/link";
import type { SiteContent } from "@/lib/cms-types";
import { routes } from "@/lib/routes";

export default function Footer({ site }: { site: SiteContent }) {
  const year = new Date().getFullYear();
  const { footer } = site;

  return (
    <footer className="site-footer">
      <div className="foot-main">
        <div className="foot-col">
          <h3 className="foot-heading">{footer.linksHeading}</h3>
          <ul className="foot-list">
            {footer.links.map((item) => (
              <li key={`${item.label}-${item.href}`}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="foot-col">
          <h3 className="foot-heading">{footer.socialHeading}</h3>
          <ul className="foot-list">
            {site.social.map((item) => (
              <li key={`${item.label}-${item.href}`}>
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="foot-col foot-col--contact">
          <h3 className="foot-heading">{footer.contactHeading}</h3>
          <a className="foot-email" href={`mailto:${site.email}`}>
            {site.email}
          </a>
          <address className="foot-address">
            {site.addressLines.map((line, i) => (
              <span key={`${i}-${line}`}>{line}</span>
            ))}
          </address>
        </div>

        <div className="foot-brand">
          <div className="foot-brand-stack">
            <Link href={routes.home} className="foot-logo" aria-label="VOITH home">
              {site.navLogo ? (
                <Image src={site.navLogo} alt="VOITH" width={192} height={192} />
              ) : null}
            </Link>
            <p className="foot-full-name">{site.companyFullName}</p>
          </div>
        </div>
      </div>

      <hr className="foot-rule" />

      <p className="foot-copy">
        © {year} {site.companyFullName}. {footer.rightsText}
      </p>
    </footer>
  );
}
