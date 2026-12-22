"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import {
  Activity, Award, BadgeCheck, Brain, ChevronRight, Circle, CircleCheck, FolderGit, GraduationCap, LayoutDashboard,
  ListChecks, LoaderCircle, LogOut, MessageCircle, Moon, RotateCcw, Sparkles, Sun, Target, TrendingUp, UserRound,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoreOrb, useCountUp } from "@/components/dashboard/score-orb";
import { Breakdown } from "@/components/dashboard/breakdown";
import { SkillGap } from "@/components/dashboard/skill-gap";
import { Trend } from "@/components/dashboard/trend";
import { ActionPlan } from "@/components/dashboard/action-plan";
import { AiInsight } from "@/components/dashboard/ai-insight";
import { MentorChat } from "@/components/dashboard/mentor-chat";
import { SkillQuiz } from "@/components/dashboard/skill-quiz";
import { tint } from "@/lib/colors";
import {
  api, API_URL, AuthError, session, toneVar, type Dashboard, type Health, type Insight, type QuizResult, type Role,
  type StudentRow, type Task, type User, type WhatIf,
} from "@/lib/api";

type Tab = "overview" | "skills" | "plan" | "profile";
const TAB_KEY = "sp_dashboard_tab";

function Panel({ title, icon: Icon, color = "var(--sp-indigo)", action, className = "", children, delay = 0 }: {
  title: string; icon: LucideIcon; color?: string; action?: ReactNode; className?: string; children: ReactNode; delay?: number;
}) {
  return (
    <section className={`card-3d rise p-5 ${className}`} style={{ animationDelay: `${delay}ms` }}>
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-heading text-[15px] font-bold">
          <span className="grid size-8 place-items-center rounded-xl text-white shadow-md" style={{ background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 55%, var(--sp-violet)))` }}>
            <Icon className="size-4" />
          </span>
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/** A coloured stat that counts up when it appears. */
function StatTile({ label, value, suffix = "", decimals = 0, signed = false, color, icon: Icon, delay }: {
  label: string; value: number; suffix?: string; decimals?: number; signed?: boolean; color: string; icon: LucideIcon; delay: number;
}) {
  const shown = useCountUp(value, 1100);
  return (
    <div
      className="rise group rounded-2xl border p-3 transition-transform duration-200 hover:-translate-y-1"
      style={{ animationDelay: `${delay}ms`, background: `linear-gradient(150deg, ${tint(color, 24)}, ${tint(color, 4)})`, borderColor: tint(color, 40) }}
    >
      <span className="mb-1.5 grid size-7 place-items-center rounded-lg text-white transition-transform group-hover:scale-110" style={{ background: color }}>
        <Icon className="size-3.5" />
      </span>
      <div className="font-heading text-xl font-extrabold tabular-nums" style={{ color }}>
        {signed && value >= 0 ? "+" : ""}{shown.toFixed(decimals)}{suffix}
      </div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="outline" size="icon" aria-label="Toggle light / dark theme"
      onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </Button>
  );
}

const selectCls =
  "h-9 rounded-lg border border-input bg-card/80 px-2.5 text-sm outline-none backdrop-blur focus-visible:ring-3 focus-visible:ring-ring/50";

export default function DashboardPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [sid, setSid] = useState<number | null>(null);
  const [data, setData] = useState<Dashboard | null>(null);
  const [whatIf, setWhatIf] = useState<WhatIf | null>(null);
  const [insight, setInsight] = useState<Insight | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [quiz, setQuiz] = useState<{ skill: string; level?: number; key: number } | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // the result screen can ask to open a tab (e.g. "skills" for the quizzes)
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "overview";
    try {
      return (sessionStorage.getItem(TAB_KEY) as Tab | null) ?? "overview";
    } catch {
      return "overview";
    }
  });
  // forget the requested tab once it has been read (not inside the initializer, which may run twice)
  useEffect(() => {
    try {
      sessionStorage.removeItem(TAB_KEY);
    } catch {}
  }, []);

  const loadMeta = useCallback(async () => {
    const [h, s, r] = await Promise.all([api.health(), api.students(), api.roles()]);
    setHealth(h);
    setStudents(s);
    setRoles(r);
  }, []);
  const isStaff = user?.role === "staff";

  const loadDashboard = useCallback(async (id: number) => {
    setData(await api.dashboard(id));
  }, []);

  const fail = useCallback(
    (e: Error) => {
      if (e instanceof AuthError) router.replace("/login");
      else setError(e.message);
    },
    [router],
  );
  const toLogin = useCallback(() => router.replace("/login"), [router]);

  useEffect(() => {
    let alive = true;
    if (!session.get()) {
      router.replace("/login");
      return;
    }
    api
      .me()
      .then(async (u) => {
        const [h, r, s] = await Promise.all([api.health(), api.roles(), u.role === "staff" ? api.students() : Promise.resolve([])]);
        if (!alive) return;
        setUser(u);
        setHealth(h);
        setRoles(r);
        setStudents(s);
        setSid(u.role === "staff" ? (s[0]?.id ?? null) : u.student_id);
      })
      .catch((e: Error) => alive && fail(e));
    return () => {
      alive = false;
    };
  }, [router, fail]);

  useEffect(() => {
    if (sid === null) return;
    let alive = true;
    api
      .dashboard(sid)
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && fail(e));
    return () => {
      alive = false;
    };
  }, [sid, fail]);

  // A student sees a score only after answering the onboarding questions.
  useEffect(() => {
    if (user?.role === "student" && data && !data.student.onboarded) router.replace("/onboarding");
  }, [user, data, router]);

  async function logout() {
    try {
      await api.logout();
    } catch {}
    session.clear();
    router.replace("/");
  }

  function switchStudent(id: number) {
    setWhatIf(null);
    setInsight(null);
    setSid(id);
  }

  const view = whatIf ?? (data ? { role: data.student.target_role, score: data.score, gaps: data.gaps } : null);
  const met = view ? view.gaps.filter((g) => g.status === "met").length : 0;
  const verified = data ? data.gaps.filter((g) => g.verified).length : 0;
  const openTasks = data ? data.tasks.filter((t) => !t.done).length : 0;
  const openGaps = view ? view.gaps.filter((g) => g.status !== "met").length : 0;
  const history = data?.history ?? [];
  const growth = history.length > 1 ? history[history.length - 1].score - history[0].score : 0;
  const firstName = data?.student.name.split(" ")[0] ?? "";
  const checks = data?.profile_checks ?? [];
  const checksDone = checks.filter((c) => c.done).length;

  const afterChange = useCallback(async (next: Dashboard) => {
    setData(next);
    setInsight(null);
    if (isStaff) api.students().then(setStudents).catch(() => {});
  }, [isStaff]);

  async function completeTask(t: Task) {
    setBusyId(t.id);
    try {
      const next = await api.completeTask(sid!, t.id);
      await afterChange(next);
      toast.success(`Task done: +${(next.delta ?? 0).toFixed(1)} points`, {
        description: `Readiness is now ${next.score.total.toFixed(1)} (${next.score.band.label}). Plan updated.`,
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function saveProfile(field: string, value: string) {
    try {
      const before = data?.score.total ?? 0;
      const next = await api.updateProfile(sid!, { [field]: value });
      await afterChange(next);
      toast.success(`Profile updated: +${(next.score.total - before).toFixed(1)} points`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function previewRole(roleId: number) {
    if (!data) return;
    if (roleId === data.student.target_role?.id) return setWhatIf(null);
    try {
      setWhatIf(await api.whatIf(sid!, roleId));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function adoptRole() {
    if (!whatIf) return;
    try {
      const next = await api.setRole(sid!, whatIf.role.id);
      setWhatIf(null);
      await afterChange(next);
      toast.success(`Target role set to ${whatIf.role.title}. New action plan ready.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function explain() {
    setInsightLoading(true);
    try {
      setInsight(await api.insight(sid!));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setInsightLoading(false);
    }
  }

  async function resetDemo() {
    try {
      await api.reset();
      await loadMeta();
      if (sid !== null) await loadDashboard(sid);
      setWhatIf(null);
      setInsight(null);
      toast.success("Demo data reset");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  function openQuiz(skill: string, level?: number) {
    setWhatIf(null);
    setQuiz((q) => ({ skill, level, key: (q?.key ?? 0) + 1 }));
    setQuizOpen(true);
  }

  const onQuizDone = useCallback((next: Dashboard, r: QuizResult) => {
    afterChange(next);
    if (r.passed) toast.success(`${r.skill} verified at level ${r.level}`, { description: `Score: ${next.score.total.toFixed(1)} (${(next.delta ?? 0) >= 0 ? "+" : ""}${(next.delta ?? 0).toFixed(1)})` });
  }, [afterChange]);

  const aiLabel = useMemo(() => {
    if (!health) return "";
    return health.ai.mode === "claude" ? `AI: ${health.ai.reasoning_model}` : "AI: offline mode";
  }, [health]);

  if (error && !data) {
    return (
      <main className="mx-auto grid min-h-screen max-w-lg place-items-center p-6">
        <div className="card-3d p-6 text-sm">
          <h1 className="mb-2 font-heading text-lg font-bold">Cannot reach the API</h1>
          <p className="text-muted-foreground">
            The dashboard needs the FastAPI backend at <code className="text-foreground">{API_URL}</code>. Start it with{" "}
            <code className="text-foreground">start.ps1</code> (or <code className="text-foreground">uvicorn app.main:app --port 8000</code> in
            the backend folder), then reload.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">Error: {error}</p>
          <Button className="mt-4" onClick={() => location.reload()}>Reload</Button>
        </div>
      </main>
    );
  }

  const TABS: { id: Tab; label: string; icon: LucideIcon; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "skills", label: "Skills & quizzes", icon: GraduationCap, badge: openGaps },
    { id: "plan", label: "Action plan", icon: ListChecks, badge: openTasks },
    { id: "profile", label: "Profile", icon: UserRound },
  ];
  const band = view ? toneVar[view.score.band.tone] : "var(--sp-violet)";

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-24 sm:px-6">
      {/* top bar */}
      <header className="sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-3 border-b bg-background/75 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo via-violet to-pink text-white shadow-[0_4px_0_color-mix(in_oklab,var(--sp-violet)_45%,black)]">
            <Activity className="size-5" />
          </span>
          <div className="leading-tight">
            <div className="font-heading text-[17px] font-extrabold tracking-tight">
              Student<span className="text-gradient">Pulse</span> AI
            </div>
            <div className="text-[11px] text-muted-foreground">Career readiness dashboard</div>
          </div>
        </Link>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {health && (
            <span
              className="chip hidden border sm:inline-flex"
              title={`Database: ${health.db} · Jobs: ${health.queue} · Search: ${health.embeddings}`}
              style={{ color: health.ai.mode === "claude" ? "var(--sp-ok)" : "var(--sp-warn)", borderColor: "currentColor" }}
            >
              <Brain className="size-3" /> {aiLabel}
            </span>
          )}
          {isStaff && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="hidden md:inline">Viewing as</span>
              <select className={selectCls} value={sid ?? ""} onChange={(e) => switchStudent(Number(e.target.value))} aria-label="Choose student">
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.onboarded ? s.score.toFixed(0) : "profile pending"})
                  </option>
                ))}
              </select>
            </label>
          )}
          <ThemeToggle />
          {isStaff && (
            <Button variant="outline" size="icon" onClick={resetDemo} aria-label="Reset demo data" title="Reset demo data">
              <RotateCcw className="size-4" />
            </Button>
          )}
          {user && (
            <span className="hidden text-right text-xs leading-tight lg:block">
              <span className="block font-semibold">{user.name}</span>
              <span className="text-muted-foreground">{isStaff ? "Mentor / staff" : "Student"}</span>
            </span>
          )}
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="size-4" /> Logout
          </Button>
        </div>
      </header>

      {data && !data.student.onboarded && isStaff && (
        <p role="status" className="mb-5 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm">
          <b>{data.student.name}</b> has signed up but has not answered the profile questions yet, so this score is not meaningful.
        </p>
      )}

      {!data || !view || (!isStaff && !data.student.onboarded) ? (
        <div className="grid h-[60vh] place-items-center text-muted-foreground">
          <LoaderCircle className="size-6 animate-spin" />
        </div>
      ) : (
        <main className="space-y-6">
          {/* ---------------------------------------------------------- hero */}
          <section className="card-3d rise relative overflow-hidden p-6 sm:p-8">
            <div aria-hidden className="aurora pointer-events-none absolute inset-0 opacity-60" />
            <div aria-hidden className="grid-fade pointer-events-none absolute inset-0" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div className="space-y-5">
                <div>
                  <span className="chip border px-3 py-1 text-[11px]" style={{ color: band, borderColor: tint(band, 50), background: tint(band, 14) }}>
                    <Sparkles className="size-3" /> {view.score.band.label} · readiness for {view.role?.title ?? "your role"}
                  </span>
                  <h1 className="mt-3 font-heading text-3xl font-extrabold sm:text-4xl">
                    Hi <span className="text-shine">{firstName}</span>, here&apos;s your pulse
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {[data.student.program, `Sem ${data.student.semester}`, data.student.roll_no].filter(Boolean).join(" · ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="role">
                      Target role {whatIf && <span className="text-cyan">(preview)</span>}
                    </label>
                    <select
                      id="role" className={`${selectCls} block w-64 font-medium`} value={view.role?.id ?? ""}
                      onChange={(e) => previewRole(Number(e.target.value))}
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}{r.id === data.student.target_role?.id ? "  (current)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    onClick={() => setChatOpen(true)}
                    className="btn-shimmer h-9 border-0 bg-gradient-to-r from-indigo via-violet to-pink text-white shadow-[0_10px_24px_-12px_var(--sp-violet)] hover:opacity-95"
                  >
                    <MessageCircle className="size-4" /> Ask AI mentor
                  </Button>
                </div>

                {whatIf ? (
                  <div className="rise rounded-xl border border-cyan/50 bg-cyan/10 p-3 text-sm">
                    As a <b>{whatIf.role.title}</b> you would score <b>{whatIf.score.total.toFixed(1)}</b>
                    {" "}({(whatIf.score.total - data.score.total >= 0 ? "+" : "") + (whatIf.score.total - data.score.total).toFixed(1)} vs now).
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" onClick={adoptRole}>Set as my target</Button>
                      <Button size="sm" variant="ghost" onClick={() => setWhatIf(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <StatTile label="Skills met" value={met} suffix={`/${view.gaps.length}`} color="var(--sp-indigo)" icon={Target} delay={80} />
                    <StatTile label="Verified skills" value={verified} color="var(--sp-emerald)" icon={BadgeCheck} delay={150} />
                    <StatTile label="Open tasks" value={openTasks} color="var(--sp-amber)" icon={ListChecks} delay={220} />
                    <StatTile label="Growth" value={growth} decimals={1} signed color="var(--sp-pink)" icon={TrendingUp} delay={290} />
                  </div>
                )}
              </div>

              <div className="relative order-first mx-auto grid place-items-center lg:order-none">
                <span aria-hidden className="rays absolute size-[330px] rounded-full" />
                <span aria-hidden className="absolute size-52 rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${band}, transparent 70%)`, opacity: 0.4 }} />
                <div className="relative">
                  <ScoreOrb score={view.score.total} band={view.score.band} size={230} />
                </div>
              </div>
            </div>
          </section>

          {/* ---------------------------------------------------------- tabs */}
          <TabsPrimitive.Root value={tab} onValueChange={(v) => setTab(v as Tab)}>
            <TabsPrimitive.List className="relative z-0 flex w-full gap-1 overflow-x-auto rounded-2xl border bg-card/70 p-1.5 backdrop-blur sm:w-fit">
              {TABS.map((t) => (
                <TabsPrimitive.Tab
                  key={t.id} value={t.id}
                  className="relative z-10 flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-active:text-white"
                >
                  <t.icon className="size-4" /> {t.label}
                  {t.badge ? (
                    <span className="grid min-w-5 place-items-center rounded-full bg-foreground/10 px-1.5 text-[11px] tabular-nums">{t.badge}</span>
                  ) : null}
                </TabsPrimitive.Tab>
              ))}
              <TabsPrimitive.Indicator
                className="absolute -z-0 rounded-xl bg-gradient-to-r from-indigo via-violet to-pink shadow-[0_8px_20px_-10px_var(--sp-violet)] transition-all duration-300 ease-out"
                style={{ left: "var(--active-tab-left)", top: "var(--active-tab-top)", width: "var(--active-tab-width)", height: "var(--active-tab-height)" }}
              />
            </TabsPrimitive.List>

            {/* overview */}
            <TabsPrimitive.Panel value="overview" className="mt-5 grid grid-cols-1 gap-5 outline-none lg:grid-cols-12">
              <Panel title="Score breakdown" icon={Target} color="var(--sp-indigo)" className="lg:col-span-7">
                <Breakdown components={view.score.components} />
              </Panel>
              <Panel title="Progress" icon={TrendingUp} color="var(--sp-pink)" className="lg:col-span-5" delay={80}>
                <Trend data={history} />
                <p className="mt-3 text-xs text-muted-foreground">
                  {history.length < 2 ? (
                    <>This is your first score. Each finished task adds a point to this line.</>
                  ) : (
                    <>
                      {growth >= 0 ? "Up" : "Down"} <span className="font-semibold text-foreground">{Math.abs(growth).toFixed(1)} points</span> since{" "}
                      {history[0]?.date}. Each finished task updates this line.
                    </>
                  )}
                </p>
              </Panel>
              <Panel title="AI coach" icon={Brain} color="var(--sp-violet)" className="lg:col-span-12" delay={160}>
                <AiInsight insight={insight} loading={insightLoading} onAsk={explain} onChat={() => setChatOpen(true)} />
              </Panel>
            </TabsPrimitive.Panel>

            {/* skills + quizzes */}
            <TabsPrimitive.Panel value="skills" className="mt-5 grid grid-cols-1 gap-5 outline-none lg:grid-cols-12">
              <Panel
                title={`Skill gaps for ${view.role?.title ?? "-"}`} icon={GraduationCap} color="var(--sp-cyan)" className="lg:col-span-8"
                action={<span className="hidden text-[11px] text-muted-foreground sm:inline">+ points if closed</span>}
              >
                <SkillGap gaps={view.gaps} onQuiz={whatIf ? undefined : (s) => openQuiz(s)} />
              </Panel>
              <aside className="card-3d rise relative overflow-hidden p-5 lg:col-span-4" style={{ animationDelay: "80ms" }}>
                <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-gradient-to-br from-violet/40 to-pink/30 blur-2xl" />
                <h2 className="relative flex items-center gap-2 font-heading text-[15px] font-bold">
                  <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-violet to-pink text-white"><Brain className="size-4" /></span>
                  How AI quizzes work
                </h2>
                <ol className="relative mt-4 space-y-3 text-sm">
                  {[
                    { t: "Pick a skill and press Take quiz", c: "var(--sp-indigo)" },
                    { t: "Claude writes 5 fresh questions at the level the role needs", c: "var(--sp-cyan)" },
                    { t: "Get 4 right to verify the skill", c: "var(--sp-pink)" },
                    { t: "Your score updates and the plan task closes", c: "var(--sp-emerald)" },
                  ].map((s, i) => (
                    <li key={s.t} className="flex items-start gap-2.5">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: s.c }}>{i + 1}</span>
                      <span className="pt-0.5">{s.t}</span>
                    </li>
                  ))}
                </ol>
                <div className="relative mt-5 rounded-xl border bg-raised/60 p-3 text-center">
                  <div className="font-heading text-2xl font-extrabold text-emerald">{verified}/{view.gaps.length}</div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">skills verified</div>
                </div>
              </aside>
            </TabsPrimitive.Panel>

            {/* action plan */}
            <TabsPrimitive.Panel value="plan" className="mt-5 outline-none">
              <Panel title="Your action plan" icon={ListChecks} color="var(--sp-amber)">
                <ActionPlan
                  tasks={data.tasks} busyId={busyId} onComplete={completeTask} onProfile={saveProfile}
                  onQuiz={(skill, level) => openQuiz(skill, level)}
                />
              </Panel>
            </TabsPrimitive.Panel>

            {/* profile */}
            <TabsPrimitive.Panel value="profile" className="mt-5 grid grid-cols-1 gap-5 outline-none lg:grid-cols-3">
              <Panel title="Academics & checklist" icon={GraduationCap} color="var(--sp-amber)">
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { k: "CGPA", v: data.student.cgpa.toFixed(1), c: "var(--sp-amber)" },
                    { k: "Attendance", v: `${data.student.attendance.toFixed(0)}%`, c: "var(--sp-cyan)" },
                    { k: "Backlogs", v: data.student.backlogs, c: data.student.backlogs ? "var(--sp-bad)" : "var(--sp-emerald)" },
                  ].map((s) => (
                    <div key={s.k} className="rounded-xl border py-2.5" style={{ background: tint(s.c, 12), borderColor: tint(s.c, 35) }}>
                      <div className="font-heading text-lg font-bold tabular-nums" style={{ color: s.c }}>{s.v}</div>
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.k}</div>
                    </div>
                  ))}
                </div>
                <div className="mb-2 mt-5 flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-muted-foreground">Profile checklist</span>
                  <span className="font-semibold text-violet">{checksDone}/{checks.length}</span>
                </div>
                <div className="mb-3 h-2 overflow-hidden rounded-full bg-[var(--sp-track)]">
                  <div className="grow h-full rounded-full bg-gradient-to-r from-violet to-pink" style={{ width: `${(checksDone / Math.max(1, checks.length)) * 100}%` }} />
                </div>
                <ul className="space-y-1.5">
                  {checks.map((c) => (
                    <li key={c.key} className="flex items-center gap-2 text-xs">
                      {c.done ? <CircleCheck className="size-3.5 shrink-0 text-emerald" /> : <Circle className="size-3.5 shrink-0 text-muted-foreground" />}
                      <span className={c.done ? "" : "text-muted-foreground"}>{c.label}</span>
                    </li>
                  ))}
                </ul>
              </Panel>

              <Panel title={`Projects (${data.student.projects.length})`} icon={FolderGit} color="var(--sp-cyan)" delay={80}>
                <ul className="space-y-2">
                  {data.student.projects.map((p) => (
                    <li key={p.id} className="rounded-xl border border-l-4 border-l-cyan bg-cyan/5 p-3 text-sm">
                      <div className="font-semibold">{p.title}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {p.tech.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                          <span key={t} className="chip bg-cyan/15 text-cyan">{t}</span>
                        ))}
                      </div>
                    </li>
                  ))}
                  {data.student.projects.length === 0 && <li className="text-xs text-muted-foreground">No projects yet. Your action plan suggests one.</li>}
                </ul>
              </Panel>

              <Panel title={`Certifications (${data.student.certifications.length})`} icon={Award} color="var(--sp-pink)" delay={160}>
                <ul className="space-y-2">
                  {data.student.certifications.map((c) => (
                    <li key={c.id} className="flex items-start gap-2 rounded-xl border border-l-4 border-l-pink bg-pink/5 p-3 text-sm">
                      <ChevronRight className="mt-0.5 size-3.5 shrink-0 text-pink" />
                      <span>
                        <span className="font-semibold">{c.name}</span>
                        <span className="block text-xs text-muted-foreground">{c.issuer || "Issuer not given"}</span>
                      </span>
                    </li>
                  ))}
                  {data.student.certifications.length === 0 && <li className="text-xs text-muted-foreground">None yet. Certificates are optional but raise your score.</li>}
                </ul>
              </Panel>
            </TabsPrimitive.Panel>
          </TabsPrimitive.Root>
        </main>
      )}

      {data && sid !== null && (
        <>
          <MentorChat
            key={sid}
            studentId={sid}
            firstName={firstName}
            roleTitle={data.student.target_role?.title ?? "your target role"}
            open={chatOpen}
            onOpenChange={setChatOpen}
            onAuthError={toLogin}
          />
          {quiz && (
            <SkillQuiz
              key={`${sid}-${quiz.key}`}
              studentId={sid}
              skill={quiz.skill}
              level={quiz.level}
              open={quizOpen}
              onOpenChange={setQuizOpen}
              onDone={onQuizDone}
              onAuthError={toLogin}
            />
          )}
          {!chatOpen && !quizOpen && (
            <Button
              onClick={() => setChatOpen(true)} aria-label="Open the AI mentor chat" title="Ask AI mentor"
              className="glow-pulse fixed bottom-5 right-5 z-40 size-14 rounded-full border-0 bg-gradient-to-br from-indigo via-violet to-pink p-0 text-white shadow-[0_18px_40px_-12px_var(--sp-violet)] transition-transform hover:scale-110"
            >
              <MessageCircle className="size-6" />
            </Button>
          )}
        </>
      )}

      {health && (
        <footer className="mt-8 text-center text-[11px] text-muted-foreground">
          Scores are calculated by the platform; the AI only explains them &middot; Next.js + FastAPI &middot; {health.db} &middot;{" "}
          {health.queue} &middot; search: {health.embeddings} &middot; sample data, fictional students
        </footer>
      )}
    </div>
  );
}
