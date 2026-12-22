"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft, ArrowRight, Award, Check, ClipboardCheck, Code, FolderGit, GraduationCap, LoaderCircle, MessageSquare, Target,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, ThemeToggle } from "@/components/brand";
import {
  api, AuthError, session, type CertOption, type Dashboard, type OnboardingPayload, type RoleWithSkills,
} from "@/lib/api";
import { buildSteps, composeBio, SECTION_COLOR, SECTIONS, SKILL_LEVELS, type Section, type Step } from "@/components/onboarding/questions";
import { tint } from "@/lib/colors";
import {
  Analyzing, CertStep, Intro, labelOf, LinksStep, OptionList, ProjectStep, Result, Review,
  type CertDraft, type LinksDraft, type ProjectDraft, type ReviewRow,
} from "@/components/onboarding/steps";

type Draft = {
  answers: Record<string, number | string>;
  projects: ProjectDraft[];
  certs: CertDraft;
  links: LinksDraft;
  stepId: string;
};

const EMPTY: Draft = { answers: {}, projects: [], certs: { picked: [], custom: [] }, links: { github: "", linkedin: "" }, stepId: "intro" };
const draftKey = (sid: number) => `sp_onboarding_draft_${sid}`;
const SECTION_ORDER = Object.keys(SECTIONS) as Section[];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SECTION_ICON: Record<Section, LucideIcon> = {
  academics: GraduationCap, skills: Code, projects: FolderGit, certifications: Award, soft: MessageSquare, goals: Target,
};

