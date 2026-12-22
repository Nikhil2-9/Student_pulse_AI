"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { BookOpen, Bot, ExternalLink, LoaderCircle, RotateCcw, SendHorizontal, Sparkles, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import { api, AuthError, type ChatReply, type ChatTurn } from "@/lib/api";

type Message = { id: number; role: ChatTurn["role"]; content: string; reply?: ChatReply };

const SUGGESTIONS = [
  "Why is my score not higher?",
  "What should I focus on this week?",
  "Suggest a portfolio project for my target role",
  "How do I prepare for placement interviews?",
];

const MAX_CHARS = 2000;

type Props = {
  studentId: number;
  firstName: string;
  roleTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAuthError: () => void;
};

export function MentorChat({ studentId, firstName, roleTitle, open, onOpenChange, onAuthError }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // New question: show the bottom. New answer: show where the answer starts, so a long reply is read from the top.
  useEffect(() => {
    const last = messages[messages.length - 1];
    const target = last?.role === "assistant" && !sending
      ? listRef.current?.querySelector<HTMLElement>(`[data-msg="${last.id}"]`)
      : endRef.current;
    target?.scrollIntoView({ behavior: "smooth", block: last?.role === "assistant" && !sending ? "start" : "end" });
  }, [messages, sending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || sending) return;
    const userMsg: Message = { id: nextId.current++, role: "user", content };
    const history = [...messages, userMsg];
    setMessages(history);
    setDraft("");
    setSending(true);
    try {
      const reply = await api.chat(studentId, history.map(({ role, content }) => ({ role, content })));
      setMessages((m) => [...m, { id: nextId.current++, role: "assistant", content: reply.text, reply }]);
    } catch (e) {
      if (e instanceof AuthError) return onAuthError();
      // Put the question back so the student can retry without retyping it.
      setMessages((m) => m.filter((x) => x.id !== userMsg.id));
      setDraft(content);
      toast.error("The mentor could not answer", { description: (e as Error).message });
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(draft);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(draft);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => onOpenChange(o)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/30 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          initialFocus={inputRef}
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l bg-background shadow-2xl outline-none duration-200 sm:max-w-md data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
        >
          {/* header */}
          <header className="flex items-center gap-3 border-b px-4 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo via-violet to-cyan text-white shadow-[0_3px_0_color-mix(in_oklab,var(--sp-violet)_45%,black)]">
              <Bot className="size-5" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <DialogPrimitive.Title className="font-heading text-[15px] font-bold">AI career mentor</DialogPrimitive.Title>
              <DialogPrimitive.Description className="truncate text-xs text-muted-foreground">
                Knows {firstName}&apos;s score, gaps and plan for {roleTitle}
              </DialogPrimitive.Description>
            </div>
            {messages.length > 0 && (
              <Button
                variant="ghost" size="icon-sm" aria-label="Start a new chat" title="Start a new chat"
                disabled={sending} onClick={() => setMessages([])}
              >
                <RotateCcw />
              </Button>
            )}
            <DialogPrimitive.Close render={<Button variant="ghost" size="icon-sm" aria-label="Close mentor chat" />}>
              <XIcon />
            </DialogPrimitive.Close>
          </header>

          {/* messages */}
          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4" aria-live="polite" aria-busy={sending}>
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                <div className="grid size-14 place-items-center rounded-2xl bg-accent text-indigo">
                  <Sparkles className="size-7" />
                </div>
                <div className="space-y-1">
                  <p className="font-heading text-base font-bold">Hi {firstName}, how can I help?</p>
                  <p className="mx-auto max-w-xs text-sm text-muted-foreground">
                    Ask about your score, skill gaps, projects or placement preparation. My answers use your dashboard data.
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s} type="button" onClick={() => send(s)}
                      className="rounded-xl border bg-raised/60 px-3 py-2 text-left text-sm transition-colors hover:border-indigo/60 hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ul className="space-y-4">
                {messages.map((m) => (m.role === "user" ? <UserBubble key={m.id} text={m.content} /> : <MentorBubble key={m.id} msg={m} />))}
                {sending && (
                  <li className="flex items-center gap-2 text-sm text-muted-foreground">
                    <LoaderCircle className="size-4 animate-spin text-indigo" /> Mentor is thinking...
                  </li>
                )}
              </ul>
            )}
            <div ref={endRef} />
          </div>

          {/* composer */}
          <form onSubmit={onSubmit} className="border-t p-3">
            <div className="flex items-end gap-2 rounded-xl border bg-card p-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
              <label htmlFor="mentor-input" className="sr-only">Message the AI mentor</label>
              <textarea
                id="mentor-input" ref={inputRef} rows={1} value={draft} maxLength={MAX_CHARS}
                onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown}
                placeholder="Ask your mentor..."
                className="field-sizing-content max-h-32 min-h-9 flex-1 resize-none bg-transparent px-1.5 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim() || sending}>
                {sending ? <LoaderCircle className="animate-spin" /> : <SendHorizontal />}
              </Button>
            </div>
            <p className="mt-1.5 px-1 text-[10px] text-muted-foreground">
              Enter to send, Shift + Enter for a new line. AI answers can be wrong; your score always comes from the platform.
            </p>
          </form>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <li className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">
        {text}
      </div>
    </li>
  );
}

function MentorBubble({ msg }: { msg: Message }) {
  const r = msg.reply;
  return (
    <li data-msg={msg.id} className="rise flex scroll-mt-3 gap-2.5">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-indigo">
        <Bot className="size-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="rounded-2xl rounded-tl-md border bg-card px-3.5 py-2.5">
          <Markdown text={msg.content} className="text-foreground/90" />
        </div>
        {r && r.resources.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {r.resources.map((res) => (
              <a
                key={res.url} href={res.url} target="_blank" rel="noreferrer noopener"
                className="inline-flex max-w-full items-center gap-1 rounded-full border bg-raised/60 px-2.5 py-1 text-[11px] font-medium text-cyan transition-colors hover:border-cyan/60"
                title={`${res.skill} · about ${res.hours} hours`}
              >
                <BookOpen className="size-3 shrink-0" />
                <span className="truncate">{res.title}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            ))}
          </div>
        )}
        {r && (
          <p className="text-[10px] text-muted-foreground">
            {r.source === "claude" ? `AI-generated · ${r.model}` : "Offline answer (rule-based)"}
            {r.note ? ` · ${r.note}` : ""}
          </p>
        )}
      </div>
    </li>
  );
}
