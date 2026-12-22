import { Award, Code, FolderGit, GraduationCap, MessageSquare, UserCheck, type LucideIcon } from "lucide-react";

/** One colour and icon per score component, shared by the result screen and the dashboard. */
export const COMPONENT_STYLE: Record<string, { color: string; icon: LucideIcon }> = {
  technical: { color: "var(--sp-indigo)", icon: Code },
  projects: { color: "var(--sp-cyan)", icon: FolderGit },
  academics: { color: "var(--sp-amber)", icon: GraduationCap },
  certifications: { color: "var(--sp-pink)", icon: Award },
  soft: { color: "var(--sp-emerald)", icon: MessageSquare },
  profile: { color: "var(--sp-violet)", icon: UserCheck },
};

export const componentStyle = (key: string) => COMPONENT_STYLE[key] ?? COMPONENT_STYLE.technical;

/** A soft tinted surface in the given colour. */
export const tint = (color: string, pct = 14) => `color-mix(in oklab, ${color} ${pct}%, transparent)`;
