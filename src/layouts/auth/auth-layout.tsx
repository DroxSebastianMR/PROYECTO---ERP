import { Outlet } from "react-router-dom";
import { AuthHero } from "@/features/auth/components/auth-hero";

export const AuthLayout = () => (
  <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-surface font-primary text-ink lg:grid-cols-12 lg:grid-rows-1">
    <AuthHero />
    <section className="flex min-w-0 items-center justify-center py-8 lg:col-span-7">
      <div className="w-[90%] max-w-sm">
        <Outlet />
      </div>
    </section>
  </main>
);
