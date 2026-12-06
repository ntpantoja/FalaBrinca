"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Volume2,
  Mic,
  Star,
  Lock,
  Pause,
  Play,
  Check,
} from "lucide-react";
import type { Adventure, ActivityContent, Choice } from "../lib/catalog";
import { useActivityAudio } from "../lib/use-activity-audio";
import { Picture } from "./picture";
import { categories } from "../lib/content-validation";
import type { PracticeData } from "../lib/practice-progress";
type Props = {
  adventure: Adventure;
  content: ActivityContent;
  settings: Pick<PracticeData, "volume" | "rate" | "showLabels">;
  sound: boolean;
  onExit: () => void;
  onAttempt: (word: string, correct: boolean) => void;
  onWord: (word: Choice) => void;
  /** Regista a palavra na primeira seleção correta, sem estrela. */
  onWordPracticed?: (word: Choice) => void;
  onComplete: () => void;
  finishLabel?: string;
  onPause: (value: boolean) => void;
};
function shuffledChoices(choices: Choice[]) {
  const shuffled = [...choices];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
export function WordPractice({
  adventure,
  content,
  settings,
  sound,
  onExit,
  onAttempt,
  onWord,
  onWordPracticed,
  onComplete,
  finishLabel,
  onPause,
}: Props) {
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState<"select" | "retry" | "success">("select");
  const [choices, setChoices] = useState<Choice[]>(() =>
    shuffledChoices(content.rounds[0].choices),
  );
  const [feedback, setFeedback] = useState("");
  const [myTurn, setMyTurn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [unlocked, setUnlocked] = useState(0);
  // Estado (não ref): a estrela só aparece depois de praticar (E9).
  const [practiced, setPracticed] = useState<Set<number>>(new Set());
  // Trava contra onComplete() duplo, como em memória/quebra-cabeça (E5).
  const advancing = useRef(false);
  const round = content.rounds[step];
  const target = round.choices.find((c) => c.name === round.answer)!;
  const { speakInstruction, speakWord, audioError, stop } =
    useActivityAudio(sound, settings.volume, settings.rate);
  useEffect(() => {
    speakWord(
      target.audio_url,
      round.answer,
      "Repita comigo. Agora escolha o desenho igual ao de cima.",
    );
    return stop;
  }, [step, sound]);
  function go(index: number) {
    setStep(index);
    setStage("select");
    setChoices(shuffledChoices(content.rounds[index].choices));
    setFeedback("");
    setMyTurn(false);
  }
  function select(choice: Choice) {
    if (paused || stage === "success") return;
    const correct = choice.name === round.answer;
    onAttempt(round.answer, correct);
    if (correct) {
      // A palavra conta como praticada na primeira seleção correta.
      if (!practiced.has(step)) {
        onWordPracticed?.(target);
        setPracticed((old) => new Set(old).add(step));
      }
      setStage("success");
      setFeedback("Isso! Você encontrou a figura.");
      speakWord(target.audio_url, round.answer, `Isso! ${round.answer}.`);
    } else {
      setStage("retry");
      setFeedback("Vamos tentar de novo?");
      speakInstruction("Vamos tentar outra figura, sem pressa.");
    }
  }
  function done() {
    if (advancing.current) return;
    advancing.current = true;
    // 1 estrela por rodada concluída com acerto (regra única).
    onWord(target);
    if (step === content.rounds.length - 1) {
      onComplete();
      return;
    }
    setUnlocked((n) => Math.max(n, step + 1));
    go(step + 1);
  }
  useEffect(() => {
    advancing.current = false;
  }, [step]);
  return (
    <section className="word-practice">
      <div className="kids-screen-header">
        <button
          className="kids-back"
          aria-label="Voltar às atividades"
          onClick={onExit}
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1>
            {adventure.emoji} {categories[adventure.category]}
          </h1>
        </div>
        {content.rounds.length > 1 && (
          <span className="word-counter">
            Rodada {step + 1} de {content.rounds.length}
          </span>
        )}
      </div>
      <div className="word-levels" aria-label="Palavras da atividade">
        {content.rounds.map((r, index) => (
          <button
            key={index}
            className={step === index ? "current" : ""}
            disabled={index > unlocked}
            aria-label={`Palavra ${index + 1}${index > unlocked ? ", bloqueada" : ""}`}
            onClick={() => go(index)}
          >
            {index > unlocked ? (
              <Lock size={20} />
            ) : (
              <span className="word-stars">
                {practiced.has(index) ? (
                  <Check size={23} />
                ) : (
                  <Star size={25} fill="#fcd651" />
                )}
              </span>
            )}
            <small>{index + 1}</small>
          </button>
        ))}
      </div>
      <div
        className={`word-hero-card ${stage === "success" ? "word-correct" : ""}`}
        role="img"
        aria-label={`Figura para imitar: ${round.answer}`}
      >
        <Picture choice={target} />
        {(settings.showLabels || !sound || audioError) && (
          <div className="word-caption">
            {round.answer.charAt(0) + round.answer.slice(1).toLowerCase()}
          </div>
        )}
        {stage === "success" && (
          <span className="word-success-check">
            <Check />
          </span>
        )}
      </div>
      <div className="word-selection">
        <h2 className="sr-only">Escolha o desenho igual: {round.answer}</h2>
        <div
          className="word-choice-grid"
          role="group"
          aria-label="Escolha entre três figuras"
        >
          {choices.map((choice) => (
            <button
              key={choice.name}
              aria-label={choice.name}
              disabled={paused || stage === "success"}
              onClick={() => select(choice)}
              className={`figure-answer${stage === "success" && choice.name === round.answer ? " chosen" : ""}`}
            >
              <Picture choice={choice} />
            </button>
          ))}
        </div>
      </div>
      <div className="word-controls">
        <button
          className="kids-back"
          aria-label="Palavra anterior"
          disabled={step === 0}
          onClick={() => go(step - 1)}
        >
          <ArrowLeft size={21} />
        </button>
        <button
          className="word-listen"
          aria-label="Ouvir a palavra"
          disabled={!sound}
          onClick={() =>
            speakWord(target.audio_url, round.answer, "Repita comigo.")
          }
        >
          <Volume2 size={29} />
          <span>Ouvir</span>
        </button>
        <button
          className={`word-mic ${myTurn ? "my-turn" : ""}`}
          aria-label="Minha vez de repetir, sem gravação"
          onClick={() => {
            setMyTurn(true);
            speakInstruction(
              `Agora é sua vez de falar: ${round.answer}. Não estamos gravando sua voz.`,
            );
          }}
        >
          <Mic size={32} />
        </button>
      </div>
      <p className="word-status" role="status">
        {audioError
          ? `Sem som agora: ${audioError}`
          : feedback ||
            (myTurn
              ? "Sua vez de falar. Não gravamos sua voz."
              : "Ouça, repita e escolha abaixo o desenho igual ao de cima.")}
      </p>
      <button
        className={`kids-action learned-action${stage === "retry" ? " retry-action" : ""}`}
        disabled={stage !== "success"}
        aria-label={finishLabel ?? "Pratiquei esta palavra!"}
        onClick={done}
      >
        <ArrowRight size={32} aria-hidden="true" />
        {finishLabel ?? (
          <>
            <span aria-hidden="true">⭐</span>
            <span>Pratiquei!</span>
          </>
        )}
      </button>
      <div className="word-footer">
        <button
          className="word-pause"
          aria-label="Fazer uma pausa"
          onClick={() => {
            setPaused(true);
            onPause(true);
            stop();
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
