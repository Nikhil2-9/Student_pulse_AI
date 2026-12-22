export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Tone = "ok" | "info" | "warn" | "bad";
export type Band = { label: string; tone: Tone };
export type Component = { key: string; label: string; weight: number; score: number; contribution: number };
export type Score = { total: number; band: Band; components: Component[] };
export type Gap = {
  skill: string; have: number; required: number; importance: number; gap: number;
  status: "missing" | "weak" | "met"; impact: number; verified: boolean;
};
export type Task = {
  id: number; kind: "skill" | "project" | "cert" | "profile" | "soft"; title: string; detail: string; skill: string;
  target_level: number; resource_title: string; resource_url: string; impact: number; done: boolean; done_at: string | null;
};
export type Role = { id: number; slug: string; title: string; description: string };
export type RoleSkill = { name: string; required: number; importance: number };
export type RoleWithSkills = Role & { skills: RoleSkill[] };
export type Student = {
  id: number; name: string; email: string; roll_no: string; program: string; semester: number; cgpa: number;
  attendance: number; backlogs: number; bio: string; github: string; linkedin: string; has_resume: boolean;
  mentor_name: string; onboarded: boolean; soft: { communication: number; teamwork: number; problem_solving: number };
  target_role: Role | null;
  skills: { id: number; name: string; level: number; source: string }[];
  projects: { id: number; title: string; description: string; tech: string; link: string }[];
  certifications: { id: number; name: string; issuer: string; year: number; tags: string }[];
};
export type Dashboard = {
  student: Student; score: Score; gaps: Gap[]; tasks: Task[];
  profile_checks: { key: string; label: string; points: number; done: boolean }[];
  history: { date: string; score: number }[];
  delta?: number;
};
export type StudentRow = {
  id: number; name: string; roll_no: string; score: number; band: Band; target_role: Role | null; flags: string[];
  onboarded: boolean;
};
export type Health = {
  status: string; db: string; queue: string; embeddings: string;
  ai: { mode: "claude" | "offline"; reasoning_model: string; parsing_model: string };
};
export type Insight = { text: string; source: "claude" | "offline"; model: string; note?: string };
export type ChatTurn = { role: "user" | "assistant"; content: string };
export type Resource = { skill: string; title: string; url: string; hours: number };
export type ChatReply = Insight & { resources: Resource[] };

export type Quiz = {
  id: number; skill: string; level: number; pass_mark: number; total: number;
  questions: { question: string; options: string[] }[];
};
export type QuizResult = {
  skill: string; level: number; correct: number; total: number; passed: boolean; pass_mark: number;
  review: { question: string; options: string[]; answer_index: number; chosen: number; explanation: string }[];
  dashboard: Dashboard;
};

export type CertOption = { name: string; issuer: string; skills: string[] };
export type OnboardingOptions = { certifications: CertOption[]; skills: string[] };
export type OnboardingPayload = {
  program: string; semester: number; cgpa: number; attendance: number; backlogs: number;
  skills: { name: string; level: number }[];
  projects: { title: string; description: string; tech: string; link: string }[];
  certifications: { name: string; issuer: string; year: number; tags: string }[];
  soft_communication: number; soft_teamwork: number; soft_problem_solving: number;
  github: string; linkedin: string; bio: string;
};
export type WhatIf = { role: Role; score: Score; gaps: Gap[] };

export type User = { id: number; name: string; email: string; role: "student" | "staff"; student_id: number | null };
export type AuthResult = { token: string; user: User };

const TOKEN_KEY = "sp_token";
export const session = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {}
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {}
  },
};

export class AuthError extends Error {}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const token = session.get();
  const res = await fetch(API_URL + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (res.status === 401 && !path.startsWith("/api/auth/login")) {
    session.clear();
    throw new AuthError("Please log in again");
  }
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail) msg = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    call<AuthResult>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  signup: (body: { name: string; email: string; password: string; target_role_id: number }) =>
    call<AuthResult>("/api/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  me: () => call<User>("/api/auth/me"),
  logout: () => call<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  health: () => call<Health>("/api/health"),
  students: () => call<StudentRow[]>("/api/students"),
  roles: () => call<RoleWithSkills[]>("/api/roles"),
  startQuiz: (id: number, skill: string, level?: number) =>
    call<Quiz>(`/api/students/${id}/quiz`, { method: "POST", body: JSON.stringify({ skill, level }) }),
  submitQuiz: (id: number, quizId: number, answers: number[]) =>
    call<QuizResult>(`/api/students/${id}/quiz/${quizId}/submit`, { method: "POST", body: JSON.stringify({ answers }) }),
  onboardingOptions: () => call<OnboardingOptions>("/api/onboarding/options"),
  completeOnboarding: (id: number, body: OnboardingPayload) =>
    call<Dashboard>(`/api/students/${id}/onboarding`, { method: "POST", body: JSON.stringify(body) }),
  dashboard: (id: number) => call<Dashboard>(`/api/students/${id}/dashboard`),
  whatIf: (id: number, roleId: number) => call<WhatIf>(`/api/students/${id}/what-if/${roleId}`),
  setRole: (id: number, roleId: number) =>
    call<Dashboard>(`/api/students/${id}/profile`, { method: "PUT", body: JSON.stringify({ target_role_id: roleId }) }),
  updateProfile: (id: number, fields: Record<string, string | number | boolean>) =>
    call<Dashboard>(`/api/students/${id}/profile`, { method: "PUT", body: JSON.stringify(fields) }),
  completeTask: (id: number, taskId: number) =>
    call<Dashboard>(`/api/students/${id}/tasks/${taskId}/complete`, { method: "POST" }),
  regenerate: (id: number) => call<Dashboard>(`/api/students/${id}/plan/regenerate`, { method: "POST" }),
  insight: (id: number) => call<Insight>(`/api/students/${id}/insight`, { method: "POST" }),
  chat: (id: number, messages: ChatTurn[]) =>
    call<ChatReply>(`/api/students/${id}/chat`, { method: "POST", body: JSON.stringify({ messages }) }),
  reset: () => call<{ ok: boolean }>("/api/demo/reset", { method: "POST" }),
};

export const toneVar: Record<Tone, string> = {
  ok: "var(--sp-ok)",
  info: "var(--sp-cyan)",
  warn: "var(--sp-warn)",
  bad: "var(--sp-bad)",
};

export function toneFor(score: number): Tone {
  if (score >= 80) return "ok";
  if (score >= 60) return "info";
  if (score >= 40) return "warn";
  return "bad";
}
