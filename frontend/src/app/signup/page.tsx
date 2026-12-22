"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight, Brain, ChartColumn, Check, Code, Eye, EyeOff, Layers, LoaderCircle, Target, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth-shell";
import { api, session, type RoleWithSkills } from "@/lib/api";

/** Each role gets its own icon and colour pair, so the choice feels distinct. */
const ROLE_STYLE: Record<string, { icon: LucideIcon; a: string; b: string }> = {
  "data-analyst": { icon: ChartColumn, a: "var(--sp-amber)", b: "var(--sp-pink)" },
  "software-engineer": { icon: Code, a: "var(--sp-indigo)", b: "var(--sp-cyan)" },
  "ml-engineer": { icon: Brain, a: "var(--sp-violet)", b: "var(--sp-pink)" },
  "full-stack-developer": { icon: Layers, a: "var(--sp-emerald)", b: "var(--sp-cyan)" },
};
const FALLBACK_STYLE = { icon: Target, a: "var(--sp-indigo)", b: "var(--sp-violet)" };

/** 0-4 password strength from length and character variety. */
function strength(pw: string) {
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const STRENGTH = [
  { label: "Too short", color: "var(--sp-bad)" },
  { label: "Weak", color: "var(--sp-bad)" },
  { label: "Fair", color: "var(--sp-warn)" },
  { label: "Good", color: "var(--sp-cyan)" },
  { label: "Strong", color: "var(--sp-ok)" },
];

/** Staggered entrance for each block of the form. */
const enter = (i: number) => ({ className: "rise", style: { animationDelay: `${120 + i * 70}ms` } });

export default function SignupPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<RoleWithSkills[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [roleId, setRoleId] = useState<number | null>(null);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.roles().then(setRoles).catch(() => setError("Cannot reach the server. Is the API running on port 8000?"));
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const pw = strength(form.password);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!roleId) return setError("Choose the job role you are preparing for.");
    setBusy(true);
    try {
      const res = await api.signup({ name: form.name, email: form.email, password: form.password, target_role_id: roleId });
      session.set(res.token);
      setDone(true);
      setTimeout(() => router.push("/onboarding"), 900);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Step 1 of 3. Next, we ask you a few quick questions and calculate your score."
      art="/3d/3d_grad.png"
      steps
      points={["Create your account", "Answer quick questions about your skills", "Get your score, skill gaps and plan"]}
    >
      {done ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
          <span className="pop grid size-16 place-items-center rounded-full bg-ok/15 text-ok ring-4 ring-ok/20">
            <Check className="size-8" />
          </span>
          <p className="font-heading text-lg font-bold">Account created!</p>
          <p className="text-sm text-muted-foreground">Taking you to your profile questions...</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div {...enter(0)}>
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" required minLength={2} value={form.name} onChange={set("name")} placeholder="Your name" className="h-10 transition-shadow focus-visible:shadow-[0_0_0_4px_color-mix(in_oklab,var(--sp-indigo)_18%,transparent)]" autoComplete="name" />
            </div>
          </div>
          <div {...enter(1)}>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={form.email} onChange={set("email")} placeholder="you@college.edu" className="h-10 transition-shadow focus-visible:shadow-[0_0_0_4px_color-mix(in_oklab,var(--sp-indigo)_18%,transparent)]" autoComplete="email" />
            </div>
          </div>
          <div {...enter(2)}>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password" type={show ? "text" : "password"} required minLength={6} value={form.password} onChange={set("password")}
                  placeholder="At least 6 characters" className="h-10 pr-10 transition-shadow focus-visible:shadow-[0_0_0_4px_color-mix(in_oklab,var(--sp-indigo)_18%,transparent)]" autoComplete="new-password"
                  aria-describedby="pw-strength"
                />
                <button
                  type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {form.password && (
                <div id="pw-strength" className="flex items-center gap-2 pt-1" aria-live="polite">
                  <div className="flex flex-1 gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full transition-all duration-500 ease-out"
                          style={{ width: i < pw ? "100%" : "0%", background: STRENGTH[pw].color }}
                        />
                      </span>
                    ))}
                  </div>
                  <span className="w-16 text-right text-[11px] font-medium" style={{ color: STRENGTH[pw].color }}>{STRENGTH[pw].label}</span>
                </div>
              )}
            </div>
          </div>

          <fieldset {...enter(3)}>
            <legend className="mb-2 flex items-center gap-1.5 text-sm font-medium">
              <Target className="size-4 text-indigo" /> Which job are you preparing for?
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              {roles.length === 0 && [0, 1, 2, 3].map((i) => <div key={i} className="h-[92px] animate-pulse rounded-xl bg-muted" />)}
              {roles.map((r, i) => {
                const st = ROLE_STYLE[r.slug] ?? FALLBACK_STYLE;
                const Icon = st.icon;
                const on = roleId === r.id;
                return (
                  <label
                    key={r.id}
                    className="rise hover-wiggle group relative cursor-pointer overflow-hidden rounded-xl border p-3 transition-all duration-200 hover:-translate-y-1 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
                    style={{
                      animationDelay: `${380 + i * 70}ms`,
                      borderColor: on ? st.a : undefined,
                      background: on
                        ? `linear-gradient(135deg, color-mix(in oklab, ${st.a} 22%, var(--card)), color-mix(in oklab, ${st.b} 16%, var(--card)))`
                        : "color-mix(in oklab, var(--sp-raised) 60%, transparent)",
                      boxShadow: on ? `0 10px 28px -12px ${st.a}` : undefined,
                    }}
                  >
                    <input type="radio" name="role" value={r.id} checked={on} onChange={() => setRoleId(r.id)} className="sr-only" />
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -right-6 -top-6 size-20 rounded-full opacity-25 blur-xl transition-opacity group-hover:opacity-50"
                      style={{ background: `radial-gradient(circle, ${st.a}, ${st.b})` }}
                    />
                    <span
                      className="wiggle-target mb-2 grid size-8 place-items-center rounded-lg text-white shadow-md"
                      style={{ background: `linear-gradient(135deg, ${st.a}, ${st.b})` }}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="block text-sm font-semibold leading-tight">{r.title}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {r.skills.slice(0, 3).map((s) => s.name).join(" · ")}
                    </span>
                    {on && (
                      <span className="pop absolute right-2 top-2 grid size-5 place-items-center rounded-full text-white" style={{ background: st.a }}>
                        <Check className="size-3" />
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {error && <p role="alert" className="rise rounded-lg border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p>}

          <div {...enter(5)}>
            <Button type="submit" className="btn-shimmer group h-11 w-full border-0 bg-gradient-to-r from-indigo via-violet to-pink text-[15px] text-white shadow-[0_10px_30px_-12px_var(--sp-violet)] hover:opacity-95" disabled={busy}>
              {busy ? <LoaderCircle className="size-4 animate-spin" /> : null}
              Create account
              {!busy && <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />}
            </Button>
          </div>
        </form>
      )}
      {!done && (
        <p className="rise mt-6 text-center text-sm text-muted-foreground" style={{ animationDelay: "600ms" }}>
          Already have an account? <Link href="/login" className="font-semibold text-indigo hover:underline">Log in</Link>
        </p>
      )}
    </AuthShell>
  );
}
