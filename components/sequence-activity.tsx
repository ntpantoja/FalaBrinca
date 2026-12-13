"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mic,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type { Adventure, ActivityContent, Choice } from "../lib/catalog";
import { useActivityAudio } from "../lib/use-activity-audio";
import { audioPhrases, sequenceMarker } from "../lib/audio-phrases";
import { Picture } from "./picture";
import { categories } from "../lib/content-validation";
type Props = {
  adventure: Adventure;
  content: ActivityContent;
  sound: boolean;
  voiceSettings: { volume: number; rate: number; showLabels?: boolean };
  onExit: () => void;
  onAttempt: (word: string, correct: boolean) => void;
  /** 1 estrela ao concluir a historinha; chamada uma vez, no fim. */
  onWord: (word: Choice) => void;
  /** Regista a etapa de cada acerto, sem estrela. */
  onWordPracticed?: (word: Choice) => void;
  onComplete: () => void;
  finishLabel?: string;
  onPause: (value: boolean) => void;
};
function shuffledSteps(steps: Choice[]) {
  // Embaralha garantindo que não comece já na ordem certa.
  for (let attempt = 0; attempt < 12; attempt++) {
    const shuffled = [...steps];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    if (shuffled.some((step, i) => step.name !== steps[i].name))
      return shuffled;
  }
  return [...steps.slice(1), steps[0]];
}
const slotLabel = (index: number, total: number) =>
  index === 0 ? "primeiro" : index === total - 1 ? "por último" : "depois";
/**
 * Sequência: historinha em etapas ilustradas embaralhadas. A criança toca
 * nas cartas na ordem (primeiro → depois → por último) e ouve a frase de
 * cada etapa; ao completar, a história inteira é narrada em ordem para
 * ouvir e repetir. Erro é gentil: convida a olhar de novo, sem punição.
 */
