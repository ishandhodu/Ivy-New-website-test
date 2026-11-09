import type { MDXComponents } from "mdx/types";
import Image from "next/image";
import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

/**
 * Prose styles for blog posts — each markdown element mapped to the site's
 * type scale and tokens (no `@tailwindcss/typography`; rule 4). A post's
 * `<h1>` is the page title, so a stray `#` in MDX renders as an `<h2>` to keep
 * the heading outline clean. Internal links use `next/link`; external ones
 * open in a new tab.
 */

const ProseLink = ({ href = "", children, ...rest }: ComponentPropsWithoutRef<"a">) => {
  const cls = "text-paper underline decoration-accent decoration-[0.08em] underline-offset-[0.2em] hover:decoration-paper";
  if (href.startsWith("/") || href.startsWith("#")) {
    return <Link href={href} className={cls} {...rest}>{children}</Link>;
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...rest}>
      {children}
    </a>
  );
};

const h2 = ({ children, ...rest }: ComponentPropsWithoutRef<"h2">) => (
  <h2 {...rest} className="mb-0 mt-[3rem] scroll-mt-[7rem] text-[clamp(1.625rem,2.6vw,2.125rem)] font-normal leading-[1.1] tracking-[-0.02em]">
    {children}
  </h2>
);

export const mdxElements: MDXComponents = {
  h1: h2,
  h2,
  h3: ({ children, ...rest }) => (
    <h3 {...rest} className="mb-0 mt-[2rem] scroll-mt-[7rem] text-[1.3125rem] font-medium leading-[1.2]">
      {children}
    </h3>
  ),
  h4: ({ children, ...rest }) => (
    <h4 {...rest} className="mb-0 mt-[1.5rem] text-[1.0625rem] font-medium">{children}</h4>
  ),
  p: ({ children }) => <p className="mb-0 mt-[1.25rem] leading-[1.75] text-paper/85">{children}</p>,
  a: ProseLink,
  ul: ({ children }) => <ul className="mb-0 mt-[1.25rem] flex list-disc flex-col gap-[0.5rem] pl-[1.25rem] leading-[1.7] text-paper/85 marker:text-accent">{children}</ul>,
  ol: ({ children }) => <ol className="mb-0 mt-[1.25rem] flex list-decimal flex-col gap-[0.5rem] pl-[1.25rem] leading-[1.7] text-paper/85 marker:text-ink-muted">{children}</ol>,
  li: ({ children }) => <li className="pl-[0.25rem]">{children}</li>,
  strong: ({ children }) => <strong className="font-medium text-paper">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="mx-0 mb-0 mt-[1.75rem] border-l-2 border-accent pl-[1.25rem] text-[1.125rem] italic text-paper">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-[3rem] border-0 border-t border-line" />,
  code: ({ children }) => (
    <code className="rounded-[0.25rem] bg-surface-raised px-[0.35em] py-[0.1em] font-mono text-[0.875em] text-paper">{children}</code>
  ),
  pre: ({ children }) => (
    <pre className="mb-0 mt-[1.5rem] overflow-x-auto rounded-[0.75rem] border border-line bg-surface p-[1.25rem] text-[0.875rem] leading-[1.6] [&_code]:bg-transparent [&_code]:p-0">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="mt-[1.75rem] overflow-x-auto rounded-[0.75rem] border border-line">
      <table className="w-full border-collapse text-left text-[0.9375rem]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-line bg-surface px-[1rem] py-[0.75rem] font-medium">{children}</th>,
  td: ({ children }) => <td className="border-b border-line px-[1rem] py-[0.75rem] align-top text-paper/85">{children}</td>,
};

export interface FigureProps {
  /** `/assets/blog/<slug>/...` */
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: ReactNode;
}

/** An image in a post — use `<Figure>` in MDX (markdown `![]()` has no size). */
export const Figure = ({ src, alt, width, height, caption }: FigureProps) => (
  <figure className="mx-0 mb-0 mt-[2rem]">
    <Image src={src} alt={alt} width={width} height={height} sizes="(max-width: 768px) 100vw, 44rem" className="h-auto w-full rounded-[0.75rem]" />
    {caption && <figcaption className="mt-[0.75rem] text-[0.875rem] text-ink-muted">{caption}</figcaption>}
  </figure>
);

export interface CalloutProps {
  title?: string;
  children: ReactNode;
}

/** A highlighted aside in a post — tips, warnings, "the short answer". */
export const Callout = ({ title, children }: CalloutProps) => (
  <aside className="mt-[1.75rem] rounded-[1rem] border border-line bg-surface p-[1.5rem] [&>p:first-of-type]:mt-0 [&>*:first-child]:mt-0">
    {title && <p className="m-0 mb-[0.5rem] text-[0.75rem] font-medium uppercase tracking-[0.16em] text-accent">{title}</p>}
    {children}
  </aside>
);
