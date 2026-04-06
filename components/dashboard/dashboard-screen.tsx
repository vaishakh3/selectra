"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  ChevronRight,
  CircleEllipsis,
  ClipboardList,
  FileStack,
  LogOut,
  PlayCircle,
  Users2,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { DashboardSnapshot } from "@/lib/view-models";
import { AI_PROVIDERS } from "@/lib/constants";
import { formatRelativeTime, titleCase } from "@/lib/utils";

const fallbackRoundConfigs = [
  {
    type: "coding",
    enabled: true,
    durationMinutes: 45,
    weight: 35,
    promptFocus: "Implementation depth",
  },
  {
    type: "system_design",
    enabled: true,
    durationMinutes: 35,
    weight: 25,
    promptFocus: "Tradeoffs and decomposition",
  },
];

const fallbackEvaluationPreferences = {
  strictness: "balanced",
  communicationWeight: 20,
  problemSolvingWeight: 35,
  codeQualityWeight: 25,
  systemDesignWeight: 20,
};

function verdictVariant(verdict: string) {
  if (verdict === "HIRE") {
    return "success";
  }

  if (verdict === "REJECT") {
    return "danger";
  }

  return "warning";
}

function statusVariant(status: string) {
  if (status === "COMPLETED") {
    return "success";
  }

  if (status === "LIVE") {
    return "accent";
  }

  return "outline";
}

