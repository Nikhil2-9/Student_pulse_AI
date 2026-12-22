"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BadgeCheck, Brain, ChartColumn, CircleCheck, Compass, GraduationCap, ListChecks, MessageCircle, Rocket,
  Sparkles, Target, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, ThemeToggle } from "@/components/brand";
import { ScoreOrb } from "@/components/dashboard/score-orb";
import { Reveal, useCycle } from "@/components/home/reveal";
import { tint } from "@/lib/colors";
import { toneFor, type Tone } from "@/lib/api";

const BANDS: Record<Tone, string> = { bad: "At Risk", warn: "Developing", info: "On Track", ok: "Job Ready" };

const C = {
  indigo: "var(--sp-indigo)", violet: "var(--sp-violet)", cyan: "var(--sp-cyan)",
  pink: "var(--sp-pink)", amber: "var(--sp-amber)", emerald: "var(--sp-emerald)",
};

const FEATURES: { icon: LucideIcon; title: string; text: string; color: string }[] = [
  { icon: Target, title: "Readiness score", text: "One 0-100 score from skills, projects, academics, certifications, soft skills and profile.", color: C.indigo },
  { icon: ChartColumn, title: "Skill-gap analysis", text: "Your level vs what the target role needs, skill by skill, with the points each gap costs.", color: C.cyan },
  { icon: BadgeCheck, title: "AI skill quizzes", text: "Claude writes 5 fresh questions per skill. Get 4 right and the skill is verified.", color: C.emerald },
  { icon: ListChecks, title: "Personal action plan", text: "Tasks ranked by impact with free courses. Finish one and your score updates live.", color: C.amber },
  { icon: MessageCircle, title: "AI coach & mentor chat", text: "Claude explains your score and answers your questions. Every number comes from the scoring engine.", color: C.pink },
  { icon: Compass, title: "What-if roles", text: "Try Data Analyst, SDE, ML or Full-Stack and compare your readiness before you choose.", color: C.violet },
];

const STEPS = [
  { img: "/3d/3d_thinking.png", title: "Answer quick questions", text: "Tell us about your studies, skills, projects and certificates in about 3 minutes.", color: C.amber },
  { img: "/3d/3d_mentor.png", title: "Get your score + gaps", text: "The engine scores you for your dream role and the AI coach explains why.", color: C.pink },
  { img: "/3d/3d_celebrate.png", title: "Verify and improve", text: "Pass AI quizzes, finish high-impact tasks and watch your score climb.", color: C.emerald },
];

const STATS = [
  { v: "6", k: "signals in one score", color: C.indigo },
  { v: "4", k: "career roles to target", color: C.pink },
  { v: "5", k: "questions per AI quiz", color: C.amber },
  { v: "24/7", k: "AI mentor on demand", color: C.emerald },
];

const SKILLS = ["SQL", "Python", "Power BI", "Statistics", "React", "Node.js", "DSA", "OOP", "Machine Learning", "Git", "REST APIs", "Excel", "TypeScript", "Deep Learning"];
const SKILL_COLORS = [C.indigo, C.cyan, C.pink, C.amber, C.emerald, C.violet];

const STACK = ["Next.js 16", "Tailwind + shadcn/ui", "FastAPI", "SQLAlchemy (SQLite, Postgres-ready)", "Celery", "Claude Haiku 5.5"];

function FloatCard({ className, children, delay = 0, color }: { className: string; children: React.ReactNode; delay?: number; color: string }) {
  return (
    <div
      className={`card-3d absolute z-20 border-l-4 px-3.5 py-2.5 text-xs backdrop-blur ${className}`}
      style={{ borderLeftColor: color, animation: `bob 5s ease-in-out ${delay}ms infinite, rise .8s ${300 + delay}ms both`, boxShadow: `0 16px 34px -16px ${color}` }}
    >
      {children}
    </div>
  );
}

