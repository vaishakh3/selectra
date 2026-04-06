"use client";

import Link from "next/link";
import { Download, FileStack, Sparkles } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { ReportBundle } from "@/lib/view-models";
import { formatRelativeTime } from "@/lib/utils";

function verdictVariant(verdict: string) {
  if (verdict === "HIRE") {
    return "success";
  }

  if (verdict === "REJECT") {
    return "danger";
  }

  return "warning";
}

export function ReportView({ report }: { report: ReportBundle }) {
  return (
    <div className="min-h-screen bg-background px-4 py-4 lg:px-6">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="print-hidden flex flex-col gap-4 rounded-[30px] border border-border/70 bg-card/90 p-6 shadow-panel lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={verdictVariant(report.verdict)}>{report.verdict}</Badge>
              <Badge variant="outline">{report.template.roleTitle}</Badge>
              <span className="text-sm text-muted-foreground">
                Generated {formatRelativeTime(report.generatedAt)}
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold">
              {report.candidate.fullName} · final interview report
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{report.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ThemeToggle />
            <Button variant="secondary" asChild>
              <Link href={`/interview/${report.interviewId}`}>Back to interview</Link>
            </Button>
            <Button variant="accent" onClick={() => window.print()}>
              <Download className="h-4 w-4" />
              Print / PDF
            </Button>
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Verdict and scorecard</CardTitle>
              <CardDescription>
                Structured scoring across the four core interview dimensions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="ink-panel rounded-[28px] p-6">
                <div className="ink-kicker text-sm uppercase tracking-[0.2em]">
                  Overall score
                </div>
                <div className="mt-3 text-6xl font-semibold">{report.scorecard.overall}</div>
                <div className="ink-copy mt-3 text-sm">{report.scorecard.summary}</div>
              </div>

              {report.scorecard.dimensions.map((dimension) => (
                <div
                  key={dimension.label}
                  className="soft-panel rounded-[24px] p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium">{dimension.label}</div>
                    <div className="text-xl font-semibold">{dimension.score}</div>
                  </div>
                  <div className="mt-3 text-sm text-muted-foreground">{dimension.rationale}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Highlights</CardTitle>
              <CardDescription>
                Strengths, risks, and the final notes that drive the hiring recommendation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-[24px] border border-border/70 bg-emerald-500/10 p-5">
                <div className="font-medium text-emerald-700">Strengths</div>
                <div className="mt-3 space-y-3">
                  {report.strengths.map((item) => (
                    <div key={item} className="text-sm text-emerald-700/90">
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[24px] border border-border/70 bg-amber-500/10 p-5">
                <div className="font-medium text-amber-700">Weaknesses</div>
                <div className="mt-3 space-y-3">
                  {report.weaknesses.map((item) => (
                    <div key={item} className="text-sm text-amber-700/90">
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="soft-panel rounded-[24px] p-5">
                <div className="font-medium">Candidate profile summary</div>
                <div className="mt-2 text-sm text-muted-foreground">
                  {report.candidate.structuredProfile.headline}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {report.candidate.structuredProfile.skills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Interview timeline</CardTitle>
              <CardDescription>
                Replay the notable moments, saves, and AI copilot refreshes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {report.timeline.map((event) => (
                <div
                  key={event.id}
                  className="soft-panel rounded-[24px] p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium">{event.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatRelativeTime(event.timestamp)}
                    </div>
                  </div>
                  <div className="mt-3 text-sm text-muted-foreground">{event.body}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Code and AI evidence</CardTitle>
              <CardDescription>
                Latest code snapshots plus the last stored interviewer copilot observations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="soft-panel rounded-[24px] p-5">
                <div className="flex items-center gap-3">
                  <FileStack className="h-5 w-5 text-accent" />
                  <div className="font-medium">Code snapshots</div>
                </div>
                <div className="mt-4 space-y-4">
                  {report.codeSnapshots.slice(-3).map((snapshot) => (
                    <div key={snapshot.id} className="rounded-[20px] bg-background p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-medium">
                          {snapshot.note ?? "Saved snapshot"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {snapshot.language}
                        </div>
                      </div>
                      <pre className="mt-3 overflow-x-auto text-xs text-muted-foreground">
                        {snapshot.code}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="soft-panel rounded-[24px] p-5">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-accent" />
                  <div className="font-medium">Latest copilot insights</div>
                </div>
                <div className="mt-4 space-y-4">
                  {report.evaluationDraft.latestInsights.slice(-3).map((entry) => (
                    <div key={entry.createdAt} className="rounded-[20px] bg-background p-4">
                      <div className="text-sm font-medium">{entry.insight.summary}</div>
                      <div className="mt-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">
                        Follow-ups
                      </div>
                      <div className="mt-2 space-y-2">
                        {entry.insight.followUps.map((item) => (
                          <div key={item} className="text-sm text-muted-foreground">
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
