"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, BrainCircuit, Clock3, Database, FileText, Layers3 } from "lucide-react";

import { Badge } from "@/components/ui/badge";

const features = [
  {
    title: "Organizations stay isolated by default",
    body: "Every template, candidate, interview session, report, and cache entry is scoped to an organization ID all the way down the stack.",
    icon: Layers3,
  },
  {
    title: "Resume intake becomes structured interview context",
    body: "Upload a PDF, add LinkedIn or manual skills, and store a normalized candidate profile that the question engine can reason over.",
    icon: FileText,
  },
  {
    title: "AI provider switching stays runtime-safe",
    body: "Choose OpenAI, Groq, or Gemini via environment variables or the admin settings panel without changing application code.",
    icon: BrainCircuit,
  },
  {
    title: "The copilot stays useful, not noisy",
    body: "Insights refresh on a throttled cadence so interviewers get signal on reasoning gaps, hesitation, and follow-up probes without constant interruption.",
    icon: Clock3,
  },
  {
    title: "Reports carry the whole session forward",
    body: "Timeline events, code snapshots, evaluation notes, score dimensions, and verdicts land in a single final surface that teams can review quickly.",
    icon: Database,
  },
];

export function LandingStory() {
  return (
    <div className="bg-background text-foreground">
      <section id="platform" className="mx-auto max-w-[1360px] px-6 py-24 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-[0.72fr_1.28fr]">
          <div>
            <Badge variant="outline">Platform spine</Badge>
            <h2 className="mt-5 text-balance text-4xl font-semibold leading-tight sm:text-5xl">
              A calm operating system for technical hiring, from onboarding to decision.
            </h2>
            <p className="mt-5 max-w-md text-base leading-8 text-muted-foreground">
              The product is built like a SaaS platform first: premium surfaces for operators,
              modular REST APIs for product teams, and an AI layer that can swap providers
              as cost, speed, or compliance needs change.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: index * 0.06 }}
                className="rounded-[30px] border border-border/70 bg-card/80 p-7 shadow-panel"
              >
                <feature.icon className="h-6 w-6 text-accent" />
                <h3 className="mt-6 text-xl font-semibold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{feature.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="workflow"
        className="border-y border-border/70 bg-secondary/35 py-24"
      >
        <div className="mx-auto grid max-w-[1360px] gap-14 px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
          <div className="ink-panel rounded-[34px] p-8 sm:p-10">
            <Badge variant="accent" className="bg-white/10 text-white">
              Workflow
            </Badge>
            <div className="mt-6 space-y-8">
              {[
                "Onboard a company, define a role, tune round weightages, and save the setup as a reusable template.",
                "Intake a candidate from a PDF resume and manual skill input, then generate an adaptive agenda with a 70/30 strength-to-stretch mix.",
                "Run the interview in a split workspace with Monaco on the left and a throttled interviewer copilot on the right.",
                "Publish a structured report with timeline replay, code snapshots, and a hire / hold / reject recommendation.",
              ].map((step, index) => (
                <div key={step} className="flex gap-4">
                  <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-sm">
                    0{index + 1}
                  </div>
                  <p className="max-w-xl text-base leading-8 text-stone-300">{step}</p>
                </div>
              ))}
            </div>
          </div>

          <div id="reports" className="flex flex-col justify-between">
            <div>
              <Badge variant="outline">Report intelligence</Badge>
              <h2 className="mt-5 text-4xl font-semibold leading-tight">
                Hiring panels leave with a verdict, not scattered notes.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-8 text-muted-foreground">
                Reports pull in the interview timeline, code artifacts, evaluator notes, and AI
                observations into a single review surface that can be printed or exported.
              </p>
            </div>

            <div className="mt-10 space-y-4 rounded-[30px] border border-border/70 bg-card/85 p-7 shadow-panel">
              {[
                "Problem Solving score with rationale",
                "Code Quality score with code snapshot context",
                "System Design Thinking and Communication signal",
                "Strengths, weaknesses, and final recommendation",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between rounded-2xl bg-secondary/50 px-4 py-3 text-sm"
                >
                  <span>{item}</span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
