import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";

export function SiteHeader() {
  return (
    <header className="print-hidden absolute inset-x-0 top-0 z-40">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#16181f] text-stone-50 dark:bg-[#0c1220]">
            S
          </span>
          <div className="leading-tight">
            <div className="font-display text-base font-semibold text-stone-100">
              {APP_NAME}
            </div>
            <div className="text-xs text-stone-400">
              Multi-tenant interview intelligence
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-stone-400 md:flex">
          <a href="#platform" className="transition-colors hover:text-stone-100">
            Platform
          </a>
          <a href="#workflow" className="transition-colors hover:text-stone-100">
            Workflow
          </a>
          <a href="#reports" className="transition-colors hover:text-stone-100">
            Reports
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button
            variant="ghost"
            asChild
            className="hidden text-stone-100 hover:bg-white/8 hover:text-white sm:inline-flex"
          >
            <Link href="/login">Login</Link>
          </Button>
          <Button variant="accent" asChild>
            <Link href="/get-started">Start onboarding</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
