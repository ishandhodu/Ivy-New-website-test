import type { MDXComponents } from "mdx/types";

import { Callout, Figure, mdxElements } from "@/components/blog/mdx-elements";

/**
 * Global MDX component map — required by `@next/mdx` in the App Router. Every
 * blog post renders through it: styled markdown elements plus the custom
 * `<Figure>` and `<Callout>` components posts may use without importing.
 */
const components: MDXComponents = { ...mdxElements, Figure, Callout };

export function useMDXComponents(): MDXComponents {
  return components;
}
