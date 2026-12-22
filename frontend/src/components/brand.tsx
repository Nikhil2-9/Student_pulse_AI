"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { Activity, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Logo({ sub }: { sub?: string }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo via-violet to-cyan text-white shadow-[0_4px_0_color-mix(in_oklab,var(--sp-violet)_45%,black)]">
        <Activity className="size-5" />
      </span>
      <span className="leading-tight">
        <span className="block font-heading text-[17px] font-extrabold tracking-tight">
          Student<span className="text-gradient">Pulse</span> AI
        </span>
        {sub && <span className="block text-[11px] text-muted-foreground">{sub}</span>}
      </span>
    </Link>
  );
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="outline" size="icon" aria-label="Toggle light / dark theme"
      onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </Button>
  );
}
