"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EXPERIENCE_LEVELS, INTERVIEW_ROUNDS } from "@/lib/constants";
import { titleCase } from "@/lib/utils";
import { useOnboardingStore } from "@/frontend/stores/onboarding-store";

const steps = [
  "Company",
  "Role",
  "Interview",
  "Evaluation",
];

export function OnboardingWizard() {
  const router = useRouter();
  const store = useOnboardingStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [skillDraft, setSkillDraft] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const completion = useMemo(
    () => ((currentStep + 1) / steps.length) * 100,
    [currentStep],
  );

  function addSkill() {
    const next = skillDraft.trim();

    if (!next) {
      return;
    }

    store.update({
      requiredSkills: Array.from(new Set([...store.requiredSkills, next])),
    });
    setSkillDraft("");
  }

  function submit() {
    setError("");
    startTransition(async () => {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName: store.companyName,
          hiringScale: store.hiringScale,
          adminName: store.adminName,
          adminEmail: store.adminEmail,
          adminPassword: store.adminPassword,
          roleTitle: store.roleTitle,
          roleOverview: store.roleOverview,
          experienceLevel: store.experienceLevel,
          requiredSkills: store.requiredSkills,
          templateName: store.templateName,
          difficulty: store.difficulty,
          roundConfigs: store.roundConfigs,
          evaluationPreferences: store.evaluationPreferences,
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Unable to create workspace.");
        return;
      }

      store.reset();
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="ink-panel rounded-[32px] p-8 shadow-soft sm:p-10">
        <div className="ink-kicker text-sm uppercase tracking-[0.28em]">
          Guided onboarding
        </div>
        <h1 className="mt-6 text-balance text-4xl font-semibold leading-tight sm:text-5xl">
          Configure a reusable interview system before you meet the first candidate.
        </h1>
        <p className="ink-copy mt-5 max-w-lg text-base leading-8">
          This wizard creates the organization, the admin account, the first role definition,
          and a complete interview template with scoring preferences.
        </p>
        <div className="mt-10 space-y-4">
          {steps.map((step, index) => (
            <div
              key={step}
              className={`rounded-[22px] border px-4 py-4 transition-colors ${
                currentStep === index
                  ? "border-white/20 bg-white/12"
                  : "border-white/10 bg-white/6"
              }`}
            >
              <div className="ink-kicker text-xs uppercase tracking-[0.2em]">
                Step 0{index + 1}
              </div>
              <div className="mt-1 text-lg font-medium">{step}</div>
            </div>
          ))}
        </div>
      </div>

      <Card className="border-border/80 bg-card/95">
        <CardHeader>
          <CardTitle>{steps[currentStep]} setup</CardTitle>
          <CardDescription>
            Keep this focused and operational. Everything here feeds the product shell and
            AI layer immediately.
          </CardDescription>
          <Progress value={completion} className="mt-2" />
        </CardHeader>
        <CardContent className="space-y-6">
          {currentStep === 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-medium">Company name</label>
                <Input
                  value={store.companyName}
                  onChange={(event) => store.update({ companyName: event.target.value })}
                  placeholder="Demo Talent Labs"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Hiring scale</label>
                <Input
                  value={store.hiringScale}
                  onChange={(event) => store.update({ hiringScale: event.target.value })}
                  placeholder="25-100 hires/year"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Admin name</label>
                <Input
                  value={store.adminName}
                  onChange={(event) => store.update({ adminName: event.target.value })}
                  placeholder="Asha Menon"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Admin email</label>
                <Input
                  value={store.adminEmail}
                  onChange={(event) => store.update({ adminEmail: event.target.value })}
                  placeholder="hiring@company.example"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Password</label>
                <Input
                  type="password"
                  value={store.adminPassword}
                  onChange={(event) => store.update({ adminPassword: event.target.value })}
                  placeholder="At least 8 characters"
                />
              </div>
            </div>
          ) : null}

          {currentStep === 1 ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Role title</label>
                  <Input
                    value={store.roleTitle}
                    onChange={(event) => store.update({ roleTitle: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Experience level</label>
                  <Select
                    value={store.experienceLevel}
                    onValueChange={(value) =>
                      store.update({ experienceLevel: value as typeof store.experienceLevel })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Role overview</label>
                <Textarea
                  value={store.roleOverview}
                  onChange={(event) => store.update({ roleOverview: event.target.value })}
                />
              </div>
              <div className="space-y-3">
                <label className="text-sm font-medium">Required skills</label>
                <div className="flex gap-3">
                  <Input
                    value={skillDraft}
                    onChange={(event) => setSkillDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addSkill();
                      }
                    }}
                    placeholder="Add a skill"
                  />
                  <Button type="button" variant="secondary" onClick={addSkill}>
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {store.requiredSkills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() =>
                        store.update({
                          requiredSkills: store.requiredSkills.filter((item) => item !== skill),
                        })
                      }
                      className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-sm"
                    >
                      {skill} ×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {currentStep === 2 ? (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Template name</label>
                  <Input
                    value={store.templateName}
                    onChange={(event) => store.update({ templateName: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Difficulty</label>
                  <Select
                    value={store.difficulty}
                    onValueChange={(value) =>
                      store.update({ difficulty: value as typeof store.difficulty })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                {store.roundConfigs.map((round) => (
                  <div
                    key={round.type}
                    className="grid gap-4 rounded-[26px] border border-border/70 bg-secondary/25 p-5 md:grid-cols-[1.4fr_120px_120px_auto]"
                  >
                    <div>
                      <div className="text-sm font-medium">{titleCase(round.type)}</div>
                      <Input
                        className="mt-3"
                        value={round.promptFocus}
                        onChange={(event) =>
                          store.update({
                            roundConfigs: store.roundConfigs.map((entry) =>
                              entry.type === round.type
                                ? { ...entry, promptFocus: event.target.value }
                                : entry,
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                        Minutes
                      </label>
                      <Input
                        type="number"
                        value={round.durationMinutes}
                        onChange={(event) =>
                          store.update({
                            roundConfigs: store.roundConfigs.map((entry) =>
                              entry.type === round.type
                                ? {
                                    ...entry,
                                    durationMinutes: Number(event.target.value || entry.durationMinutes),
                                  }
                                : entry,
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                        Weight
                      </label>
                      <Input
                        type="number"
                        value={round.weight}
                        onChange={(event) =>
                          store.update({
                            roundConfigs: store.roundConfigs.map((entry) =>
                              entry.type === round.type
                                ? { ...entry, weight: Number(event.target.value || entry.weight) }
                                : entry,
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-end gap-3">
                      <span className="text-sm text-muted-foreground">
                        {round.enabled ? "Enabled" : "Disabled"}
                      </span>
                      <Switch
                        checked={round.enabled}
                        onCheckedChange={(checked) =>
                          store.update({
                            roundConfigs: store.roundConfigs.map((entry) =>
                              entry.type === round.type ? { ...entry, enabled: checked } : entry,
                            ),
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {currentStep === 3 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Strictness level</label>
                <Select
                  value={store.evaluationPreferences.strictness}
                  onValueChange={(value) =>
                    store.update({
                      evaluationPreferences: {
                        ...store.evaluationPreferences,
                        strictness: value as typeof store.evaluationPreferences.strictness,
                      },
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="supportive">Supportive</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="high_bar">High bar</SelectItem>
                    <SelectItem value="signal_first">Signal first</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {[
                ["problemSolvingWeight", "Problem solving"],
                ["codeQualityWeight", "Code quality"],
                ["systemDesignWeight", "System design"],
                ["communicationWeight", "Communication"],
              ].map(([key, label]) => (
                <div key={key} className="space-y-2">
                  <label className="text-sm font-medium">{label}</label>
                  <Input
                    type="number"
                    value={store.evaluationPreferences[key as keyof typeof store.evaluationPreferences]}
                    onChange={(event) =>
                      store.update({
                        evaluationPreferences: {
                          ...store.evaluationPreferences,
                          [key]: Number(event.target.value || 0),
                        },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          ) : null}

          {error ? <div className="text-sm text-rose-600">{error}</div> : null}

          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCurrentStep((step) => Math.max(0, step - 1))}
              disabled={currentStep === 0 || isPending}
            >
              Back
            </Button>
            {currentStep < steps.length - 1 ? (
              <Button
                type="button"
                onClick={() => setCurrentStep((step) => Math.min(steps.length - 1, step + 1))}
              >
                Continue
              </Button>
            ) : (
              <Button type="button" variant="accent" onClick={submit} disabled={isPending}>
                {isPending ? "Creating workspace..." : "Create platform"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
