"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { CircleCheck } from "lucide-react";
import { Logo, ThemeToggle } from "@/components/brand";

const DEFAULT_POINTS = ["Readiness score for your dream role", "Skill gaps with the points each one costs", "AI coach that explains every number"];

/** Skill chips that orbit the illustration. Fixed light colours: the panel is dark in both themes. */
const ORBIT = [
  { t: "SQL", c: "#fcd34d" },
  { t: "React", c: "#67e8f9" },
  { t: "Python", c: "#6ee7b7" },
  { t: "DSA", c: "#f9a8d4" },
  { t: "Power BI", c: "#fde047" },
  { t: "ML", c: "#c4b5fd" },
];

type Props = { title: string; subtitle: string; children: ReactNode; art: string; points?: string[]; steps?: boolean };

export function AuthShell({ title, subtitle, children, art, points = DEFAULT_POINTS, steps = false }: Props) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* visual side */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#312e81] via-[#6d28d9] to-[#0e7490] p-10 text-white lg:flex lg:flex-col">
        <div aria-hidden className="aurora absolute inset-0 opacity-90 mix-blend-screen" />
        <div aria-hidden className="blob left-[-20%] top-[-10%] size-[420px] bg-pink-500/30" />
        <div aria-hidden className="blob bottom-[-15%] right-[-10%] size-[380px] bg-cyan-400/30 [animation-delay:-8s]" />
        <div className="relative z-10 [&_.text-muted-foreground]:text-white/70">
          <Logo sub="Career readiness, explained" />
        </div>
        <div className="relative z-10 my-auto">
          <div className="relative mx-auto grid aspect-square w-[340px] place-items-center">
            {/* orbiting skill chips */}
            <div aria-hidden className="orbit-ring absolute inset-0">
              {ORBIT.map((o, i) => {
                // rounded so the server and browser write the same style (avoids a hydration mismatch)
                const a = (i / ORBIT.length) * Math.PI * 2;
                return (
                  <span
                    key={o.t}
                    className="absolute left-1/2 top-1/2"
                    style={{ transform: `translate(-50%, -50%) translate(${Math.round(Math.cos(a) * 160)}px, ${Math.round(Math.sin(a) * 160)}px)` }}
                  >
                    <span
                      className="orbit-upright inline-block whitespace-nowrap rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-semibold shadow-lg backdrop-blur"
                      style={{ boxShadow: `0 6px 20px -6px ${o.c}`, color: o.c }}
                    >
                      {o.t}
                    </span>
                  </span>
                );
              })}
            </div>
            <div aria-hidden className="absolute inset-[22%] rounded-full bg-white/10 blur-2xl" />
            <div className="relative aspect-square w-56" style={{ animation: "bob 5s ease-in-out infinite" }}>
              <Image src={art} alt="" fill sizes="224px" className="object-contain drop-shadow-2xl" priority />
            </div>
          </div>
          <h2 className="mt-4 text-center font-heading text-3xl font-extrabold">
            Your score. Your gaps. <span className="bg-gradient-to-r from-amber-200 via-pink-200 to-cyan-200 bg-clip-text text-transparent">Your plan.</span>
          </h2>
          <ul className="relative mx-auto mt-6 max-w-sm space-y-3 text-sm text-white/90">
            {steps && <span aria-hidden className="absolute bottom-3 left-3 top-3 w-px bg-gradient-to-b from-amber-300 via-pink-300 to-cyan-300" />}
            {points.map((t, i) => (
              <li key={t} className="rise relative flex items-center gap-3" style={{ animationDelay: `${400 + i * 150}ms` }}>
                {steps ? (
                  <span
                    className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-[#1e1b4b] shadow-md"
                    style={{ background: ["#fcd34d", "#f9a8d4", "#67e8f9"][i % 3] }}
                  >
                    {i + 1}
                  </span>
                ) : (
                  <CircleCheck className="size-4 shrink-0 text-[#4ade80]" />
                )}
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* form side */}
      <main className="relative flex flex-col overflow-hidden px-4 py-6 sm:px-10">
        <div aria-hidden className="aurora pointer-events-none absolute inset-0 -z-10 opacity-40 lg:opacity-25" />
        <div className="flex items-center justify-between">
          <div className="lg:invisible"><Logo /></div>
          <ThemeToggle />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <div className="card-3d beam rise p-7 sm:p-8">
            <h1 className="font-heading text-2xl font-extrabold">
              <span className="text-shine">{title}</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
