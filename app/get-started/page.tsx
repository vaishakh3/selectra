import { redirect } from "next/navigation";

import { getCurrentSession } from "@/backend/auth/session";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function GetStartedPage() {
  const session = await getCurrentSession();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen px-6 py-8 lg:px-10">
      <div className="mx-auto flex max-w-[1380px] justify-end">
        <ThemeToggle />
      </div>
      <div className="mx-auto mt-8 max-w-[1380px]">
        <OnboardingWizard />
      </div>
    </main>
  );
}
