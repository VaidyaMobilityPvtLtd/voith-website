import { draftMode } from "next/headers";
import SiteShell from "@/components/SiteShell";
import { getContent } from "@/lib/cms";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [{ site }, draft] = await Promise.all([getContent(), draftMode()]);
  return (
    <SiteShell site={site} preview={draft.isEnabled}>
      {children}
    </SiteShell>
  );
}
