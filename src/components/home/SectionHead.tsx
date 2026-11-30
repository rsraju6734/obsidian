import Link from "next/link";
import { Reveal } from "@/components/Reveal";

/** Splits a line into words that rise in one after another (see .words in globals.css). */
function Words({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="w" aria-hidden>
          <span style={{ "--i": start + i } as React.CSSProperties}>{w}</span>
          {i < text.split(" ").length - 1 ? "\u00a0" : ""}
        </span>
      ))}
    </>
  );
}

export default function SectionHead({
  index,
  eyebrow,
  title,
  italic,
  href,
  cta = "View all",
  dark = false,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  italic?: string;
  href?: string;
  cta?: string;
  dark?: boolean;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-14">
      <Reveal>
        <p className={`eyebrow ${dark ? "text-paper/50" : "text-mute"}`}>
          {index && <span className="mr-3 tabular-nums">{index}</span>}
          {eyebrow}
        </p>
        <h2 className="words mt-4 font-display text-[clamp(34px,5vw,72px)] leading-[0.95] tracking-[-0.045em]" aria-label={italic ? `${title} ${italic}` : title}>
          <Words text={title} />{" "}
          {italic && (
            <span className="font-serif text-[1.08em] italic tracking-[-0.02em]">
              <Words text={italic} start={title.split(" ").length} />
            </span>
          )}
        </h2>
      </Reveal>
      {href && (
        <Reveal delay={120}>
          <Link href={href} className={dark ? "btn-light" : "btn-ghost"}>
            {cta} <span aria-hidden>→</span>
          </Link>
        </Reveal>
      )}
    </div>
  );
}
