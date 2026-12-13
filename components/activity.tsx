"use client";
import { useEffect, useRef, useState } from "react";
import type { ActivityContent, Adventure, Choice } from "../lib/catalog";
import { sequencePictures } from "../lib/pictures";
import { useActivityAudio } from "../lib/use-activity-audio";
import { audioPhrases, sentencePhrase, wordPhrase } from "../lib/audio-phrases";
import { Picture } from "./picture";
import { Mic } from "lucide-react";
export function Activity({
  adventure,
  content,
  sound,
  onExit,
  onComplete,
  onWord,
  onWordPracticed,
  finishLabel,
  onAttempt,
  onPause,
  voiceSettings,
}: {
  adventure: Adventure;
  content: ActivityContent;
  sound: boolean;
  onExit: () => void;
  onComplete: () => void;
  /** 1 estrela por rodada concluída (regra única); chamada em next(). */
  onWord?: (word: Choice) => void;
  /** Regista a palavra na primeira seleção correta, sem estrela. */
  onWordPracticed?: (word: Choice) => void;
  finishLabel?: string;
  onAttempt?: (word: string, correct: boolean) => void;
  onPause?: (value: boolean) => void;
  voiceSettings?: { rate: number; volume: number };
}) {
  const [step, setStep] = useState(0);
  const [correct, setCorrect] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [hint, setHint] = useState(false);
  const [selecting, setSelecting] = useState(
    adventure.difficulty !== "beginner",
  );
  const finished = useRef(false);
  const round = content.rounds[step];
  const count = content.rounds.length;
  const sentence = !!round.words || !!round.sequence;
  const sequence =
    round.sequence ?? (sentence ? sequencePictures(round.words!) : []);
  const choices = sentence
    ? [...sequence.slice(1), sequence[0]]
    : round.choices;
  const { speakInstruction, speakWord, speakSequence, speaking, stop } =
    useActivityAudio(
      sound,
      voiceSettings?.volume ?? 1,
      voiceSettings?.rate ?? 0.8,
    );
  const targetAudio = round.choices.find(
    (c) => c.name === round.answer,
  )?.audio_url;
  useEffect(() => {
    if (sentence)
      speakSequence([
        { text: audioPhrases.sentenceIntro },
        { text: sentencePhrase(round.answer) },
        { text: audioPhrases.sentenceOrder },
      ]);
    else if (adventure.difficulty === "beginner")
      speakWord(targetAudio, round.answer, audioPhrases.repeatWithMe);
    else speakInstruction(round.prompt);
    return stop;
  }, [step, sound]);
  const targetChoice = round.choices.find((c) => c.name === round.answer) ?? {
    name: round.answer,
    emoji: adventure.emoji,
  };
  function choose(name: string) {
    if (correct || paused) return;
    onAttempt?.(
      round.answer,
      sentence ? name === sequence[words.length].name : name === round.answer,
    );
    if (sentence) {
      if (name !== sequence[words.length].name) {
        setFeedback("Vamos tentar outra figura.");
        speakInstruction(audioPhrases.storyWrong);
        return;
      }
      const next = [...words, name];
      setWords(next);
      if (next.length === sequence.length) {
        setCorrect(true);
        // A palavra conta como praticada na primeira seleção correta.
        onWordPracticed?.(targetChoice);
        setFeedback("Frase montada.");
        // Sem elogio: frase inteira narrada para ouvir e repetir.
        speakSequence([
          { text: sentencePhrase(round.answer) },
          { text: audioPhrases.yourTurn },
        ]);
      } else {
        // Cada toque fala a palavra escolhida ("Eu." "Quero." ...).
        setFeedback("Qual palavra vem agora?");
        speakInstruction(wordPhrase(name));
      }
    } else if (name === round.answer) {
      setCorrect(true);
      // A palavra conta como praticada na primeira seleção correta.
      onWordPracticed?.(targetChoice);
      setFeedback("Figura encontrada.");
      // Sem elogio: só repete a palavra (inteiro-sílabas-inteiro).
      speakWord(targetAudio, round.answer);
    } else {
      setFeedback("Vamos tentar de novo.");
      speakInstruction(audioPhrases.tryAgainAdult);
    }
  }
  function next() {
    // 1 estrela por rodada concluída com acerto (regra única) — nunca
    // +N estrelas com 0 palavras. A última rodada usa a trava finished.
    if (step === count - 1) {
      if (!finished.current) {
        finished.current = true;
        onWord?.(targetChoice);
        onComplete();
      }
      return;
    }
    onWord?.(targetChoice);
    setStep((n) => n + 1);
    setCorrect(false);
    setFeedback("");
    setWords([]);
    setHint(false);
    setSelecting(adventure.difficulty !== "beginner");
  }
  return (
    <section className="game picture-game">
      <div className="game-top">
        <button
          className="round-tool"
          aria-label="Sair da atividade"
          onClick={onExit}
        >
          ←
        </button>
        <div
          className="round-dots"
          aria-label={`Rodada ${step + 1} de ${count}`}
        >
          {content.rounds.map((_, i) => (
            <span
              key={i}
              className={i < step ? "done" : i === step ? "current" : ""}
            />
          ))}
        </div>
        <button
          className="round-tool"
          aria-label="Fazer uma pausa"
          onClick={() => {
            setPaused(true);
            onPause?.(true);
            stop();
          }}
        >
          Ⅱ
        </button>
      </div>
      {count > 1 && (
        <span className="round-counter">
          Rodada {step + 1} de {count}
        </span>
      )}
      <h1 className="sr-only">{round.prompt}</h1>
      <div className="picture-prompt">
        <div
          className="picture-bubble"
          aria-label={sentence ? "História para montar" : round.prompt}
        >
          {sentence
            ? round.scene
            : round.scene || <Picture choice={targetChoice} />}
          {!sentence && selecting && (
            <span className="picture-question">?</span>
          )}
        </div>
      </div>
      {sentence && (
        <div
          className="picture-sequence"
          aria-label="Sua história"
          aria-live="polite"
        >
          {sequence.map((piece, i) => (
            <div
              key={piece.name}
              className={words[i] ? "sequence-slot filled" : "sequence-slot"}
              aria-label={
                words[i] ? piece.name.split(":").pop() : `Espaço ${i + 1}`
              }
            >
              <span>{words[i] || hint ? <Picture choice={piece} /> : "?"}</span>
              {i < sequence.length - 1 && <b aria-hidden="true">→</b>}
            </div>
          ))}
        </div>
      )}
      {!selecting && (
        <div className="repeat-invitation">
          <span aria-hidden="true">👂 → 💬</span>
          <button
            className="primary picture-next"
            aria-label="Ir para a seleção da figura"
            disabled={speaking}
            onClick={() => {
              setSelecting(true);
              speakWord(targetAudio, round.answer, audioPhrases.findSameFigure);
            }}
          >
            👆
          </button>
        </div>
      )}
      {selecting && (
        <div
          className={
            sentence
              ? "picture-options sequence-options"
              : "choices picture-options"
          }
        >
          {choices.map((choice) => (
            <button
              key={choice.name}
              aria-label={sentence ? choice.name.split(":").pop() : choice.name}
              disabled={correct || words.includes(choice.name) || paused || speaking}
              onClick={() => choose(choice.name)}
              className={
                (correct && !sentence && choice.name === round.answer) ||
                (hint && !sentence && choice.name === round.answer)
                  ? "chosen"
                  : ""
              }
            >
              <Picture choice={choice} />
            </button>
          ))}
        </div>
      )}
      <div className="picture-feedback" aria-live="polite">
        <span aria-hidden="true">
          {correct ? "⭐" : feedback ? "🌿 💛" : "✦ ✦ ✦"}
        </span>
        <span className="picture-feedback-text">{feedback}</span>
      </div>
      <div className="game-actions">
        {!correct && selecting && (
          <button
            className="round-tool"
            aria-label="Uma ajudinha"
            onClick={() => {
              setHint((value) => !value);
              if (sentence) speakInstruction(sentencePhrase(round.answer));
              else speakWord(targetAudio, round.answer);
            }}
          >
            💡
          </button>
        )}
        {sentence && !correct && (
          <button
            className="round-tool"
            aria-label="Recomeçar a história"
            onClick={() => {
              setWords([]);
              setFeedback("");
              speakInstruction(audioPhrases.storyRestart);
            }}
          >
            ↺
          </button>
        )}
        {sentence && correct && (
          <button
            className="round-tool"
            aria-label="Agora é sua vez de falar a frase"
            disabled={speaking}
            onClick={() =>
              speakSequence([
                { text: audioPhrases.yourTurn },
                { text: sentencePhrase(round.answer) },
              ])
            }
          >
            <Mic size={28} />
          </button>
        )}
        {correct && (
          <button
            className="primary picture-next"
            disabled={speaking}
            aria-label={
              step === count - 1
                ? (finishLabel ?? "Ganhar minhas estrelas")
                : "Próxima descoberta"
            }
            onClick={next}
          >
            {step === count - 1 ? (
              <span>{finishLabel ?? "Ganhar estrelas"}</span>
            ) : (
              <>
                <span>Próxima</span>
                <span aria-hidden="true"> →</span>
              </>
            )}
          </button>
        )}
      </div>
      {paused && (
        <div className="modal-backdrop">
          <section
            className="modal pause-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Pausa na brincadeira"
          >
            <span className="pause-art">💧 🌿 🧘</span>
            <h2>Vamos descansar um pouquinho?</h2>
            <p>A atividade espera por você.</p>
            <button
              className="primary picture-next"
              aria-label="Continuar a aventura"
              autoFocus
              onClick={() => {
                setPaused(false);
                onPause?.(false);
              }}
            >
              <span aria-hidden="true">▶ </span>
              <span>Continuar</span>
            </button>
            <button
              className="round-tool"
              aria-label="Encerrar por agora"
              onClick={onExit}
            >
              ⌂
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