export default function OnboardingPage() {
  const router = useRouter();
  const [sid, setSid] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<RoleWithSkills | null>(null);
  const [certOptions, setCertOptions] = useState<CertOption[]>([]);
  const [allSkills, setAllSkills] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [dir, setDir] = useState<1 | -1>(1);
  const [phase, setPhase] = useState<"loading" | "questions" | "analyzing" | "result">("loading");
  const [result, setResult] = useState<Dashboard | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // ---------------------------------------------------------------- load + gate
  useEffect(() => {
    if (!session.get()) return router.replace("/login");
    let alive = true;
    (async () => {
      try {
        const me = await api.me();
        if (me.role !== "student" || me.student_id === null) return router.replace("/dashboard");
        const [dash, roles, opts] = await Promise.all([api.dashboard(me.student_id), api.roles(), api.onboardingOptions()]);
        if (!alive) return;
        if (dash.student.onboarded) return router.replace("/dashboard");
        const r = roles.find((x) => x.id === dash.student.target_role?.id) ?? roles[0];
        setSid(me.student_id);
        setName(dash.student.name.split(" ")[0]);
        setRole(r);
        setCertOptions(opts.certifications);
        setAllSkills(opts.skills);
        try {
          const saved = localStorage.getItem(draftKey(me.student_id));
          if (saved) setDraft({ ...EMPTY, ...(JSON.parse(saved) as Draft) });
        } catch {}
        setPhase("questions");
      } catch (e) {
        if (e instanceof AuthError) router.replace("/login");
        else toast.error("Could not load the questions", { description: (e as Error).message });
      }
    })();
    return () => {
      alive = false;
    };
  }, [router]);

  // keep a draft so a refresh does not lose the answers
  useEffect(() => {
    if (sid === null || phase !== "questions") return;
    try {
      localStorage.setItem(draftKey(sid), JSON.stringify(draft));
    } catch {}
  }, [draft, sid, phase]);

  // ---------------------------------------------------------------- steps
  const steps = useMemo(() => (role ? buildSteps(role.title, role.skills, draft.answers) : []), [role, draft.answers]);
  const index = Math.max(0, steps.findIndex((s) => s.id === draft.stepId));
  const step: Step | undefined = steps[index];
  const questionCount = steps.length - 2; // without intro and review
  const roleSkills = useMemo(() => role?.skills.map((s) => s.name) ?? [], [role]);
  const projectCount = Number(draft.answers.project_count ?? 0);

  const goTo = useCallback((id: string, d: 1 | -1) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setDir(d);
    setDraft((x) => ({ ...x, stepId: id }));
  }, []);

  const next = useCallback(() => {
    setDir(1);
    setDraft((x) => {
      // recompute with the latest answers so steps added by this answer are included
      const list = role ? buildSteps(role.title, role.skills, x.answers) : [];
      const i = list.findIndex((s) => s.id === x.stepId);
      return { ...x, stepId: list[Math.min(i + 1, list.length - 1)]?.id ?? x.stepId };
    });
  }, [role]);

  const back = useCallback(() => {
    if (index > 0) goTo(steps[index - 1].id, -1);
  }, [index, steps, goTo]);

  const pick = useCallback((id: string, v: number | string) => {
    setDraft((x) => {
      const answers = { ...x.answers, [id]: v };
      let projects = x.projects;
      if (id === "project_count") {
        projects = Array.from({ length: Number(v) }, (_, i) => x.projects[i] ?? { title: "", tech: [], link: "" });
      }
      return { ...x, answers, projects };
    });
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(next, 280);
  }, [next]);

  const canNext = (() => {
    if (!step) return false;
    switch (step.kind) {
      case "single": return draft.answers[step.id] !== undefined;
      case "project": {
        const p = draft.projects[step.index];
        return Boolean(p && p.title.trim().length >= 2 && p.tech.length > 0);
      }
      case "certs": return draft.certs.picked.length + draft.certs.custom.length > 0;
      default: return true;
    }
  })();

  // number keys answer single-choice questions; Enter moves on
  useEffect(() => {
    if (phase !== "questions" || !step) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (step.kind === "single" && /^[1-9]$/.test(e.key)) {
        const o = step.options[Number(e.key) - 1];
        if (o) {
          e.preventDefault();
          pick(step.id, o.value);
        }
      } else if (e.key === "Enter" && step.kind !== "review" && canNext && !(t.tagName === "BUTTON")) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, step, canNext, pick, next]);

  // move focus to the new question for keyboard and screen-reader users
  useEffect(() => {
    if (step?.kind === "single" || step?.kind === "certs" || step?.kind === "review") headingRef.current?.focus({ preventScroll: true });
  }, [step?.id, step?.kind]);

  // ---------------------------------------------------------------- submit
  function payload(): OnboardingPayload {
    const a = draft.answers;
    const program = String(a.program ?? "MCA");
    const semester = Number(a.semester ?? 1);
    const year = new Date().getFullYear();
    const picked = certOptions.filter((c) => draft.certs.picked.includes(c.name));
    return {
      program, semester,
      cgpa: Number(a.cgpa), attendance: Number(a.attendance), backlogs: Number(a.backlogs),
      skills: roleSkills.map((s) => ({ name: s, level: Number(a[`skill:${s}`] ?? 0) })),
      projects: draft.projects.slice(0, projectCount).map((p) => ({
        title: p.title.trim(), description: "", tech: p.tech.join(", "), link: p.link.trim(),
      })),
      certifications: a.has_certs === "yes"
        ? [
            ...picked.map((c) => ({ name: c.name, issuer: c.issuer, year, tags: c.skills.join(", ") })),
            ...draft.certs.custom.map((c) => ({ name: c.name, issuer: c.issuer, year, tags: "" })),
          ]
        : [],
      soft_communication: Number(a.soft_communication), soft_teamwork: Number(a.soft_teamwork),
      soft_problem_solving: Number(a.soft_problem_solving),
      github: draft.links.github.trim(), linkedin: draft.links.linkedin.trim(),
      bio: composeBio(program, semester, role?.title ?? "", String(a.company ?? "any good company"), String(a.timeline ?? "")),
    };
  }

  async function submit() {
    if (sid === null) return;
    // every single-choice question must be answered before scoring
    const missing = steps.find((s) => s.kind === "single" && draft.answers[s.id] === undefined);
    if (missing) {
      toast.error("A question still needs an answer");
      return goTo(missing.id, -1);
    }
    setPhase("analyzing");
    try {
      const [data] = await Promise.all([api.completeOnboarding(sid, payload()), sleep(2800)]);
      try {
        localStorage.removeItem(draftKey(sid));
      } catch {}
      setResult(data);
      setPhase("result");
    } catch (e) {
      if (e instanceof AuthError) return router.replace("/login");
      setPhase("questions");
      toast.error("Could not save your answers", { description: (e as Error).message });
    }
  }

  // ---------------------------------------------------------------- review rows
  const reviewRows = (): ReviewRow[] => {
    const a = draft.answers;
    const opt = (id: string) => {
      const s = steps.find((x) => x.id === id);
      return s?.kind === "single" ? labelOf(s.options, a[id]) : "-";
    };
    return [
      { section: "academics", items: [`${opt("program")}, ${opt("semester")}`, `CGPA: ${opt("cgpa")}`, `Attendance: ${opt("attendance")}`, `Backlogs: ${opt("backlogs")}`] },
      { section: "skills", items: roleSkills.map((s) => `${s}: ${labelOf(SKILL_LEVELS, a[`skill:${s}`])}`) },
      { section: "projects", items: projectCount === 0 ? ["None yet"] : draft.projects.slice(0, projectCount).map((p) => `${p.title} (${p.tech.join(", ")})`) },
      {
        section: "certifications",
        items: a.has_certs === "yes" ? [...draft.certs.picked, ...draft.certs.custom.map((c) => c.name)] : ["Skipped (optional)"],
      },
      { section: "soft", items: [`Presenting: ${opt("soft_communication")}`, `Teamwork: ${opt("soft_teamwork")}`, `Problem solving: ${opt("soft_problem_solving")}`] },
      {
        section: "goals",
        items: [
          composeBio(String(a.program ?? ""), Number(a.semester ?? 1), role?.title ?? "", String(a.company ?? "any good company"), String(a.timeline ?? "")),
          `GitHub: ${draft.links.github || "not added"}`, `LinkedIn: ${draft.links.linkedin || "not added"}`,
        ],
      },
    ];
  };

  // ---------------------------------------------------------------- render
  const section = step && "section" in step ? step.section : null;
  const sectionIdx = section ? SECTION_ORDER.indexOf(section) : step?.kind === "review" ? SECTION_ORDER.length : -1;
  const progress = phase === "result" ? 100 : steps.length > 1 ? Math.round((index / (steps.length - 1)) * 100) : 0;
  const color = section ? SECTION_COLOR[section] : "var(--sp-violet)";
  const SectionIcon = section ? SECTION_ICON[section] : ClipboardCheck;
  const anim = `animate-in fade-in duration-300 motion-reduce:animate-none ${dir > 0 ? "slide-in-from-right-8" : "slide-in-from-left-8"}`;

  let title = "";
  let sub = "";
  let badge = "";
  if (step?.kind === "single") ({ title, sub = "", badge = "" } = step);
  if (step?.kind === "project") ({ title, sub } = { title: `Tell us about project ${step.index + 1}`, sub: "Give it a name and pick the skills you used." });
  if (step?.kind === "certs") ({ title, sub } = { title: "Which certificates do you have?", sub: "Pick from the list or add your own." });
  if (step?.kind === "links") ({ title, sub } = { title: "Add your profiles", sub: "Recruiters check these first." });
  if (step?.kind === "review") ({ title, sub } = { title: "Check your answers", sub: "Edit anything, then we calculate your score." });

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="aurora absolute inset-0 opacity-50" />
        <div className="blob left-[-10%] top-[-10%] size-[520px] transition-colors duration-700" style={{ background: tint(color, 35) }} />
        <div className="blob bottom-[-15%] right-[-10%] size-[440px] bg-cyan/15 [animation-delay:-8s]" />
        <div className="grid-fade absolute inset-0" />
      </div>

      <header className="sticky top-0 z-20 border-b bg-background/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Logo />
          <div className="ml-auto flex items-center gap-3">
            {phase === "questions" && step?.kind !== "intro" && (
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {step?.kind === "review" ? "Review" : `Question ${index} of ${questionCount}`}
              </span>
            )}
            <ThemeToggle />
          </div>
        </div>
        <div className="h-1.5 w-full bg-muted" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Onboarding progress">
          <div
            className="relative h-full rounded-r-full transition-[width,background] duration-500 ease-out"
            style={{ width: `${progress}%`, background: `linear-gradient(90deg, var(--sp-indigo), ${color})`, boxShadow: `0 0 14px ${color}` }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        {phase === "questions" && step && step.kind !== "intro" && (
          <ol className="mb-6 flex flex-wrap items-center gap-1.5" aria-label="Sections">
            {SECTION_ORDER.map((s, i) => {
              const done = i < sectionIdx;
              const cur = i === sectionIdx;
              const c = SECTION_COLOR[s];
              return (
                <li
                  key={s} aria-current={cur ? "step" : undefined}
                  className={`chip border px-2.5 py-1 transition-all duration-300 ${cur ? "scale-105 text-white shadow-md" : done ? "" : "text-muted-foreground"}`}
                  style={cur ? { background: c, borderColor: c, boxShadow: `0 6px 18px -8px ${c}` } : done ? { color: c, borderColor: tint(c, 45), background: tint(c, 12) } : undefined}
                >
                  {done && <Check className="size-3" />} {SECTIONS[s]}
                </li>
              );
            })}
          </ol>
        )}

        <div className="card-3d beam p-6 sm:p-8">
          {phase === "loading" && (
            <div className="grid h-64 place-items-center text-muted-foreground"><LoaderCircle className="size-6 animate-spin" /></div>
          )}

          {phase === "analyzing" && <Analyzing roleTitle={role?.title ?? "your role"} />}

          {phase === "result" && result && (
            <Result
              data={result}
              onOpen={() => router.push("/dashboard")}
              onQuiz={() => {
                try {
                  sessionStorage.setItem("sp_dashboard_tab", "skills");
                } catch {}
                router.push("/dashboard");
              }}
            />
          )}

          {phase === "questions" && step && (
            <div key={step.id} className={anim}>
              {step.kind === "intro" ? (
                <Intro firstName={name} roleTitle={role?.title ?? ""} questions={questionCount} onStart={next} />
              ) : (
                <>
                  <div className="mb-5 flex items-start gap-3.5">
                    <span
                      className="pop grid size-11 shrink-0 place-items-center rounded-2xl text-white shadow-lg"
                      style={{ background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 55%, var(--sp-violet)))`, boxShadow: `0 10px 24px -10px ${color}` }}
                    >
                      <SectionIcon className="size-5" />
                    </span>
                    <div className="min-w-0">
                      {badge && <span className="chip mb-1.5 border" style={{ color, borderColor: tint(color, 45), background: tint(color, 12) }}>{badge}</span>}
                      <h1 id="q-title" ref={headingRef} tabIndex={-1} className="font-heading text-xl font-extrabold leading-snug outline-none sm:text-2xl">
                        {title}
                      </h1>
                      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
                    </div>
                  </div>

                  {step.kind === "single" && <OptionList step={step} value={draft.answers[step.id]} onPick={(v) => pick(step.id, v)} />}
                  {step.kind === "project" && (
                    <ProjectStep
                      index={step.index} count={projectCount} roleSkills={roleSkills} allSkills={allSkills}
                      value={draft.projects[step.index] ?? { title: "", tech: [], link: "" }}
                      onChange={(p) => setDraft((x) => ({ ...x, projects: x.projects.map((q, i) => (i === step.index ? p : q)) }))}
                    />
                  )}
                  {step.kind === "certs" && (
                    <CertStep
                      options={certOptions} roleSkills={roleSkills} roleTitle={role?.title ?? ""} value={draft.certs}
                      onChange={(c) => setDraft((x) => ({ ...x, certs: c }))}
                    />
                  )}
                  {step.kind === "links" && <LinksStep value={draft.links} onChange={(l) => setDraft((x) => ({ ...x, links: l }))} />}
                  {step.kind === "review" && (
                    <Review
                      rows={reviewRows()} busy={false} onSubmit={submit}
                      onEdit={(s) => {
                        const first = steps.find((x) => "section" in x && x.section === s);
                        if (first) goTo(first.id, -1);
                      }}
                    />
                  )}

                  {step.kind !== "review" && (
                    <div className="mt-7 flex items-center justify-between gap-3">
                      <Button variant="ghost" onClick={back}><ArrowLeft className="size-4" /> Back</Button>
                      {step.kind === "single" ? (
                        <span className="hidden text-xs text-muted-foreground sm:inline">Press 1-{Math.min(step.options.length, 9)} to answer</span>
                      ) : null}
                      <Button onClick={next} disabled={!canNext} className="group border-0 text-white" style={{ background: `linear-gradient(135deg, ${color}, var(--sp-violet))` }}>
                        {step.kind === "links" && !draft.links.github && !draft.links.linkedin ? "Skip" : "Next"}
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </Button>
                    </div>
                  )}
                  {step.kind === "review" && (
                    <div className="mt-4">
                      <Button variant="ghost" onClick={back}><ArrowLeft className="size-4" /> Back</Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
