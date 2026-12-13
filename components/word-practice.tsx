"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Mic, Pause, Play, Check } from "lucide-react";
import type { Adventure, ActivityContent, Choice } from "../lib/catalog";
import { useActivityAudio } from "../lib/use-activity-audio";
import { audioPhrases } from "../lib/audio-phrases";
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
  // Estado (não ref): a estrela só aparece depois de praticar (E9).
  const [practiced, setPracticed] = useState<Set<number>>(new Set());
  // Trava contra onComplete() duplo, como em memória/quebra-cabeça (E5).
  const advancing = useRef(false);
  const round = content.rounds[step];
  const target = round.choices.find((c) => c.name === round.answer)!;
  const {
    speakInstruction,
    speakWord,
    speakSequence,
    audioError,
    speaking,
    stop,
  } = useActivityAudio(sound, settings.volume, settings.rate);
  useEffect(() => {
    speakWord(target.audio_url, round.answer, audioPhrases.wordInstruction);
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
      setFeedback("Figura encontrada.");
      // Sem elogio: só repete a palavra (inteiro-sílabas-inteiro).
      speakWord(target.audio_url, round.answer);
    } else {
      setStage("retry");
      setFeedback("Vamos tentar de novo?");
      speakInstruction(audioPhrases.tryAnotherFigure);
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
    go(step + 1);
  }
  useEffect(() => {
    advancing.current = false;
  }, [step]);
  return (
    <section className="word-practice">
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
        {content.rounds.length > 1 && (
          <span className="word-counter">
            Rodada {step + 1} de {content.rounds.length}
          </span>
        )}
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
          type="button"
          className="kids-back"
          aria-label="Palavra anterior"
          disabled={step === 0}
          onClick={() => go(step - 1)}
        >
          <ArrowLeft size={21} />
        </button>
        <button
          className={`word-mic ${myTurn ? "my-turn" : ""}`}
          aria-label="Minha vez de repetir, sem gravação"
          disabled={speaking}
          onClick={() => {
            setMyTurn(true);
            speakSequence([
              { text: audioPhrases.yourTurn },
              { word: round.answer, audioUrl: target.audio_url },
              { text: audioPhrases.notRecording },
            ]);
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
              : "Repita e escolha abaixo o desenho igual ao de cima.")}
      </p>
      <button
        className={`kids-action learned-action${stage === "retry" ? " retry-action" : ""}`}
        disabled={stage !== "success" || speaking}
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