export function DashboardScreen({ snapshot }: { snapshot: DashboardSnapshot }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [provider, setProvider] = useState(
    snapshot.organization.preferredAiProvider ?? "openai",
  );
  const [candidateForm, setCandidateForm] = useState({
    fullName: "",
    email: "",
    linkedinUrl: "",
    manualSkills: "",
    resume: null as File | null,
  });
  const [templateForm, setTemplateForm] = useState({
    templateName: "",
    roleTitle: "",
    roleOverview: "",
    requiredSkills: "",
    difficulty: "medium",
    experienceLevel: "experienced",
  });
  const [interviewForm, setInterviewForm] = useState({
    title: "Adaptive interview session",
    candidateId: snapshot.candidates[0]?.id ?? "",
    templateId: snapshot.templates[0]?.id ?? "",
    interviewerId:
      snapshot.team.find((member) => member.role !== "CANDIDATE")?.id ?? "",
  });

  const availableTabs = useMemo(
    () =>
      snapshot.session.role === "CANDIDATE"
        ? ["overview", "interviews", "reports"]
        : ["overview", "templates", "candidates", "interviews", "reports", "settings"],
    [snapshot.session.role],
  );
  const [activeTab, setActiveTab] = useState(availableTabs[0] ?? "overview");

  const templateBlueprint = snapshot.templates[0];

  function resetStatus() {
    setError("");
    setSuccessMessage("");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  function createCandidate() {
    resetStatus();

    startTransition(async () => {
      const formData = new FormData();
      formData.append("fullName", candidateForm.fullName);
      formData.append("email", candidateForm.email);
      formData.append("linkedinUrl", candidateForm.linkedinUrl);
      formData.append("manualSkills", candidateForm.manualSkills);

      if (candidateForm.resume) {
        formData.append("resume", candidateForm.resume);
      }

      const response = await fetch("/api/candidates", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Unable to add candidate.");
        return;
      }

      setCandidateForm({
        fullName: "",
        email: "",
        linkedinUrl: "",
        manualSkills: "",
        resume: null,
      });
      setSuccessMessage("Candidate profile created.");
      router.refresh();
    });
  }

  function createTemplate() {
    resetStatus();

    startTransition(async () => {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateName: templateForm.templateName,
          roleTitle: templateForm.roleTitle,
          roleOverview: templateForm.roleOverview,
          experienceLevel: templateForm.experienceLevel,
          requiredSkills: templateForm.requiredSkills
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          difficulty: templateForm.difficulty,
          roundConfigs: templateBlueprint?.roundConfigs ?? fallbackRoundConfigs,
          evaluationPreferences:
            templateBlueprint?.evaluationPreferences ?? fallbackEvaluationPreferences,
        }),
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Unable to create template.");
        return;
      }

      setTemplateForm({
        templateName: "",
        roleTitle: "",
        roleOverview: "",
        requiredSkills: "",
        difficulty: "medium",
        experienceLevel: "experienced",
      });
      setSuccessMessage("Template created.");
      router.refresh();
    });
  }

  function createInterview() {
    resetStatus();

    startTransition(async () => {
      const response = await fetch("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(interviewForm),
      });

      const payload = (await response.json()) as { error?: string; data?: { id: string } };

      if (!response.ok) {
        setError(payload.error ?? "Unable to create interview.");
        return;
      }

      setSuccessMessage("Interview loop generated.");
      router.push(`/interview/${payload.data?.id}`);
      router.refresh();
    });
  }

  function updateProvider() {
    resetStatus();

    startTransition(async () => {
      const response = await fetch("/api/settings/ai-provider", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Unable to update provider.");
        return;
      }

      setSuccessMessage("AI provider updated.");
      router.refresh();
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto grid max-w-[1600px] gap-8 px-4 py-4 lg:grid-cols-[280px_1fr] lg:px-6">
        <aside className="ink-panel rounded-[34px] border border-white/10 p-6 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              AI
            </div>
            <div>
              <div className="font-display text-lg font-semibold">
                Selectra
              </div>
              <div className="text-sm text-stone-300">{snapshot.organization.name}</div>
            </div>
          </div>

          <div className="mt-10 space-y-2">
            {availableTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex w-full items-center justify-between rounded-[20px] border px-4 py-3 text-left text-sm transition-colors ${
                  activeTab === tab
                    ? "border-accent/60 bg-accent/15 text-white"
                    : "border-white/10 bg-white/[0.06] text-stone-100 hover:bg-white/[0.1]"
                }`}
              >
                <span>{titleCase(tab)}</span>
                <ChevronRight
                  className={`h-4 w-4 ${activeTab === tab ? "text-accent" : "text-stone-400"}`}
                />
              </button>
            ))}
          </div>

          <div className="mt-10 rounded-[24px] border border-white/10 bg-white/5 p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-stone-400">
              Active identity
            </div>
            <div className="mt-3 text-lg font-semibold">{snapshot.session.name}</div>
            <div className="mt-1 text-sm text-stone-300">{snapshot.session.email}</div>
            <Badge className="mt-4 bg-white/10 text-white">
              {titleCase(snapshot.session.role)}
            </Badge>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <ThemeToggle />
            <Button
              variant="outline"
              className="flex-1 border-white/15 bg-white/5 text-white hover:bg-white/10"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </aside>

        <main className="space-y-6">
          <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
            <Card className="overflow-hidden border-border/70 bg-card/90">
              <CardContent className="grid gap-8 p-8 lg:grid-cols-[0.95fr_1.05fr]">
                <div>
                  <Badge variant="outline">Operations cockpit</Badge>
                  <h1 className="mt-4 text-balance text-4xl font-semibold leading-tight">
                    {snapshot.session.role === "CANDIDATE"
                      ? "Your interview loop is ready to run."
                      : "Run structured technical interviews with AI alongside every round."}
                  </h1>
                  <p className="mt-4 max-w-2xl text-base leading-8 text-muted-foreground">
                    {snapshot.session.role === "CANDIDATE"
                      ? "Use the live workspace to code, explain decisions, and review your completed reports."
                      : "Manage templates, intake candidates, start interview sessions, and switch providers without leaving the same operating surface."}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    {snapshot.session.role === "CANDIDATE" ? (
                      <Button asChild>
                        <Link href={snapshot.interviews[0] ? `/interview/${snapshot.interviews[0].id}` : "/dashboard"}>
                          Open my session
                        </Link>
                      </Button>
                    ) : (
                      <>
                        <Button asChild>
                          <Link
                            href={snapshot.interviews[0] ? `/interview/${snapshot.interviews[0].id}` : "/dashboard"}
                            onClick={() => {
                              if (!snapshot.interviews[0]) {
                                setActiveTab("interviews");
                              }
                            }}
                          >
                            Jump to live loop
                          </Link>
                        </Button>
                        <Button variant="secondary" asChild>
                          <Link
                            href={snapshot.reports[0] ? `/reports/${snapshot.reports[0].interviewId}` : "/dashboard"}
                            onClick={() => {
                              if (!snapshot.reports[0]) {
                                setActiveTab("reports");
                              }
                            }}
                          >
                            Review latest report
                          </Link>
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {snapshot.metrics.map((metric) => (
                    <div
                      key={metric.label}
                      className="soft-panel-strong rounded-[26px] p-5"
                    >
                      <div className="text-sm text-muted-foreground">{metric.label}</div>
                      <div className="mt-3 text-4xl font-semibold">{metric.value}</div>
                      <div className="mt-3 text-sm leading-7 text-muted-foreground">
                        {metric.helper}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/90">
              <CardHeader>
                <CardTitle>Runtime AI mode</CardTitle>
                <CardDescription>
                  Provider choice affects latency, cost, and structured-response flavor.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {AI_PROVIDERS.map((option) => (
                  <div
                    key={option.value}
                    className={`rounded-[24px] border p-4 transition-colors ${
                      provider === option.value
                        ? "border-accent bg-accent/8"
                        : "soft-panel"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="mt-1 text-sm text-muted-foreground">{option.helper}</div>
                      </div>
                      {snapshot.session.role === "ADMIN" ? (
                        <input
                          type="radio"
                          name="provider"
                          checked={provider === option.value}
                          onChange={() => setProvider(option.value)}
                        />
                      ) : (
                        <Badge variant="outline">{option.value === provider ? "Active" : "Idle"}</Badge>
                      )}
                    </div>
                  </div>
                ))}

                {snapshot.session.role === "ADMIN" ? (
                  <Button
                    variant="accent"
                    className="w-full"
                    onClick={updateProvider}
                    disabled={isPending}
                  >
                    <Bot className="h-4 w-4" />
                    Save provider
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          </div>

          {error ? <div className="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-700">{error}</div> : null}
          {successMessage ? (
            <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">
              {successMessage}
            </div>
          ) : null}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="w-full justify-start overflow-x-auto">
              {availableTabs.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {titleCase(tab)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <Card>
                  <CardHeader>
                    <CardTitle>Interviews in motion</CardTitle>
                    <CardDescription>
                      Jump into the live workspace or continue from the latest saved report.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {snapshot.interviews.length ? (
                      snapshot.interviews.slice(0, 4).map((interview) => (
                        <div
                          key={interview.id}
                          className="soft-panel flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-3">
                              <div className="font-medium">{interview.title}</div>
                              <Badge variant={statusVariant(interview.status)}>
                                {titleCase(interview.status)}
                              </Badge>
                            </div>
                            <div className="mt-2 text-sm text-muted-foreground">
                              {interview.candidate.fullName} · {interview.template.roleTitle} ·{" "}
                              {formatRelativeTime(interview.updatedAt)}
                            </div>
                          </div>
                          <div className="flex gap-3">
                            <Button variant="secondary" asChild>
                              <Link href={`/interview/${interview.id}`}>
                                Open workspace
                              </Link>
                            </Button>
                            {interview.reportId ? (
                              <Button variant="outline" asChild>
                                <Link href={`/reports/${interview.id}`}>View report</Link>
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-[24px] border border-dashed border-border p-6 text-sm text-muted-foreground">
                        No interview sessions yet. Use the Interviews tab to generate one from a
                        template and candidate profile.
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{snapshot.session.role === "CANDIDATE" ? "My profile" : "Team pulse"}</CardTitle>
                    <CardDescription>
                      {snapshot.session.role === "CANDIDATE"
                        ? "The structured profile that powers adaptive question generation."
                        : "Operators active in this workspace."}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {snapshot.session.role === "CANDIDATE" ? (
                      snapshot.candidates[0] ? (
                        <div className="soft-panel rounded-[24px] p-5">
                          <div className="text-xl font-semibold">
                            {snapshot.candidates[0].fullName}
                          </div>
                          <div className="mt-2 text-sm text-muted-foreground">
                            {snapshot.candidates[0].structuredProfile.headline}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {snapshot.candidates[0].structuredProfile.skills.map((skill) => (
                              <Badge key={skill} variant="outline">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                          {snapshot.candidates[0].hasResume ? (
                            <Button variant="outline" className="mt-4" asChild>
                              <a
                                href={`/api/candidates/${snapshot.candidates[0].id}/resume`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                View resume
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      ) : null
                    ) : (
                      snapshot.team.map((member) => (
                        <div
                          key={member.id}
                          className="soft-panel flex items-center justify-between rounded-[22px] px-4 py-4"
                        >
                          <div>
                            <div className="font-medium">{member.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {member.title ?? titleCase(member.role)}
                            </div>
                          </div>
                          <Badge variant="outline">{titleCase(member.role)}</Badge>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {snapshot.session.role !== "CANDIDATE" ? (
              <TabsContent value="templates" className="space-y-6">
                <div className="grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
                  <Card>
                    <CardHeader>
                      <CardTitle>Create a new reusable loop</CardTitle>
                      <CardDescription>
                        Roles and templates stay reusable across multiple interview sessions.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Input
                        placeholder="Template name"
                        value={templateForm.templateName}
                        onChange={(event) =>
                          setTemplateForm((state) => ({
                            ...state,
                            templateName: event.target.value,
                          }))
                        }
                      />
                      <Input
                        placeholder="Role title"
                        value={templateForm.roleTitle}
                        onChange={(event) =>
                          setTemplateForm((state) => ({
                            ...state,
                            roleTitle: event.target.value,
                          }))
                        }
                      />
                      <Textarea
                        placeholder="Role overview"
                        value={templateForm.roleOverview}
                        onChange={(event) =>
                          setTemplateForm((state) => ({
                            ...state,
                            roleOverview: event.target.value,
                          }))
                        }
                      />
                      <Input
                        placeholder="Required skills (comma separated)"
                        value={templateForm.requiredSkills}
                        onChange={(event) =>
                          setTemplateForm((state) => ({
                            ...state,
                            requiredSkills: event.target.value,
                          }))
                        }
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Select
                          value={templateForm.experienceLevel}
                          onValueChange={(value) =>
                            setTemplateForm((state) => ({
                              ...state,
                              experienceLevel: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Experience level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="intern">Intern</SelectItem>
                            <SelectItem value="fresher">Fresher</SelectItem>
                            <SelectItem value="experienced">Experienced</SelectItem>
                          </SelectContent>
                        </Select>

                        <Select
                          value={templateForm.difficulty}
                          onValueChange={(value) =>
                            setTemplateForm((state) => ({ ...state, difficulty: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Difficulty" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="easy">Easy</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="hard">Hard</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        variant="accent"
                        className="w-full"
                        onClick={createTemplate}
                        disabled={isPending}
                      >
                        <ClipboardList className="h-4 w-4" />
                        Save template
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Template library</CardTitle>
                      <CardDescription>
                        Each template carries a role definition, round layout, and evaluation preferences.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {snapshot.templates.map((template) => (
                        <div
                          key={template.id}
                          className="soft-panel rounded-[26px] p-5"
                        >
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="text-lg font-semibold">{template.name}</div>
                            <Badge variant="outline">{titleCase(template.difficulty)}</Badge>
                          </div>
                          <div className="mt-2 text-sm text-muted-foreground">
                            {template.role.title} · {template.role.requiredSkills.join(", ")}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {template.roundConfigs
                              .filter((round) => round.enabled)
                              .map((round) => (
                                <Badge key={round.type} variant="accent">
                                  {titleCase(round.type)} · {round.durationMinutes}m
                                </Badge>
                              ))}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            ) : null}

            {snapshot.session.role !== "CANDIDATE" ? (
              <TabsContent value="candidates" className="space-y-6">
                <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
                  <Card>
                    <CardHeader>
                      <CardTitle>Candidate intake</CardTitle>
                      <CardDescription>
                        Upload a resume, enrich with manual skills, and create a structured profile.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Input
                        placeholder="Candidate full name"
                        value={candidateForm.fullName}
                        onChange={(event) =>
                          setCandidateForm((state) => ({
                            ...state,
                            fullName: event.target.value,
                          }))
                        }
                      />
                      <Input
                        placeholder="Email"
                        value={candidateForm.email}
                        onChange={(event) =>
                          setCandidateForm((state) => ({
                            ...state,
                            email: event.target.value,
                          }))
                        }
                      />
                      <Input
                        placeholder="LinkedIn URL"
                        value={candidateForm.linkedinUrl}
                        onChange={(event) =>
                          setCandidateForm((state) => ({
                            ...state,
                            linkedinUrl: event.target.value,
                          }))
                        }
                      />
                      <Input
                        placeholder="Manual skills (comma separated)"
                        value={candidateForm.manualSkills}
                        onChange={(event) =>
                          setCandidateForm((state) => ({
                            ...state,
                            manualSkills: event.target.value,
                          }))
                        }
                      />
                      <Input
                        type="file"
                        accept=".pdf"
                        onChange={(event) =>
                          setCandidateForm((state) => ({
                            ...state,
                            resume: event.target.files?.[0] ?? null,
                          }))
                        }
                      />
                      <Button
                        variant="accent"
                        className="w-full"
                        onClick={createCandidate}
                        disabled={isPending}
                      >
                        <Users2 className="h-4 w-4" />
                        Create candidate profile
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Structured candidate profiles</CardTitle>
                      <CardDescription>
                        Resume parsing stores skills, projects, strengths, and stretch areas as JSON.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {snapshot.candidates.map((candidate) => (
                        <div
                          key={candidate.id}
                          className="soft-panel rounded-[26px] p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="text-lg font-semibold">{candidate.fullName}</div>
                              <div className="text-sm text-muted-foreground">
                                {candidate.email}
                              </div>
                            </div>
                            <Badge variant="outline">
                              {candidate.structuredProfile.yearsOfExperience}
                            </Badge>
                          </div>
                          <div className="mt-4 text-sm text-muted-foreground">
                            {candidate.structuredProfile.headline}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {candidate.structuredProfile.skills.slice(0, 8).map((skill) => (
                              <Badge key={skill} variant="outline">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-3">
                            {candidate.hasResume ? (
                              <Button variant="outline" size="sm" asChild>
                                <a
                                  href={`/api/candidates/${candidate.id}/resume`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {candidate.resumeFileName ?? "Open resume"}
                                </a>
                              </Button>
                            ) : (
                              <Badge variant="outline">Resume pending</Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            ) : null}

            <TabsContent value="interviews" className="space-y-6">
              {snapshot.session.role !== "CANDIDATE" ? (
                <div className="grid gap-6 xl:grid-cols-[0.84fr_1.16fr]">
                  <Card>
                    <CardHeader>
                      <CardTitle>Generate a live interview loop</CardTitle>
                      <CardDescription>
                        Combine a candidate profile and a template to create the adaptive agenda.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Input
                        placeholder="Interview title"
                        value={interviewForm.title}
                        onChange={(event) =>
                          setInterviewForm((state) => ({
                            ...state,
                            title: event.target.value,
                          }))
                        }
                      />
                      <Select
                        value={interviewForm.candidateId}
                        onValueChange={(value) =>
                          setInterviewForm((state) => ({ ...state, candidateId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select candidate" />
                        </SelectTrigger>
                        <SelectContent>
                          {snapshot.candidates.map((candidate) => (
                            <SelectItem key={candidate.id} value={candidate.id}>
                              {candidate.fullName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={interviewForm.templateId}
                        onValueChange={(value) =>
                          setInterviewForm((state) => ({ ...state, templateId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select template" />
                        </SelectTrigger>
                        <SelectContent>
                          {snapshot.templates.map((template) => (
                            <SelectItem key={template.id} value={template.id}>
                              {template.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={interviewForm.interviewerId}
                        onValueChange={(value) =>
                          setInterviewForm((state) => ({ ...state, interviewerId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Assign interviewer" />
                        </SelectTrigger>
                        <SelectContent>
                          {snapshot.team
                            .filter((member) => member.role !== "CANDIDATE")
                            .map((member) => (
                              <SelectItem key={member.id} value={member.id}>
                                {member.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="accent"
                        className="w-full"
                        onClick={createInterview}
                        disabled={isPending || !interviewForm.candidateId || !interviewForm.templateId}
                      >
                        <PlayCircle className="h-4 w-4" />
                        Start interview loop
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Active sessions</CardTitle>
                      <CardDescription>
                        Sessions include live workspaces, copilot insights, and code snapshots.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {snapshot.interviews.map((interview) => (
                        <div
                          key={interview.id}
                          className="soft-panel rounded-[26px] p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="text-lg font-semibold">{interview.title}</div>
                              <div className="text-sm text-muted-foreground">
                                {interview.candidate.fullName} · {interview.template.name}
                              </div>
                            </div>
                            <Badge variant={statusVariant(interview.status)}>
                              {titleCase(interview.status)}
                            </Badge>
                          </div>
                          <div className="mt-4 flex flex-wrap gap-3">
                            <Button variant="secondary" asChild>
                              <Link href={`/interview/${interview.id}`}>
                                Open workspace
                              </Link>
                            </Button>
                            {interview.reportId ? (
                              <Button variant="outline" asChild>
                                <Link href={`/reports/${interview.id}`}>Open report</Link>
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>My interview sessions</CardTitle>
                    <CardDescription>
                      Continue the live workspace or review completed loops.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {snapshot.interviews.map((interview) => (
                      <div
                        key={interview.id}
                        className="soft-panel flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="text-lg font-semibold">{interview.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {interview.template.roleTitle} · {formatRelativeTime(interview.updatedAt)}
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <Button variant="secondary" asChild>
                            <Link href={`/interview/${interview.id}`}>Open workspace</Link>
                          </Button>
                          {interview.reportId ? (
                            <Button variant="outline" asChild>
                              <Link href={`/reports/${interview.id}`}>View report</Link>
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="reports" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Interview reports</CardTitle>
                  <CardDescription>
                    Structured final verdicts with a timeline and code evidence.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {snapshot.reports.length ? (
                    snapshot.reports.map((report) => (
                      <div
                        key={report.id}
                        className="soft-panel flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-3">
                            <div className="text-lg font-semibold">{report.candidateName}</div>
                            <Badge variant={verdictVariant(report.verdict)}>
                              {titleCase(report.verdict)}
                            </Badge>
                          </div>
                          <div className="mt-2 max-w-3xl text-sm text-muted-foreground">
                            {report.summary}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-sm text-muted-foreground">
                            {formatRelativeTime(report.updatedAt)}
                          </div>
                          <Button asChild>
                            <Link href={`/reports/${report.interviewId}`}>
                              Open report
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-[24px] border border-dashed border-border p-6 text-sm text-muted-foreground">
                      No reports yet. Generate a report from a completed interview session.
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {snapshot.session.role !== "CANDIDATE" ? (
              <TabsContent value="settings" className="space-y-6">
                <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
                  <Card>
                    <CardHeader>
                      <CardTitle>Organization settings</CardTitle>
                      <CardDescription>
                        Runtime configuration that stays scoped to this tenant.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="soft-panel rounded-[24px] p-5">
                        <div className="text-sm text-muted-foreground">Organization</div>
                        <div className="mt-1 text-xl font-semibold">
                          {snapshot.organization.name}
                        </div>
                      </div>
                      <div className="soft-panel rounded-[24px] p-5">
                        <div className="text-sm text-muted-foreground">Current provider</div>
                        <div className="mt-1 text-xl font-semibold">{provider}</div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Reuse templates at scale</CardTitle>
                      <CardDescription>
                        Every interview can reference an existing role template and keep round weightage consistent.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {snapshot.templates.slice(0, 3).map((template) => (
                        <div
                          key={template.id}
                          className="soft-panel flex items-center justify-between rounded-[24px] px-4 py-4"
                        >
                          <div>
                            <div className="font-medium">{template.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {template.role.title}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CircleEllipsis className="h-4 w-4" />
                            {template.roundConfigs.filter((round) => round.enabled).length} rounds
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            ) : null}
          </Tabs>
        </main>
      </div>
    </div>
  );
}
