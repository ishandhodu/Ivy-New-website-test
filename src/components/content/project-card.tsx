import Image from "next/image";
import Link from "next/link";

import { caseStudyBySlug } from "@/data/content/case-studies";
import { categoryLabels, type Project } from "@/data/content/projects";

export interface ProjectCardProps {
  project: Project;
  /** `sizes` for the screenshot — the card's rendered width. */
  sizes?: string;
}

/**
 * One build as a card for the content pages (service detail, case study,
 * about). A client build links to its case study; a concept says so on the
 * card and links out to the live spec site — concepts are never presented as
 * client work. An offline build shows no link.
 */
export const ProjectCard = ({ project, sizes = "(max-width: 768px) 100vw, 33vw" }: ProjectCardProps) => {
  const study = caseStudyBySlug(project.slug);
  const href = study ? `/work/${project.slug}` : project.offline ? undefined : project.url;
  const external = !study && Boolean(href);
  const kindLabel = project.kind === "client" ? "Client work" : "Concept";

  const body = (
    <>
      <span className="relative block aspect-[16/10] overflow-hidden rounded-[1rem] bg-surface-raised">
        <Image src={project.image} alt="" fill sizes={sizes} className="object-cover object-top" />
      </span>
      <span className="mt-[1rem] flex items-center gap-[0.5rem] text-[0.75rem] uppercase tracking-[0.14em] text-ink-muted">
        <span>{kindLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{categoryLabels[project.category]}</span>
      </span>
      <span className="mt-[0.5rem] block text-[1.25rem] leading-tight">{project.name}</span>
      <span className="mt-[0.25rem] block text-[0.9375rem] text-ink-muted">{project.tag}</span>
      {external && <span className="sr-only"> (concept site, opens in a new tab)</span>}
    </>
  );

  return (
    <li className="list-none">
      {href ? (
        <Link
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="block rounded-[1rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          {body}
        </Link>
      ) : (
        <div>{body}</div>
      )}
    </li>
  );
};
