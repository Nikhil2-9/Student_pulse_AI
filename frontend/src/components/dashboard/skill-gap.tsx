import { BadgeCheck, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { tint } from "@/lib/colors";
import type { Gap } from "@/lib/api";

const STATUS = {
  missing: { label: "Missing", color: "var(--sp-bad)" },
  weak: { label: "Below target", color: "var(--sp-amber)" },
  met: { label: "Met", color: "var(--sp-emerald)" },
} as const;

/**
 * One row per role skill: a five-step meter (filled = your level, dashed = what the role needs),
 * the status, the points closing it adds, and a button to take the AI quiz that verifies it.
 */
export function SkillGap({ gaps, onQuiz }: { gaps: Gap[]; onQuiz?: (skill: string) => void }) {
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-[4px] bg-gradient-to-r from-indigo to-cyan" /> Your level
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-[4px] border-2 border-dashed border-pink" /> Needed for the role
        </span>
        <span className="flex items-center gap-1.5"><BadgeCheck className="size-3.5 text-emerald" /> Verified by an AI quiz</span>
      </div>
      <ul className="space-y-2">
        {gaps.map((g, i) => {
          const st = STATUS[g.status];
          return (
            <li
              key={g.skill}
              className="rise grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border p-3 transition-colors hover:border-indigo/50 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto]"
              style={{ animationDelay: `${i * 45}ms`, background: `linear-gradient(90deg, ${tint(st.color, 9)}, transparent 55%)` }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 truncate text-sm font-semibold">
                  {g.skill}
                  {g.verified && <BadgeCheck className="size-4 shrink-0 text-emerald" aria-label="Verified" />}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  <span className="text-amber">{"★".repeat(g.importance)}</span>
                  <span className="opacity-30">{"★".repeat(3 - g.importance)}</span>
                  <span className="ml-1.5">{g.importance === 3 ? "core" : g.importance === 2 ? "important" : "nice to have"}</span>
                  <span className="ml-1.5 tabular-nums">· level {g.have}/{g.required}</span>
                </div>
              </div>
              <div
                className="col-span-2 row-start-2 flex gap-[3px] sm:col-span-1 sm:row-start-auto"
                role="img"
                aria-label={`${g.skill}: level ${g.have} of ${g.required} needed`}
              >
                {[1, 2, 3, 4, 5].map((lvl) => {
                  const filled = lvl <= g.have;
                  const needed = lvl <= g.required && !filled;
                  return (
                    <span
                      key={lvl}
                      className="h-3 flex-1 rounded-[4px] transition-colors duration-500"
                      style={{
                        background: filled ? `color-mix(in oklab, var(--sp-indigo), var(--sp-cyan) ${lvl * 20}%)` : "var(--sp-track)",
                        outline: needed ? "2px dashed var(--sp-pink)" : "none",
                        outlineOffset: -2,
                      }}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-end gap-2">
                <span className="chip hidden whitespace-nowrap sm:inline-flex" style={{ color: st.color, background: tint(st.color, 15) }}>
                  {st.label}{g.impact > 0 ? ` · +${g.impact}` : ""}
                </span>
                {onQuiz && (
                  g.verified && g.status === "met" ? (
                    <Button size="sm" variant="ghost" onClick={() => onQuiz(g.skill)} title="Take a new quiz" className="text-emerald">
                      <BadgeCheck className="size-3.5" /> Verified
                    </Button>
                  ) : (
                    <Button
                      size="sm" onClick={() => onQuiz(g.skill)}
                      className="border-0 bg-gradient-to-r from-indigo to-violet text-white shadow-[0_6px_16px_-8px_var(--sp-violet)] hover:opacity-90"
                    >
                      <Brain className="size-3.5" /> Take quiz
                    </Button>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
