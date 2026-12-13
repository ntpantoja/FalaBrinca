"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Mic, Pause, Play } from "lucide-react";
import type { Adventure, ActivityContent, Choice } from "../lib/catalog";
import { useActivityAudio } from "../lib/use-activity-audio";
import {
  audioPhrases,
  confirmationPhrase,
  yourTurnSaying,
} from "../lib/audio-phrases";
import { Picture } from "./picture";
import { categories } from "../lib/content-validation";
type Props = {
  adventure: Adventure;
  content: ActivityContent;
  sound: boolean;
  voiceSettings: { volume: number; rate: number; showLabels?: boolean };
  onExit: () => void;
  onAttempt: (word: string, correct: boolean) => void;
  /** 1 estrela ao concluir a cena; chamada uma vez, no fim. */
  onWord: (word: Choice) => void;
  /** Regista a palavra de cada resposta certa, sem estrela. */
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
/**
 * Cena: uma imagem grande e várias perguntas sobre ela, uma de cada vez
 * (quem / o quê / onde / preferência ou emoção). A cena fica na tela o
 * tempo todo; só a pergunta e as opções mudam.
 */
export function SceneActivity({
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
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState<"select" | "retry" | "success">("select");
  const [choices, setChoices] = useState<Choice[]>(() =>
    shuffledChoices(content.rounds[0].choices),
  );
  const [chosen, setChosen] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [myTurn, setMyTurn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const advancing = useRef(false);
  const lastCorrect = useRef<Choice | null>(null);
  const round = content.rounds[step];
  const target = round.choices.find((c) => c.name === round.answer)!;
  const { speakInstruction, audioError, speaking, stop } = useActivityAudio(
    sound,
    voiceSettings.volume,
    voiceSettings.rate,
  );
  useEffect(() => {
    speakInstruction(round.prompt);
    return stop;
  }, [step, sound]);
  function select(choice: Choice) {
    if (paused || stage === "success") return;
    // Pergunta de preferência: qualquer resposta vale, sem erro.
    const correct = round.anyAnswer || choice.name === round.answer;
    if (!round.anyAnswer) onAttempt(round.answer, correct);
    if (correct) {
      setChosen(choice.name);
      setStage("success");
      // Sem elogio: confirma só o conteúdo da resposta.
      if (round.anyAnswer) {
        setFeedback(confirmationPhrase(choice.name));
        speakInstruction(confirmationPhrase(choice.name));
      } else {
        lastCorrect.current = target;
        onWordPracticed?.(target);
        setFeedback(confirmationPhrase(target.name));
        speakInstruction(confirmationPhrase(target.name));
      }
    } else {
      setStage("retry");
      setFeedback("Vamos olhar a cena de novo?");
      speakInstruction(audioPhrases.lookSceneAgain);
    }
  }
  function next() {
    if (advancing.current || stage !== "success") return;
    advancing.current = true;
    if (step === content.rounds.length - 1) {
      // 1 estrela por cena concluída (regra única de contagem).
      onWord(lastCorrect.current ?? target);
      onComplete();
      return;
    }
    const index = step + 1;
    setStep(index);
    setStage("select");
    setChoices(shuffledChoices(content.rounds[index].choices));
    setChosen(null);
    setFeedback("");
    setMyTurn(false);
  }
  useEffect(() => {
    advancing.current = false;
  }, [step]);
  return (
    <section className="scene-activity">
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
          Pergunta {step + 1} de {content.rounds.length}
        </span>
      </div>
      <div
        className="scene-card"
        role="img"
        aria-label={`Cena: ${adventure.title}`}
      >
        {round.scene_image_url && !sceneFailed ? (
          <img
            className="scene-image"
            src={round.scene_image_url}
            alt=""
            draggable={false}
            onError={() => setSceneFailed(true)}
          />
        ) : (
          <span aria-hidden="true">{round.scene}</span>
        )}
        {stage === "success" && (
          <span className="word-success-check">
            <Check />
          </span>
        )}
      </div>
      <h2 className="scene-question">{round.prompt}</h2>
      <div
        className="scene-choice-grid"
        role="group"
        aria-label="Escolha uma figura"
      >
        {choices.map((choice) => (
          <button
            key={choice.name}
            aria-label={choice.name}
            disabled={paused || stage === "success"}
            onClick={() => select(choice)}
            className={`scene-choice${stage === "success" && chosen === choice.name ? " chosen" : ""}`}
          >
            <Picture choice={choice} />
            <small>{choice.name}</small>
          </button>
        ))}
      </div>
      <div className="word-controls">
        <button
          className={`word-mic ${myTurn ? "my-turn" : ""}`}
          aria-label="Minha vez de falar, sem gravação"
          disabled={speaking}
          onClick={() => {
            setMyTurn(true);
            speakInstruction(
              stage === "success" && chosen
                ? yourTurnSaying(chosen)
                : audioPhrases.yourTurnNotRecording,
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
              : "Olhe a cena e toque na figura certa.")}
      </p>
      <button
        className={`kids-action learned-action${stage === "retry" ? " retry-action" : ""}`}
        disabled={stage !== "success" || speaking}
        aria-label={
          step === content.rounds.length - 1
            ? (finishLabel ?? "Ganhar minha estrela")
            : "Próxima pergunta"
        }
        onClick={next}
      >
        <span>
          {step === content.rounds.length - 1
            ? (finishLabel ?? "Ganhar estrela ⭐")
            : "Próxima"}
        </span>
        <ArrowRight size={32} aria-hidden="true" />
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
