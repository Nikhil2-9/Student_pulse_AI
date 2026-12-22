import type { CSSProperties } from "react";

const COLORS = ["var(--sp-indigo)", "var(--sp-violet)", "var(--sp-cyan)", "var(--sp-pink)", "var(--sp-amber)", "var(--sp-emerald)"];

/** Deterministic 0..1 noise, so rendering stays pure and the burst looks the same on every render. */
const noise = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A one-shot CSS confetti burst. Remount it (change its `key`) to fire again.
 * Hidden when the user prefers reduced motion (see globals.css).
 */
export function Confetti({ count = 70, className = "" }: { count?: number; className?: string }) {
  const pieces = Array.from({ length: count }, (_, i) => {
    const angle = noise(i, 1) * Math.PI * 2;
    const dist = 160 + noise(i, 2) * 260;
    return {
      "--x": `${Math.cos(angle) * dist}px`,
      "--up": `${-120 - noise(i, 3) * 200}px`,
      "--down": `${140 + noise(i, 4) * 320}px`,
      "--r": `${(noise(i, 5) - 0.5) * 1080}deg`,
      "--d": `${noise(i, 6) * 0.35}s`,
      "--c": COLORS[i % COLORS.length],
      width: noise(i, 7) > 0.5 ? 7 : 10,
      height: noise(i, 8) > 0.5 ? 12 : 7,
      borderRadius: noise(i, 9) > 0.7 ? 999 : 2,
    } as CSSProperties;
  });
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 z-30 overflow-hidden ${className}`}>
      {pieces.map((style, i) => <span key={i} className="confetti-piece" style={style} />)}
    </div>
  );
}
