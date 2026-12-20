import Link from "next/link";
import type { AnchorHTMLAttributes, ImgHTMLAttributes } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Same element mapping as the MDX articles (src/mdx-components.tsx): internal
 * links use next/link, external links open in a new tab, images lazy-load.
 * Styling comes from the surrounding `.ms-prose` wrapper. Raw HTML in the
 * markdown is not rendered (react-markdown escapes it by default).
 */
const components: Components = {
  a: ({ node: _node, href = "", ...props }) => {
    void _node;
    const isInternal = href.startsWith("/") || href.startsWith("#");
    if (isInternal) {
      return (
        <Link href={href} {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)} />
      );
    }
    return <a href={href} target="_blank" rel="noopener noreferrer" {...props} />;
  },
  img: ({ node: _node, ...props }) => {
    void _node;
    return (
      // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
      <img loading="lazy" {...(props as ImgHTMLAttributes<HTMLImageElement>)} />
    );
  },
};

export default function Markdown({ source }: { source: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {source}
    </ReactMarkdown>
  );
}
