"use client";

import { type FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DEMO_CREDENTIALS } from "@/lib/constants";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_CREDENTIALS[0].email);
  const [password, setPassword] = useState(DEMO_CREDENTIALS[0].password);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Unable to login.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <Card className="w-full max-w-xl border-border/80 bg-card/95">
      <CardHeader>
        <CardTitle>Sign in to your workspace</CardTitle>
        <CardDescription>
          Use a seeded demo identity or replace it with your own org account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {DEMO_CREDENTIALS.map((credential) => (
            <button
              key={credential.role}
              type="button"
              onClick={() => {
                setEmail(credential.email);
                setPassword(credential.password);
              }}
              className="rounded-[22px] border border-border/70 bg-secondary/40 p-4 text-left transition-colors hover:bg-secondary"
            >
              <div className="text-sm font-medium">{credential.role}</div>
              <div className="mt-1 text-xs text-muted-foreground">{credential.email}</div>
            </button>
          ))}
        </div>

        <form className="space-y-4" onSubmit={submitForm}>
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <Input value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {error ? <div className="text-sm text-rose-600">{error}</div> : null}

          <Button type="submit" size="lg" className="w-full" disabled={isPending}>
            {isPending ? "Signing in..." : "Enter platform"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
