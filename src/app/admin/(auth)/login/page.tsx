import type { Metadata } from "next";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-paper px-5">
      <div className="w-full max-w-sm">
        <p className="eyebrow text-mute">Private</p>
        <h1 className="mt-3 font-display text-[40px] leading-none tracking-[-0.04em]">
          Admin <span className="font-serif italic">sign in</span>
        </h1>
        <p className="mt-3 text-[13px] text-mute">Authorised staff only. All sign-ins are logged.</p>
        <LoginForm />
      </div>
    </main>
  );
}
