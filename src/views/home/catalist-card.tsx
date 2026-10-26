import Image from "next/image";
import type { CatalistContent } from "@/data/content/home";

export interface CatalistCardProps {
  variant: "dark" | "light";
  content: CatalistContent;
}

/** The product's monogram on a white tile (first letter of its domain). */
const Logo = ({ url }: { url: string }) => (
  <span
    aria-hidden="true"
    className="flex size-[3.4vmin] shrink-0 items-center justify-center rounded-[0.9vmin] bg-white text-[1.9vmin] font-bold uppercase leading-none text-ink"
  >
    {url.charAt(0)}
  </span>
);

/**
 * Product card — carousel cards 2 (dark: ApplyWise) and 3 (light: Outfittr).
 * The outer sizing/transform is applied by the stage; this renders the
 * full-bleed product screenshot and the overlaid UI chrome. (The component
 * keeps its template name, "Catalist", to stay greppable against the vault.)
 */
export const CatalistCard = ({ variant, content }: CatalistCardProps) => {
  const dark = variant === "dark";
  const ink = dark ? "text-cc-dark-ink" : "text-cc-light-ink";

  return (
    <div className={`relative size-full overflow-hidden rounded-card ${ink}`}>
      <Image src={content.image} alt="" fill sizes="42vmin" className="object-cover object-top" />
      {/* Scrim so the overlaid chrome reads on any screenshot. */}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-black/45 via-black/10 to-black/70" />

      <div className="absolute inset-0 flex flex-col p-[3.2vmin] font-sans">
        <div className="flex items-center justify-between">
          <Logo url={content.url} />
          <span className="text-[1.5vmin] tracking-[0.02em] opacity-85">
            {content.url}
          </span>
        </div>

        {dark ? (
          <div className="mt-[2.6vmin] flex items-center justify-between gap-[1.5vmin] rounded-[4vmin] border border-glass-border bg-glass-dark px-[2vmin] py-[1.8vmin] backdrop-blur-[10px]">
            <span className="flex flex-col gap-[0.4vmin]">
              <span className="text-[1.4vmin] opacity-60">{content.pillLabel}</span>
              <span className="text-[2.2vmin]">{content.pillTitle}</span>
            </span>
            <span className="flex size-[3vmin] shrink-0 items-center justify-center rounded-full bg-glass-border text-[1.9vmin]">
              +
            </span>
          </div>
        ) : (
          <div className="my-auto flex items-center gap-[1.4vmin] rounded-[5vmin] bg-cc-search px-[2.2vmin] py-[2vmin] text-paper">
            <span className="flex size-[3vmin] shrink-0 items-center justify-center rounded-full bg-glass-border-soft text-[1.9vmin]">
              +
            </span>
            <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[1.7vmin] opacity-80">
              {content.searchText}
            </span>
            <span className="flex size-[3vmin] shrink-0 items-center justify-center rounded-full bg-glass-border-soft text-[1.9vmin]">
              ➤
            </span>
          </div>
        )}

        <div className="mt-auto">
          {dark ? (
            <h3 className="text-[4.6vmin] font-normal leading-[1.05]">
              {content.lead}
              <strong className="font-bold text-white">{content.leadStrong}</strong>
            </h3>
          ) : (
            <p className="text-[3.1vmin] font-normal leading-[1.2] text-paper">
              {content.lead}
              <strong className="font-bold text-white">{content.leadStrong}</strong>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
