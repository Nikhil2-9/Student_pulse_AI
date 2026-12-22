import { componentStyle, tint } from "@/lib/colors";
import type { Component } from "@/lib/api";

/** Six score components, each in its own colour, with bars that grow in on mount. */
export function Breakdown({ components }: { components: Component[] }) {
  return (
    <ul className="space-y-3.5">
      {components.map((c, i) => {
        const st = componentStyle(c.key);
        const Icon = st.icon;
        return (
          <li key={c.key} className="grid grid-cols-[32px_1fr_auto] items-center gap-x-3 gap-y-1.5">
            <span className="row-span-2 grid size-8 place-items-center rounded-xl" style={{ background: tint(st.color, 18), color: st.color }}>
              <Icon className="size-4" />
            </span>
            <div className="flex items-baseline gap-2 text-sm">
              <span className="font-medium">{c.label}</span>
              <span className="text-[11px] text-muted-foreground">{Math.round(c.weight * 100)}% weight</span>
            </div>
            <div className="text-right text-sm tabular-nums">
              <span className="font-heading font-bold" style={{ color: st.color }}>{c.score.toFixed(0)}</span>
              <span className="text-muted-foreground">/100</span>
            </div>
            <div className="col-span-2 flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--sp-track)]">
                <div
                  className="grow h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{
                    width: `${c.score}%`,
                    animationDelay: `${i * 90}ms`,
                    background: `linear-gradient(90deg, color-mix(in oklab, ${st.color} 70%, white), ${st.color})`,
                    boxShadow: `0 0 12px -2px ${st.color}`,
                  }}
                />
              </div>
              <span className="w-12 text-right text-[11px] tabular-nums text-muted-foreground" title="Points this adds to the total">
                +{c.contribution.toFixed(1)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
