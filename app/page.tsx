import Link from "next/link";

import { LandingHero } from "@/components/marketing/landing-hero";
import { LandingStory } from "@/components/marketing/landing-story";
import { SiteHeader } from "@/components/marketing/site-header";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main>
      <SiteHeader />
      <LandingHero />
      <LandingStory />
      <section className="px-6 py-24 lg:px-10">
        <div className="ink-panel mx-auto flex max-w-[1220px] flex-col items-center justify-between gap-8 rounded-[38px] border border-white/10 px-8 py-12 text-center shadow-soft sm:px-12 lg:flex-row lg:text-left">
          <div>
            <div className="ink-kicker text-sm uppercase tracking-[0.28em]">
              Ready to operate
            </div>
            <h2 className="mt-4 text-4xl font-semibold leading-tight">
              Spin up the SaaS workspace, seed the demo org, and start a live loop locally.
            </h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="accent" size="lg" asChild>
              <Link href="/get-started">Start onboarding</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-white/15 bg-white/5 text-white hover:bg-white/10"
              asChild
            >
              <Link href="/login">Open demo workspace</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
