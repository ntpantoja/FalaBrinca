"use client";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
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
  complete,
  nextDisabled,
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
  complete: boolean;
  /** Narração ainda tocando: "Próxima" espera a voz terminar. */
  nextDisabled?: boolean;
  onNext: () => void;
  paused: boolean;
  onPaused: (value: boolean) => void;
  feedback: string;
  finishLabel?: string;
}) {
  return (
    <section className="discovery-game">
      {/* Cabeçalho em uma linha só (pedido do Neto): voltar, título,
          rodada e pausa — o tabuleiro ganha o espaço e a "Próxima"
          fica visível sem rolar. */}
      <div className="kids-screen-header discovery-header">
        <button
          type="button"
          className="kids-back"
          aria-label="Sair da atividade"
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
        <button
          type="button"
          className="kids-back discovery-pause"
          aria-label="Fazer uma pausa"
          onClick={() => onPaused(true)}
        >
          <Pause />
        </button>
      </div>
      {children}
      <p className="discovery-feedback" role="status">
        <span aria-hidden="true">
          {complete ? "⭐" : feedback ? "🌿 💛" : "✨"}
        </span>{" "}
        <span className="discovery-feedback-text">
          {feedback || (complete ? "Atividade concluída." : "")}
        </span>
      </p>
      <button
        className="kids-action learned-action"
        disabled={!complete || paused || nextDisabled}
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
              Voltar às categorias
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
