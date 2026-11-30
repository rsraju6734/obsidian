import { Suspense } from "react";
import OrdersList from "@/components/admin/OrdersList";

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-2xl" />}>
      <OrdersList />
    </Suspense>
  );
}
