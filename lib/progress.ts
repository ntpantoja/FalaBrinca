import {
  emptyPractice,
  readPractice,
  type PracticeData,
  type PracticedWord,
  type PracticeSession,
  type SelectionAttempt,
} from "./practice-progress";
import type { DailyUsage } from "./daily-usage";
import { authenticatedFetch } from "./session";
import { cloneData } from "./compat";
export type Progress = {
  stars: number;
  completed: Record<string, number>;
  completedRounds: Record<string, true>;
  favorites: string[];
  lastActivity: string | null;
  history: { id: string; at: string }[];
  sound: boolean;
  practice: PracticeData;
};
export const emptyProgress: Progress = {
  stars: 0,
  completed: {},
  completedRounds: {},
  favorites: [],
  lastActivity: null,
  history: [],
  sound: true,
  practice: cloneData(emptyPractice),
};
export function readProgress(): Progress {
  try {
    const raw = localStorage.getItem("falabrinca-progress-v3");
    if (!raw) {
      const stars = Number(localStorage.getItem("falabrinca-stars"));
      return {
        ...emptyProgress,
        stars: Number.isSafeInteger(stars) && stars > 0 ? stars : 0,
      };
    }
    const p = JSON.parse(raw);
    return {
      stars: Number.isSafeInteger(p.stars) && p.stars >= 0 ? p.stars : 0,
      completed:
        p.completed && typeof p.completed === "object"
          ? Object.fromEntries(
              Object.entries(p.completed as Record<string, unknown>).filter(
                (entry): entry is [string, number] => {
                  const [key, value] = entry;
                  return (
                    typeof key === "string" &&
                    typeof value === "number" &&
                    Number.isSafeInteger(value) &&
                    value > 0
                  );
                },
              ),
            )
          : {},
      completedRounds:
        p.completedRounds && typeof p.completedRounds === "object"
          ? Object.fromEntries(
              Object.entries(p.completedRounds).filter(
                (entry): entry is [string, true] => entry[1] === true,
              ),
            )
          : {},
      favorites: Array.isArray(p.favorites)
        ? p.favorites.filter((id: unknown) => typeof id === "string")
        : [],
      lastActivity: typeof p.lastActivity === "string" ? p.lastActivity : null,
      history: Array.isArray(p.history)
        ? p.history
            .filter(
              (h: { id?: unknown; at?: unknown }) =>
                h &&
                typeof h.id === "string" &&
                typeof h.at === "string" &&
                Number.isFinite(Date.parse(h.at)),
            )
            .slice(0, 30)
        : [],
      sound: p.sound !== false,
      practice: readPractice(p.practice),
    };
  } catch {
    return { ...emptyProgress };
  }
}

/* Sincronização de progresso no servidor (PR-8).
   O progresso local (localStorage) continua sendo o cache offline; o
   servidor é a cópia compartilhada entre aparelhos da mesma conta.
   Tudo aqui falha em silêncio (devolve null): sem rede, sem sessão ou
   sem a migração aplicada, o aplicativo continua funcionando só com o
   progresso local e nenhuma mensagem de erro é mostrada à criança. */
export const PROGRESS_RULE_VERSION = "v3";
export const PROGRESS_UPDATED_AT_KEY = "falabrinca-progress-updated-at";
export const EPOCH_ISO = "1970-01-01T00:00:00.000Z";
const MAX_ATTEMPTS = 2000;
const MAX_SESSIONS = 300;
const MAX_DAILY_USAGE_DAYS = 30;
const MAX_WORDS = 5000;
export type ServerProgress = {
  stars: number;
  words: Record<string, PracticedWord>;
  attempts: SelectionAttempt[];
  sessions: PracticeSession[];
  daily_usage: DailyUsage;
  rule_version: string;
  updated_at: string;
};
const validDate = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value));
export function readProgressUpdatedAt(): string {
  try {
    const raw = localStorage.getItem(PROGRESS_UPDATED_AT_KEY);
    return validDate(raw) ? raw : EPOCH_ISO;
  } catch {
    return EPOCH_ISO;
  }
}
export function setProgressUpdatedAt(value: string): void {
  try {
    if (validDate(value)) localStorage.setItem(PROGRESS_UPDATED_AT_KEY, value);
  } catch {}
}
export function toServerProgress(
  progress: Progress,
  updatedAt: string,
): ServerProgress {
  return {
    stars: progress.stars,
    words: progress.practice.words,
    attempts: progress.practice.attempts,
    sessions: progress.practice.sessions,
    daily_usage: progress.practice.dailyUsage,
    rule_version: PROGRESS_RULE_VERSION,
    updated_at: validDate(updatedAt) ? updatedAt : EPOCH_ISO,
  };
}
/** Valida um progresso vindo do servidor ou enviado ao servidor.
    Rejeita (null) forma errada ou vetores acima dos limites; os campos
    de prática passam pela mesma limpeza de readPractice. */
