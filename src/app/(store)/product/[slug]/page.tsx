import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductDetail from "@/components/product/ProductDetail";
import ProductCard from "@/components/product/ProductCard";
import { Reveal } from "@/components/Reveal";
import { getAllProducts, getProduct } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export async function generateStaticParams() {
  const products = await getAllProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Product not found" };
  return {
    title: p.name,
    description: p.description.slice(0, 160),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.description.slice(0, 160), images: p.images[0] ? [p.images[0].url] : undefined },
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-x grid gap-10 pb-24 pt-16 lg:grid-cols-[1.25fr_1fr] lg:gap-16" aria-busy="true">
      <div className="skeleton aspect-[4/5] rounded-[24px]" />
      <div className="space-y-4">
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton h-12 w-3/4 rounded" />
        <div className="skeleton h-5 w-24 rounded" />
        <div className="skeleton mt-8 h-24 rounded-xl" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const [p, all, settings] = await Promise.all([getProduct(slug), getAllProducts(), getSettings()]);
  if (!p) notFound();

  const related = all
    .filter((x) => x.id !== p.id)
    .sort((a, b) => Number(b.category?.slug === p.category?.slug) - Number(a.category?.slug === p.category?.slug))
    .slice(0, 4);

  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    description: p.description,
    image: p.images.slice(0, 4).map((i) => new URL(i.url, site).toString()),
    brand: { "@type": "Brand", name: settings.brandName },
    offers: {
      "@type": "Offer",
      priceCurrency: settings.currency,
      price: (p.price / 100).toFixed(2),
      availability: p.totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${site}/product/${p.slug}`,
    },
  };

  return (
    <div className="container-x pb-24 pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-8 text-[12px] text-mute">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/shop" className="hover:text-ink">
              Shop
            </Link>
          </li>
          {p.category && (
            <>
              <li aria-hidden>/</li>
              <li>
                <Link href={`/collections/${p.category.slug}`} className="hover:text-ink">
                  {p.category.name}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden>/</li>
          <li className="text-ink" aria-current="page">
            {p.name}
          </li>
        </ol>
      </nav>
      <ProductDetail p={p} />

      {related.length > 0 && (
        <section className="mt-32" aria-label="You may also like">
          <h2 className="mb-10 font-display text-[clamp(30px,4vw,56px)] leading-none tracking-[-0.045em]">
            You may <span className="font-serif italic">also like</span>
          </h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
            {related.map((r, i) => (
              <Reveal key={r.id} delay={i * 80}>
                <ProductCard p={r} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
