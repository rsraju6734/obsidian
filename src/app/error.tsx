"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-[70svh] place-items-center px-6 text-center">
      <div>
        <p className="eyebrow text-mute">Something went wrong</p>
        <h1 className="mt-4 font-display text-[clamp(40px,7vw,96px)] leading-[0.9] tracking-[-0.05em]">
          A loose <span className="font-serif italic">stitch</span>
        </h1>
        <p className="mx-auto mt-5 max-w-sm text-[14px] text-mute">We couldn&apos;t load this page. Your bag is safe.</p>
        <button type="button" onClick={reset} className="btn-primary mt-8">
          Try again
        </button>
      </div>
    </main>
  );
}
