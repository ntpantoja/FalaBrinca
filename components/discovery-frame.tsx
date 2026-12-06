"use client";
import { ArrowLeft, ArrowRight, Pause, Play, Volume2 } from "lucide-react";
import type { ReactNode } from "react";
import type { Adventure, ActivityContent, Choice } from "../lib/catalog";
import { categories } from "../lib/content-validation";
export type DiscoveryProps = {
  adventure: Adventure;
  content: ActivityContent;
  sound: boolean;
  voiceSettings: { volume: number; rate: number; showLabels?: boolean };
  onExit: () => void;
  onAttempt: (word: string, correct: boolean) => void;
  onWord: (word: Choice) => void;
  /** Regista a palavra na primeira seleção correta, sem estrela. */
  onWordPracticed?: (word: Choice) => void;
  onComplete: () => void;
  finishLabel?: string;
  onPause: (value: boolean) => void;
};
export function DiscoveryFrame({
  adventure,
  step,
  count,
  sound,
  children,
  onExit,
  onListen,
  complete,
  onNext,
  paused,
  onPaused,
  feedback,
  finishLabel,
}: {
  adventure: Adventure;
  step: number;
  count: number;
  sound: boolean;
  children: ReactNode;
  onExit: () => void;
  onListen: () => void;
  complete: boolean;
  onNext: () => void;
  paused: boolean;
  onPaused: (value: boolean) => void;
  feedback: string;
  finishLabel?: string;
}) {
  return (
    <section className="discovery-game">
      <div className="kids-screen-header">
        <button
          className="kids-back"
          aria-label="Voltar às atividades"
          onClick={onExit}
        >
          <ArrowLeft />
        </button>
        <h1>
          {adventure.kind === "puzzle" ? "🧩" : "🃏"}{" "}
          {categories[adventure.category]}
        </h1>
        {count > 1 && (
          <span className="word-counter">
            Rodada {step + 1} de {count}
          </span>
        )}
      </div>
      <div className="discovery-tools">
        <button
          className="word-listen"
          disabled={!sound || paused}
          aria-label="Ouvir a brincadeira"
          onClick={onListen}
        >
          <Volume2 />
          <span>Ouvir</span>
        </button>
        <span aria-hidden="true">
          {complete
            ? "🌟 🎉 🌟"
            : adventure.kind === "puzzle"
              ? "👆 🧩 → 🖼️"
              : "👀 🃏 🃏"}
        </span>
        <button
          className="kids-back"
          aria-label="Fazer uma pausa"
          onClick={() => onPaused(true)}
        >
          <Pause />
        </button>
      </div>
      {children}
      <p className="discovery-feedback" role="status">
        <span aria-hidden="true">
          {complete ? "🎉" : feedback ? "🌿 💛" : "✨"}
        </span>{" "}
        <span className="discovery-feedback-text">
          {feedback || (complete ? "Você conseguiu!" : "")}
        </span>
      </p>
      <button
        className="kids-action learned-action"
        disabled={!complete || paused}
        aria-label={
          step === count - 1
            ? (finishLabel ?? "Ganhar minhas estrelas")
            : "Próxima descoberta"
        }
        onClick={onNext}
      >
        {step === count - 1 ? (
          <span>{finishLabel ?? "Ganhar minhas estrelas"}</span>
        ) : (
          <>
            <span>Próxima</span>
            <ArrowRight size={30} />
          </>
        )}
      </button>
      {paused && (
        <div className="modal-backdrop">
          <section
            className="modal pause-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Pausa na brincadeira"
          >
            <span className="pause-art" aria-hidden="true">
              🌿 💧
            </span>
            <h2>Vamos descansar um pouquinho?</h2>
            <p>A atividade espera por você.</p>
            <button
              className="kids-action purple-action"
              aria-label="Continuar a aventura"
              autoFocus
              onClick={() => onPaused(false)}
            >
              <Play />
              Continuar
            </button>
            <button className="back" onClick={onExit}>
              Voltar às atividades
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
