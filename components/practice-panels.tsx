"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Star,
  BookOpen,
  Medal,
  Clock,
  Plus,
  Trash2,
  Download,
  Target,
  TrendingUp,
  Settings,
  Volume2,
  LogOut,
  ShieldCheck,
  RotateCcw,
  Check,
  Gift,
  UsersRound,
} from "lucide-react";
import { emptyProgress, type Progress } from "../lib/progress";
import {
  emptyPractice,
  selectionSummary,
  dailySelectionSummary,
  COUNTING_RULE,
  COUNTING_RULE_VERSION,
  COUNTING_RULE_LEGACY_NOTE,
  weeklyCounts,
  canRedeem,
  type RewardGoal,
} from "../lib/practice-progress";
export function KidsHeader({
  title,
  subtitle,
  onBack,
  aside,
}: {
  title: ReactNode;
  subtitle?: string;
  onBack: () => void;
  aside?: ReactNode;
}) {
  return (
    <div className="kids-screen-header">
      <button className="kids-back" aria-label="Voltar" onClick={onBack}>
        <ArrowLeft size={22} />
      </button>
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {aside && <div className="kids-header-aside">{aside}</div>}
    </div>
  );
}
const minutes = (p: Progress) =>
  Math.round(
    p.practice.sessions.reduce((n, s) => n + s.milliseconds, 0) / 6000,
  ) / 10;