export function SequenceActivity({
  adventure,
  content,
  sound,
  voiceSettings,
  onExit,
  onAttempt,
  onWord,
  onWordPracticed,
  onComplete,
  finishLabel,
  onPause,
}: Props) {
  const round = content.rounds[0];
  const steps = round.sequence ?? [];
  const phrases = round.stepPhrases ?? [];
  const [placed, setPlaced] = useState(0);
  const [pool, setPool] = useState<Choice[]>(() => shuffledSteps(steps));
  const [stage, setStage] = useState<"order" | "story" | "done">("order");
  const [highlight, setHighlight] = useState(-1);
  const [wrongName, setWrongName] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [myTurn, setMyTurn] = useState(false);
  const [paused, setPaused] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finished = useRef(false);
  const { speakInstruction, speakSequence, audioError, speaking, stop } =
    useActivityAudio(sound, voiceSettings.volume, voiceSettings.rate);
  useEffect(() => {
    speakInstruction(round.prompt);
    return () => {
      timers.current.forEach(clearTimeout);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound]);
  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }
  function replayStory() {
    clearTimers();
    setStage("story");
    setHighlight(-1);
    setFeedback("Ouça a história inteira.");
    speakSequence([
      { text: audioPhrases.sequenceReplay },
      ...phrases.flatMap((phrase, i) => [
        { text: sequenceMarker(i, phrases.length) },
        { text: phrase },
      ]),
    ]);
    // Destaque acompanha a narração por estimativa de duração da frase.
    let delay = 2000;
    phrases.forEach((phrase, i) => {
      timers.current.push(setTimeout(() => setHighlight(i), delay));
      delay += 1100 + phrase.split(/\s+/).length * 420;
    });
    timers.current.push(
      setTimeout(() => {
        setHighlight(-1);
        setStage("done");
        setFeedback("");
      }, delay),
    );
  }
  function select(choice: Choice) {
    if (paused || stage !== "order") return;
    const expected = steps[placed];
    if (choice.name !== expected.name) {
      onAttempt(expected.name, false);
      setWrongName(choice.name);
      setFeedback("Vamos olhar de novo? Qual figura vem agora?");
      speakInstruction(audioPhrases.sequenceWrong);
      timers.current.push(setTimeout(() => setWrongName(null), 650));
      return;
    }
    onAttempt(expected.name, true);
    onWordPracticed?.(expected);
    const nextPlaced = placed + 1;
    setPlaced(nextPlaced);
    setPool((current) => current.filter((c) => c.name !== choice.name));
    setWrongName(null);
    // Sem elogio: marcador de ordem + frase da etapa.
    setFeedback(phrases[placed]);
    speakSequence([
      { text: sequenceMarker(placed, steps.length) },
      { text: phrases[placed] },
    ]);
    if (nextPlaced === steps.length) {
      const storyDelay = 1100 + phrases[placed].split(/\s+/).length * 420;
      timers.current.push(setTimeout(replayStory, storyDelay));
    }
  }
  function finish() {
    if (finished.current || stage !== "done") return;
    finished.current = true;
    clearTimers();
    stop();
    // 1 estrela por historinha concluída (regra única de contagem).
    onWord(steps[steps.length - 1]);
    onComplete();
  }
  return (
    <section className="sequence-activity">
      <div className="kids-screen-header">
        <button
          type="button"
          className="kids-back"
          aria-label="Sair da atividade"
          onClick={onExit}
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1>
            {adventure.emoji} {categories[adventure.category]}
          </h1>
        </div>
        <span className="word-counter">
          {stage === "order"
            ? `Figura ${placed + 1} de ${steps.length}`
            : "A história"}
        </span>
      </div>
      <h2 className="scene-question">{round.prompt}</h2>
      <div
        className="sequence-slots"
        role="group"
        aria-label="Figuras na ordem da história"
      >
        {steps.map((step, i) => (
          <div
            key={step.name}
            className={`sequence-slot${i < placed ? " filled" : ""}${highlight === i ? " highlighted" : ""}`}
          >
            {i < placed ? (
              <>
                <Picture choice={step} />
                <small>{slotLabel(i, steps.length)}</small>
                {stage !== "order" && (
                  <span className="word-success-check">
                    <Check />
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="sequence-slot-number" aria-hidden="true">
                  {i + 1}
                </span>
                <small>{slotLabel(i, steps.length)}</small>
              </>
            )}
          </div>
        ))}
      </div>
      {stage === "order" && (
        <div
          className="sequence-pool"
          role="group"
          aria-label="Escolha a próxima figura da história"
        >
          {pool.map((choice) => (
            <button
              key={choice.name}
              aria-label={choice.name}
              disabled={paused || speaking}
              onClick={() => select(choice)}
              className={`sequence-card${wrongName === choice.name ? " wrong" : ""}`}
            >
              <Picture choice={choice} />
              <small>{choice.name}</small>
            </button>
          ))}
        </div>
      )}
      <div className="word-controls">
        <button
          className={`word-mic ${myTurn ? "my-turn" : ""}`}
          aria-label="Minha vez de falar, sem gravação"
          disabled={speaking}
          onClick={() => {
            setMyTurn(true);
            speakInstruction(
              stage === "done"
                ? audioPhrases.sequenceYourTurn
                : audioPhrases.yourTurnNotRecording,
            );
          }}
        >
          <Mic size={32} />
        </button>
        {stage !== "order" && (
          <button
            className="sequence-replay"
            aria-label="Ouvir a história de novo"
            disabled={speaking}
            onClick={replayStory}
          >
            <RotateCcw size={22} /> Ouvir de novo
          </button>
        )}
      </div>
      <p className="word-status" role="status">
        {audioError
          ? `Sem som agora: ${audioError}`
          : feedback ||
            (myTurn
              ? "Sua vez de falar. Não gravamos sua voz."
              : "Toque nas figuras na ordem da história.")}
      </p>
      <button
        className="kids-action learned-action"
        disabled={stage !== "done" || speaking}
        aria-label={finishLabel ?? "Ganhar minha estrela"}
        onClick={finish}
      >
        <span>{finishLabel ?? "Ganhar estrela ⭐"}</span>
        <ArrowRight size={32} aria-hidden="true" />
      </button>
      <div className="word-footer">
        <button
          className="word-pause"
          aria-label="Fazer uma pausa"
          onClick={() => {
            setPaused(true);
            onPause(true);
            clearTimers();
            stop();
            if (stage === "story") setStage("done");
          }}
        >
          <Pause size={17} /> Pausa
        </button>
        <span>Sem pressa. Cada tentativa conta.</span>
      </div>
      {paused && (
        <div className="modal-backdrop">
          <section
            className="modal pause-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Pausa na atividade"
          >
            <span className="pause-art">🌿 💧</span>
            <h2>Vamos descansar um pouquinho?</h2>
            <p>A atividade espera por você.</p>
            <button
              className="kids-action purple-action"
              autoFocus
              onClick={() => {
                setPaused(false);
                onPause(false);
              }}
            >
              <Play />
              Continuar
            </button>
            <button className="back" onClick={onExit}>
              Voltar às categorias
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
