"use client";

import { useEffect, useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ArrowLeft, ArrowRight, BadgeCheck, Brain, CircleCheck, CircleX, LoaderCircle, RotateCcw, ShieldCheck, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Inline } from "@/components/markdown";
import { Confetti } from "@/components/fx/confetti";
import { tint } from "@/lib/colors";
import { api, AuthError, type Dashboard, type Quiz, type QuizResult } from "@/lib/api";

const LETTERS = ["A", "B", "C", "D"];
const OPTION_COLOR = ["var(--sp-indigo)", "var(--sp-cyan)", "var(--sp-pink)", "var(--sp-amber)"];
const TIPS = [
  "Every quiz is new: Claude writes fresh questions each time.",
  "Get 4 of 5 right to verify the skill.",
  "Passing updates your score and closes the matching plan task.",
  "Questions match the level you are being checked at.",
];

type Props = {
  studentId: number;
  skill: string;
  level?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (dashboard: Dashboard, result: QuizResult) => void;
  onAuthError: () => void;
};

/** A 5-question AI quiz for one skill. Mount it with a fresh `key` for each new skill. */
export function SkillQuiz({ studentId, skill, level, open, onOpenChange, onDone, onAuthError }: Props) {
  const [attempt, setAttempt] = useState(0);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [cur, setCur] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [tip, setTip] = useState(0);

  // generate a quiz (again on "Try a new quiz")
  useEffect(() => {
    let alive = true;
    api
      .startQuiz(studentId, skill, attempt === 0 ? level : undefined)
      .then((q) => {
        if (!alive) return;
        setQuiz(q);
        setAnswers(q.questions.map(() => null));
      })
      .catch((e: Error) => {
        if (!alive) return;
        if (e instanceof AuthError) onAuthError();
        else setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [studentId, skill, level, attempt, onAuthError]);

  // rotate the tips while Claude writes the questions
  useEffect(() => {
    if (quiz || error) return;
    const t = setInterval(() => setTip((x) => (x + 1) % TIPS.length), 2200);
    return () => clearInterval(t);
  }, [quiz, error]);

  const q = quiz?.questions[cur];
  const chosen = answers[cur];
  const last = quiz ? cur === quiz.questions.length - 1 : false;

  function choose(i: number) {
    setAnswers((a) => a.map((x, j) => (j === cur ? i : x)));
  }

  async function submit() {
    if (!quiz || answers.some((a) => a === null)) return;
    setSubmitting(true);
    try {
      const r = await api.submitQuiz(studentId, quiz.id, answers as number[]);
      setResult(r);
      onDone(r.dashboard, r);
    } catch (e) {
      if (e instanceof AuthError) return onAuthError();
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  function retry() {
    setQuiz(null);
    setResult(null);
    setError("");
    setCur(0);
    setAttempt((x) => x + 1);
  }

  // keyboard: A-D or 1-4 to answer, Enter for next
  useEffect(() => {
    if (!open || !quiz || result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const idx = LETTERS.indexOf(k) >= 0 ? LETTERS.indexOf(k) : ["1", "2", "3", "4"].indexOf(k);
      if (idx >= 0) {
        e.preventDefault();
        setAnswers((a) => a.map((x, j) => (j === cur ? idx : x)));
      } else if (e.key === "Enter" && answers[cur] !== null && !submitting) {
        e.preventDefault();
        if (last) submit();
        else setCur((c) => c + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => onOpenChange(o)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/40 supports-backdrop-filter:backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border bg-background shadow-2xl outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          <div aria-hidden className="aurora pointer-events-none absolute inset-0 opacity-30" />

          {/* header */}
          <header className="relative flex items-center gap-3 border-b px-5 py-3.5">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-indigo via-violet to-pink text-white shadow-lg">
              <Brain className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="font-heading text-base font-bold">{skill} skill quiz</DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-xs text-muted-foreground">
                {quiz ? `Level ${quiz.level} check · ${quiz.total} questions · pass with ${quiz.pass_mark}` : "AI-generated by Claude Haiku 5.5"}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close render={<Button variant="ghost" size="icon-sm" aria-label="Close quiz" />}>
              <XIcon />
            </DialogPrimitive.Close>
          </header>

          <div className="relative flex-1 overflow-y-auto px-5 py-6 sm:px-7">
            {/* generating */}
            {!quiz && !error && (
              <div className="flex flex-col items-center py-8 text-center" role="status" aria-live="polite">
                <div className="relative grid size-28 place-items-center">
                  <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-r-pink border-t-indigo [animation-duration:1.2s]" />
                  <span className="absolute inset-3 animate-spin rounded-full border-4 border-transparent border-b-cyan border-l-amber [animation-direction:reverse] [animation-duration:1.7s]" />
                  <Brain className="size-9 text-violet" />
                </div>
                <p className="mt-5 font-heading text-lg font-bold"><span className="text-shine">Claude is writing your {skill} quiz...</span></p>
                <p key={tip} className="rise mt-2 max-w-sm text-sm text-muted-foreground">{TIPS[tip]}</p>
              </div>
            )}

            {error && (
              <div className="flex flex-col items-center gap-3 py-8 text-center" role="alert">
                <CircleX className="size-10 text-bad" />
                <p className="font-semibold">Could not load the quiz</p>
                <p className="max-w-sm text-sm text-muted-foreground">{error}</p>
                <Button variant="outline" onClick={retry}><RotateCcw className="size-4" /> Try again</Button>
              </div>
            )}

            {/* questions */}
            {quiz && q && !result && !error && (
              <div key={cur} className="animate-in fade-in slide-in-from-right-6 duration-300 motion-reduce:animate-none">
                <div className="mb-4 flex items-center gap-1.5" aria-label={`Question ${cur + 1} of ${quiz.total}`}>
                  {quiz.questions.map((_, i) => (
                    <span
                      key={i} className="h-2 flex-1 rounded-full transition-all duration-300"
                      style={{ background: i < cur || answers[i] !== null ? OPTION_COLOR[i % 4] : i === cur ? tint("var(--sp-violet)", 60) : "var(--sp-track)", opacity: i === cur ? 1 : 0.85 }}
                    />
                  ))}
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Question {cur + 1} of {quiz.total}</p>
                <h3 id="quiz-q" className="mt-1.5 font-heading text-lg font-bold leading-snug"><Inline text={q.question} /></h3>
                <div role="radiogroup" aria-labelledby="quiz-q" className="mt-5 grid gap-2.5">
                  {q.options.map((o, i) => {
                    const on = chosen === i;
                    const c = OPTION_COLOR[i];
                    return (
                      <button
                        key={i} type="button" role="radio" aria-checked={on} onClick={() => choose(i)}
                        className="rise flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                        style={{
                          animationDelay: `${i * 50}ms`,
                          borderColor: on ? c : undefined,
                          background: on ? `linear-gradient(135deg, ${tint(c, 22)}, ${tint(c, 6)})` : tint("var(--sp-raised)", 70),
                          boxShadow: on ? `0 10px 24px -14px ${c}` : undefined,
                        }}
                      >
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold" style={on ? { background: c, color: "white" } : { color: c, background: tint(c, 14) }}>
                          {LETTERS[i]}
                        </span>
                        <span className="min-w-0"><Inline text={o} /></span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-6 flex items-center justify-between gap-2">
                  <Button variant="ghost" disabled={cur === 0} onClick={() => setCur((c) => c - 1)}><ArrowLeft className="size-4" /> Back</Button>
                  <span className="hidden text-xs text-muted-foreground sm:inline">Press A-D to answer</span>
                  {last ? (
                    <Button
                      onClick={submit} disabled={answers.some((a) => a === null) || submitting}
                      className="btn-shimmer border-0 bg-gradient-to-r from-indigo via-violet to-pink text-white"
                    >
                      {submitting ? <LoaderCircle className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />} Submit answers
                    </Button>
                  ) : (
                    <Button onClick={() => setCur((c) => c + 1)} disabled={chosen === null}>Next <ArrowRight className="size-4" /></Button>
                  )}
                </div>
              </div>
            )}

            {/* result */}
            {result && (
              <div className="relative">
                {result.passed && <Confetti count={60} />}
                <div className="flex flex-col items-center text-center">
                  <div
                    className="pop glow-pulse grid size-28 place-items-center rounded-full text-white"
                    style={{
                      "--glow": result.passed ? "var(--sp-emerald)" : "var(--sp-amber)",
                      background: result.passed ? "linear-gradient(135deg, var(--sp-emerald), var(--sp-cyan))" : "linear-gradient(135deg, var(--sp-amber), var(--sp-pink))",
                    } as React.CSSProperties}
                  >
                    <span className="font-heading text-3xl font-extrabold">{result.correct}/{result.total}</span>
                  </div>
                  {result.passed ? (
                    <>
                      <p className="mt-4 flex items-center gap-1.5 font-heading text-2xl font-extrabold"><BadgeCheck className="size-6 text-emerald" /> <span className="text-shine">{result.skill} verified!</span></p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Level {result.level} is now verified.
                        {(result.dashboard.delta ?? 0) > 0 && <> Your score went up by <b className="text-emerald">+{result.dashboard.delta?.toFixed(1)} points</b>.</>}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-4 font-heading text-2xl font-extrabold">Not yet, but close!</p>
                      <p className="mt-1 text-sm text-muted-foreground">You need {result.pass_mark} of {result.total} to verify level {result.level}. Read the explanations, practise, then try a new quiz.</p>
                    </>
                  )}
                </div>

                <ol className="mt-6 space-y-3">
                  {result.review.map((r, i) => {
                    const ok = r.chosen === r.answer_index;
                    return (
                      <li key={i} className="rise rounded-xl border p-3.5 text-sm" style={{ animationDelay: `${i * 70}ms`, borderColor: tint(ok ? "var(--sp-emerald)" : "var(--sp-bad)", 45) }}>
                        <p className="flex gap-2 font-medium">
                          {ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-bad" />}
                          <span><Inline text={r.question} /></span>
                        </p>
                        <ul className="mt-2 space-y-1 pl-6">
                          {r.options.map((o, j) => (
                            <li
                              key={j}
                              className={`rounded-md px-2 py-1 text-xs ${j === r.answer_index ? "bg-emerald/15 font-semibold text-emerald" : j === r.chosen ? "bg-bad/10 text-bad line-through" : "text-muted-foreground"}`}
                            >
                              {LETTERS[j]}. <Inline text={o} />
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 pl-6 text-xs text-muted-foreground"><Inline text={r.explanation} /></p>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </div>

          {result && (
            <footer className="relative flex flex-wrap justify-end gap-2 border-t px-5 py-3">
              <Button variant="outline" onClick={retry}><RotateCcw className="size-4" /> Try a new quiz</Button>
              <Button onClick={() => onOpenChange(false)} className="border-0 bg-gradient-to-r from-indigo via-violet to-pink text-white">Done</Button>
            </footer>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