export default function Home() {
  const score = useCycle([41.2, 63.2, 67.1, 82.4], 2600);
  const tone = toneFor(score);

  return (
    <div className="relative overflow-x-clip">
      {/* animated background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="aurora absolute inset-x-0 top-0 h-[1000px] opacity-70 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
        <div className="blob left-[-10%] top-[-8%] size-[520px] bg-indigo/25" />
        <div className="blob right-[-8%] top-[18%] size-[460px] bg-pink/20 [animation-delay:-6s]" />
        <div className="blob bottom-[-10%] left-[30%] size-[420px] bg-cyan/15 [animation-delay:-12s]" />
        <div className="grid-fade absolute inset-0" />
      </div>

      {/* nav */}
      <header className="sticky top-0 z-40 border-b border-transparent bg-background/60 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Logo />
          <div className="ml-6 hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#stack" className="transition-colors hover:text-foreground">Tech</a>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login"><Button variant="outline">Log in</Button></Link>
            <Link href="/signup">
              <Button className="border-0 bg-gradient-to-r from-indigo via-violet to-pink text-white hover:opacity-90">Sign up</Button>
            </Link>
          </div>
        </nav>
      </header>

      {/* hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-2 lg:pt-16">
        <div>
          <span className="rise chip border border-pink/40 bg-pink/10 px-3 py-1 text-[12px] text-pink">
            <Sparkles className="size-3.5" /> AI career coach for every student
          </span>
          <h1 className="rise mt-5 font-heading text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl" style={{ animationDelay: "80ms" }}>
            Know how <span className="text-shine whitespace-nowrap">job-ready</span> you are.
            <br />
            Then get there.
          </h1>
          <p className="rise mt-5 max-w-xl text-base text-muted-foreground sm:text-lg" style={{ animationDelay: "160ms" }}>
            StudentPulse AI reads your academics, skills, projects and certifications, finds the gaps for your dream role,
            checks your skills with AI quizzes and gives you a step-by-step plan.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
            <Link href="/signup">
              <Button size="lg" className="btn-shimmer group h-12 border-0 bg-gradient-to-r from-indigo via-violet to-pink px-7 text-[15px] text-white shadow-[0_14px_34px_-12px_var(--sp-violet)] hover:opacity-95">
                Get started free <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-12 px-6 text-[15px]">I already have an account</Button>
            </Link>
          </div>
          <div className="rise mt-8 flex flex-wrap gap-2" style={{ animationDelay: "320ms" }}>
            {[
              { t: "Built for MCA / B.Tech", c: C.amber },
              { t: "Explained by Claude AI", c: C.violet },
              { t: "Free learning resources", c: C.emerald },
            ].map((x) => (
              <span key={x.t} className="chip border px-3 py-1 text-xs" style={{ color: x.c, borderColor: tint(x.c, 40), background: tint(x.c, 10) }}>
                <CircleCheck className="size-3.5" /> {x.t}
              </span>
            ))}
          </div>
        </div>

        {/* 3D scene */}
        <div className="relative mx-auto h-[460px] w-full max-w-[560px]">
          <span aria-hidden className="rays absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full" />
          <div className="orbit absolute left-1/2 top-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-pink/40">
            <span className="absolute -left-1.5 top-1/2 size-3 rounded-full bg-amber shadow-[0_0_16px_var(--sp-amber)]" />
          </div>
          <div className="orbit-rev absolute left-1/2 top-1/2 size-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan/35">
            <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-cyan shadow-[0_0_16px_var(--sp-cyan)]" />
            <span className="absolute -bottom-1.5 left-1/3 size-2.5 rounded-full bg-pink shadow-[0_0_14px_var(--sp-pink)]" />
          </div>
          <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
            <ScoreOrb score={score} band={{ label: BANDS[tone], tone }} size={250} />
          </div>
          <div className="absolute -bottom-2 -right-2 z-30 w-[190px] sm:w-[220px]" style={{ animation: "bob 6s ease-in-out infinite" }}>
            <div className="relative aspect-square">
              <Image src="/3d/3d_hero.png" alt="3D student working on a laptop" fill sizes="220px" className="object-contain drop-shadow-2xl" priority />
            </div>
          </div>
          <FloatCard className="left-0 top-6" delay={0} color={C.amber}>
            <div className="text-muted-foreground">Skill gap</div>
            <div className="font-semibold">Power BI <span className="text-emerald">+3.9 pts</span></div>
          </FloatCard>
          <FloatCard className="right-0 top-16" delay={700} color={C.emerald}>
            <div className="flex items-center gap-1.5 font-semibold"><BadgeCheck className="size-3.5 text-emerald" /> SQL verified</div>
            <div className="text-muted-foreground">AI quiz passed: 5/5</div>
          </FloatCard>
          <FloatCard className="bottom-10 left-2 max-w-[210px]" delay={1400} color={C.pink}>
            <div className="flex items-center gap-1.5 font-semibold text-pink"><Brain className="size-3.5" /> AI coach</div>
            <div className="text-muted-foreground">&ldquo;Statistics is your biggest win this week.&rdquo;</div>
          </FloatCard>
        </div>
      </section>

      {/* skills marquee */}
      <div className="relative border-y bg-card/40 py-4 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="marquee flex w-max gap-3">
          {[...SKILLS, ...SKILLS].map((s, i) => {
            const c = SKILL_COLORS[i % SKILL_COLORS.length];
            return (
              <span key={i} className="chip border px-3.5 py-1.5 text-[13px] font-semibold" style={{ color: c, borderColor: tint(c, 40), background: tint(c, 12) }}>
                {s}
              </span>
            );
          })}
        </div>
      </div>

      {/* stats */}
      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-14 sm:px-6 md:grid-cols-4">
        {STATS.map((s, i) => (
          <Reveal key={s.k} delay={i * 90}>
            <div
              className="group rounded-2xl border p-5 text-center transition-transform duration-300 hover:-translate-y-1.5"
              style={{ background: `linear-gradient(160deg, ${tint(s.color, 22)}, ${tint(s.color, 4)})`, borderColor: tint(s.color, 40) }}
            >
              <div className="font-heading text-4xl font-extrabold transition-transform duration-300 group-hover:scale-110" style={{ color: s.color }}>{s.v}</div>
              <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.k}</div>
            </div>
          </Reveal>
        ))}
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6">
        <Reveal>
          <h2 className="text-center font-heading text-3xl font-extrabold sm:text-4xl">
            Everything a student needs to <span className="bg-gradient-to-r from-amber via-pink to-violet bg-clip-text text-transparent">get placed</span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
            One dashboard that turns scattered data into a clear answer: where you stand, what is missing, and what to do next.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 110}>
              <div
                className="card-3d group relative h-full overflow-hidden p-6 hover:-translate-y-1.5"
                style={{ background: `linear-gradient(160deg, ${tint(f.color, 14)}, transparent 55%), var(--card)` }}
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${f.color}, transparent)` }} />
                <span
                  aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-60"
                  style={{ background: f.color }}
                />
                <span
                  className="relative grid size-12 place-items-center rounded-2xl text-white shadow-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                  style={{ background: `linear-gradient(135deg, ${f.color}, color-mix(in oklab, ${f.color} 50%, var(--sp-violet)))`, boxShadow: `0 10px 24px -10px ${f.color}` }}
                >
                  <f.icon className="size-6" />
                </span>
                <h3 className="relative mt-5 font-heading text-lg font-bold">{f.title}</h3>
                <p className="relative mt-1.5 text-sm text-muted-foreground">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6">
        <Reveal>
          <h2 className="text-center font-heading text-3xl font-extrabold sm:text-4xl">How it works</h2>
        </Reveal>
        <div className="relative mt-12 grid gap-6 md:grid-cols-3">
          <div aria-hidden className="flow-line absolute left-[16%] right-[16%] top-24 hidden h-1 rounded-full md:block" />
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 150}>
              <div
                className="card-3d relative h-full p-6 text-center hover:-translate-y-1.5"
                style={{ background: `linear-gradient(180deg, ${tint(s.color, 16)}, transparent 60%), var(--card)` }}
              >
                <span
                  className="absolute left-4 top-4 grid size-9 place-items-center rounded-full font-heading text-sm font-bold text-white shadow-lg"
                  style={{ background: s.color, boxShadow: `0 8px 18px -8px ${s.color}` }}
                >
                  {i + 1}
                </span>
                <div className="relative mx-auto aspect-square w-40" style={{ animation: `bob 5s ease-in-out ${i * 600}ms infinite` }}>
                  <span aria-hidden className="absolute inset-6 rounded-full blur-2xl" style={{ background: tint(s.color, 45) }} />
                  <Image src={s.img} alt="" fill sizes="160px" className="object-contain drop-shadow-xl" />
                </div>
                <h3 className="mt-3 font-heading text-lg font-bold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* stack */}
      <section id="stack" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6">
        <Reveal>
          <div className="card-3d flex flex-wrap items-center justify-center gap-2.5 p-6 text-sm">
            <span className="mr-2 font-semibold">Built with</span>
            {STACK.map((t, i) => {
              const c = SKILL_COLORS[i % SKILL_COLORS.length];
              return (
                <span key={t} className="chip border px-3 py-1 text-xs" style={{ color: c, borderColor: tint(c, 40), background: tint(c, 10) }}>{t}</span>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <Reveal>
          <div className="beam relative rounded-[28px]">
            <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#4f46e5] via-[#a21caf] to-[#ea580c] p-8 text-white shadow-[0_30px_60px_-20px_rgba(162,28,175,.6)] sm:p-12">
              <div aria-hidden className="blob right-[20%] top-[-30%] size-[340px] bg-cyan-300/30" />
              <div aria-hidden className="blob bottom-[-40%] left-[10%] size-[300px] bg-amber-300/30 [animation-delay:-7s]" />
              <div className="relative z-10 max-w-xl">
                <GraduationCap className="size-9 opacity-90" />
                <h2 className="mt-4 font-heading text-3xl font-extrabold sm:text-4xl">Check your readiness in 3 minutes</h2>
                <p className="mt-3 text-white/85">Create a free account, pick your dream role, answer a few questions and get your score, gaps and plan right away.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/signup">
                    <Button size="lg" className="group h-12 bg-white px-6 text-[#7e22ce] hover:bg-white/90">
                      Create account <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </Link>
                  <Link href="/login"><Button size="lg" variant="outline" className="h-12 border-white/50 bg-transparent px-6 text-white hover:bg-white/10">Log in</Button></Link>
                </div>
              </div>
              <div className="absolute -bottom-4 right-6 hidden aspect-[566/781] w-44 sm:block md:w-56" style={{ animation: "bob 4s ease-in-out infinite" }}>
                <Image src="/3d/3d_rocket.png" alt="" fill sizes="224px" className="object-contain drop-shadow-2xl" />
              </div>
              <Rocket className="absolute right-[38%] top-8 hidden size-10 rotate-12 opacity-20 md:block" />
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        StudentPulse AI &middot; MCA project, KIET Group of Institutions &middot; Team: Ishika Mittal (TL), Nikhil Sharma, Jigyasa Sharma, Kashish Tyagi, Nandini Vashistha
      </footer>
    </div>
  );
}
