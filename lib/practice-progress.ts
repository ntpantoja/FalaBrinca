import type { Category } from "./content-validation";
export type SelectionAttempt = { at: string; correct: boolean; word: string };
export type PracticedWord = {
  word: string;
  emoji: string;
  category: Category;
  at: string;
};
export type PracticeSession = {
  id: string;
  activityId: string;
  startedAt: string;
  milliseconds: number;
};
export type RewardGoal = {
  id: string;
  title: string;
  target: number;
  baseline: number;
  createdAt: string;
  redeemedAt?: string;
};
export type PracticeData = {
  dailyPlan: { minutes: number | null; activities: number | null };
  dailyUsage: Record<string, { milliseconds: number; activities: number }>;
  attempts: SelectionAttempt[];
  /** Totals for all time. The `attempts` array is capped at 2.000 entries,
   * so accuracy must be computed from these counters, not from the array. */
  totalAttempts: number;
  totalCorrect: number;
  words: Record<string, PracticedWord>;
  sessions: PracticeSession[];
  goals: RewardGoal[];
  volume: number;
  rate: number;
  showLabels: boolean;
};
export const emptyPractice: PracticeData = {
  dailyPlan: { minutes: null, activities: null },
  dailyUsage: {},
  attempts: [],
  totalAttempts: 0,
  totalCorrect: 0,
  words: {},
  sessions: [],
  goals: [],
  volume: 1,
  rate: 0.8,
  showLabels: false,
};
export function wordKey(word: string) {
  return word.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
}
export function selectionSummary(
  attempts: SelectionAttempt[],
  totals?: { totalAttempts?: number; totalCorrect?: number },
) {
  // Prefer the aggregate counters: the stored attempts are capped, so the
  // array alone would silently change "lifetime" accuracy over time.
  const total =
    totals?.totalAttempts && totals.totalAttempts > 0
      ? totals.totalAttempts
      : attempts.length;
  const correct =
    totals?.totalAttempts && totals.totalAttempts > 0
      ? Math.min(totals.totalCorrect ?? 0, totals.totalAttempts)
      : attempts.filter((a) => a.correct).length;
  return {
    correct,
    total,
    percent: total ? Math.round((correct / total) * 100) : 0,
  };
}
/**
 * Weekly chart data: `count` is words first practiced that day (new) and
 * `reviewed` is words attempted again that day after having been practiced
 * on an earlier day. Attempts are optional; without them reviewed is 0.
 */
export function weeklyCounts(
  words: Record<string, PracticedWord>,
  now = new Date(),
  attempts: SelectionAttempt[] = [],
) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const firstDay = (word: string) => {
    const entry = words[wordKey(word)];
    return entry ? formatter.format(new Date(entry.at)) : null;
  };
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getTime() - (6 - i) * 86400000);
    const key = formatter.format(date);
    const reviewed = new Set(
      attempts
        .filter(
          (a) =>
            formatter.format(new Date(a.at)) === key &&
            firstDay(a.word) !== null &&
            (firstDay(a.word) as string) < key,
        )
        .map((a) => wordKey(a.word)),
    ).size;
    return {
      label: date
        .toLocaleDateString("pt-BR", {
          weekday: "short",
          timeZone: "America/Sao_Paulo",
        })
        .replace(".", ""),
      key,
      count: Object.values(words).filter(
        (w) => formatter.format(new Date(w.at)) === key,
      ).length,
      reviewed,
    };
  });
}
export function canRedeem(goal: RewardGoal, stars: number) {
  return !goal.redeemedAt && stars - goal.baseline >= goal.target;
}
export function readPractice(input: unknown): PracticeData {
  if (!input || typeof input !== "object")
    return structuredClone(emptyPractice);
  const p = input as Record<string, unknown>;
  const validDate = (v: unknown): v is string =>
    typeof v === "string" && Number.isFinite(Date.parse(v));
  const plan = p.dailyPlan as Partial<PracticeData["dailyPlan"]> | undefined;
  const target = (n: unknown, max: number) =>
    typeof n === "number" && Number.isInteger(n) && n > 0 && n <= max
      ? n
      : null;
  const total = (n: unknown) =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : 0;
  const usage =
    p.dailyUsage && typeof p.dailyUsage === "object"
      ? Object.entries(p.dailyUsage)
          .filter(
            ([day, value]) =>
              /^\d{4}-\d{2}-\d{2}$/.test(day) &&
              value &&
              typeof value === "object" &&
              Number.isFinite(value.milliseconds) &&
              value.milliseconds >= 0 &&
              Number.isInteger(value.activities) &&
              value.activities >= 0,
          )
          .sort(([a], [b]) => b.localeCompare(a))
          .slice(0, 30)
      : [];
  return {
    dailyPlan: {
      minutes: target(plan?.minutes, 120),
      activities: target(plan?.activities, 100),
    },
    dailyUsage: Object.fromEntries(usage),
    attempts: Array.isArray(p.attempts)
      ? p.attempts
          .filter(
            (a) =>
              a &&
              typeof a.correct === "boolean" &&
              typeof a.word === "string" &&
              validDate(a.at),
          )
          .slice(-2000)
      : [],
    totalAttempts: total(p.totalAttempts),
    totalCorrect: Math.min(total(p.totalCorrect), total(p.totalAttempts)),
    words:
      p.words && typeof p.words === "object"
        ? Object.fromEntries(
            Object.entries(p.words).filter(
              ([, w]) =>
                w &&
                typeof w === "object" &&
                typeof (w as PracticedWord).word === "string" &&
                typeof (w as PracticedWord).emoji === "string" &&
                validDate((w as PracticedWord).at),
            ),
          )
        : {},
    sessions: Array.isArray(p.sessions)
      ? p.sessions
          .filter(
            (s) =>
              s &&
              typeof s.id === "string" &&
              typeof s.activityId === "string" &&
              typeof s.milliseconds === "number" &&
              s.milliseconds >= 0 &&
              s.milliseconds <= 86400000 &&
              validDate(s.startedAt),
          )
          .slice(-300)
      : [],
    goals: Array.isArray(p.goals)
      ? p.goals
          .filter(
            (g) =>
              g &&
              typeof g.id === "string" &&
              typeof g.title === "string" &&
              g.title.length <= 80 &&
              Number.isInteger(g.target) &&
              g.target > 0 &&
              typeof g.baseline === "number" &&
              validDate(g.createdAt),
          )
          .slice(0, 20)
      : [],
    volume:
      typeof p.volume === "number" && p.volume >= 0 && p.volume <= 1
        ? p.volume
        : 1,
    rate:
      typeof p.rate === "number" && p.rate >= 0.5 && p.rate <= 1.2
        ? p.rate
        : 0.8,
    showLabels: p.showLabels === true,
  };
}
