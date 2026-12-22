"use client";

import { useEffect, useRef, useState } from "react";
import { toneVar, type Band } from "@/lib/api";

/** Count up to `value` whenever it changes. */
export function useCountUp(value: number, ms = 900) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

/** 3D-style readiness orb: glossy sphere inside a gradient progress ring. */
export function ScoreOrb({ score, band, size = 220 }: { score: number; band: Band; size?: number }) {
  const shown = useCountUp(score);
  const r = 92;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, shown)) / 100) * c;

  return (
    <div className="orb-float relative" style={{ width: size, height: size, perspective: 600 }}>
      <svg viewBox="0 0 220 220" width={size} height={size} role="img" aria-label={`Readiness score ${score} out of 100, ${band.label}`}>
        <defs>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--sp-indigo)" />
            <stop offset="55%" stopColor="var(--sp-violet)" />
            <stop offset="100%" stopColor="var(--sp-cyan)" />
          </linearGradient>
          <radialGradient id="sphere" cx="38%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#8b93ff" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#4f46e5" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#1e1b4b" stopOpacity="1" />
          </radialGradient>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* floor shadow */}
        <ellipse cx="110" cy="206" rx="62" ry="8" fill="black" opacity="0.22" />
        {/* track + progress */}
        <circle cx="110" cy="110" r={r} fill="none" stroke="var(--sp-track)" strokeWidth="14" />
        <circle
          cx="110" cy="110" r={r} fill="none" stroke="url(#ring)" strokeWidth="14" strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`} transform="rotate(-90 110 110)" filter="url(#glow)"
        />
        {/* glossy sphere */}
        <circle cx="110" cy="110" r="72" fill="url(#sphere)" />
        <ellipse cx="88" cy="78" rx="34" ry="18" fill="white" opacity="0.18" transform="rotate(-25 88 78)" />
        <circle cx="110" cy="110" r="72" fill="none" stroke="white" strokeOpacity="0.12" />
        <text x="110" y="112" textAnchor="middle" fill="white" fontSize="46" fontWeight="800" fontFamily="var(--font-display)">
          {shown.toFixed(1)}
        </text>
        <text x="110" y="138" textAnchor="middle" fill="white" fillOpacity="0.75" fontSize="12" letterSpacing="2">
          / 100
        </text>
      </svg>
      <span
        className="chip absolute left-1/2 -translate-x-1/2 -bottom-1 border shadow-sm"
        style={{ color: toneVar[band.tone], borderColor: toneVar[band.tone], background: "var(--card)" }}
      >
        {band.label}
      </span>
    </div>
  );
}
