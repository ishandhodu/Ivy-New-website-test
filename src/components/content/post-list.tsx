import Link from "next/link";

import { formatDate } from "@/lib/content/format";
import type { Post } from "@/lib/content/posts";
import { PILLARS } from "@/lib/content/schema";

export interface PostListProps {
  /** Id for the `<h2>`; omit `heading` to render the list alone (the blog index). */
  id?: string;
  heading?: string;
  posts: readonly Post[];
  className?: string;
}

/**
 * Blog posts as a card grid — the blog index, a service page's reading list,
 * a post's "keep reading". Each card is one link whose name is the post title;
 * the date is a real `<time>`.
 */
export const PostList = ({ id, heading, posts, className = "" }: PostListProps) => {
  const list = (
    <ul className="m-0 grid list-none grid-cols-3 gap-[1.5rem] p-0 max-lg:grid-cols-2 max-sm:grid-cols-1">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link
            href={p.path}
            className="flex h-full flex-col gap-[0.75rem] rounded-panel border border-line bg-surface p-[1.75rem] hover:border-paper/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-sm:p-[1.5rem]"
          >
            <span className="text-[0.75rem] uppercase tracking-[0.14em] text-accent">{PILLARS[p.pillar]}</span>
            <span className="text-[1.3125rem] leading-[1.2] tracking-[-0.01em]">{p.title}</span>
            <span className="text-[0.9375rem] leading-relaxed text-ink-muted">{p.description}</span>
            <span className="mt-auto flex gap-[0.5em] pt-[0.5rem] text-[0.8125rem] text-ink-muted">
              <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>
              <span aria-hidden="true">·</span>
              <span>{p.readingMinutes} min read</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  if (!heading) return <div className={className}>{list}</div>;
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className="m-0 mb-[1.5rem] text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">{heading}</h2>
      {list}
    </section>
  );
};
