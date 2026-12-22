import type { RoleSkill } from "@/lib/api";

/**
 * The onboarding question bank. Every answer maps to a field the scoring engine uses
 * (backend/app/scoring.py), so the first score is calculated only from these answers.
 */

export type Section = "academics" | "skills" | "projects" | "certifications" | "soft" | "goals";

export const SECTIONS: Record<Section, string> = {
  academics: "Academics",
  skills: "Technical skills",
  projects: "Projects",
  certifications: "Certifications",
  soft: "Soft skills",
  goals: "Goals & profile",
};

/** Each section has its own colour; the page, progress bar and options take it on. */
export const SECTION_COLOR: Record<Section, string> = {
  academics: "var(--sp-amber)",
  skills: "var(--sp-indigo)",
  projects: "var(--sp-cyan)",
  certifications: "var(--sp-pink)",
  soft: "var(--sp-emerald)",
  goals: "var(--sp-violet)",
};

/** Colour scale for skill levels 0 (never used) to 5 (expert). */
export const LEVEL_COLOR = ["var(--muted-foreground)", "var(--sp-bad)", "var(--sp-amber)", "var(--sp-cyan)", "var(--sp-emerald)", "var(--sp-violet)"];

export type Choice = { label: string; hint?: string; value: number | string };

export type Step =
  | { kind: "intro"; id: "intro" }
  | { kind: "single"; id: string; section: Section; title: string; sub?: string; badge?: string; options: Choice[]; cols?: 1 | 2 | 4 }
  | { kind: "project"; id: string; section: "projects"; index: number }
  | { kind: "certs"; id: "certs"; section: "certifications" }
  | { kind: "links"; id: "links"; section: "goals" }
  | { kind: "review"; id: "review" };

export const SKILL_LEVELS: Choice[] = [
  { value: 0, label: "Never used it" },
  { value: 1, label: "Beginner", hint: "I know the basics from a class or tutorial" },
  { value: 2, label: "Can do simple tasks", hint: "I still need help or references" },
  { value: 3, label: "Used it in a project", hint: "I built something with it on my own" },
  { value: 4, label: "Confident", hint: "I can handle harder, real-world problems" },
  { value: 5, label: "Expert", hint: "I could teach it to others" },
];

const IMPORTANCE = { 3: "Core skill", 2: "Important", 1: "Nice to have" } as Record<number, string>;

const ACADEMICS: Step[] = [
  {
    kind: "single", id: "program", section: "academics", title: "What are you studying?", cols: 2,
    options: ["MCA", "B.Tech", "BCA", "M.Tech", "B.Sc", "Other"].map((p) => ({ label: p, value: p })),
  },
  {
    kind: "single", id: "semester", section: "academics", title: "Which semester are you in?", cols: 4,
    options: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ label: `Semester ${n}`, value: n })),
  },
  {
    kind: "single", id: "cgpa", section: "academics", title: "What is your current CGPA?",
    sub: "Pick the range your CGPA falls in. We use the middle of the range.",
    options: [
      { label: "9.0 or above", value: 9.3 },
      { label: "8.0 to 8.9", value: 8.5 },
      { label: "7.0 to 7.9", value: 7.5 },
      { label: "6.0 to 6.9", value: 6.5 },
      { label: "Below 6.0", value: 5.5 },
    ],
  },
  {
    kind: "single", id: "attendance", section: "academics", title: "What is your overall attendance?",
    options: [
      { label: "90% or more", value: 92 },
      { label: "75% to 89%", value: 82 },
      { label: "60% to 74%", value: 68 },
      { label: "Below 60%", value: 55 },
    ],
  },
  {
    kind: "single", id: "backlogs", section: "academics", title: "How many active backlogs do you have?",
    sub: "Subjects you still have to clear.", cols: 4,
    options: [
      { label: "None", value: 0 },
      { label: "1", value: 1 },
      { label: "2", value: 2 },
      { label: "3 or more", value: 3 },
    ],
  },
];

