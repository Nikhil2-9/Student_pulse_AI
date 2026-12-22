"use client";

import { useState } from "react";
import { Award, BookOpen, Brain, CircleCheck, ExternalLink, FolderGit, LoaderCircle, MessageSquare, UserCheck, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { tint } from "@/lib/colors";
import type { Task } from "@/lib/api";

const KIND: Record<Task["kind"], { icon: LucideIcon; label: string; color: string }> = {
  skill: { icon: BookOpen, label: "Skill", color: "var(--sp-indigo)" },
  project: { icon: FolderGit, label: "Project", color: "var(--sp-cyan)" },
  cert: { icon: Award, label: "Certification", color: "var(--sp-pink)" },
  profile: { icon: UserCheck, label: "Profile", color: "var(--sp-violet)" },
  soft: { icon: MessageSquare, label: "Soft skill", color: "var(--sp-emerald)" },
};

const PROFILE_FIELD: Record<string, { field: string; placeholder: string }> = {
  github: { field: "github", placeholder: "github.com/your-username" },
  linkedin: { field: "linkedin", placeholder: "linkedin.com/in/your-name" },
  bio: { field: "bio", placeholder: "One line about your career goal (20+ characters)" },
};

type Props = {
  tasks: Task[];
  busyId: number | null;
  onComplete: (t: Task) => void;
  onProfile: (field: string, value: string) => Promise<void>;
  onQuiz: (skill: string, level: number) => void;
};

function ProfileInline({ task, onProfile }: { task: Task; onProfile: Props["onProfile"] }) {
  const spec = PROFILE_FIELD[task.skill];
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  if (!spec) return <p className="mt-2 text-xs text-muted-foreground">Resume upload is on the Profile page (next build).</p>;
  const ok = spec.field === "bio" ? value.trim().length >= 20 : value.trim().length > 3;
  return (
    <form
      className="mt-2 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ok) return;
        setSaving(true);
        try {
          await onProfile(spec.field, value.trim());
        } finally {
          setSaving(false);
        }
      }}
    >
      <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={spec.placeholder} className="h-8 text-xs" aria-label={task.title} />
      <Button type="submit" size="sm" disabled={!ok || saving}>
        {saving ? <LoaderCircle className="size-3.5 animate-spin" /> : "Save"}
      </Button>
    </form>
  );
}

export function ActionPlan({ tasks, busyId, onComplete, onProfile, onQuiz }: Props) {
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const total = open.reduce((s, t) => s + t.impact, 0);

  return (
    <div>
      <p className="mb-3 text-xs text-muted-foreground">
        Ranked by impact. Finishing all {open.length} open tasks adds about{" "}
        <span className="font-semibold text-foreground">+{total.toFixed(1)} points</span>.
      </p>
      <ul className="space-y-2.5">
        {open.map((t, i) => {
          const k = KIND[t.kind];
          const Icon = k.icon;
          return (
            <li
              key={t.id}
              className="rise group rounded-xl border border-l-4 p-3 transition-all hover:-translate-y-0.5"
              style={{ animationDelay: `${i * 50}ms`, borderLeftColor: k.color, background: `linear-gradient(90deg, ${tint(k.color, 10)}, transparent 60%)` }}
            >
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl text-white shadow-md transition-transform group-hover:scale-110"
                  style={{ background: `linear-gradient(135deg, ${k.color}, color-mix(in oklab, ${k.color} 55%, var(--sp-violet)))` }}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold">{t.title}</span>
                    <span className="chip" style={{ color: k.color, background: tint(k.color, 15) }}>{k.label}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t.detail}</p>
                  {t.resource_url && (
                    <a
                      href={t.resource_url} target="_blank" rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-cyan hover:underline"
                    >
                      {t.resource_title} <ExternalLink className="size-3" />
                    </a>
                  )}
                  {t.kind === "profile" && <ProfileInline task={t} onProfile={onProfile} />}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className="chip tabular-nums" style={{ color: "var(--sp-ok)", background: "color-mix(in oklab, var(--sp-ok) 14%, transparent)" }}>
                    +{t.impact.toFixed(1)} pts
                  </span>
                  {t.kind === "skill" && (
                    <Button
                      size="sm" onClick={() => onQuiz(t.skill, t.target_level)}
                      className="border-0 bg-gradient-to-r from-indigo to-violet text-white shadow-[0_6px_16px_-8px_var(--sp-violet)] hover:opacity-90"
                    >
                      <Brain className="size-3.5" /> Take quiz
                    </Button>
                  )}
                  {t.kind !== "profile" && t.kind !== "skill" && (
                    <Button size="sm" variant="outline" disabled={busyId !== null} onClick={() => onComplete(t)}>
                      {busyId === t.id ? <LoaderCircle className="size-3.5 animate-spin" /> : <CircleCheck className="size-3.5" />}
                      Mark done
                    </Button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
        {open.length === 0 && (
          <li className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            All tasks done. Pick a new target role to get a fresh plan.
          </li>
        )}
      </ul>
      {done.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">Completed ({done.length})</summary>
          <ul className="mt-2 space-y-1">
            {done.map((t) => (
              <li key={t.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                <CircleCheck className="size-3.5 text-ok" />
                <span className="line-through">{t.title}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">
        Skill tasks are completed by passing the AI quiz (4 of 5 correct). In this prototype, &quot;Mark done&quot; stands in for proof of the other tasks.
      </p>
    </div>
  );
}
