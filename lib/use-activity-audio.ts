"use client";
import { useEffect, useRef, useState } from "react";
import { activityAudioPlayer } from "./activity-audio-player";
import { generatedPhraseAudio, generatedWordAudio } from "./generated-audio";
import { spokenWordForm } from "./syllables";
import {
  AUDIO_START_TIMEOUT_MS,
  TTS_START_TIMEOUT_MS,
  audioWaitMs,
  ttsWaitMs,
} from "./narration-gate";

/**
 * Áudio de uma atividade, com apoio escrito quando o som falha.
 *
 * Ordem de preferência de cada trecho falado:
 * 1. Gravação manual do admin (audioUrl da figura), quando existir.
 * 2. MP3 profissional pré-gerado (Supabase Storage, ver lib/generated-audio.ts):
 *    palavra no formato inteiro-sílabas-inteiro, frases em ritmo lento.
 * 3. Voz do aparelho (speechSynthesis), para textos novos/editados que
 *    ainda não têm arquivo gerado.
 *
 * Velocidade: os arquivos gerados já nascem lentos (equivalente ao ajuste
 * "Devagar", rate 0.8), então o playbackRate deles é rate/0.8 — no padrão
 * fica 1, sem distorcer; "Bem devagar" (0.6) vira 0.75 e "Natural" (1)
 * vira 1.25. Gravação manual e voz do aparelho seguem o rate direto.
 *
 * Se tudo falhar, `audioError` recebe o texto para a tela mostrar.
 *
 * `speaking` fica true enquanto a narração toca: as telas usam isso para
 * só habilitar o botão "Próxima" depois que a voz termina (pedido do
 * Neto — senão a criança pula sem ouvir). Erro de áudio libera o botão:
 * cada trecho tem timeout de segurança (não começou a tocar em poucos
 * segundos, ou passou da duração esperada), então a criança nunca fica
 * travada esperando um som que não vem.
 */
export type SpeakPart = { text: string } | { word: string; audioUrl?: string };

export function useActivityAudio(sound: boolean, volume = 1, rate = 0.8) {
  const player = useRef<HTMLAudioElement | null>(null);
  const version = useRef(0);
  const settle = useRef<(() => void) | null>(null);
  const voices = useRef<SpeechSynthesisVoice[]>([]);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // Voices often load after the first call; re-pick pt-BR when they arrive.
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refresh = () => {
      voices.current = window.speechSynthesis.getVoices();
    };
    refresh();
    window.speechSynthesis.addEventListener("voiceschanged", refresh);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", refresh);
  }, []);

  function stop() {
    version.current++;
    settle.current?.();
    settle.current = null;
    setSpeaking(false);
    if (player.current) {
      player.current.onerror = null;
      player.current.onended = null;
      player.current.onplaying = null;
      player.current.onloadedmetadata = null;
      player.current.pause();
      player.current.removeAttribute("src");
      player.current.load();
      player.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  /** Toca um arquivo; resolve true se terminou, false se falhou/parou. */
  function playFile(
    url: string,
    playbackRate: number,
    current: number,
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (current !== version.current) return resolve(false);
      const audio = activityAudioPlayer();
      player.current = audio;
      let done = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (settle.current === stopResolve) settle.current = null;
        resolve(ok && current === version.current);
      };
      const stopResolve = () => finish(false);
      settle.current = stopResolve;
      // Segurança: arquivo que não começa (rede travada) ou não termina
      // não pode prender o botão "Próxima" — falha e cai para a voz do
      // aparelho, que também tem o próprio prazo.
      const failStuck = () => {
        audio.pause();
        finish(false);
      };
      timer = setTimeout(failStuck, AUDIO_START_TIMEOUT_MS);
      audio.onplaying = () => {
        clearTimeout(timer);
        timer = setTimeout(
          failStuck,
          audioWaitMs(audio.duration, playbackRate),
        );
      };
      audio.onerror = () => finish(false);
      audio.onended = () => finish(true);
      audio.src = url;
      audio.volume = volume;
      audio.playbackRate = playbackRate;
      void audio.play().catch(() => finish(false));
    });
  }

  /** Fala com a voz do aparelho; resolve true se falou, false se falhou. */
  function speakTts(text: string, current: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (current !== version.current || !("speechSynthesis" in window))
        return resolve(false);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "pt-BR";
      const voice = voices.current.find(
        (v) => v.lang.toLowerCase() === "pt-br",
      );
      if (voice) utterance.voice = voice;
      utterance.volume = volume;
      utterance.rate = rate;
      let done = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (settle.current === stopResolve) settle.current = null;
        resolve(ok && current === version.current);
      };
      const stopResolve = () => finish(false);
      settle.current = stopResolve;
      // Segurança igual à do arquivo: voz que não começa ou não termina
      // libera a tela em vez de prender o botão "Próxima".
      const failStuck = () => {
        window.speechSynthesis.cancel();
        finish(false);
      };
      timer = setTimeout(failStuck, TTS_START_TIMEOUT_MS);
      utterance.onstart = () => {
        clearTimeout(timer);
        timer = setTimeout(failStuck, ttsWaitMs(text));
      };
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);
      window.speechSynthesis.speak(utterance);
    });
  }

  async function speakPart(part: SpeakPart, current: number) {
    if ("text" in part) {
      const file = generatedPhraseAudio(part.text);
      if (file && (await playFile(file, rate / 0.8, current))) return;
      if (current !== version.current) return;
      if (!(await speakTts(part.text, current)) && current === version.current)
        setAudioError(part.text);
      return;
    }
    // Palavra: gravação manual vence; depois o MP3 gerado; por fim a voz
    // do aparelho, já no formato inteiro-sílabas-inteiro quando conhecido.
    if (part.audioUrl && (await playFile(part.audioUrl, rate, current))) return;
    if (current !== version.current) return;
    const file = generatedWordAudio(part.word);
    if (file && (await playFile(file, rate / 0.8, current))) return;
    if (current !== version.current) return;
    const spoken = spokenWordForm(part.word);
    if (!(await speakTts(spoken, current)) && current === version.current)
      setAudioError(part.word);
  }

  function speakSequence(parts: SpeakPart[]) {
    stop();
    setAudioError(null);
    if (!sound || parts.length === 0) return;
    const current = version.current;
    setSpeaking(true);
    void (async () => {
      try {
        for (const part of parts) {
          if (current !== version.current) return;
          await speakPart(part, current);
        }
      } finally {
        // Só a narração vigente libera o botão; uma nova já assumiu o
        // estado (e o stop() dela também desliga antes de religar).
        if (current === version.current) setSpeaking(false);
      }
    })();
  }

  function speakInstruction(text: string) {
    speakSequence([{ text }]);
  }

  function speakWord(
    audioUrl: string | undefined,
    fallbackText: string,
    instruction?: string,
  ) {
    speakSequence([
      { word: fallbackText, audioUrl },
      ...(instruction ? [{ text: instruction } as SpeakPart] : []),
    ]);
  }

  /** Compatível com chamadores antigos: frase, com gravação opcional da palavra. */
  function speak(text: string, audioUrl?: string) {
    if (audioUrl) speakWord(audioUrl, text);
    else speakInstruction(text);
  }

  useEffect(() => stop, []);
  useEffect(() => {
    if (!sound) stop();
  }, [sound]);
  return {
    speak,
    speakInstruction,
    speakWord,
    speakSequence,
    audioError,
    speaking,
    stop,
  };
}
