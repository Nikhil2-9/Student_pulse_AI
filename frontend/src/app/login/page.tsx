"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight, Bot, Check, ChartColumn, Eye, EyeOff, LoaderCircle, Lock, Mail, ShieldCheck, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth-shell";
import { api, session } from "@/lib/api";

/** What is waiting behind the login, each in its own colour. */
const WAITING: { icon: LucideIcon; label: string; color: string }[] = [
  { icon: ChartColumn, label: "Your score", color: "var(--sp-indigo)" },
  { icon: ShieldCheck, label: "Skill quizzes", color: "var(--sp-pink)" },
  { icon: Bot, label: "AI mentor", color: "var(--sp-emerald)" },
];

/** Staggered entrance for each block of the form. */
const enter = (i: number) => ({ className: "rise", style: { animationDelay: `${120 + i * 80}ms` } });

/** Input with a coloured icon on the left and a matching glow on focus. */
const glow = (color: string) => ({ "--field": color } as React.CSSProperties);
const FIELD =
  "h-11 pl-11 transition-[box-shadow,border-color] focus-visible:border-(--field) focus-visible:shadow-[0_0_0_4px_color-mix(in_oklab,var(--field)_20%,transparent)]";

function FieldIcon({ icon: Icon, color }: { icon: LucideIcon; color: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md transition-transform group-focus-within:scale-110"
      style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}
    >
      <Icon className="size-4" />
    </span>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [welcome, setWelcome] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.login(email, password);
      session.set(res.token);
      setWelcome(res.user.name.split(" ")[0] || res.user.name);
      setTimeout(() => router.push("/dashboard"), 800);
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg === "Failed to fetch" ? "Cannot reach the server. Is the API running on port 8000?" : msg);
      setAttempt((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to pick up where you left off."
      art="/3d/3d_present.png"
      points={["Your score and plan, right where you left them", "AI quizzes to verify every skill", "A mentor that knows your profile"]}
    >
      {welcome ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
          <span className="pop glow-pulse grid size-16 place-items-center rounded-full bg-gradient-to-br from-indigo via-violet to-pink text-white shadow-lg [--glow:var(--sp-violet)]">
            <Check className="size-8" />
          </span>
          <p className="font-heading text-lg font-bold">
            Welcome back, <span className="text-shine">{welcome}</span>!
          </p>
          <p className="text-sm text-muted-foreground">Opening your dashboard...</p>
        </div>
      ) : (
        <>
          <ul className="mb-6 flex flex-wrap gap-2" aria-label="Waiting for you">
            {WAITING.map((w, i) => (
              <li
                key={w.label}
                className="rise flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold"
                style={{
                  animationDelay: `${60 + i * 70}ms`,
                  color: w.color,
                  borderColor: `color-mix(in oklab, ${w.color} 35%, transparent)`,
                  background: `color-mix(in oklab, ${w.color} 10%, transparent)`,
                }}
              >
                <w.icon className="size-3.5" /> {w.label}
              </li>
            ))}
          </ul>

          <form onSubmit={submit} className="space-y-4">
            <div {...enter(0)}>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="group relative" style={glow("var(--sp-cyan)")}>
                  <FieldIcon icon={Mail} color="var(--sp-cyan)" />
                  <Input
                    id="email" type="email" autoComplete="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" className={FIELD}
                  />
                </div>
              </div>
            </div>
            <div {...enter(1)}>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="group relative" style={glow("var(--sp-violet)")}>
                  <FieldIcon icon={Lock} color="var(--sp-violet)" />
                  <Input
                    id="password" type={show ? "text" : "password"} autoComplete="current-password" required value={password}
                    onChange={(e) => setPassword(e.target.value)} placeholder="Your password" className={`${FIELD} pr-10`}
                  />
                  <button
                    type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <p key={attempt} role="alert" className="shake rounded-lg border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
                {error}
              </p>
            )}

            <div {...enter(2)}>
              <Button
                type="submit" disabled={busy}
                className="btn-shimmer group h-11 w-full border-0 bg-gradient-to-r from-indigo via-violet to-pink text-[15px] text-white shadow-[0_10px_30px_-12px_var(--sp-violet)] hover:opacity-95"
              >
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : null}
                Log in
                {!busy && <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />}
              </Button>
            </div>
          </form>

          <p {...enter(3)}>
            <span className="mt-6 block text-center text-sm text-muted-foreground">
              New here?{" "}
              <Link href="/signup" className="bg-gradient-to-r from-indigo to-pink bg-clip-text font-semibold text-transparent decoration-pink hover:underline">
                Create an account
              </Link>
            </span>
          </p>
        </>
      )}
    </AuthShell>
  );
}
