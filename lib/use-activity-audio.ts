"use client";
import { useEffect, useRef, useState } from "react";
import { activityAudioPlayer } from "./activity-audio-player";

/**
 * Audio for one activity, with written support when sound fails.
 *
 * Two separate entry points, on purpose:
 * - speakInstruction(text): always text-to-speech, never discarded.
 * - speakWord(audioUrl, fallbackText, instruction?): plays the recorded
 *   word first; if the recording fails, falls back to TTS of the word.
 *   When an instruction is given, it is spoken (TTS) after the recording,
 *   so the instruction is never lost when a recording exists.
 *
 * Any TTS failure sets `audioError` to the text that could not be spoken,
 * so the UI can show it as visible text instead of silence.
 */
export function useActivityAudio(sound: boolean, volume = 1, rate = 0.8) {
  const player = useRef<HTMLAudioElement | null>(null);
  const version = useRef(0);
  const voices = useRef<SpeechSynthesisVoice[]>([]);
  const [audioError, setAudioError] = useState<string | null>(null);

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
    if (player.current) {
      player.current.onerror = null;
      player.current.onended = null;
      player.current.pause();
      player.current.removeAttribute("src");
      player.current.load();
      player.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  function speakTts(text: string, current: number) {
    if (current !== version.current || !("speechSynthesis" in window)) {
      // No TTS available at all: surface the text instead of silence.
      if (current === version.current) setAudioError(text);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "pt-BR";
    const voice = voices.current.find(
      (v) => v.lang.toLowerCase() === "pt-br",
    );
    if (voice) utterance.voice = voice;
    utterance.volume = volume;
    utterance.rate = rate;
    utterance.onerror = () => {
      if (current === version.current) setAudioError(text);
    };
    window.speechSynthesis.speak(utterance);
  }

  function speakInstruction(text: string) {
    stop();
    setAudioError(null);
    if (!sound) return;
    speakTts(text, version.current);
  }

  function speakWord(
    audioUrl: string | undefined,
    fallbackText: string,
    instruction?: string,
  ) {
    stop();
    setAudioError(null);
    if (!sound) return;
    const current = version.current;
    if (!audioUrl) {
      // No recording: speak the word and the instruction, in that order.
      speakTts(fallbackText, current);
      if (instruction) speakTts(instruction, current);
      return;
    }
    const audio = activityAudioPlayer();
    player.current = audio;
    audio.src = audioUrl;
    audio.volume = volume;
    // Recorded audio follows the same speed setting as the voice.
    audio.playbackRate = rate;
    let failed = false;
    const fail = () => {
      if (failed) return;
      failed = true;
      speakTts(fallbackText, current);
      if (instruction) speakTts(instruction, current);
    };
    audio.onerror = fail;
    audio.onended = () => {
      if (current !== version.current) return;
      if (instruction) speakTts(instruction, current);
    };
    void audio.play().catch(fail);
  }

  /**
   * Backwards-compatible entry point for callers that pass one text with an
   * optional recording (components/activity.tsx). The recording is tried
   * first; the text is spoken by TTS only if the recording fails, so the
   * instruction is never discarded silently.
   */
  function speak(text: string, audioUrl?: string) {
    if (audioUrl) speakWord(audioUrl, text);
    else speakInstruction(text);
  }

  useEffect(() => stop, []);
  useEffect(() => {
    if (!sound) stop();
  }, [sound]);
  return { speak, speakInstruction, speakWord, audioError, stop };
}
