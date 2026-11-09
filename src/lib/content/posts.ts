/**
 * Blog content loader — the one module that knows posts are MDX files in
 * `src/content/blog/` (ADR-0047). Views, the sitemap, the RSS feed and
 * `llms.txt` read posts only through these functions, so moving the content to
 * a CMS (e.g. Sanity) later means rewriting this file and nothing else.
 *
 * Server-only (it reads the file system) and build-time only: every consumer
 * is statically generated.
 */
import fs from "node:fs";
import path from "node:path";
import type { ComponentType } from "react";
import GithubSlugger from "github-slugger";

import { postMetaSchema, type PostMeta } from "@/lib/content/schema";

const POSTS_DIR = path.join(process.cwd(), "src/content/blog");
const WORDS_PER_MINUTE = 230;

export interface TocEntry {
  id: string;
  text: string;
}

export interface Post extends PostMeta {
  slug: string;
  /** Root-relative URL. */
  path: string;
  readingMinutes: number;
  /** The post's `##` headings, with the ids `rehype-slug` gives them. */
  toc: TocEntry[];
}

const showDrafts = process.env.NODE_ENV !== "production";

/** File names starting with `_` (templates, notes) are never posts. */
const postSlugs = () =>
  fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".mdx") && !f.startsWith("_"))
    .map((f) => f.replace(/\.mdx$/, ""));

/** Heading source → its visible text: `[label](url)` → `label`, emphasis/code marks dropped. */
const stripMarkdown = (s: string) =>
  s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*_]/g, "").trim();

/** TOC + reading time from the raw source (code fences and JSX ignored). */
function analyse(source: string): Pick<Post, "readingMinutes" | "toc"> {
  const prose = source.replace(/```[\s\S]*?```/g, "").replace(/^export const meta[\s\S]*?\n};?\n/m, "");
  const slugger = new GithubSlugger();
  const toc: TocEntry[] = [];
  // rehype-slug slugs every heading in order, so h3s advance the slugger too.
  for (const [, hashes, raw] of prose.matchAll(/^(#{2,3})\s+(.+)$/gm)) {
    const text = stripMarkdown(raw);
    const id = slugger.slug(text);
    if (hashes.length === 2) toc.push({ id, text });
  }
  const words = prose.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return { toc, readingMinutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)) };
}

async function loadMeta(slug: string): Promise<PostMeta> {
  const mod: { meta?: unknown } = await import(`@/content/blog/${slug}.mdx`);
  const parsed = postMetaSchema.safeParse(mod.meta);
  if (!parsed.success) {
    throw new Error(`Invalid meta in src/content/blog/${slug}.mdx:\n${parsed.error.message}`);
  }
  return parsed.data;
}

async function loadPost(slug: string): Promise<Post> {
  const meta = await loadMeta(slug);
  const source = fs.readFileSync(path.join(POSTS_DIR, `${slug}.mdx`), "utf8");
  return { ...meta, slug, path: `/blog/${slug}`, ...analyse(source) };
}

/** Every published post, newest first. */
export async function getAllPosts(): Promise<Post[]> {
  const posts = await Promise.all(postSlugs().map(loadPost));
  return posts
    .filter((p) => showDrafts || !p.draft)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** One post plus its compiled MDX body, or `undefined` for an unknown slug. */
export async function getPost(slug: string): Promise<{ post: Post; Content: ComponentType } | undefined> {
  const post = (await getAllPosts()).find((p) => p.slug === slug);
  if (!post) return undefined;
  const { default: Content } = await import(`@/content/blog/${slug}.mdx`);
  return { post, Content };
}

/** Posts that point at a service page, newest first. */
export async function getPostsForService(serviceSlug: string, limit = 3): Promise<Post[]> {
  return (await getAllPosts()).filter((p) => p.relatedService === serviceSlug).slice(0, limit);
}

/** Same pillar first, then shared tags, then newest — excluding the post itself. */
export async function getRelatedPosts(post: Post, limit = 3): Promise<Post[]> {
  const score = (p: Post) =>
    (p.pillar === post.pillar ? 10 : 0) + p.tags.filter((t) => post.tags.includes(t)).length;
  return (await getAllPosts())
    .filter((p) => p.slug !== post.slug)
    .sort((a, b) => score(b) - score(a) || b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);
}
