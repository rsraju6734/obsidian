export type VariantDTO = {
  id: string;
  size: string;
  color: string;
  colorHex: string;
  stock: number;
  price: number;
};

export type ProductDTO = {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description: string;
  details: string[];
  gender: string;
  price: number;
  compareAt: number | null;
  category: { name: string; slug: string } | null;
  images: { url: string; alt: string; color: string | null }[];
  variants: VariantDTO[];
  colors: { name: string; hex: string }[];
  sizes: string[];
  totalStock: number;
  flags: { featured: boolean; bestSeller: boolean; newArrival: boolean; trending: boolean; limited: boolean };
  createdAt: string;
};

export type CategoryDTO = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  productCount: number;
};

export type HeroSlotDTO = {
  slot: number;
  label: string;
  frontImage: string;
  backImage: string | null;
  tint: string;
  product: {
    slug: string;
    name: string;
    category: string;
    description: string;
    price: number;
    compareAt: number | null;
    colorways: { name: string; hex: string; front: string; back: string | null }[];
  } | null;
};

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  sku: string;
  image: string;
  size: string;
  color: string;
  unitPrice: number; // display only; server recalculates
  quantity: number;
  maxStock: number;
};
