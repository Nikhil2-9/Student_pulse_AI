"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Award, Check, CircleCheck, LoaderCircle, Pencil, Plus, ShieldCheck, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScoreOrb } from "@/components/dashboard/score-orb";
import { Confetti } from "@/components/fx/confetti";
import { componentStyle, tint } from "@/lib/colors";
import { toneVar, type CertOption, type Dashboard } from "@/lib/api";
import { LEVEL_COLOR, SECTION_COLOR, SECTIONS, type Choice, type Section, type Step } from "./questions";

export type ProjectDraft = { title: string; tech: string[]; link: string };
export type CertDraft = { picked: string[]; custom: { name: string; issuer: string }[] };
export type LinksDraft = { github: string; linkedin: string };

const GRID = { 1: "grid-cols-1", 2: "grid-cols-1 sm:grid-cols-2", 4: "grid-cols-2 sm:grid-cols-4" } as const;

/* ------------------------------------------------------------------ single choice */

export function OptionList({ step, value, onPick }: { step: Extract<Step, { kind: "single" }>; value: number | string | undefined; onPick: (v: number | string) => void }) {
  const isSkill = step.id.startsWith("skill:");
  return (
    <div role="radiogroup" aria-labelledby="q-title" className={`grid gap-2.5 ${GRID[step.cols ?? 1]}`}>
      {step.options.map((o, i) => {
        const on = value === o.value;
        const c = isSkill ? LEVEL_COLOR[Number(o.value)] : SECTION_COLOR[step.section];
        return (
          <button
            key={String(o.value)} type="button" role="radio" aria-checked={on} onClick={() => onPick(o.value)}
            className="rise group flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-(--c) focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            style={{
              "--c": c,
              animationDelay: `${80 + i * 45}ms`,
              borderColor: on ? c : undefined,
              background: on ? `linear-gradient(135deg, ${tint(c, 22)}, ${tint(c, 6)})` : tint("var(--sp-raised)", 70),
              boxShadow: on ? `0 10px 26px -14px ${c}` : undefined,
            } as CSSProperties}
          >
            <kbd
              className="grid size-7 shrink-0 place-items-center rounded-lg border text-[11px] font-bold transition-colors"
              style={on ? { background: c, borderColor: c, color: "white" } : { color: c, borderColor: tint(c, 45), background: tint(c, 10) }}
            >
              {on ? <Check className="pop size-3.5" /> : i + 1}
            </kbd>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{o.label}</span>
              {o.hint && <span className="block text-xs text-muted-foreground">{o.hint}</span>}
            </span>
            {isSkill && (
              <span aria-hidden className="flex shrink-0 gap-0.5">
                {[1, 2, 3, 4, 5].map((l) => (
                  <span key={l} className="h-3 w-1.5 rounded-full transition-colors" style={{ background: l <= Number(o.value) ? c : "var(--sp-track)" }} />
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ project */

export function ProjectStep({ index, count, value, roleSkills, allSkills, onChange }: {
  index: number; count: number; value: ProjectDraft; roleSkills: string[]; allSkills: string[]; onChange: (p: ProjectDraft) => void;
}) {
  const c = SECTION_COLOR.projects;
  const others = allSkills.filter((s) => !roleSkills.includes(s));
  const toggle = (s: string) => onChange({ ...value, tech: value.tech.includes(s) ? value.tech.filter((x) => x !== s) : [...value.tech, s] });
  const chip = (s: string, role: boolean) => {
    const on = value.tech.includes(s);
    return (
      <button
        key={s} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(s)}
        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={on ? { background: c, borderColor: c, color: "white", boxShadow: `0 6px 16px -8px ${c}` } : role ? { background: tint(c, 12), borderColor: tint(c, 40) } : undefined}
      >
        {on && <Check className="pop size-3" />} {s}
      </button>
    );
  };
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="p-title">Project {index + 1} of {count}: name</Label>
        <Input
          id="p-title" autoFocus value={value.title} maxLength={160} onChange={(e) => onChange({ ...value, title: e.target.value })}
          placeholder="e.g. Sales dashboard for a retail store" className="h-11"
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Which skills did you use? <span className="font-normal text-muted-foreground">(pick all that apply)</span></p>
        <div className="flex flex-wrap gap-2">{roleSkills.map((s) => chip(s, true))}</div>
        <details className="group">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">More skills</summary>
          <div className="mt-2 flex flex-wrap gap-2">{others.map((s) => chip(s, false))}</div>
        </details>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="p-link">GitHub or demo link <span className="font-normal text-muted-foreground">(optional)</span></Label>
        <Input
          id="p-link" value={value.link} maxLength={300} onChange={(e) => onChange({ ...value, link: e.target.value })}
          placeholder="github.com/you/project" className="h-10"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ certifications */

export function CertStep({ options, roleSkills, roleTitle, value, onChange }: {
  options: CertOption[]; roleSkills: string[]; roleTitle: string; value: CertDraft; onChange: (c: CertDraft) => void;
}) {
  const c = SECTION_COLOR.certifications;
  const [name, setName] = useState("");
  const [issuer, setIssuer] = useState("");
  const relevance = (o: CertOption) => o.skills.filter((s) => roleSkills.includes(s)).length;
  const sorted = [...options].sort((a, b) => relevance(b) - relevance(a));
  const toggle = (n: string) => onChange({ ...value, picked: value.picked.includes(n) ? value.picked.filter((x) => x !== n) : [...value.picked, n] });
  const add = () => {
    if (name.trim().length < 3) return;
    onChange({ ...value, custom: [...value.custom, { name: name.trim(), issuer: issuer.trim() }] });
    setName("");
    setIssuer("");
  };
  return (
    <div className="space-y-5">
      <div className="grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {sorted.map((o, i) => {
          const on = value.picked.includes(o.name);
          const rel = relevance(o) > 0;
          return (
            <button
              key={o.name} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(o.name)}
              className="rise flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              style={{
                animationDelay: `${Math.min(i, 10) * 35}ms`,
                borderColor: on ? c : undefined,
                background: on ? `linear-gradient(135deg, ${tint(c, 20)}, ${tint(c, 5)})` : tint("var(--sp-raised)", 70),
              }}
            >
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border" style={on ? { background: c, borderColor: c, color: "white" } : undefined}>
                {on && <Check className="pop size-3" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium leading-snug">{o.name}</span>
                <span className="block text-[11px] text-muted-foreground">{o.issuer} · proves {o.skills.join(", ")}</span>
                {rel && <span className="chip mt-1 bg-ok/15 text-ok">Relevant for {roleTitle}</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-dashed p-3" style={{ borderColor: tint(c, 55) }}>
        <p className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Award className="size-4" style={{ color: c }} /> Not in the list? Add it</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input aria-label="Certificate name" value={name} maxLength={200} onChange={(e) => setName(e.target.value)} placeholder="Certificate name" className="h-9 flex-[2]"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
          <Input aria-label="Issued by" value={issuer} maxLength={120} onChange={(e) => setIssuer(e.target.value)} placeholder="Issued by" className="h-9 flex-1"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
          <Button type="button" variant="outline" onClick={add} disabled={name.trim().length < 3} className="h-9"><Plus className="size-4" /> Add</Button>
        </div>
        {value.custom.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {value.custom.map((x, i) => (
              <li key={`${x.name}-${i}`} className="pop inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-white" style={{ background: c }}>
                {x.name}{x.issuer ? ` · ${x.issuer}` : ""}
                <button type="button" aria-label={`Remove ${x.name}`} onClick={() => onChange({ ...value, custom: value.custom.filter((_, j) => j !== i) })} className="rounded-full p-0.5 hover:bg-white/20">
                  <X className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ links */

export function LinksStep({ value, onChange }: { value: LinksDraft; onChange: (l: LinksDraft) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="gh">GitHub profile</Label>
        <Input id="gh" autoFocus value={value.github} maxLength={200} onChange={(e) => onChange({ ...value, github: e.target.value })} placeholder="github.com/your-username" className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="li">LinkedIn profile</Label>
        <Input id="li" value={value.linkedin} maxLength={200} onChange={(e) => onChange({ ...value, linkedin: e.target.value })} placeholder="linkedin.com/in/your-name" className="h-11" />
      </div>
      <p className="text-xs text-muted-foreground">Both are optional. Each one you add completes an item on your profile checklist.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ intro */

export function Intro({ firstName, roleTitle, questions, onStart }: { firstName: string; roleTitle: string; questions: number; onStart: () => void }) {
  const tiles = [
    { k: `${questions}+`, v: "questions", c: "var(--sp-amber)" },
    { k: "~3 min", v: "to finish", c: "var(--sp-pink)" },
    { k: "Optional", v: "certificates", c: "var(--sp-emerald)" },
  ];
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative grid aspect-square w-52 place-items-center">
        <span aria-hidden className="absolute inset-4 rounded-full bg-gradient-to-br from-amber/40 via-pink/30 to-cyan/40 blur-2xl" />
        {(["✦", "✧", "✦", "✧"] as const).map((s, i) => (
          <span
            key={i} aria-hidden className="absolute text-xl"
            style={{
              color: ["var(--sp-amber)", "var(--sp-pink)", "var(--sp-cyan)", "var(--sp-emerald)"][i],
              left: ["8%", "82%", "88%", "4%"][i], top: ["18%", "10%", "70%", "76%"][i],
              animation: `bob ${3 + i}s ease-in-out ${i * 300}ms infinite`,
            }}
          >
            {s}
          </span>
        ))}
        <div className="relative aspect-square w-44" style={{ animation: "bob 5s ease-in-out infinite" }}>
          <Image src="/3d/3d_thinking.png" alt="" fill sizes="176px" className="object-contain drop-shadow-2xl" priority />
        </div>
      </div>
      <h1 className="rise mt-1 font-heading text-3xl font-extrabold sm:text-4xl">
        Hi {firstName}, <span className="text-shine">let&apos;s get to know you</span>
      </h1>
      <p className="rise mt-2 max-w-md text-muted-foreground" style={{ animationDelay: "80ms" }}>
        Before we calculate your readiness for <b className="text-foreground">{roleTitle}</b>, answer a few quick questions about your
        studies, skills, projects and goals.
      </p>
      <ul className="mt-6 grid w-full max-w-md grid-cols-3 gap-2.5 text-center">
        {tiles.map((s, i) => (
          <li
            key={s.v} className="rise rounded-xl border px-2 py-3"
            style={{ animationDelay: `${160 + i * 80}ms`, background: `linear-gradient(160deg, ${tint(s.c, 22)}, ${tint(s.c, 4)})`, borderColor: tint(s.c, 40) }}
          >
            <span className="block font-heading text-lg font-bold" style={{ color: s.c }}>{s.k}</span>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{s.v}</span>
          </li>
        ))}
      </ul>
      <Button onClick={onStart} className="btn-shimmer group mt-7 h-12 border-0 bg-gradient-to-r from-amber via-pink to-violet px-7 text-[15px] text-white shadow-[0_12px_30px_-12px_var(--sp-pink)] hover:opacity-95">
        Start the questions <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
      </Button>
      <p className="mt-3 text-xs text-muted-foreground">Tip: press the number keys to answer quickly.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ review */

export type ReviewRow = { section: Section; items: ReactNode[] };

export function Review({ rows, onEdit, onSubmit, busy }: { rows: ReviewRow[]; onEdit: (s: Section) => void; onSubmit: () => void; busy: boolean }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map((r, i) => {
          const c = SECTION_COLOR[r.section];
          return (
            <section
              key={r.section} className="rise rounded-xl border border-l-4 p-3.5"
              style={{ animationDelay: `${i * 60}ms`, borderLeftColor: c, background: `linear-gradient(135deg, ${tint(c, 12)}, transparent 70%)` }}
            >
              <header className="mb-1.5 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold"><CircleCheck className="size-4" style={{ color: c }} /> {SECTIONS[r.section]}</h3>
                <Button size="xs" variant="ghost" onClick={() => onEdit(r.section)} aria-label={`Edit ${SECTIONS[r.section]}`}>
                  <Pencil /> Edit
                </Button>
              </header>
              <ul className="space-y-0.5 text-xs text-muted-foreground">
                {r.items.map((it, j) => <li key={j}>{it}</li>)}
              </ul>
            </section>
          );
        })}
      </div>
      <Button onClick={onSubmit} disabled={busy} className="btn-shimmer group h-12 w-full border-0 bg-gradient-to-r from-indigo via-violet to-pink text-base text-white shadow-[0_12px_30px_-12px_var(--sp-violet)] hover:opacity-95">
        {busy ? <LoaderCircle className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
        Analyze my readiness
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ analyzing */

export function Analyzing({ roleTitle }: { roleTitle: string }) {
  const lines = [
    { t: "Reading your answers", c: "var(--sp-amber)" },
    { t: `Comparing your skills with ${roleTitle}`, c: "var(--sp-indigo)" },
    { t: "Scoring projects and certifications", c: "var(--sp-pink)" },
    { t: "Building your action plan", c: "var(--sp-emerald)" },
  ];
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.min(x + 1, lines.length)), 650);
    return () => clearInterval(t);
  }, [lines.length]);
  return (
    <div className="flex flex-col items-center py-6 text-center" role="status" aria-live="polite">
      <div className="relative grid size-32 place-items-center">
        <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-r-pink border-t-amber [animation-duration:1.1s]" />
        <span className="absolute inset-3 animate-spin rounded-full border-4 border-transparent border-b-cyan border-l-violet [animation-direction:reverse] [animation-duration:1.6s]" />
        <span className="absolute inset-7 rounded-full bg-gradient-to-br from-indigo/30 via-violet/30 to-pink/30 blur-md" />
        <Sparkles className="relative size-9 text-violet" />
      </div>
      <h2 className="mt-6 font-heading text-2xl font-extrabold"><span className="text-shine">Analyzing your profile...</span></h2>
      <ul className="mt-5 space-y-3 text-left text-sm">
        {lines.map((l, i) => (
          <li key={l.t} className={`flex items-center gap-2.5 transition-all duration-300 ${i <= n ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-30"}`}>
            {i < n ? <CircleCheck className="pop size-5" style={{ color: l.c }} /> : <LoaderCircle className={`size-5 ${i === n ? "animate-spin" : ""}`} style={{ color: i === n ? l.c : "var(--muted-foreground)" }} />}
            {l.t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ result */

const BAND_LINE: Record<string, string> = {
  ok: "You are job ready. Keep sharpening your edge!",
  info: "You are on track. A few focused tasks will make you job ready.",
  warn: "You are getting there. Your plan shows the fastest way up.",
  bad: "Every expert started here. Your plan shows exactly where to begin.",
};

export function Result({ data, onOpen, onQuiz }: { data: Dashboard; onOpen: () => void; onQuiz: () => void }) {
  const gaps = data.gaps.filter((g) => g.status !== "met").sort((a, b) => b.impact - a.impact).slice(0, 3);
  const open = data.tasks.filter((t) => !t.done).length;
  const band = toneVar[data.score.band.tone];
  const GAP_COLORS = ["var(--sp-pink)", "var(--sp-amber)", "var(--sp-cyan)"];
  return (
    <div className="relative flex flex-col items-center text-center">
      <Confetti />
      <p className="rise text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Your readiness for {data.student.target_role?.title}</p>

      <div className="relative my-3 grid place-items-center">
        <span aria-hidden className="rays absolute size-[380px] rounded-full" />
        <span aria-hidden className="absolute size-56 rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${band}, transparent 70%)`, opacity: 0.45 }} />
        <div className="rise relative" style={{ animationDelay: "120ms" }}>
          <ScoreOrb score={data.score.total} band={data.score.band} size={210} />
        </div>
      </div>

      <h2 className="rise font-heading text-3xl font-extrabold sm:text-4xl" style={{ animationDelay: "260ms" }}>
        <span className="text-shine">Your score is ready!</span>
      </h2>
      <p className="rise mt-1.5 max-w-md text-sm text-muted-foreground" style={{ animationDelay: "320ms" }}>
        {BAND_LINE[data.score.band.tone]} We built a plan of <b className="text-foreground">{open} tasks</b> ranked by how many points each one adds.
      </p>

      {/* six sub-scores, each in its own colour */}
      <ul className="mt-6 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
        {data.score.components.map((c, i) => {
          const st = componentStyle(c.key);
          const Icon = st.icon;
          return (
            <li
              key={c.key} className="rise rounded-xl border p-3 text-left"
              style={{ animationDelay: `${400 + i * 70}ms`, background: `linear-gradient(160deg, ${tint(st.color, 18)}, ${tint(st.color, 3)})`, borderColor: tint(st.color, 35) }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold"><Icon className="size-3.5" style={{ color: st.color }} /> {c.label}</span>
                <span className="font-heading text-sm font-bold tabular-nums" style={{ color: st.color }}>{c.score.toFixed(0)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--sp-track)]">
                <div className="grow h-full rounded-full" style={{ width: `${c.score}%`, background: st.color, animationDelay: `${600 + i * 90}ms` }} />
              </div>
            </li>
          );
        })}
      </ul>

      {gaps.length > 0 && (
        <div className="mt-5 w-full text-left">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your biggest skill gaps</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {gaps.map((g, i) => (
              <div
                key={g.skill} className="rise rounded-xl border p-3"
                style={{ animationDelay: `${900 + i * 90}ms`, borderColor: tint(GAP_COLORS[i], 45), background: `linear-gradient(135deg, ${tint(GAP_COLORS[i], 20)}, transparent)` }}
              >
                <p className="font-semibold">{g.skill}</p>
                <p className="text-xs text-muted-foreground">Level {g.have} of {g.required} needed</p>
                <span className="chip mt-2 text-white" style={{ background: GAP_COLORS[i] }}>+{g.impact.toFixed(1)} pts if closed</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rise mt-7 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center" style={{ animationDelay: "1100ms" }}>
        <Button onClick={onOpen} className="btn-shimmer group h-12 border-0 bg-gradient-to-r from-indigo via-violet to-pink px-7 text-[15px] text-white shadow-[0_12px_30px_-12px_var(--sp-violet)] hover:opacity-95">
          Open my dashboard <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Button>
        <Button variant="outline" onClick={onQuiz} className="h-12 px-6 text-[15px]">
          <ShieldCheck className="size-4 text-emerald" /> Verify my skills with AI quizzes
        </Button>
      </div>
    </div>
  );
}

/** Label of the chosen option, for the review screen. */
export function labelOf(options: Choice[], value: number | string | undefined) {
  return options.find((o) => o.value === value)?.label ?? "-";
}
