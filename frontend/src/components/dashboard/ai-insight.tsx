"use client";

import { Brain, LoaderCircle, MessageCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import type { Insight } from "@/lib/api";

type Props = { insight: Insight | null; loading: boolean; onAsk: () => void; onChat: () => void };

export function AiInsight({ insight, loading, onAsk, onChat }: Props) {
  if (!insight) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 py-6 text-center">
        <div className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-indigo via-violet to-cyan text-white shadow-[0_6px_0_color-mix(in_oklab,var(--sp-violet)_40%,black),0_20px_40px_-12px_var(--sp-indigo)]">
          <Brain className="size-8" />
        </div>
        <p className="max-w-xs text-sm text-muted-foreground">
          The score is calculated by the platform. The AI coach explains it in plain words and turns it into next steps.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={onAsk} disabled={loading}>
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            Explain my score
          </Button>
          <Button variant="outline" onClick={onChat}>
            <MessageCircle className="size-4" />
            Chat with AI mentor
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="rise">
      <Markdown text={insight.text} className="text-muted-foreground" />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="text-[11px] text-muted-foreground">
          {insight.source === "claude" ? `Written by ${insight.model}` : "Offline mode: rule-based explanation (add a Claude API key for AI text)"}
          {insight.note ? ` · ${insight.note}` : ""}
        </span>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={onAsk} disabled={loading}>
            {loading ? <LoaderCircle className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
            Refresh
          </Button>
          <Button size="sm" variant="outline" onClick={onChat}>
            <MessageCircle className="size-3.5" />
            Ask a follow-up
          </Button>
        </div>
      </div>
    </div>
  );
}
