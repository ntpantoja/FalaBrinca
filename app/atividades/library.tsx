"use client";
import { creditPractice } from "../../lib/daily-usage";
import { safeId } from "../../lib/compat";
import { activityGroup, activityGroups } from "../../lib/activity-groups";
import Link from "next/link";
import {
  authenticatedFetch,
  SessionExpiredError,
  SessionTimeoutError,
} from "../../lib/session";
import { unlockActivityAudio } from "../../lib/activity-audio-player";
import { useEffect, useRef, useState } from "react";
import {
  Play,
  BarChart3,
  UsersRound,
  Settings,
  Lock,
  ArrowRight,
  Heart,
  ShieldCheck,
  Check,
} from "lucide-react";
import { Activity } from "../../components/activity";
import { PuzzleActivity } from "../../components/puzzle-activity";
import { MemoryActivity } from "../../components/memory-activity";
import { SceneActivity } from "../../components/scene-activity";
import { SequenceActivity } from "../../components/sequence-activity";
import { kindLabels } from "../../lib/catalog";
import { categoryImages, formatImages } from "../../lib/generated-images";
import { WordPractice } from "../../components/word-practice";
import {
  KidsHeader,
  ProgressPanel,
  ParentsPanel,
  SettingsPanel,
} from "../../components/practice-panels";
import { categories, type Category } from "../../lib/content-validation";
import {
  type Adventure,
  type ActivityContent,
  type Choice,
} from "../../lib/catalog";
import { browserAuth } from "../../lib/supabase-browser";
import {
  emptyProgress,
  loadProgressFromServer,
  mergeProgress,
  readProgress,
  setProgressUpdatedAt,
  syncProgressToServer,
  type Progress,
} from "../../lib/progress";
import {
  COUNTING_RULE_VERSION,
  creditRoundStar,
  recordPracticedWord,
  todayKey,
  wordKey,
} from "../../lib/practice-progress";
const icons: Record<Category, string> = {
  animals: "🐾",
  foods: "🍎",
  colors: "🎨",
  objects: "🧸",
  emotions: "😊",
  transports: "🚗",
  actions: "🏃",
  nature: "🌿",
};
const order: Category[] = [
  "animals",
  "foods",
  "colors",
  "objects",
  "emotions",
  "transports",
  "actions",
  "nature",
];
type Timing = {
  activityId: string;
  startedAt: string;
  elapsed: number;
  since: number | null;
  paused: boolean;
};
const difficulties = ["beginner", "intermediate", "advanced"] as const;
export type LibraryAdventure = Adventure & { roundCount?: number };
type TrailItem = { adventure: LibraryAdventure; roundIndex?: number };

function roundKey(id: string, index: number) {
  return `${id}:${index}`;
}

