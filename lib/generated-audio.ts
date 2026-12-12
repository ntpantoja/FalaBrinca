import manifest from "./audio-manifest.json";

/**
 * Áudios profissionais pré-gerados (voz feminina pt-BR, ritmo lento),
 * hospedados no bucket público activity-audio do Supabase Storage
 * (prefixo generated/) e mapeados em lib/audio-manifest.json por
 * scripts/generate-audio.ts. Chaves: "word:<texto>" para a palavra no
 * formato inteiro-sílabas-inteiro e "phrase:<texto>" para frases.
 * Sem arquivo no manifesto, o app volta para a voz do aparelho.
 */
const audioManifest = manifest as Record<string, string>;

/** Normaliza para a chave do manifesto: minúsculas, espaços únicos, sem pontuação final. */
export function normalizeAudioText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.?!…]+$/u, "");
}

export function wordAudioKey(name: string): string {
  return `word:${normalizeAudioText(name)}`;
}

export function phraseAudioKey(text: string): string {
  return `phrase:${normalizeAudioText(text)}`;
}

/** MP3 gerado da palavra (inteiro-sílabas-inteiro), se existir. */
export function generatedWordAudio(name: string): string | undefined {
  return audioManifest[wordAudioKey(name)];
}

/** MP3 gerado da frase, se existir. */
export function generatedPhraseAudio(text: string): string | undefined {
  return audioManifest[phraseAudioKey(text)];
}