/** Export the local practice history as JSON (parents can save it before resetting). */
function downloadProgressReport(progress: Progress) {
  const report = {
    exportedAt: new Date().toISOString(),
    scope: "Prática educativa neste navegador; não é avaliação de fala.",
    selection: selectionSummary(
      progress.practice.attempts,
      progress.practice,
    ),
    words: Object.values(progress.practice.words),
    sessions: progress.practice.sessions,
    weekly: weeklyCounts(
      progress.practice.words,
      new Date(),
      progress.practice.attempts,
    ),
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `falabrinca-pratica-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function WeeklyChart({ progress }: { progress: Progress }) {
  const days = weeklyCounts(
    progress.practice.words,
    new Date(),
    progress.practice.attempts,
  );
  const max = Math.max(
    4,
    Math.ceil(
      Math.max(0, ...days.map((d) => Math.max(d.count, d.reviewed))) / 4,
    ) * 4,
  );
  const points = (key: "count" | "reviewed") =>
    days
      .map((d, i) => `${45 + i * 49},${145 - (d[key] / max) * 115}`)
      .join(" ");
  return (
    <div className="weekly-chart">
      <svg
        viewBox="0 0 390 185"
        role="img"
        aria-label={days
          .map(
            (d) =>
              `${d.label}: ${d.count} palavras novas, ${d.reviewed} revisadas`,
          )
          .join(", ")}
      >
        {Array.from({ length: 5 }, (_, i) => (
          <g key={i}>
            <line
              x1="45"
              x2="339"
              y1={30 + i * 28.75}
              y2={30 + i * 28.75}
              stroke="#e2e8f2"
              strokeDasharray="3 4"
            />
            <text x="33" y={34 + i * 28.75} textAnchor="end">
              {Number((max - (i * max) / 4).toFixed(1))}
            </text>
          </g>
        ))}
        {days.map((d, i) => (
          <g key={d.key}>
            <line
              x1={45 + i * 49}
              x2={45 + i * 49}
              y1="30"
              y2="145"
              stroke="#e2e8f2"
              strokeDasharray="3 4"
            />
            <text x={45 + i * 49} y="166" textAnchor="middle">
              {d.label}
            </text>
          </g>
        ))}
        <polyline
          points={points("reviewed")}
          fill="none"
          stroke="#4cc4b8"
          strokeWidth="3"
        />
        <polyline
          points={points("count")}
          fill="none"
          stroke="#7d4ee5"
          strokeWidth="3"
        />
        {days.map((d, i) => (
          <circle
            key={`${d.key}-new`}
            cx={45 + i * 49}
            cy={145 - (d.count / max) * 115}
            r="4"
            fill="white"
            stroke="#7d4ee5"
            strokeWidth="3"
          />
        ))}
        {days.map((d, i) => (
          <circle
            key={`${d.key}-reviewed`}
            cx={45 + i * 49}
            cy={145 - (d.reviewed / max) * 115}
            r="4"
            fill="white"
            stroke="#4cc4b8"
            strokeWidth="3"
          />
        ))}
      </svg>
      <p>
        <span style={{ color: "#7d4ee5" }}>● Novas</span>{" "}
        <span style={{ color: "#4cc4b8" }}>● Revisadas</span>
      </p>
    </div>
  );
}
export function ProgressPanel({
  progress,
  setProgress,
  name,
  onBack,
}: {
  progress: Progress;
  setProgress: (fn: (p: Progress) => Progress) => void;
  name: string;
  onBack: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState(10);
  const [message, setMessage] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<RewardGoal | null>(null);
  const stats = selectionSummary(
    progress.practice.attempts,
    progress.practice,
  );
  const todayStats = dailySelectionSummary(progress.practice.attempts);
  const legacyNote =
    progress.practice.legacyStars > 0
      ? `${progress.practice.legacyStars} estrelas foram contadas pela regra anterior.`
      : progress.practice.ruleVersion < COUNTING_RULE_VERSION
        ? COUNTING_RULE_LEGACY_NOTE
        : null;
  function add() {
    if (
      !title.trim() ||
      target < 1 ||
      target > 1000 ||
      progress.practice.goals.length >= 20
    )
      return;
    const goal: RewardGoal = {
      id: crypto.randomUUID(),
      title: title.trim().slice(0, 80),
      target,
      baseline: progress.stars,
      createdAt: new Date().toISOString(),
    };
    setProgress((p) => ({
      ...p,
      practice: { ...p.practice, goals: [...p.practice.goals, goal] },
    }));
    setAdding(false);
    setTitle("");
  }
  function resetProgress() {
    setProgress((p) => ({
      ...emptyProgress,
      sound: p.sound,
      practice: {
        ...structuredClone(emptyPractice),
        volume: p.practice.volume,
        rate: p.practice.rate,
        showLabels: p.practice.showLabels,
      },
    }));
    setConfirmReset(false);
    setMessage("Progresso zerado neste navegador. A conta continua ativa.");
  }
  return (
    <>
      <KidsHeader title="Progresso 📊" subtitle={name} onBack={onBack} />
      <section className="kids-card accuracy-card">
        <div
          className="percentage-ring"
          style={{
            background: `conic-gradient(#7d4ee5 ${stats.percent}%, #edf1f6 0)`,
          }}
        >
          <span>{stats.percent}%</span>
        </div>
        <div>
          <h2>Taxa de acerto</h2>
          <p>
            {stats.correct} de {stats.total} tentativas (cliques) desde o
            início
          </p>
          <p>
            Hoje: {todayStats.correct} de {todayStats.total} tentativas (
            {todayStats.percent}%)
          </p>
          {legacyNote && <small>{legacyNote}</small>}
          <small>
            <TrendingUp size={15} />
            Cada tentativa é uma descoberta.
          </small>
        </div>
      </section>
      <div className="progress-stats-grid">
        {[
          [<Star key="star" />, progress.stars, "Estrelas", "yellow"],
          [
            <BookOpen key="book" />,
            Object.keys(progress.practice.words).length,
            "Palavras praticadas",
            "purple",
          ],
          [
            <Medal key="medal" />,
            progress.practice.sessions.length,
            "Sessões",
            "teal",
          ],
          [
            <Clock key="clock" />,
            minutes(progress),
            "Tempo ativo (min)",
            "pink",
          ],
        ].map(([icon, value, label, color], i) => (
          <div className="kids-card progress-stat" key={i}>
            <span className={`stat-icon ${color}`}>{icon}</span>
            <strong>{value}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <section className="kids-card goals-card">
        <div className="panel-title">
          <h2>🏆 Metas e recompensas</h2>
          <button
            className="add-goal"
            aria-label="Adicionar meta"
            disabled={progress.practice.goals.length >= 20}
            onClick={() => setAdding(true)}
          >
            <Plus />
          </button>
        </div>
        {!progress.practice.goals.length && (
          <div className="goals-empty">
            <Gift size={28} />
            <p>
              Combine uma recompensa de brincadeira e celebre as descobertas.
            </p>
          </div>
        )}
        {progress.practice.goals.map((goal) => {
          const earned = Math.max(0, progress.stars - goal.baseline);
          const ready = canRedeem(goal, progress.stars);
          return (
            <div
              key={goal.id}
              className={`goal-item ${goal.redeemedAt ? "redeemed" : ""}`}
            >
              <div className="goal-heading">
                <strong>
                  {goal.redeemedAt ? <Check size={18} /> : <Star size={18} />}{" "}
                  {goal.title}
                </strong>
                <button
                  aria-label={`Apagar meta ${goal.title}`}
                  onClick={() => setGoalToDelete(goal)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="goal-progress">
                <progress
                  value={Math.min(earned, goal.target)}
                  max={goal.target}
                />
                <span>
                  {Math.min(earned, goal.target)}/{goal.target}
                </span>
              </div>
              {goal.redeemedAt ? (
                <small>✓ Recompensa resgatada!</small>
              ) : (
                <button
                  className="redeem-button"
                  disabled={!ready}
                  onClick={() => {
                    setProgress((p) => ({
                      ...p,
                      practice: {
                        ...p.practice,
                        goals: p.practice.goals.map((g) =>
                          g.id === goal.id
                            ? { ...g, redeemedAt: new Date().toISOString() }
                            : g,
                        ),
                      },
                    }));
                    setMessage("Recompensa registrada. Celebrem juntos!");
                  }}
                >
                  {ready
                    ? "Resgatar recompensa"
                    : "Continue praticando, sem pressa"}
                </button>
              )}
            </div>
          );
        })}
      </section>
      <p className="practice-disclaimer">
        Os acertos medem apenas a escolha das figuras, não a pronúncia. O
        histórico fica neste navegador e pode ser apagado.
      </p>
      <section className="kids-card">
        <h2>Começar do zero</h2>
        <p>
          Apaga as estrelas, as palavras praticadas, o histórico e as metas
          deste navegador. Sua conta e assinatura continuam.
        </p>
        <button
          className="kids-action outlined-action"
          onClick={() => setConfirmReset(true)}
        >
          <RotateCcw size={19} />
          Zerar progresso
        </button>
      </section>
      <p role="status" className="kids-feedback">
        {message}
      </p>
      {confirmReset && (
        <div className="modal-backdrop">
          <section
            className="modal kids-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar zerar progresso"
          >
            <h2>Zerar o progresso?</h2>
            <p>
              Isso apaga as estrelas, as palavras praticadas, o histórico de
              sessões e as metas deste navegador. Sua conta e assinatura serão
              mantidas.
            </p>
            <button
              className="kids-action outlined-action"
              onClick={() => downloadProgressReport(progress)}
            >
              <Download size={19} />
              Exportar histórico antes de zerar
            </button>
            <button
              className="kids-action purple-action"
              onClick={resetProgress}
            >
              Zerar tudo
            </button>
            <button
              className="back"
              type="button"
              onClick={() => setConfirmReset(false)}
            >
              Cancelar
            </button>
          </section>
        </div>
      )}
      {goalToDelete && (
        <div className="modal-backdrop">
          <section
            className="modal kids-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar apagar meta"
          >
            <h2>Apagar essa meta?</h2>
            <p>
              A meta “{goalToDelete.title}” e a recompensa combinada serão
              apagadas deste navegador. O progresso e as outras metas
              continuam.
            </p>
            <button
              className="kids-action purple-action"
              onClick={() => {
                const id = goalToDelete.id;
                setGoalToDelete(null);
                setProgress((p) => ({
                  ...p,
                  practice: {
                    ...p.practice,
                    goals: p.practice.goals.filter((g) => g.id !== id),
                  },
                }));
                setMessage("Meta apagada.");
              }}
            >
              Apagar meta
            </button>
            <button
              className="back"
              type="button"
              onClick={() => setGoalToDelete(null)}
            >
              Cancelar
            </button>
          </section>
        </div>
      )}
      {adding && (
        <div className="modal-backdrop">
          <form
            className="modal kids-modal"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <h2>Uma meta para celebrar 🎉</h2>
            <label>
              Recompensa combinada
              <input
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: escolher a próxima brincadeira"
              />
            </label>
            <label>
              Estrelas a partir de agora
              <input
                type="number"
                min={1}
                max={1000}
                required
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </label>
            <button className="kids-action purple-action">Criar meta</button>
            <button
              className="back"
              type="button"
              onClick={() => setAdding(false)}
            >
              Voltar
            </button>
          </form>
        </div>
      )}
    </>
  );
}
export function ParentsPanel({
  progress,
  name,
  role,
  setProgress,
  onBack,
}: {
  progress: Progress;
  name: string;
  role: string;
  setProgress: (update: (p: Progress) => Progress) => void;
  onBack: () => void;
}) {
  function download() {
    downloadProgressReport(progress);
  }
  return (
    <>
      <KidsHeader
        title={
          <>
            Painel dos Pais <UsersRound size={25} />
          </>
        }
        subtitle={name}
        onBack={onBack}
        aside={
          <button
            className="add-goal"
            aria-label="Exportar histórico"
            onClick={download}
          >
            <Download size={21} />
          </button>
        }
      />
      <DailyGoals progress={progress} setProgress={setProgress} />
      <div className="parent-stats">
        {[
          [
            <Target key="level" />,
            Math.floor(progress.stars / 10) + 1,
            "Nível do explorador",
          ],
          [
            <TrendingUp key="words" />,
            Object.keys(progress.practice.words).length,
            "Palavras",
          ],
          [<Clock key="time" />, minutes(progress), "Minutos ativos"],
        ].map(([icon, value, label], i) => (
          <div className="kids-card" key={i}>
            {icon}
            <strong>{value}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <section className="kids-card weekly-card">
        <h2>Evolução semanal 📈</h2>
        <p>Palavras novas e palavras revisadas na semana.</p>
        <WeeklyChart progress={progress} />
      </section>
      <section className="kids-card family-tips">
        <h2>Como contam as estrelas ⭐</h2>
        <p>{COUNTING_RULE}</p>
        <p>
          Para desbloquear, conclua o nível anterior. Não é preciso acertar
          de primeira: errar faz parte. A trilha tem 3 níveis: 1 iniciante, 2
          intermediário e 3 avançado.
        </p>
        {progress.practice.legacyStars > 0 ? (
          <p>
            {progress.practice.legacyStars} estrelas foram contadas pela
            regra anterior e foram mantidas.
          </p>
        ) : progress.practice.ruleVersion < COUNTING_RULE_VERSION ? (
          <p>{COUNTING_RULE_LEGACY_NOTE}</p>
        ) : null}
      </section>
      <section className="kids-card family-tips">
        <h2>Uma rotina leve 🌱</h2>
        <p>
          Mostre a imagem, ouçam a palavra e convide a criança a repetir.
          Celebre as tentativas e faça uma pausa quando quiserem.
        </p>
        <p>
          Não há gravação nem avaliação automática da fala. O recurso é
          educativo e não substitui terapia fonoaudiológica.
        </p>
        <Link className="kids-action outlined-action" href="/conta?gerenciar=1">
          Minha conta e assinatura
        </Link>
        {role === "master" && (
          <Link className="kids-action purple-action" href="/admin/conteudo">
            <ShieldCheck size={20} />
            Administrar conteúdo
          </Link>
        )}
      </section>
    </>
  );
}
export function SettingsPanel({
  progress,
  setProgress,
  onBack,
}: {
  progress: Progress;
  setProgress: (fn: (p: Progress) => Progress) => void;
  onBack: () => void;
}) {
  return (
    <>
      <KidsHeader title="Configurações ⚙️" onBack={onBack} />
      <section className="kids-card settings-card">
        <h2>
          <Volume2 size={21} /> Áudio e apresentação
        </h2>
        <label className="setting-switch">
          Ouvir instruções
          <input
            type="checkbox"
            checked={progress.sound}
            onChange={(e) => {
              if ("speechSynthesis" in window) window.speechSynthesis.cancel();
              setProgress((p) => ({ ...p, sound: e.target.checked }));
            }}
          />
        </label>
        <label>
          Volume
          <input
            aria-label="Volume"
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={progress.practice.volume}
            onChange={(e) =>
              setProgress((p) => ({
                ...p,
                practice: { ...p.practice, volume: Number(e.target.value) },
              }))
            }
          />
        </label>
        <label>
          Velocidade da voz
          <select
            value={progress.practice.rate}
            onChange={(e) =>
              setProgress((p) => ({
                ...p,
                practice: { ...p.practice, rate: Number(e.target.value) },
              }))
            }
          >
            <option value="0.6">Bem devagar</option>
            <option value="0.8">Devagar</option>
            <option value="1">Natural</option>
          </select>
        </label>
        <label className="setting-switch">
          Mostrar legenda de apoio nas figuras
          <input
            type="checkbox"
            checked={progress.practice.showLabels}
            onChange={(e) =>
              setProgress((p) => ({
                ...p,
                practice: { ...p.practice, showLabels: e.target.checked },
              }))
            }
          />
        </label>
        <small>
          A criança pode brincar sem ler. A legenda é opcional para quem
          acompanha.
        </small>
      </section>
      <section className="kids-card settings-card">
        <h2>Conta e privacidade</h2>
        <Link className="settings-link" href="/conta?gerenciar=1">
          Editar perfil e gerenciar assinatura →
        </Link>
        <Link className="settings-link" href="/informacoes">
          Uso e privacidade →
        </Link>
        <p>
          O progresso fica somente neste navegador. Pausas e tempo com a aba
          oculta não entram no tempo ativo.
        </p>
        <button
          className="kids-action outlined-action"
          onClick={async () => {
            const { browserAuth } = await import("../lib/supabase-browser");
            const { error } = await browserAuth()!.auth.signOut({
              scope: "local",
            });
            if (!error) window.location.replace("/");
          }}
        >
          <LogOut size={19} />
          Sair da conta
        </button>
      </section>
    </>
  );
}

function DailyGoals({
  progress,
  setProgress,
}: {
  progress: Progress;
  setProgress: (update: (p: Progress) => Progress) => void;
}) {
  const [minutes, setMinutes] = useState(
    String(progress.practice.dailyPlan.minutes ?? ""),
  );
  const [activities, setActivities] = useState(
    String(progress.practice.dailyPlan.activities ?? ""),
  );
  const [message, setMessage] = useState("");
  const day = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Sao_Paulo",
  });
  const usage = progress.practice.dailyUsage[day] ?? {
    milliseconds: 0,
    activities: 0,
  };
  const plan = progress.practice.dailyPlan;
  return (
    <section className="kids-card weekly-card">
      <h2>Combinado de hoje</h2>
      <p>
        Escolha uma meta de tempo, de atividades, ou as duas. Deixe em branco
        para não definir uma meta.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setProgress((p) => ({
            ...p,
            practice: {
              ...p.practice,
              dailyPlan: {
                minutes: minutes ? Number(minutes) : null,
                activities: activities ? Number(activities) : null,
              },
            },
          }));
          setMessage("Metas diárias salvas neste navegador.");
        }}
      >
        <label>
          Minutos por dia
          <input
            type="number"
            min="1"
            max="120"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
        <label>
          Atividades por dia
          <input
            type="number"
            min="1"
            max="100"
            value={activities}
            onChange={(e) => setActivities(e.target.value)}
          />
        </label>
        <button className="kids-action purple-action" type="submit">
          Salvar metas
        </button>
      </form>
      <p role="status">{message}</p>
      <p>
        Hoje: {(usage.milliseconds / 60000).toFixed(1).replace(".", ",")}{" "}
        minutos · {usage.activities} atividades concluídas
      </p>
      {plan.minutes !== null && (
        <label>
          Tempo: meta de {plan.minutes} minutos
          <progress
            aria-label="Meta de tempo"
            max={plan.minutes * 60000}
            value={usage.milliseconds}
          />
        </label>
      )}
      {plan.activities !== null && (
        <label>
          Atividades: meta de {plan.activities}
          <progress
            aria-label="Meta de atividades"
            max={plan.activities}
            value={usage.activities}
          />
        </label>
      )}
      {((plan.minutes !== null && usage.milliseconds >= plan.minutes * 60000) ||
        (plan.activities !== null && usage.activities >= plan.activities)) && (
        <p role="status">
          ⭐ Combinado alcançado! Que tal uma pausa para brincar fora da tela?
        </p>
      )}
      <small>
        As metas orientam a rotina e não bloqueiam jogos. O tempo conta enquanto
        a atividade está aberta e visível, sem pausa. Cada rodada concluída da
        trilha conta como 1 atividade — repetir também conta. Os registros
        ficam neste navegador e não são somados entre dispositivos. O dia segue
        o horário de Brasília.
      </small>
    </section>
  );
}
