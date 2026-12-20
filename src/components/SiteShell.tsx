import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import PreviewPill from "@/components/PreviewPill";
import type { SiteContent } from "@/lib/cms-types";

export default function SiteShell({
  site,
  preview = false,
  children,
}: {
  site: SiteContent;
  /** Draft mode is on: show the "Preview mode · Exit" pill. */
  preview?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <Nav
        nav={site.nav}
        logo={site.navLogo}
        industryDropdown={site.industryDropdown}
      />
      <main>{children}</main>
      <Footer site={site} />
      {preview ? <PreviewPill /> : null}
    </>
  );
}
