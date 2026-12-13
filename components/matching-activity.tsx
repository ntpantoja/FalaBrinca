"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Mic, Pause, Play } from "lucide-react";
import type { Adventure, ActivityContent, Choice } from "../lib/catalog";
import { useActivityAudio } from "../lib/use-activity-audio";
import { audioPhrases } from "../lib/audio-phrases";
import { Picture } from "./picture";
import { categories } from "../lib/content-validation";
type Props = {
  adventure: Adventure;
  content: ActivityContent;
  sound: boolean;
  voiceSettings: { volume: number; rate: number; showLabels?: boolean };
  onExit: () => void;
  onAttempt: (word: string, correct: boolean) => void;
  /** 1 estrela ao ligar todos os pares; chamada uma vez, no fim. */
  onWord: (word: Choice) => void;
  /** Regista cada figura ligada, sem estrela. */
  onWordPracticed?: (word: Choice) => void;
  onComplete: () => void;
  finishLabel?: string;
  onPause: (value: boolean) => void;
};
const PAIR_COLORS = ["#e91e63", "#1e88c7", "#43a047", "#fb8c00"];
type Side = "from" | "to";
type Selected = { side: Side; name: string } | null;
type Line = { x1: number; y1: number; x2: number; y2: number; color: string };
/**
 * Ligar as figuras: 3 figuras de um lado, 3 destinos embaralhados do
 * outro. A criança toca numa figura (ouve o nome) e depois no destino;
 * ao acertar, uma linha colorida liga o par e a voz fala a relação
 * ("A abelha faz o mel!"). Também aceita começar pelo destino.
 * Erro é gentil: convida a olhar de novo, sem punição e sem elogio.
 */
export function MatchingActivity({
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
  const pairs = round.matchPairs ?? [];
  // Destinos embaralhados de forma estável (rotação), nunca já alinhados.
  const [destinations] = useState(() =>
    pairs.length > 1 ? [...pairs.slice(1), pairs[0]] : pairs,
  );
  const [linked, setLinked] = useState<string[]>([]);
  const [selected, setSelected] = useState<Selected>(null);
  const [wrongName, setWrongName] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [myTurn, setMyTurn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finished = useRef(false);
  const { speakInstruction, speakSequence, audioError, speaking, stop } =
    useActivityAudio(sound, voiceSettings.volume, voiceSettings.rate);
  const done = linked.length === pairs.length && pairs.length > 0;
  useEffect(() => {
    speakInstruction(round.prompt);
    return () => {
      timers.current.forEach(clearTimeout);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound]);
  // Linhas coloridas ligando os pares acertados, recalculadas no resize.
  useLayoutEffect(() => {
    function measure() {
      const board = boardRef.current;
      if (!board) return;
      const base = board.getBoundingClientRect();
      const next: Line[] = [];
      pairs.forEach((pair, i) => {
        if (!linked.includes(pair.from.name)) return;
        const a = cardRefs.current.get(`from:${pair.from.name}`);
        const b = cardRefs.current.get(`to:${pair.to.name}`);
        if (!a || !b) return;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        next.push({
          x1: ra.right - base.left,
          y1: ra.top + ra.height / 2 - base.top,
          x2: rb.left - base.left,
          y2: rb.top + rb.height / 2 - base.top,
          color: PAIR_COLORS[i % PAIR_COLORS.length],
        });
      });
      setLines(next);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked]);
  function pairOf(side: Side, name: string) {
    return pairs.find((p) =>
      side === "from" ? p.from.name === name : p.to.name === name,
    );
  }
  function select(side: Side, choice: Choice) {
    if (paused || done) return;
    const pair = pairOf(side, choice.name);
    if (!pair || linked.includes(pair.from.name)) return;
    if (!selected || selected.side === side) {
      setSelected({ side, name: choice.name });
      setWrongName(null);
      setFeedback(
        side === "from"
          ? "Agora toque no lugar dela."
          : "Agora toque na figura que combina.",
      );
      speakSequence([{ word: choice.name, audioUrl: choice.audio_url }]);
      return;
    }
    const fromName = side === "from" ? choice.name : selected.name;
    const toName = side === "to" ? choice.name : selected.name;
    const target = pairs.find((p) => p.from.name === fromName);
    if (!target || target.to.name !== toName) {
      onAttempt(fromName, false);
      setWrongName(choice.name);
      setFeedback("Vamos olhar de novo? Qual figura combina?");
      speakInstruction(audioPhrases.matchingWrong);
      timers.current.push(setTimeout(() => setWrongName(null), 650));
      return;
    }
    onAttempt(target.from.name, true);
    onWordPracticed?.(target.from);
    setLinked((current) => [...current, target.from.name]);
    setSelected(null);
    setWrongName(null);
    // Sem elogio: a frase de relação confirma o par.
    setFeedback(target.phrase);
    speakInstruction(target.phrase);
  }
  function finish() {
    if (finished.current || !done) return;
    finished.current = true;
    timers.current.forEach(clearTimeout);
    stop();
    onWord(pairs[pairs.length - 1].from);
    onComplete();
  }
  function card(side: Side, choice: Choice) {
    const pair = pairOf(side, choice.name);
    const isLinked = !!pair && linked.includes(pair.from.name);
    const pairIndex = pair ? pairs.indexOf(pair) : 0;
    const color = PAIR_COLORS[pairIndex % PAIR_COLORS.length];
    const isSelected = selected?.side === side && selected.name === choice.name;
    return (
      <button
        key={`${side}:${choice.name}`}
        ref={(el) => {
          if (el) cardRefs.current.set(`${side}:${choice.name}`, el);
        }}
        aria-label={choice.name}
        aria-pressed={isSelected}
        disabled={paused || speaking || isLinked || done}
        onClick={() => select(side, choice)}
        className={`matching-card${isSelected ? " selected" : ""}${isLinked ? " linked" : ""}${wrongName === choice.name ? " wrong" : ""}`}
        style={isLinked || isSelected ? { borderColor: color } : undefined}
      >
        <Picture choice={choice} />
        <small>{choice.name}</small>
        {isLinked && (
          <span className="word-success-check" style={{ background: color }}>
            <Check />
          </span>
        )}
      </button>
    );
  }
  return (
    <section className="matching-activity">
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
          {linked.length} de {pairs.length} pares
        </span>
      </div>
      <h2 className="scene-question">{round.prompt}</h2>
      <div className="matching-board" ref={boardRef}>
        <svg className="matching-lines" aria-hidden="true">
          {lines.map((line, i) => (
            <path
              key={i}
              d={`M ${line.x1} ${line.y1} C ${(line.x1 + line.x2) / 2} ${line.y1}, ${(line.x1 + line.x2) / 2} ${line.y2}, ${line.x2} ${line.y2}`}
              fill="none"
              stroke={line.color}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray="1 10"
            />
          ))}
        </svg>
        <div className="matching-column" role="group" aria-label="Figuras">
          {pairs.map((pair) => card("from", pair.from))}
        </div>
        <div className="matching-column" role="group" aria-label="Destinos">
          {destinations.map((pair) => card("to", pair.to))}
        </div>
      </div>
      <div className="word-controls">
        <button
          className={`word-mic ${myTurn ? "my-turn" : ""}`}
          aria-label="Minha vez de falar, sem gravação"
          disabled={speaking}
          onClick={() => {
            setMyTurn(true);
            speakInstruction(
              done
                ? audioPhrases.matchingYourTurn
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
              : "Toque numa figura e depois no lugar dela.")}
      </p>
      <button
        className="kids-action learned-action"
        disabled={!done || speaking}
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
