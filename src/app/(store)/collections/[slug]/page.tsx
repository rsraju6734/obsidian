import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { GridSkeleton } from "@/components/shop/GridSkeleton";
import { getAllProducts, getCategories } from "@/lib/catalog";
import type { ProductDTO } from "@/lib/types";

const SPECIAL: Record<string, { title: string; italic: string; blurb: string; filter: (p: ProductDTO) => boolean }> = {
  "new-arrivals": { title: "New", italic: "arrivals", blurb: "The latest pieces to land in the atelier.", filter: (p) => p.flags.newArrival },
  "best-sellers": { title: "Best", italic: "sellers", blurb: "The pieces our customers come back for.", filter: (p) => p.flags.bestSeller },
  trending: { title: "Trending", italic: "now", blurb: "What everyone is ordering this week.", filter: (p) => p.flags.trending },
  "limited-edition": { title: "Limited", italic: "edition", blurb: "Numbered runs. When they're gone, the pattern is retired.", filter: (p) => p.flags.limited },
  men: { title: "Men's", italic: "collection", blurb: "Cut for men, plus every unisex essential.", filter: (p) => p.gender === "men" || p.gender === "unisex" },
  women: { title: "Women's", italic: "collection", blurb: "Cut for women, plus every unisex essential.", filter: (p) => p.gender === "women" || p.gender === "unisex" },
};

export async function generateStaticParams() {
  const cats = await getCategories();
  return [...Object.keys(SPECIAL), ...cats.map((c) => c.slug)].map((slug) => ({ slug }));
}

async function resolve(slug: string) {
  const special = SPECIAL[slug];
  if (special) return { ...special, category: null };
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) return null;
  const [first, ...rest] = cat.name.split(" ");
  return {
    title: first ?? cat.name,
    italic: rest.join(" ") || "collection",
    blurb: cat.description,
    filter: (p: ProductDTO) => p.category?.slug === slug,
    category: cat,
  };
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await resolve(slug);
  if (!c) return { title: "Collection not found" };
  return { title: `${c.title} ${c.italic}`, description: c.blurb, alternates: { canonical: `/collections/${slug}` } };
}

export default function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="container-x pb-28 pt-14">
          <div className="skeleton mb-14 h-28 w-2/3 rounded-xl" />
          <GridSkeleton />
        </div>
      }
    >
      <CollectionContent params={params} />
    </Suspense>
  );
}

async function CollectionContent({ params }: { params: PageProps<"/collections/[slug]">["params"] }) {
  const { slug } = await params;
  const c = await resolve(slug);
  if (!c) notFound();
  const [all, categories] = await Promise.all([getAllProducts(), getCategories()]);
  const products = all.filter(c.filter);
  return (
    <div className="container-x pb-28 pt-14">
      <header className="mb-14 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="eyebrow text-mute">Collection</p>
          <h1 className="mt-4 font-display text-[clamp(48px,8vw,120px)] leading-[0.86] tracking-[-0.06em]">
            {c.title} <span className="font-serif italic tracking-[-0.03em]">{c.italic}</span>
          </h1>
        </div>
        <p className="max-w-sm text-[14px] leading-relaxed text-mute">{c.blurb}</p>
      </header>
      <Suspense fallback={<GridSkeleton />}>
        <ShopBrowser products={products} categories={categories} lockCategory={!!c.category} />
      </Suspense>
    </div>
  );
}
