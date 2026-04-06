"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Building2, LineChart, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
  }),
};

export function LandingHero() {
  return (
    <section className="relative min-h-screen overflow-hidden bg-[#111318] text-stone-50 dark:bg-[#0b1220]">
      <div className="absolute inset-0 bg-grid-mask bg-[length:72px_72px] opacity-10" />
      <div className="absolute inset-x-0 top-[-22%] mx-auto h-[620px] w-[620px] rounded-full bg-accent/25 blur-3xl" />

      <div className="relative mx-auto grid min-h-screen max-w-[1500px] items-end gap-16 px-6 pb-10 pt-32 lg:grid-cols-[0.92fr_1.08fr] lg:px-10 lg:pb-14">
        <div className="max-w-xl pb-4">
          <motion.div initial="hidden" animate="visible" variants={reveal}>
            <Badge variant="accent" className="mb-6 bg-white/10 text-white">
              AI-powered loops for high-signal technical hiring
            </Badge>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={reveal}
            custom={0.1}
          >
            <div className="mb-4 text-sm uppercase tracking-[0.24em] text-stone-400">Selectra</div>
            <h1 className="text-balance text-5xl font-semibold leading-[0.96] sm:text-6xl lg:text-7xl">
              Interviews that recalibrate in real time, not after the call.
            </h1>
          </motion.div>

          <motion.p
            initial="hidden"
            animate="visible"
            variants={reveal}
            custom={0.2}
            className="mt-6 max-w-lg text-lg leading-8 text-stone-300"
          >
            Build structured, multi-tenant hiring workflows that adapt to the candidate’s
            strengths, surface stretch signal, and ship a decision-ready report before the
            panel debrief begins.
          </motion.p>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={reveal}
            custom={0.3}
            className="mt-10 flex flex-col gap-4 sm:flex-row"
          >
            <Button variant="accent" size="lg" asChild>
              <Link href="/get-started">
                Launch your workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-white/15 bg-white/5 text-white hover:bg-white/10"
              asChild
            >
              <Link href="/login">Use seeded demo accounts</Link>
            </Button>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={reveal}
            custom={0.4}
            className="mt-12 grid gap-6 border-t border-white/10 pt-6 sm:grid-cols-3"
          >
            {[
              ["70/30", "Strength-to-stretch question balance"],
              ["3 providers", "OpenAI, Groq, Gemini runtime switching"],
              ["1 report", "Structured scorecard, verdict, and replay timeline"],
            ].map(([value, label]) => (
              <div key={label}>
                <div className="text-2xl font-semibold">{value}</div>
                <div className="mt-1 text-sm text-stone-400">{label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative pb-4"
        >
          <div className="absolute inset-0 translate-y-8 rounded-[40px] bg-white/6 blur-3xl" />
          <div className="relative overflow-hidden rounded-[36px] border border-white/10 bg-white/[0.04] p-4 shadow-soft backdrop-blur-xl">
            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-[28px] border border-white/10 bg-black/20 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-stone-400">Live interview surface</div>
                    <div className="mt-1 text-xl font-semibold">Campus Hiring Loop</div>
                  </div>
                  <Badge className="bg-accent/20 text-white">Live</Badge>
                </div>
                <div className="mt-8 space-y-5">
                  <div>
                    <div className="text-xs uppercase tracking-[0.2em] text-stone-500">
                      Candidate workspace
                    </div>
                    <div className="mt-3 rounded-[24px] border border-white/10 bg-white/[0.03] p-5">
                      <div className="text-sm font-medium">
                        Design a rate-limited notifications API with retry handling.
                      </div>
                      <div className="mt-4 h-48 rounded-[20px] border border-white/10 bg-[#0b1324] p-4 font-mono text-sm text-white/70">
                        <div>type RetryWindow = &#123; attempt: number; delayMs: number &#125;;</div>
                        <div className="mt-2">function scheduleRetry(event) &#123;</div>
                        <div className="pl-4 text-stone-500">/* candidate code continues... */</div>
                        <div>&#125;</div>
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      ["Coding", "45 min"],
                      ["API / Backend", "30 min"],
                      ["System Design", "35 min"],
                    ].map(([title, value]) => (
                      <div key={title} className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                        <div className="text-xs text-stone-400">{title}</div>
                        <div className="mt-1 text-lg font-semibold">{value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="rounded-[28px] border border-white/10 bg-white/[0.05] p-5">
                  <div className="flex items-center gap-2 text-sm text-stone-300">
                    <Sparkles className="h-4 w-4" />
                    AI copilot
                  </div>
                  <div className="mt-4 text-xl font-semibold leading-tight">
                    Follow-up: ask how they would guard against duplicate jobs after a retry.
                  </div>
                  <div className="mt-4 space-y-3 text-sm text-stone-300">
                    <div className="rounded-2xl bg-black/20 p-3">
                      Positive: candidate surfaced idempotency and observability.
                    </div>
                    <div className="rounded-2xl bg-black/20 p-3">
                      Concern: missed backpressure under burst traffic.
                    </div>
                  </div>
                </div>
                <div className="rounded-[28px] border border-white/10 bg-white/[0.05] p-5">
                  <div className="flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-accent" />
                    <div>
                      <div className="font-medium">Multi-tenant control plane</div>
                      <div className="text-sm text-stone-300">
                        Separate templates, reports, and AI preferences per organization
                      </div>
                    </div>
                  </div>
                </div>
                <div className="rounded-[28px] border border-white/10 bg-white/[0.05] p-5">
                  <div className="flex items-center gap-3">
                    <LineChart className="h-5 w-5 text-accent" />
                    <div>
                      <div className="font-medium">Final verdict pack</div>
                      <div className="text-sm text-stone-300">
                        Scorecard, strengths, weaknesses, and an export-friendly report view
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
