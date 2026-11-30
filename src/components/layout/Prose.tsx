export default function Prose({ eyebrow, title, italic, updated, children }: { eyebrow: string; title: string; italic?: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="container-x pb-28 pt-14">
      <header className="mb-16 max-w-4xl">
        <p className="eyebrow text-mute">{eyebrow}</p>
        <h1 className="mt-4 font-display text-[clamp(44px,7vw,104px)] leading-[0.9] tracking-[-0.055em]">
          {title} {italic && <span className="font-serif italic">{italic}</span>}
        </h1>
        {updated && <p className="mt-6 text-[13px] text-mute">Last updated {updated}</p>}
      </header>
      <div className="max-w-2xl space-y-6 text-[15px] leading-[1.75] text-ink/80 [&_h2]:mt-14 [&_h2]:font-display [&_h2]:text-[24px] [&_h2]:tracking-tight [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
    </div>
  );
}
