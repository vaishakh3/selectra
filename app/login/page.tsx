import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentSession } from "@/backend/auth/session";

export default async function LoginPage() {
  const session = await getCurrentSession();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen px-6 py-8 lg:px-10">
      <div className="mx-auto flex max-w-[1280px] justify-end">
        <ThemeToggle />
      </div>
      <div className="mx-auto mt-8 grid max-w-[1280px] gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="ink-panel rounded-[32px] p-8 shadow-soft sm:p-10">
          <div className="ink-kicker text-sm uppercase tracking-[0.26em]">
            Demo access
          </div>
          <h1 className="mt-6 text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            Switch between admin, interviewer, and candidate views without leaving the product.
          </h1>
          <p className="ink-copy mt-5 max-w-lg text-base leading-8">
            The seeded workspace includes a multi-tenant org, a live interview session,
            generated report, and role-based identities so you can explore the full flow.
          </p>
        </div>
        <div className="flex items-center justify-center">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