export function parseServerProgress(input: unknown): ServerProgress | null {
  if (!input || typeof input !== "object") return null;
  const p = input as Record<string, unknown>;
  if (
    typeof p.stars !== "number" ||
    !Number.isSafeInteger(p.stars) ||
    p.stars < 0
  )
    return null;
  if (!validDate(p.updated_at)) return null;
  if (
    p.rule_version !== undefined &&
    (typeof p.rule_version !== "string" || p.rule_version.length > 32)
  )
    return null;
  if (
    !p.words ||
    typeof p.words !== "object" ||
    Array.isArray(p.words) ||
    Object.keys(p.words).length > MAX_WORDS
  )
    return null;
  if (!Array.isArray(p.attempts) || p.attempts.length > MAX_ATTEMPTS)
    return null;
  if (!Array.isArray(p.sessions) || p.sessions.length > MAX_SESSIONS)
    return null;
  if (
    !p.daily_usage ||
    typeof p.daily_usage !== "object" ||
    Array.isArray(p.daily_usage) ||
    Object.keys(p.daily_usage).length > MAX_DAILY_USAGE_DAYS
  )
    return null;
  const practice = readPractice({
    words: p.words,
    attempts: p.attempts,
    sessions: p.sessions,
    dailyUsage: p.daily_usage,
  });
  return {
    stars: p.stars,
    words: practice.words,
    attempts: practice.attempts,
    sessions: practice.sessions,
    daily_usage: practice.dailyUsage,
    rule_version:
      typeof p.rule_version === "string" && p.rule_version
        ? p.rule_version
        : PROGRESS_RULE_VERSION,
    updated_at: p.updated_at,
  };
}
/** Junta o progresso local com o do servidor sem perder dados:
    - palavras: união por chave, fica a primeira vez que foi praticada;
    - estrelas: o maior total dos dois lados (a contagem por palavra e
      por dia continua sendo a regra local; ver lib/practice-progress);
    - tentativas: união sem duplicar o mesmo (data, palavra, acerto);
    - sessões: união por id;
    - uso diário: por dia, o maior valor de minutos e de atividades
      (o maior, e não a soma, para uma mesma sessão sincronizada duas
      vezes não contar duas vezes).
    O resto do progresso (atividades concluídas, favoritas, metas,
    configurações de som) continua só local e não é sincronizado. */
export function mergeProgress(
  local: Progress,
  server: ServerProgress,
): Progress {
  const words: Record<string, PracticedWord> = { ...server.words };
  for (const [key, word] of Object.entries(local.practice.words)) {
    const other = words[key];
    if (!other || Date.parse(word.at) < Date.parse(other.at)) words[key] = word;
  }
  const seenAttempts = new Set<string>();
  const attempts = [...server.attempts, ...local.practice.attempts]
    .filter((attempt) => {
      const key = `${attempt.at}|${attempt.word}|${attempt.correct}`;
      if (seenAttempts.has(key)) return false;
      seenAttempts.add(key);
      return true;
    })
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(-MAX_ATTEMPTS);
  const sessionsById = new Map<string, PracticeSession>();
  for (const session of [...server.sessions, ...local.practice.sessions])
    if (!sessionsById.has(session.id)) sessionsById.set(session.id, session);
  const sessions = [...sessionsById.values()]
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
    .slice(-MAX_SESSIONS);
  const dailyUsage: DailyUsage = {};
  for (const day of new Set([
    ...Object.keys(local.practice.dailyUsage),
    ...Object.keys(server.daily_usage),
  ])) {
    const mine = local.practice.dailyUsage[day];
    const theirs = server.daily_usage[day];
    dailyUsage[day] = {
      milliseconds: Math.max(
        mine?.milliseconds ?? 0,
        theirs?.milliseconds ?? 0,
      ),
      activities: Math.max(mine?.activities ?? 0, theirs?.activities ?? 0),
    };
  }
  return {
    ...local,
    stars: Math.max(local.stars, server.stars),
    practice: {
      ...local.practice,
      words,
      attempts,
      sessions,
      dailyUsage: Object.fromEntries(
        Object.entries(dailyUsage)
          .sort(([a], [b]) => b.localeCompare(a))
          .slice(0, MAX_DAILY_USAGE_DAYS),
      ),
    },
  };
}
export async function loadProgressFromServer(): Promise<ServerProgress | null> {
  try {
    const response = await authenticatedFetch("/api/progress");
    if (!response.ok) return null;
    const data: unknown = await response.json().catch(() => null);
    if (!data || typeof data !== "object") return null;
    return parseServerProgress((data as Record<string, unknown>).progress);
  } catch {
    return null;
  }
}
export async function syncProgressToServer(
  progress: Progress,
  updatedAt: string = readProgressUpdatedAt(),
): Promise<{
  conflict: boolean;
  serverProgress: ServerProgress | null;
} | null> {
  try {
    const response = await authenticatedFetch("/api/progress", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toServerProgress(progress, updatedAt)),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json().catch(() => null);
    if (!data || typeof data !== "object") return null;
    const body = data as Record<string, unknown>;
    return {
      conflict: body.conflict === true,
      serverProgress: parseServerProgress(body.progress),
    };
  } catch {
    return null;
  }
}
