import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAdmin } from "@/lib/auth";
import { AdminProvider } from "@/components/admin/AdminContext";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

async function Gate({ children }: { children: React.ReactNode }) {
  // Server-side session validation on every admin page render (always at request time).
  await connection();
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <AdminProvider me={admin.user} csrf={admin.csrfToken}>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-svh place-items-center bg-paper">
          <div className="size-6 animate-spin rounded-full border-2 border-ink/20 border-t-ink" aria-label="Loading" />
        </div>
      }
    >
      <Gate>{children}</Gate>
    </Suspense>
  );
}
