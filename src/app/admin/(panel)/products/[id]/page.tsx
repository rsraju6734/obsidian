import { Suspense } from "react";
import ProductEditor from "@/components/admin/ProductEditor";

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-[70svh] rounded-2xl" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/products/[id]">["params"] }) {
  const { id } = await params;
  return <ProductEditor id={id === "new" ? null : id} />;
}