export default function Library({
  activities,
  role,
}: {
  activities: LibraryAdventure[];
  role: string;
}) {
  const [view, setView] = useState<
    "home" | "categories" | "activities" | "progress" | "parents" | "settings"
  >("home");
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("Explorador");
  // Atividades separadas por tipo (pedido do Neto): palavras e frases,
  // quebra-cabeças, memória e cenas não se misturam mais na mesma trilha.
  const [format, setFormat] = useState<
    "learning" | "puzzle" | "memory" | "scene" | "sequence"
  >("learning");
  const [category, setCategory] = useState<Category>("animals");
  const [game, setGame] = useState<
    (TrailItem & { content: ActivityContent }) | null
  >(null);
  const [reward, setReward] = useState<{
    stars: number;
    title: string;
    level?: number;
  } | null>(null);
  const [continuation, setContinuation] = useState<TrailItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const timing = useRef<Timing | null>(null);
  // Token do carregamento em curso: sair/navegar invalida o start()
  // pendente, para o jogo não abrir depois que a criança já voltou.
  const startToken = useRef(0);
  const gained = useRef(0);
  const progressRef = useRef(progress);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const persistedProgressJson = useRef<string | null>(null);
  /**
   * Flush the running session to storage right now (tab hidden or closing),
   * without ending the activity: timing restarts from here when the tab is
   * visible again. Sessions of 0 ms are never persisted.
   */
  function persistSessionNow() {
    const t = timing.current;
    if (!t) return;
    const now = performance.now();
    if (t.since !== null) t.elapsed += Math.max(0, now - t.since);
    t.since = null;
    if (t.elapsed <= 0) return;
    const session = {
      id: safeId(),
      activityId: t.activityId,
      startedAt: t.startedAt,
      milliseconds: Math.round(t.elapsed),
    };
    const current = progressRef.current;
    const next: Progress = {
      ...current,
      practice: {
        ...current.practice,
        sessions: [...current.practice.sessions, session].slice(-300),
      },
    };
    // Synchronous write: React state may not commit before the tab closes.
    try {
      localStorage.setItem("falabrinca-progress-v3", JSON.stringify(next));
      localStorage.setItem("falabrinca-stars", String(next.stars));
    } catch {}
    progressRef.current = next;
    setProgress(next);
    t.elapsed = 0;
    t.startedAt = new Date().toISOString();
  }
  useEffect(() => {
    const initial = readProgress();
    persistedProgressJson.current = JSON.stringify(initial);
    setProgress(initial);
    progressRef.current = initial;
    setReady(true);
    const auth = browserAuth();
    if (auth)
      void auth.auth.getSession().then(async ({ data: { session } }) => {
        if (!session) return;
        try {
          const response = await fetch("/api/profile", {
            headers: { Authorization: `Bearer ${session.access_token}` },
            cache: "no-store",
          });
          if (response.ok) {
            const data = await response.json();
            if (data.profile?.child_first_name)
              setName(data.profile.child_first_name);
          }
        } catch {}
        // Sincronização de progresso (PR-8): junta o progresso do
        // servidor com o local e envia a união de volta. Falha em
        // silêncio quando não há rede, sessão ou migração aplicada.
        try {
          const server = await loadProgressFromServer();
          if (!server) return;
          const merged = mergeProgress(readProgress(), server);
          const updatedAt = new Date().toISOString();
          setProgress(merged);
          setProgressUpdatedAt(updatedAt);
          const result = await syncProgressToServer(merged, updatedAt);
          if (result?.conflict && result.serverProgress) {
            const serverProgress = result.serverProgress;
            setProgress((p) => mergeProgress(p, serverProgress));
          }
        } catch {}
      });
    const visibility = () => {
      if (document.visibilityState === "hidden") persistSessionNow();
      else updateTiming(timing.current?.paused ?? false);
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("beforeunload", persistSessionNow);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("beforeunload", persistSessionNow);
      if (syncTimer.current !== null) clearTimeout(syncTimer.current);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);
  function queueProgressSync() {
    if (syncTimer.current !== null) return;
    syncTimer.current = setTimeout(() => {
      syncTimer.current = null;
      void syncProgressToServer(progressRef.current)
        .then((result) => {
          if (result?.conflict && result.serverProgress) {
            const serverProgress = result.serverProgress;
            setProgress((p) => mergeProgress(p, serverProgress));
          }
        })
        .catch(() => {});
    }, 500);
  }
  useEffect(() => {
    if (ready)
      try {
        const json = JSON.stringify(progress);
        localStorage.setItem("falabrinca-progress-v3", json);
        localStorage.setItem("falabrinca-stars", String(progress.stars));
        if (persistedProgressJson.current !== json) {
          persistedProgressJson.current = json;
          setProgressUpdatedAt(new Date().toISOString());
        }
      } catch {}
  }, [ready, progress]);
  function updateTiming(paused: boolean) {
    const t = timing.current;
    if (!t) return;
    const now = performance.now();
    if (t.since !== null) {
      const elapsed = Math.max(0, now - t.since);
      t.elapsed += elapsed;
      setProgress((p) => ({
        ...p,
        practice: {
          ...p.practice,
          dailyUsage: creditPractice(
            p.practice.dailyUsage,
            Date.now(),
            elapsed,
          ),
        },
      }));
    }
    t.paused = paused;
    t.since = !paused && document.visibilityState === "visible" ? now : null;
  }
  useEffect(() => {
    if (!game) return;
    const timer = setInterval(
      () => updateTiming(timing.current?.paused ?? false),
      1000,
    );
    return () => clearInterval(timer);
  }, [game]);
  function finishSession() {
    const t = timing.current;
    if (!t) return;
    updateTiming(true);
    timing.current = null;
    // A 0 ms session is not a session: never persist it.
    if (Math.round(t.elapsed) <= 0) return;
    const session = {
      id: safeId(),
      activityId: t.activityId,
      startedAt: t.startedAt,
      milliseconds: Math.round(t.elapsed),
    };
    setProgress((p) => ({
      ...p,
      practice: {
        ...p.practice,
        sessions: [...p.practice.sessions, session].slice(-300),
      },
    }));
  }
  function navigate(next: typeof view) {
    startToken.current++;
    setBusy(false);
    // Voltar nunca pode falhar: se registrar a sessão ou parar a voz
    // lançar exceção (Safari antigo), a troca de tela acontece mesmo assim.
    try {
      finishSession();
    } catch {}
    try {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    } catch {}
    setGame(null);
    setReward(null);
    setContinuation(null);
    setView(next);
    setMessage("");
  }
  async function start({ adventure, roundIndex }: TrailItem) {
    if (progress.sound) unlockActivityAudio();
    const token = ++startToken.current;
    setBusy(true);
    setMessage("");
    try {
      const response = await authenticatedFetch(
        `/api/activities/${adventure.id}`,
      );
      const data = await response.json();
      // A criança voltou/saiu enquanto carregava: não abre o jogo.
      if (token !== startToken.current) return;
      if (response.status === 428) {
        window.location.replace("/dispositivos");
        return;
      }
      if (response.status === 401 || response.status === 403) {
        window.location.replace("/conta?assinatura=necessaria");
        return;
      }
      if (!response.ok) throw new Error(data.error);
      if (!Array.isArray(data.rounds) || !data.rounds.length)
        throw new Error("Essa atividade ainda não tem figuras disponíveis.");
      if (
        roundIndex !== undefined &&
        data.rounds.length !== adventure.roundCount
      )
        throw new Error(
          "Esta atividade foi atualizada. Recarregue a página para continuar.",
        );
      const rounds =
        roundIndex === undefined
          ? data.rounds
          : data.rounds.slice(roundIndex, roundIndex + 1);
      if (!rounds.length)
        throw new Error(
          "Esta rodada foi atualizada. Recarregue a página para continuar.",
        );
      finishSession();
      timing.current = {
        activityId: adventure.id,
        startedAt: new Date().toISOString(),
        elapsed: 0,
        since:
          document.visibilityState === "visible" ? performance.now() : null,
        paused: false,
      };
      gained.current = 0;
      setGame({ adventure, roundIndex, content: { ...data, rounds } });
      setReward(null);
      setContinuation(null);
    } catch (e) {
      if (token !== startToken.current) return;
      if (e instanceof SessionExpiredError) {
        window.location.replace("/conta?modo=login");
        return;
      }
      if (e instanceof SessionTimeoutError) {
        setMessage("Não foi possível abrir a atividade. Tente novamente.");
        return;
      }
      setMessage(
        e instanceof Error ? e.message : "Não foi possível abrir a atividade.",
      );
    } finally {
      if (token === startToken.current) setBusy(false);
    }
  }
  function attempt(word: string, correct: boolean) {
    setProgress((p) => ({
      ...p,
      practice: {
        ...p.practice,
        attempts: [
          ...p.practice.attempts,
          { at: new Date().toISOString(), word, correct },
        ].slice(-2000),
        // Aggregate counters survive the 2.000-entry cap on `attempts`.
        totalAttempts: p.practice.totalAttempts + 1,
        totalCorrect: p.practice.totalCorrect + (correct ? 1 : 0),
      },
    }));
  }
  /**
   * Regra única de contagem (lib/practice-progress.ts): 1 estrela por rodada
   * concluída com acerto; 0 estrela extra por repetir a mesma palavra no
   * mesmo dia. A palavra conta como praticada na primeira seleção correta
   * (recordWord), não no botão "Próxima"/"Pratiquei".
   * Estrelas antigas (regra anterior) são mantidas: na primeira prática sob
   * a regra nova, o total atual fica guardado em legacyStars.
   */
  function stampPractice(p: Progress) {
    return p.practice.ruleVersion < COUNTING_RULE_VERSION
      ? {
          ...p.practice,
          ruleVersion: COUNTING_RULE_VERSION,
          legacyStars: p.stars,
        }
      : p.practice;
  }
  function recordWord(word: Choice) {
    if (!game) return;
    const a = game.adventure;
    setProgress((p) => ({
      ...p,
      practice: recordPracticedWord(stampPractice(p), word, a.category),
    }));
  }
  function practiced(word: Choice) {
    if (!game) return;
    const a = game.adventure;
    // 0 estrela extra se a palavra já rendeu estrela hoje.
    if (progress.practice.starredWords[wordKey(word.name)] !== todayKey())
      gained.current++;
    setProgress((p) => {
      const credited = creditRoundStar(stampPractice(p), word.name);
      return {
        ...p,
        stars: p.stars + (credited.awarded ? 1 : 0),
        practice: recordPracticedWord(credited.practice, word, a.category),
      };
    });
  }
  function complete() {
    if (!game) return;
    const a = game.adventure;
    const stars = gained.current;
    const { roundIndex } = game;
    // G8: "atividade concluída" = uma rodada de trilha concluída. In mixed
    // mode complete() runs once per round (1 credit); in whole-activity mode
    // it runs once per activity, so credit the rounds the activity had.
    const roundsCompleted =
      roundIndex === undefined ? game.content.rounds.length : 1;
    setProgress((p) => {
      const completedRounds =
        roundIndex === undefined
          ? p.completedRounds
          : {
              ...p.completedRounds,
              [roundKey(a.id, roundIndex)]: true as const,
            };
      const finishedActivity =
        roundIndex === undefined ||
        (!p.completed[a.id] &&
          Array.from(
            { length: a.roundCount ?? 0 },
            (_, index) => completedRounds[roundKey(a.id, index)],
          ).every(Boolean));
      let dailyUsage = p.practice.dailyUsage;
      for (let i = 0; i < roundsCompleted; i++)
        dailyUsage = creditPractice(dailyUsage, Date.now(), 0, true);
      return {
        ...p,
        completedRounds,
        practice: {
          ...p.practice,
          dailyUsage,
        },
        ...(finishedActivity && {
          completed: { ...p.completed, [a.id]: (p.completed[a.id] || 0) + 1 },
          lastActivity: a.id,
          history: [
            { id: a.id, at: new Date().toISOString() },
            ...p.history,
          ].slice(0, 30),
        }),
      };
    });
    finishSession();
    setGame(null);
    queueProgressSync();
    if (roundIndex !== undefined) {
      const matchesRound = (item: TrailItem) =>
        item.adventure.id === a.id && item.roundIndex === roundIndex;
      const levelIndex = levels.findIndex((level) =>
        level.items.some(matchesRound),
      );
      const next = levels[levelIndex]?.pending.find(
        (item) => !matchesRound(item),
      );
      if (next) {
        setContinuation(next);
        void start(next);
        return;
      }
      setReward({
        title: categories[a.category],
        stars,
        level: levelIndex + 1,
      });
      return;
    }
    setReward({ title: a.title, stars });
  }
  function chooseCategory(value: Category) {
    if (busy) return;
    setCategory(value);
    setView("activities");
    setMessage("");
    // Entrada direta (pedido do Neto): tocou na categoria, já joga a
    // próxima atividade pendente do nível atual, sem tela intermediária.
    // A tela da categoria (níveis/progresso) só aparece ao sair do jogo,
    // quando a categoria já foi concluída ou quando não há atividades.
    const trail = computeTrail(value, format);
    const entry =
      trail.nextActivity ?? (trail.mixed ? undefined : trail.firstActivity);
    if (entry) void start(entry);
  }
  const NewGame =
    game?.adventure.kind === "memory" ? MemoryActivity : PuzzleActivity;
  const level = Math.floor(progress.stars / 10) + 1;
  const levelPercent = (progress.stars % 10) * 10;
  const difficultyNames = ["Iniciante", "Intermediário", "Avançado"] as const;
  function computeTrail(categoryValue: Category, formatValue: typeof format) {
    // Cada tipo tem sua trilha: palavras e frases intercalam rodadas
    // entre si; quebra-cabeças, memória e cenas ficam nos seus modos.
    const categoryActivities = activities.filter(
      (a) =>
        a.category === categoryValue && activityGroup(a.kind) === formatValue,
    );
    const mixed =
      formatValue === "learning" &&
      categoryActivities.every((a) => a.roundCount !== undefined);
    const sorted = [...categoryActivities].sort(
      (a, b) =>
        difficulties.indexOf(a.difficulty) - difficulties.indexOf(b.difficulty),
    );
    const rounds: TrailItem[] = [];
    const roundCount = mixed
      ? Math.max(0, ...sorted.map((a) => a.roundCount ?? 0))
      : 0;
    for (let roundIndex = 0; roundIndex < roundCount; roundIndex++)
      for (const adventure of sorted)
        if (roundIndex < (adventure.roundCount ?? 0))
          rounds.push({ adventure, roundIndex });

    // Trilha: cada nível é uma faixa de dificuldade (1 = iniciante,
    // 2 = intermediário, 3 = avançado), não um terço arbitrário da lista.
    const levels = difficulties.map((difficulty) => {
      const items = mixed
        ? rounds.filter(({ adventure }) => adventure.difficulty === difficulty)
        : sorted
            .filter((a) => a.difficulty === difficulty)
            .map((adventure): TrailItem => ({ adventure }));
      const pending = items.filter(
        ({ adventure, roundIndex }) =>
          !progress.completed[adventure.id] &&
          (roundIndex === undefined ||
            !progress.completedRounds[roundKey(adventure.id, roundIndex)]),
      );
      return {
        items,
        completed: items.length - pending.length,
        pending,
        next: pending[0],
      };
    });
    const nextLevel = levels.findIndex((level) => level.next);
    const nextActivity = levels[nextLevel]?.next;
    const firstActivity = levels.find((level) => level.items.length)?.items[0];
    return { mixed, levels, nextLevel, nextActivity, firstActivity };
  }
  const { mixed, levels, nextLevel, nextActivity, firstActivity } =
    computeTrail(category, format);
  const finishLabel = game?.roundIndex === undefined ? undefined : "Próxima";
  const featuredItem = nextActivity ?? (mixed ? undefined : firstActivity);
  const featuredActivity = featuredItem?.adventure;
  const categoryFinished = mixed && !!firstActivity && !nextActivity;
  const hasScenes = activities.some((a) => a.kind === "scene");
  const hasSequences = activities.some((a) => a.kind === "sequence");
  return (
    <main className={`kids-app ${game ? "kids-playing" : ""}`}>
      {game ? (
        game.adventure.kind === "puzzle" || game.adventure.kind === "memory" ? (
          <NewGame
            key={`${game.adventure.id}:${game.roundIndex ?? "all"}`}
            adventure={game.adventure}
            content={game.content}
            finishLabel={finishLabel}
            sound={progress.sound}
            voiceSettings={progress.practice}
            onExit={() => navigate("categories")}
            onAttempt={attempt}
            onWord={practiced}
            onWordPracticed={recordWord}
            onComplete={() => complete()}
            onPause={updateTiming}
          />
        ) : game.adventure.kind === "sequence" ? (
          <SequenceActivity
            key={`${game.adventure.id}:${game.roundIndex ?? "all"}`}
            adventure={game.adventure}
            content={game.content}
            finishLabel={finishLabel}
            sound={progress.sound}
            voiceSettings={progress.practice}
            onExit={() => navigate("categories")}
            onAttempt={attempt}
            onWord={practiced}
            onWordPracticed={recordWord}
            onComplete={() => complete()}
            onPause={updateTiming}
          />
        ) : game.adventure.kind === "scene" ? (
          <SceneActivity
            key={`${game.adventure.id}:${game.roundIndex ?? "all"}`}
            adventure={game.adventure}
            content={game.content}
            finishLabel={finishLabel}
            sound={progress.sound}
            voiceSettings={progress.practice}
            onExit={() => navigate("categories")}
            onAttempt={attempt}
            onWord={practiced}
            onWordPracticed={recordWord}
            onComplete={() => complete()}
            onPause={updateTiming}
          />
        ) : game.adventure.kind === "figures" ? (
          <WordPractice
            key={`${game.adventure.id}:${game.roundIndex ?? "all"}`}
            adventure={game.adventure}
            content={game.content}
            finishLabel={finishLabel}
            settings={progress.practice}
            sound={progress.sound}
            onExit={() => navigate("categories")}
            onAttempt={attempt}
            onWord={practiced}
            onWordPracticed={recordWord}
            onComplete={() => complete()}
            onPause={updateTiming}
          />
        ) : (
          <div className="kids-advanced">
            <Activity
              key={`${game.adventure.id}:${game.roundIndex ?? "all"}`}
              adventure={game.adventure}
              content={game.content}
              finishLabel={finishLabel}
              sound={progress.sound}
              voiceSettings={progress.practice}
              onExit={() => navigate("categories")}
              onAttempt={attempt}
              onWord={practiced}
              onWordPracticed={recordWord}
              onPause={updateTiming}
              onComplete={complete}
            />
          </div>
        )
      ) : continuation ? (
        <div className="kids-feedback">
          <p role="status">{busy ? "Carregando a próxima rodada…" : message}</p>
          {!busy && (
            <button
              className="kids-action purple-action"
              onClick={() => void start(continuation)}
            >
              Tentar novamente
            </button>
          )}
          <button
            className="kids-action outlined-action"
            onClick={() => navigate("categories")}
          >
            Voltar às categorias
          </button>
        </div>
      ) : reward ? (
        <section className="kids-completion">
          <span>⭐</span>
          <h1>
            {categoryFinished
              ? "Categoria concluída"
              : reward.level
                ? `Trilha — Nível ${reward.level} concluído`
                : "Atividade concluída"}
          </h1>
          <p>{reward.title}</p>
          {!mixed && (
            <strong className="reward-stars">⭐ +{reward.stars}</strong>
          )}
          {nextActivity && (
            <button
              className="kids-action purple-action"
              disabled={busy}
              onClick={() => void start(nextActivity)}
            >
              <Play size={22} />
              {mixed ? `Começar nível ${nextLevel + 1}` : "Próxima atividade"}
            </button>
          )}
          {(!mixed || categoryFinished) && (
            <>
              <button
                className="kids-action outlined-action"
                disabled={busy}
                onClick={() =>
                  navigate(categoryFinished ? "categories" : "activities")
                }
              >
                {categoryFinished
                  ? "Escolher outra categoria"
                  : "Voltar à categoria"}
              </button>
              <button
                className="kids-action purple-action"
                disabled={busy}
                onClick={() => navigate("home")}
              >
                <Play size={22} />
                Voltar ao início
              </button>
            </>
          )}
          {message && <p role="status">{message}</p>}
          {!mixed && (
            <button
              className="kids-action outlined-action"
              disabled={busy}
              onClick={() => navigate("progress")}
            >
              <BarChart3 size={21} />
              Ver progresso
            </button>
          )}
        </section>
      ) : view === "home" ? (
        <>
          <header className="kids-brand">
            <span className="butterfly" aria-hidden="true">
              🦋
            </span>
            <h1>
              Fala<span>Brinca</span>
            </h1>
            <p>Vamos praticar juntos! 🌈</p>
          </header>
          <section className="kids-card profile-greeting">
            <span className="profile-fox" aria-hidden="true">
              🦊
            </span>
            <div>
              <h2>Olá, {name}! 👋</h2>
              <p>
                Nível do explorador {level} · {progress.stars} ⭐
              </p>
            </div>
            <div
              className="mini-ring"
              style={{
                background: `conic-gradient(#8250e5 ${levelPercent}%, #edf1f6 0)`,
              }}
              aria-label={`${levelPercent}% do próximo nível do explorador`}
            >
              <span>{levelPercent}</span>
            </div>
          </section>
          <p className="practice-disclaimer">
            Seu progresso fica salvo na sua conta e acompanha você em todos os
            aparelhos.
          </p>
          <h2 className="home-types-title">Escolha como brincar</h2>
          <div className="home-types">
            <button
              className="kids-type-card type-learning"
              aria-label="Palavras e frases"
              onClick={() => {
                setFormat("learning");
                navigate("categories");
              }}
            >
              <img src={formatImages.learning} alt="" draggable={false} />
              <strong>Palavras e frases</strong>
              <small>Ouvir, repetir e montar frases</small>
            </button>
            <button
              className="kids-type-card type-puzzle"
              aria-label="Quebra-cabeças"
              onClick={() => {
                setFormat("puzzle");
                navigate("categories");
              }}
            >
              <img src={formatImages.puzzle} alt="" draggable={false} />
              <strong>Quebra-cabeças</strong>
              <small>Montar as figuras peça por peça</small>
            </button>
            <button
              className="kids-type-card type-memory"
              aria-label="Jogos de memória"
              onClick={() => {
                setFormat("memory");
                navigate("categories");
              }}
            >
              <img src={formatImages.memory} alt="" draggable={false} />
              <strong>Jogos de memória</strong>
              <small>Encontrar os pares iguais</small>
            </button>
            {hasScenes && (
              <button
                className="kids-type-card type-scene"
                aria-label="Cenas"
                onClick={() => {
                  setFormat("scene");
                  navigate("categories");
                }}
              >
                <img src={formatImages.scene} alt="" draggable={false} />
                <strong>Cenas</strong>
                <small>Olhar a cena e responder</small>
              </button>
            )}
            {hasSequences && (
              <button
                className="kids-type-card type-sequence"
                aria-label="Sequências"
                onClick={() => {
                  setFormat("sequence");
                  navigate("categories");
                }}
              >
                <img src={formatImages.sequence} alt="" draggable={false} />
                <strong>Sequências</strong>
                <small>Contar a história na ordem</small>
              </button>
            )}
          </div>
          <div className="home-actions">
            <div className="home-action-row">
              <button
                className="kids-action teal-action"
                onClick={() => navigate("progress")}
              >
                <BarChart3 size={23} />
                Progresso
              </button>
              <button
                className="kids-action outlined-action"
                onClick={() => navigate("parents")}
              >
                <UsersRound size={23} />
                Pais
              </button>
            </div>
            <button
              className="kids-action outlined-action"
              onClick={() => navigate("settings")}
            >
              <Settings size={23} />
              Configurações
            </button>
            {role === "master" && (
              <Link className="master-shortcut" href="/admin">
                <ShieldCheck size={16} />
                Painel master · dashboard
              </Link>
            )}
          </div>
          <p className="kids-feedback" role="status">
            {message}
          </p>
        </>
      ) : view === "categories" ? (
        <>
          <KidsHeader
            title={activityGroups[format]}
            subtitle="Escolha uma categoria"
            onBack={() => navigate("home")}
          />
          <div className="kids-categories">
            {order
              .filter((c) =>
                activities.some(
                  (a) => a.category === c && activityGroup(a.kind) === format,
                ),
              )
              .map((c) => (
                <button
                  key={c}
                  className={`kids-category category-${c}`}
                  onClick={() => chooseCategory(c)}
                >
                  <img
                    className="kids-category-image"
                    src={categoryImages[c]}
                    alt=""
                    draggable={false}
                  />
                  <strong>{categories[c]}</strong>
                </button>
              ))}
          </div>
          {busy && (
            <p className="kids-feedback" role="status">
              Carregando a atividade…
            </p>
          )}
          <p className="kids-feedback" role="status">
            {message}
          </p>
        </>
      ) : view === "activities" ? (
        <>
          <KidsHeader
            title={`${icons[category]} ${categories[category]}`}
            subtitle={activityGroups[format]}
            onBack={() => navigate("categories")}
          />
          {firstActivity && (
            <>
              <div
                className="kids-levels"
                role="group"
                aria-label="Trilha — níveis da categoria"
              >
                {levels.map((level, index) => {
                  const unavailable = !level.items.length;
                  const locked = levels
                    .slice(0, index)
                    .some((previous) => previous.next);
                  const finished = level.items.length > 0 && !level.next;
                  const status = unavailable
                    ? "sem atividades"
                    : locked
                      ? "bloqueado"
                      : finished
                        ? "concluído"
                        : "disponível";
                  const unit = mixed
                    ? "rodadas"
                    : format === "puzzle"
                      ? "quebra-cabeças"
                      : format === "memory"
                        ? "jogos de memória"
                        : format === "sequence"
                          ? "histórias"
                          : "atividades";
                  return (
                    <button
                      key={index}
                      className="kids-level"
                      disabled={
                        busy || unavailable || locked || (mixed && finished)
                      }
                      aria-label={`Trilha — Nível ${index + 1}, ${status}`}
                      onClick={() => void start(level.next ?? level.items[0])}
                    >
                      {locked || unavailable ? (
                        <Lock size={20} />
                      ) : finished ? (
                        <Check size={20} />
                      ) : (
                        <span aria-hidden="true">⭐</span>
                      )}
                      <strong>{index + 1}</strong>
                      <small>{difficultyNames[index]}</small>
                      {unavailable ? (
                        <small>Nenhuma atividade neste nível.</small>
                      ) : (
                        <small>
                          {level.completed} de {level.items.length} {unit}
                        </small>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="trail-explainer">
                Para desbloquear, conclua o nível anterior. Não é preciso
                acertar de primeira: errar faz parte.
              </p>
            </>
          )}
          {featuredItem && featuredActivity && (
            <article className="kids-card kids-activity-card">
              <button
                className="kids-activity-open"
                aria-label={
                  mixed
                    ? "Jogar próxima rodada"
                    : `Jogar ${featuredActivity.title}`
                }
                disabled={busy}
                onClick={() => void start(featuredItem)}
              >
                <img
                  className="kids-activity-image"
                  src={categoryImages[category]}
                  alt=""
                  draggable={false}
                />
                <div>
                  <h2>{mixed ? "Vamos jogar!" : featuredActivity.title}</h2>
                  <small>{kindLabels[featuredActivity.kind]}</small>
                  <small>
                    {progress.completed[featuredActivity.id]
                      ? "✓ Já explorada"
                      : "Toque para jogar"}
                  </small>
                </div>
                <ArrowRight size={21} />
              </button>
              <button
                className={
                  progress.favorites.includes(featuredActivity.id)
                    ? "word-favorite active"
                    : "word-favorite"
                }
                aria-label={
                  mixed
                    ? "Favoritar este jogo"
                    : `Favoritar ${featuredActivity.title}`
                }
                aria-pressed={progress.favorites.includes(featuredActivity.id)}
                onClick={() =>
                  setProgress((p) => ({
                    ...p,
                    favorites: p.favorites.includes(featuredActivity.id)
                      ? p.favorites.filter((id) => id !== featuredActivity.id)
                      : [...p.favorites, featuredActivity.id],
                  }))
                }
              >
                <Heart
                  size={19}
                  fill={
                    progress.favorites.includes(featuredActivity.id)
                      ? "currentColor"
                      : "none"
                  }
                />
              </button>
            </article>
          )}
          {categoryFinished && (
            <div className="kids-card kids-empty">
              <h2>Categoria concluída</h2>
              <button
                className="kids-action purple-action"
                onClick={() => navigate("categories")}
              >
                Escolher outra categoria
              </button>
              <button
                className="kids-action outlined-action"
                onClick={() => navigate("home")}
              >
                Voltar ao início
              </button>
            </div>
          )}
          {!firstActivity && (
            <div className="kids-card kids-empty">
              <span>{icons[category]}</span>
              <p>Ainda não há atividades disponíveis aqui.</p>
              <button
                className="kids-action outlined-action"
                onClick={() => setView("categories")}
              >
                Escolher outra categoria
              </button>
            </div>
          )}
          {busy && (
            <p className="kids-feedback" role="status">
              Carregando a atividade…
            </p>
          )}
          <p className="kids-feedback" role="status">
            {message}
          </p>
        </>
      ) : view === "progress" ? (
        <ProgressPanel
          progress={progress}
          setProgress={setProgress}
          name={name}
          onBack={() => navigate("home")}
        />
      ) : view === "parents" ? (
        <ParentsPanel
          progress={progress}
          name={name}
          role={role}
          setProgress={setProgress}
          onBack={() => navigate("home")}
        />
      ) : (
        <SettingsPanel
          progress={progress}
          setProgress={setProgress}
          onBack={() => navigate("home")}
        />
      )}
      {!game && (
        <footer className="kids-footer">
          Educativo. Não substitui terapia fonoaudiológica.
        </footer>
      )}
    </main>
  );
}
