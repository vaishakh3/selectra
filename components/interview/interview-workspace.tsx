"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import { nanoid } from "nanoid";
import {
  Activity,
  BrainCircuit,
  Download,
  Play,
  Save,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";

import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SUPPORTED_LANGUAGES } from "@/lib/constants";
import type { InterviewBundle } from "@/lib/view-models";
import { formatRelativeTime, titleCase } from "@/lib/utils";
import { useInterviewSessionStore } from "@/frontend/stores/interview-session-store";

function mapEditorLanguage(language: string) {
  if (language === "cpp") {
    return "cpp";
  }

  return language;
}

export function InterviewWorkspace({ interview }: { interview: InterviewBundle }) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const {
    language,
    code,
    answer,
    notes,
    activeQuestionId,
    latestInsight,
    evaluationDraft,
    runResult,
    hydrate,
    setLanguage,
    setCode,
    setAnswer,
    setNotes,
    setActiveQuestionId,
    setRunResult,
    setLatestInsight,
    setEvaluationDraft,
  } = useInterviewSessionStore();
  const [timeline, setTimeline] = useState(interview.timeline);
  const [codeSnapshots, setCodeSnapshots] = useState(interview.codeSnapshots);
  const [currentStatus, setCurrentStatus] = useState(interview.status);
  const [statusMessage, setStatusMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isRefreshingCopilot, setIsRefreshingCopilot] = useState(false);
  const [workspaceStage, setWorkspaceStage] = useState<"brief" | "solve" | "review">("brief");

  useEffect(() => {
    hydrate({
      activeQuestionId: interview.agenda.questions[interview.activeRound]?.id,
      codeSnapshots: interview.codeSnapshots,
      evaluationDraft: interview.evaluationDraft,
    });
  }, [hydrate, interview.activeRound, interview.agenda.questions, interview.codeSnapshots, interview.evaluationDraft]);

  useEffect(() => {
    if (!activeQuestionId && interview.agenda.questions[0]) {
      setActiveQuestionId(interview.agenda.questions[0].id);
    }
  }, [activeQuestionId, interview.agenda.questions, setActiveQuestionId]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        return;
      }

      const nextDraft = {
        ...useInterviewSessionStore.getState().evaluationDraft,
        tabSwitchCount: useInterviewSessionStore.getState().evaluationDraft.tabSwitchCount + 1,
      };
      setEvaluationDraft(nextDraft);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [setEvaluationDraft]);

  useEffect(() => {
    if (!interview.agenda.questions.length) {
      return;
    }

    const interval = setInterval(() => {
      if (answer.trim().length < 24) {
        return;
      }

      void refreshCopilot(true);
    }, 150000);

    return () => clearInterval(interval);
  }, [answer, activeQuestionId, code]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeQuestion = useMemo(
    () =>
      interview.agenda.questions.find((question) => question.id === activeQuestionId) ??
      interview.agenda.questions[interview.activeRound] ??
      interview.agenda.questions[0],
    [activeQuestionId, interview.activeRound, interview.agenda.questions],
  );
  const currentQuestionIndex = useMemo(
    () =>
      Math.max(
        interview.agenda.questions.findIndex((question) => question.id === activeQuestion?.id),
        0,
      ),
    [activeQuestion?.id, interview.agenda.questions],
  );
  const nextQuestion =
    currentQuestionIndex < interview.agenda.questions.length - 1
      ? interview.agenda.questions[currentQuestionIndex + 1]
      : null;

  async function syncWorkspace(statusOverride?: typeof currentStatus) {
    setStatusMessage("");
    setIsSaving(true);
    const timestamp = new Date().toISOString();
    const nextSnapshots = [
      ...codeSnapshots,
      {
        id: nanoid(10),
        timestamp,
        language,
        code,
        note: activeQuestion?.title ?? "Live workspace snapshot",
      },
    ];
    const nextTimeline = [
      ...timeline,
      {
        id: nanoid(10),
        timestamp,
        type: "candidate" as const,
        title: "Workspace sync",
        body: answer.trim()
          ? answer.trim().slice(0, 180)
          : `Saved code snapshot for ${activeQuestion?.title ?? "current question"}.`,
      },
    ];
    const nextDraft = {
      ...evaluationDraft,
      notes,
    };

    const response = await fetch(`/api/interviews/${interview.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        timeline: nextTimeline,
        codeSnapshots: nextSnapshots,
        evaluationDraft: nextDraft,
        activeRound: Math.max(interview.agenda.questions.findIndex((item) => item.id === activeQuestion?.id), 0),
        status: statusOverride ?? currentStatus,
      }),
    });

    setIsSaving(false);

    if (!response.ok) {
      setStatusMessage("Unable to save the latest workspace state.");
      return false;
    }

    const payload = (await response.json()) as { data: InterviewBundle };
    setTimeline(payload.data.timeline);
    setCodeSnapshots(payload.data.codeSnapshots);
    setEvaluationDraft(payload.data.evaluationDraft);
    setCurrentStatus(payload.data.status);
    setStatusMessage("Workspace synced.");
    return true;
  }

  async function runCurrentCode() {
    setIsRunning(true);
    setStatusMessage("");

    const response = await fetch(`/api/interviews/${interview.id}/run-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, code }),
    });
    const payload = (await response.json()) as {
      data?: { status: string; stdout: string; stderr: string; detail?: string };
      error?: string;
    };

    setIsRunning(false);

    if (!response.ok || !payload.data) {
      setStatusMessage(payload.error ?? "Execution failed.");
      return;
    }

    setRunResult(payload.data);
    setStatusMessage("Execution complete.");
  }

  async function refreshCopilot(silent = false) {
    if (!answer.trim()) {
      if (!silent) {
        setStatusMessage("Add a transcript excerpt or candidate reasoning first.");
      }
      return;
    }

    setIsRefreshingCopilot(true);
    const response = await fetch(`/api/interviews/${interview.id}/copilot`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transcript: answer,
        code,
        activeQuestionId: activeQuestion?.id,
      }),
    });
    const payload = (await response.json()) as {
      data?: {
        insight: typeof latestInsight;
        evaluationDraft: typeof evaluationDraft;
      };
      error?: string;
    };

    setIsRefreshingCopilot(false);

    if (!response.ok || !payload.data?.insight) {
      if (!silent) {
        setStatusMessage(payload.error ?? "Copilot refresh failed.");
      }
      return;
    }

    setLatestInsight(payload.data.insight);
    setEvaluationDraft(payload.data.evaluationDraft);
    if (!silent) {
      setStatusMessage("Copilot refreshed.");
    }
  }

  async function generateReport() {
    const saved = await syncWorkspace("COMPLETED");

    if (!saved) {
      return;
    }

    const response = await fetch(`/api/interviews/${interview.id}/report`, {
      method: "POST",
    });

    if (!response.ok) {
      setStatusMessage("Report generation failed.");
      return;
    }

    router.push(`/reports/${interview.id}`);
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background px-4 py-4 lg:px-6">
      <div className="mx-auto max-w-[1700px] space-y-3">
        <div className="flex flex-col gap-3 rounded-[26px] border border-border/70 bg-card/90 p-5 shadow-panel lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline">{titleCase(currentStatus)}</Badge>
              <Badge variant="accent">{titleCase(interview.difficulty)}</Badge>
              <span className="text-sm text-muted-foreground">
                Candidate: {interview.candidate.fullName}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-semibold">{interview.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {interview.template.role.title} · {interview.template.name} ·{" "}
              {formatRelativeTime(interview.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ThemeToggle />
            <Button variant="secondary" asChild>
              <Link href="/dashboard">Back to dashboard</Link>
            </Button>
            <Button variant="outline" onClick={() => syncWorkspace("LIVE")} disabled={isSaving}>
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save snapshot"}
            </Button>
            <Button variant="accent" onClick={generateReport}>
              <Download className="h-4 w-4" />
              Generate report
            </Button>
          </div>
        </div>

        {statusMessage ? (
          <div className="soft-panel-strong rounded-2xl px-4 py-3 text-sm text-muted-foreground">
            {statusMessage}
          </div>
        ) : null}

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Interview flow</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-2 md:grid-cols-3">
                  {[
                    {
                      key: "brief",
                      label: "1. Brief",
                      helper: "Current question",
                    },
                    {
                      key: "solve",
                      label: "2. Solve",
                      helper: "Code or discuss",
                    },
                    {
                      key: "review",
                      label: "3. Review",
                      helper: "Notes and next step",
                    },
                  ].map((stage) => (
                    <button
                      key={stage.key}
                      type="button"
                      onClick={() => setWorkspaceStage(stage.key as typeof workspaceStage)}
                      className={`rounded-[20px] border px-4 py-3 text-left transition-colors ${
                        workspaceStage === stage.key
                          ? "border-accent bg-accent/10"
                          : "soft-panel hover:bg-white/5"
                      }`}
                    >
                      <div className="font-medium">{stage.label}</div>
                      <div className="mt-1 text-xs text-muted-foreground">{stage.helper}</div>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border/70 bg-background/70 px-4 py-3">
                  <div className="text-sm font-medium">
                    Round {currentQuestionIndex + 1} of {interview.agenda.questions.length}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="outline">{titleCase(activeQuestion?.roundType ?? "discussion")}</Badge>
                    <Badge variant="accent">{titleCase(interview.difficulty)}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle>
                  {workspaceStage === "brief"
                    ? "Question brief"
                    : workspaceStage === "solve"
                      ? "Candidate workspace"
                      : "Review and notes"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {workspaceStage === "brief" ? (
                  <div className="space-y-4">
                    <div className="soft-panel rounded-[22px] p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Active prompt</div>
                          <div className="mt-2 text-xl font-semibold">
                            {activeQuestion?.title ?? "Interview prompt"}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeQuestion?.strengthsTargeted.map((item) => (
                            <Badge key={item} variant="outline">
                              Strength: {item}
                            </Badge>
                          ))}
                          {activeQuestion?.stretchTargeted.map((item) => (
                            <Badge key={item} variant="warning">
                              Follow-up: {item}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <p className="mt-4 max-h-[180px] overflow-y-auto pr-2 text-sm leading-7 text-muted-foreground">
                        {activeQuestion?.prompt}
                      </p>
                    </div>

                    <div className="flex flex-wrap justify-end gap-3">
                      <Button variant="accent" onClick={() => setWorkspaceStage("solve")}>
                        Move to workspace
                      </Button>
                    </div>
                  </div>
                ) : null}

                {workspaceStage === "solve" ? (
                  <div className="space-y-4">
                    <div className="grid gap-3 lg:grid-cols-[200px_1fr_auto]">
                      <Select
                        value={language}
                        onValueChange={(value) =>
                          setLanguage(value as "javascript" | "python" | "java" | "cpp")
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SUPPORTED_LANGUAGES.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="soft-panel rounded-2xl px-4 py-3 text-xs text-muted-foreground">
                        {codeSnapshots.length} saved snapshots · {evaluationDraft.tabSwitchCount} tab switches detected
                      </div>
                      <Button variant="outline" onClick={runCurrentCode} disabled={isRunning}>
                        <Play className="h-4 w-4" />
                        {isRunning ? "Running..." : "Run code"}
                      </Button>
                    </div>

                    <div className="overflow-hidden rounded-[28px] border border-border/70">
                      <Editor
                        height="380px"
                        language={mapEditorLanguage(language)}
                        value={code}
                        theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
                        onChange={(value) => setCode(value ?? "")}
                        options={{
                          minimap: { enabled: false },
                          fontSize: 14,
                          padding: { top: 18 },
                          roundedSelection: true,
                          scrollBeyondLastLine: false,
                        }}
                      />
                    </div>

                    {runResult ? (
                      <div className="soft-panel rounded-[22px] p-4">
                        <div className="flex items-center gap-3">
                          <Badge variant={runResult.status === "success" ? "success" : "warning"}>
                            {titleCase(runResult.status)}
                          </Badge>
                          {runResult.detail ? (
                            <span className="text-sm text-muted-foreground">{runResult.detail}</span>
                          ) : null}
                        </div>
                        {runResult.stdout ? (
                          <pre className="mt-3 max-h-[140px] overflow-auto rounded-2xl bg-background p-4 text-sm">
                            {runResult.stdout}
                          </pre>
                        ) : null}
                        {runResult.stderr ? (
                          <pre className="mt-3 max-h-[140px] overflow-auto rounded-2xl bg-rose-500/10 p-4 text-sm text-rose-700">
                            {runResult.stderr}
                          </pre>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap justify-between gap-3">
                      <Button variant="secondary" onClick={() => setWorkspaceStage("brief")}>
                        Back to brief
                      </Button>
                      <Button variant="accent" onClick={() => setWorkspaceStage("review")}>
                        Move to review
                      </Button>
                    </div>
                  </div>
                ) : null}

                {workspaceStage === "review" ? (
                  <div className="space-y-4">
                    <div className="grid gap-3 xl:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Candidate reasoning / transcript</label>
                        <Textarea
                          className="min-h-[140px]"
                          value={answer}
                          onChange={(event) => setAnswer(event.target.value)}
                          placeholder="Capture the candidate's explanation, approach, and final reasoning."
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Interviewer notes</label>
                        <Textarea
                          className="min-h-[140px]"
                          value={notes}
                          onChange={(event) => setNotes(event.target.value)}
                          placeholder="Add concise notes on correctness, communication, and confidence."
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="accent"
                        onClick={() => refreshCopilot(false)}
                        disabled={isRefreshingCopilot}
                      >
                        <Sparkles className="h-4 w-4" />
                        {isRefreshingCopilot ? "Refreshing..." : "Refresh copilot"}
                      </Button>
                      <Button variant="outline" onClick={() => syncWorkspace("LIVE")}>
                        <Activity className="h-4 w-4" />
                        Sync live state
                      </Button>
                    </div>

                    <div className="flex flex-wrap justify-between gap-3">
                      <Button variant="secondary" onClick={() => setWorkspaceStage("solve")}>
                        Back to workspace
                      </Button>
                      <div className="flex flex-wrap gap-3">
                        {nextQuestion ? (
                          <Button
                            variant="outline"
                            onClick={() => {
                              setActiveQuestionId(nextQuestion.id);
                              setWorkspaceStage("brief");
                              setStatusMessage(`Moved to round ${currentQuestionIndex + 2}.`);
                            }}
                          >
                            Next round
                          </Button>
                        ) : null}
                        <Button variant="accent" onClick={generateReport}>
                          <Download className="h-4 w-4" />
                          Generate report
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-3 xl:sticky xl:top-4 xl:self-start">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Round navigator</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[320px] pr-3">
                  <div className="space-y-3">
                    {interview.agenda.questions.map((question, index) => (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => {
                          setActiveQuestionId(question.id);
                          setWorkspaceStage("brief");
                        }}
                        className={`w-full rounded-[22px] border p-4 text-left transition-colors ${
                          question.id === activeQuestion?.id
                            ? "border-accent bg-accent/10"
                            : "soft-panel hover:bg-white/5"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <Badge variant="outline">Round {index + 1}</Badge>
                          <Badge variant="accent">{titleCase(question.roundType)}</Badge>
                        </div>
                        <div className="mt-3 font-medium">{question.title}</div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Interviewer copilot</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="soft-panel rounded-[20px] p-4">
                  <div className="flex items-center gap-3">
                    <BrainCircuit className="h-5 w-5 text-accent" />
                    <div className="font-medium">Latest insight</div>
                  </div>
                  <div className="mt-3 text-sm leading-6 text-muted-foreground">
                    {latestInsight?.summary ??
                      interview.evaluationDraft.latestInsights.at(-1)?.insight.summary ??
                      "Trigger the copilot after a meaningful candidate response to get follow-ups and risk signals."}
                  </div>
                </div>

                <Tabs defaultValue="followups">
                  <TabsList className="w-full">
                    <TabsTrigger value="followups">Follow-ups</TabsTrigger>
                    <TabsTrigger value="signals">Signals</TabsTrigger>
                    <TabsTrigger value="timeline">Timeline</TabsTrigger>
                  </TabsList>

                  <TabsContent value="followups">
                    <div className="space-y-2">
                      {(latestInsight?.followUps ??
                        interview.evaluationDraft.latestInsights.at(-1)?.insight.followUps ??
                        ["Ask the candidate to walk through the simplest correct approach first."]).map((item) => (
                        <div key={item} className="soft-panel rounded-[18px] px-3 py-3 text-sm">
                          {item}
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="signals">
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                          Positives
                        </div>
                        <div className="mt-2 space-y-2">
                          {(latestInsight?.positives ??
                            interview.evaluationDraft.latestInsights.at(-1)?.insight.positives ??
                            []).map((item) => (
                            <div key={item} className="rounded-[18px] bg-emerald-500/10 px-3 py-3 text-sm text-emerald-700">
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>

                      <Separator />

                      <div>
                        <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                          Concerns
                        </div>
                        <div className="mt-2 space-y-2">
                          {(latestInsight?.concerns ??
                            interview.evaluationDraft.latestInsights.at(-1)?.insight.concerns ??
                            []).map((item) => (
                            <div key={item} className="rounded-[18px] bg-amber-500/10 px-3 py-3 text-sm text-amber-700">
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="timeline">
                    <ScrollArea className="h-[220px] pr-3">
                      <div className="space-y-2">
                        {timeline.map((event) => (
                          <div key={event.id} className="soft-panel rounded-[18px] p-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-sm font-medium">{event.title}</div>
                              <div className="text-xs text-muted-foreground">
                                {formatRelativeTime(event.timestamp)}
                              </div>
                            </div>
                            <div className="mt-2 text-sm text-muted-foreground">{event.body}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