const SOFT: Step[] = [
  {
    kind: "single", id: "soft_communication", section: "soft",
    title: "Your team has to present its project to a panel. What do you do?",
    options: [
      { label: "I'd rather someone else does all the talking", value: 1 },
      { label: "I present, but I read from the slides and get nervous", value: 2 },
      { label: "I present fine if I prepare a lot beforehand", value: 3 },
      { label: "I present confidently and handle the questions", value: 4 },
      { label: "I enjoy it and usually lead the presentation", value: 5 },
    ],
  },
  {
    kind: "single", id: "soft_teamwork", section: "soft", title: "In a group project, which sounds most like you?",
    options: [
      { label: "I prefer to work alone and avoid group work", value: 1 },
      { label: "I do my part when someone tells me what to do", value: 2 },
      { label: "I finish my part on time and keep others updated", value: 3 },
      { label: "I help teammates who are stuck and share the load", value: 4 },
      { label: "I organise the team, split the tasks and sort out conflicts", value: 5 },
    ],
  },
  {
    kind: "single", id: "soft_problem_solving", section: "soft",
    title: "You have been stuck on a bug for an hour. What do you do next?",
    options: [
      { label: "Give up, or wait for someone else to fix it", value: 1 },
      { label: "Ask someone for the answer straight away", value: 2 },
      { label: "Search online and try fixes until one works", value: 3 },
      { label: "Break the problem down and test each part to find the cause", value: 4 },
      { label: "Find the root cause, fix it, and note how to avoid it next time", value: 5 },
    ],
  },
];

const GOALS: Step[] = [
  {
    kind: "single", id: "company", section: "goals", title: "What kind of company do you want to join?", cols: 2,
    options: [
      { label: "Product company", value: "a product company" },
      { label: "IT services company", value: "an IT services company" },
      { label: "Startup", value: "a startup" },
      { label: "Open to any good role", value: "any good company" },
    ],
  },
  {
    kind: "single", id: "timeline", section: "goals", title: "When do you want to be placement-ready?", cols: 2,
    options: [
      { label: "Within 3 months", value: "within 3 months" },
      { label: "Within 6 months", value: "within 6 months" },
      { label: "Within a year", value: "within a year" },
      { label: "Not sure yet", value: "" },
    ],
  },
  { kind: "links", id: "links", section: "goals" },
];

/** Builds the full question list. It grows with the answers (one step per project, certificate step only if wanted). */
export function buildSteps(roleTitle: string, skills: RoleSkill[], answers: Record<string, number | string>): Step[] {
  const ordered = [...skills].sort((a, b) => b.importance - a.importance);
  const skillSteps: Step[] = ordered.map((s) => ({
    kind: "single", id: `skill:${s.name}`, section: "skills", title: `How well do you know ${s.name}?`,
    sub: "Be honest. Your plan is only as good as your answers.", badge: `${IMPORTANCE[s.importance] ?? "Skill"} for ${roleTitle}`,
    options: SKILL_LEVELS, cols: 2,
  }));

  const count = Number(answers.project_count ?? 0);
  const projectSteps: Step[] = [
    {
      kind: "single", id: "project_count", section: "projects",
      title: "How many projects have you built?", sub: "College, internship, hackathon or personal projects all count.", cols: 4,
      options: [
        { label: "None yet", value: 0 },
        { label: "1", value: 1 },
        { label: "2", value: 2 },
        { label: "3 or more", value: 3 },
      ],
    },
    ...Array.from({ length: count }, (_, i): Step => ({ kind: "project", id: `project-${i}`, section: "projects", index: i })),
  ];

  const certSteps: Step[] = [
    {
      kind: "single", id: "has_certs", section: "certifications", title: "Do you have any certifications?",
      sub: "Optional. Certificates that prove your role skills raise your score.", cols: 2,
      options: [
        { label: "Yes, let me add them", value: "yes" },
        { label: "Not yet, skip this", value: "no" },
      ],
    },
    ...(answers.has_certs === "yes" ? [{ kind: "certs", id: "certs", section: "certifications" } as Step] : []),
  ];

  return [
    { kind: "intro", id: "intro" },
    ...ACADEMICS,
    ...skillSteps,
    ...projectSteps,
    ...certSteps,
    ...SOFT,
    ...GOALS,
    { kind: "review", id: "review" },
  ];
}

/** A short bio from the goal answers, so the "bio" profile item is filled without typing. */
export function composeBio(program: string, semester: number, roleTitle: string, company: string, timeline: string) {
  const who = program === "Other" ? "Student" : `${program} student`;
  return `${who} (semester ${semester}) aiming for a ${roleTitle} role at ${company}${timeline ? ` ${timeline}` : ""}.`;
}
