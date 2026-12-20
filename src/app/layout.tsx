import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { getContent } from "@/lib/cms";
import "./globals.css";

const ibmPlex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-ibm-plex",
});

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return {
    title: site.metaTitle,
    description: site.metaDescription,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={ibmPlex.variable}>
      <body className={ibmPlex.className}>{children}</body>
    </html>
  );
}
