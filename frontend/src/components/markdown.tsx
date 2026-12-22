import { Fragment, type ReactNode } from "react";

/**
 * Tiny markdown subset for AI text: **bold**, *italic*, [links](https://...), bare https:// links,
 * "#" headings, "- " bullets and "1. " numbered lines. Only http(s) links are turned into anchors.
 */
const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s)<]*[^\s)<.,;:!?]|\*[^*\s][^*]*\*)/g;

const linkCls = "font-medium text-cyan underline-offset-2 hover:underline";

function inline(text: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    if (!part) return null;
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return <code key={i} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    }
    const md = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (md) {
      return <a key={i} href={md[2]} target="_blank" rel="noreferrer noopener" className={linkCls}>{md[1]}</a>;
    }
    if (/^https?:\/\//.test(part)) {
      return <a key={i} href={part} target="_blank" rel="noreferrer noopener" className={`${linkCls} break-all`}>{part}</a>;
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** Inline-only rendering (bold, code, links) for short text inside buttons or labels. */
export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>;
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; start: number; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const cls = `${list.ordered ? "list-decimal" : "list-disc"} space-y-1 pl-5 marker:text-indigo`;
    const items = list.items.map((it, i) => <li key={i}>{inline(it)}</li>);
    blocks.push(
      list.ordered
        ? <ol key={blocks.length} start={list.start} className={cls}>{items}</ol>
        : <ul key={blocks.length} className={cls}>{items}</ul>,
    );
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const bullet = line.match(/^[-*]\s+(.*)/);
    const num = line.match(/^(\d+)[.)]\s+(.*)/);
    if (bullet || num) {
      const ordered = Boolean(num);
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, start: num ? Number(num[1]) : 1, items: [] };
      }
      list.items.push(num ? num[2] : bullet![1]);
      continue;
    }
    if (!line) continue; // a blank line between list items keeps the list going
    flush();
    if (/^#+\s/.test(line) || /^\*\*[^*]+\*\*:?$/.test(line)) {
      blocks.push(
        <h4 key={blocks.length} className="mt-3 font-heading text-sm font-bold text-foreground first:mt-0">
          {line.replace(/^#+\s/, "").replace(/\*\*/g, "")}
        </h4>,
      );
    } else {
      blocks.push(<p key={blocks.length}>{inline(line)}</p>);
    }
  }
  flush();
  return <div className={`space-y-2 text-sm leading-relaxed ${className}`}>{blocks}</div>;
}
