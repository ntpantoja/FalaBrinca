/**
 * Prazos de segurança da narração (ver lib/use-activity-audio.ts).
 *
 * O botão "Próxima" só habilita depois que a voz termina de falar, para
 * a criança não pular sem ouvir. Estes prazos são a rede de segurança:
 * áudio que não começa ou não termina é dado como falho e libera a
 * tela, em vez de travar a criança esperando um som que não vem.
 */

/** Sem começar a tocar neste prazo, o arquivo é dado como falho. */
export const AUDIO_START_TIMEOUT_MS = 4000;
/** Margem depois da duração conhecida do arquivo. */
export const AUDIO_END_MARGIN_MS = 3000;
/** Teto de espera pelo fim de um trecho, mesmo sem duração conhecida. */
export const AUDIO_MAX_WAIT_MS = 45000;
/** Voz do aparelho que não começa neste prazo é dada como falha. */
export const TTS_START_TIMEOUT_MS = 1500;

/** Espera máxima pelo fim de um arquivo, a partir da duração dele. */
export function audioWaitMs(durationSeconds: number, playbackRate: number) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0)
    return AUDIO_MAX_WAIT_MS;
  const expected = (durationSeconds / Math.max(playbackRate, 0.1)) * 1000;
  return Math.min(expected + AUDIO_END_MARGIN_MS, AUDIO_MAX_WAIT_MS);
}

/** Espera máxima pela voz do aparelho, estimada pelo tamanho do texto. */
export function ttsWaitMs(text: string) {
  return Math.min(3000 + text.length * 160, 30000);
}
