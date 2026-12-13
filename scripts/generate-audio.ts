/**
 * Gera os áudios profissionais pré-gerados do FalaBrinca.
 *
 * Voz feminina acolhedora pt-BR, ritmo lento (decisão do Neto, 12/12/2026):
 * palavras em --speed 80 no formato inteiro-sílabas-inteiro
 * ("Maçã. Ma... çã. Maçã!"), frases em --speed 85.
 *
 * Uso:
 *   node --conditions=react-server --import tsx scripts/generate-audio.ts
 *   node --conditions=react-server --import tsx scripts/generate-audio.ts --dry-run
 *
 * - Um MP3 por texto único, nomeado por hash do conteúdo, gerado na pasta
 *   local public/audio/ (staging, fora do git) e hospedado no bucket
 *   público activity-audio do Supabase Storage, prefixo generated/.
 *   O manifesto guarda as URLs públicas do Storage.
 * - Retomável: arquivos existentes são pulados; rode de novo após falha.
 * - Re-codifica para 48 kbps mono (a voz continua clara e o total fica
 *   em ~11 MB para 453 arquivos).
 * - Ao final escreve lib/audio-manifest.json e apaga MP3s órfãos locais.
 * - Upload: com NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no
 *   ambiente, o script sobe os MP3s para generated/ (upsert). Sem as
 *   variáveis, ele só gera e avisa que o upload ficou pendente — suba os
 *   arquivos de public/audio/ para activity-audio/generated/ no painel
 *   do Supabase (Storage) antes de publicar o manifesto novo.
 * - Palavra nova no catálogo: adicione a separação em lib/syllables.ts e
 *   rode este script. Frase nova: adicione em lib/audio-phrases.ts (e use
 *   a constante no componente) e rode de novo.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { catalog } from "../lib/catalog";
import { allContent } from "../lib/activity-content";
import {
  audioPhrases,
  confirmationPhrase,
  sentencePhrase,
  sequenceMarker,
  wordPhrase,
  yourTurnSaying,
} from "../lib/audio-phrases";
import { phraseAudioKey, wordAudioKey } from "../lib/generated-audio";
import { spokenWordForm, syllables } from "../lib/syllables";

const VOICE = "avocado_v2:MAI_01_pt_br_4245240a";
const WORD_SPEED = 80;
const PHRASE_SPEED = 85;
const CONCURRENCY = 4;
const AUDIO_DIR = join(process.cwd(), "public", "audio");
const MANIFEST_PATH = join(process.cwd(), "lib", "audio-manifest.json");
const SUPABASE_URL = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://tmkujxsvchfgmhvvhvul.supabase.co"
).replace(/\/$/, "");
const STORAGE_PREFIX = "activity-audio/generated";
const publicAudioUrl = (file: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_PREFIX}/${file}`;

type Entry = { key: string; spoken: string; speed: number; file: string };

function collectEntries(): Entry[] {
  const byKey = new Map<string, { spoken: string; speed: number }>();
  const add = (key: string, spoken: string, speed: number) => {
    const existing = byKey.get(key);
    if (existing && existing.spoken !== spoken)
      throw new Error(`Textos diferentes para a mesma chave ${key}`);
    byKey.set(key, { spoken, speed });
  };

  for (const name of Object.keys(syllables))
    add(wordAudioKey(name), spokenWordForm(name), WORD_SPEED);

  const phrases = new Set<string>(Object.values(audioPhrases));
  const kindById = new Map(catalog.map((a) => [a.id, a.kind]));
  for (const [id, content] of Object.entries(allContent)) {
    const kind = kindById.get(id);
    for (const round of content.rounds) {
      if (
        kind === "association" ||
        kind === "scene" ||
        kind === "sequence" ||
        kind === "matching"
      )
        phrases.add(round.prompt);
      if (kind === "sequence" && round.stepPhrases) {
        round.stepPhrases.forEach((phrase, i) => {
          phrases.add(phrase);
          phrases.add(sequenceMarker(i, round.stepPhrases!.length));
        });
      }
      if (kind === "matching" && round.matchPairs)
        for (const pair of round.matchPairs) phrases.add(pair.phrase);
      if (kind === "sentence") {
        phrases.add(sentencePhrase(round.answer));
        // Cada toque na cartinha fala a palavra ("Eu." "Quero." ...).
        for (const word of round.words ?? []) phrases.add(wordPhrase(word));
      }
      if (kind === "scene")
        for (const choice of round.choices) {
          phrases.add(confirmationPhrase(choice.name));
          phrases.add(yourTurnSaying(choice.name));
        }
    }
  }
  for (const phrase of phrases)
    add(phraseAudioKey(phrase), phrase, PHRASE_SPEED);

  return [...byKey.entries()]
    .map(([key, { spoken, speed }]) => ({
      key,
      spoken,
      speed,
      file: `${createHash("sha1")
        .update(`${VOICE}|${speed}|${key}|${spoken}`)
        .digest("hex")
        .slice(0, 20)}.mp3`,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function run(
  command: string,
  args: string[],
  stdin?: string,
): Promise<{ ok: boolean; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", (error) => resolve({ ok: false, stderr: String(error) }));
    child.on("close", (code) => resolve({ ok: code === 0, stderr }));
    if (stdin !== undefined) child.stdin.write(stdin);
    child.stdin.end();
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function generate(entry: Entry): Promise<"skipped" | "done"> {
  const finalPath = join(AUDIO_DIR, entry.file);
  if (existsSync(finalPath) && statSync(finalPath).size > 1000)
    return "skipped";
  const rawPath = join(AUDIO_DIR, `.tmp-${entry.file}`);
  const encodedPath = join(AUDIO_DIR, `.enc-${entry.file}`);
  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    const tts = await run(
      "/opt/hatch/bin/tts",
      [
        "speak",
        "--voice",
        VOICE,
        "--language",
        "pt_BR",
        "--speed",
        String(entry.speed),
        "--output",
        rawPath,
        "--text-stdin",
      ],
      entry.spoken,
    );
    if (tts.ok && existsSync(rawPath) && statSync(rawPath).size > 1000) {
      const ffmpeg = await run("ffmpeg", [
        "-y",
        "-v",
        "error",
        "-i",
        rawPath,
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "48k",
        "-ac",
        "1",
        "-ar",
        "24000",
        encodedPath,
      ]);
      if (ffmpeg.ok && existsSync(encodedPath)) {
        renameSync(encodedPath, finalPath);
        rmSync(rawPath, { force: true });
        return "done";
      }
      lastError = `ffmpeg: ${ffmpeg.stderr.slice(-300)}`;
    } else {
      lastError = `tts: ${tts.stderr.slice(-300)}`;
    }
    rmSync(rawPath, { force: true });
    rmSync(encodedPath, { force: true });
    if (attempt < 3) await sleep(attempt * 4000);
  }
  throw new Error(`${entry.key} (${entry.spoken}): ${lastError}`);
}

async function main() {
  const entries = collectEntries();
  const words = entries.filter((e) => e.key.startsWith("word:")).length;
  console.log(
    `${entries.length} textos únicos (${words} palavras, ${entries.length - words} frases)`,
  );
  if (process.argv.includes("--dry-run")) {
    for (const e of entries) console.log(e.key, "=>", e.spoken);
    return;
  }
  mkdirSync(AUDIO_DIR, { recursive: true });
  let done = 0;
  let skipped = 0;
  const failures: string[] = [];
  const queue = [...entries];
  async function worker() {
    for (;;) {
      const entry = queue.shift();
      if (!entry) return;
      try {
        const result = await generate(entry);
        if (result === "done") done++;
        else skipped++;
        const total = done + skipped;
        if (total % 50 === 0)
          console.log(
            `${total}/${entries.length} (${done} novos, ${skipped} existentes)`,
          );
      } catch (error) {
        failures.push(String(error));
        console.error("FALHOU", String(error));
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (failures.length) {
    console.error(
      `\n${failures.length} falha(s). Manifesto NÃO atualizado; rode de novo para retomar (arquivos prontos são pulados).`,
    );
    process.exit(1);
  }
  const manifest: Record<string, string> = {};
  let bytes = 0;
  for (const entry of entries) {
    manifest[entry.key] = publicAudioUrl(entry.file);
    bytes += statSync(join(AUDIO_DIR, entry.file)).size;
  }
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  const referenced = new Set(entries.map((e) => e.file));
  let pruned = 0;
  for (const file of readdirSync(AUDIO_DIR))
    if (file.endsWith(".mp3") && !referenced.has(file)) {
      rmSync(join(AUDIO_DIR, file));
      pruned++;
    }
  console.log(
    `Pronto: ${done} gerados, ${skipped} já existiam, ${pruned} órfãos apagados. ` +
      `Total ${(bytes / 1024 / 1024).toFixed(1)} MB em ${entries.length} arquivos.`,
  );
  await upload(entries);
}

/**
 * Sobe os MP3s para activity-audio/generated/ quando a service key está
 * no ambiente. Sem ela, avisa: o manifesto só deve ser publicado depois
 * que os arquivos estiverem no bucket.
 */
async function upload(entries: Entry[]) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    console.log(
      "Upload NÃO feito (sem SUPABASE_SERVICE_ROLE_KEY no ambiente). " +
        `Suba os MP3s de public/audio/ para ${STORAGE_PREFIX}/ no Supabase ` +
        "Storage antes de publicar o manifesto novo.",
    );
    return;
  }
  let uploaded = 0;
  const queue = [...entries];
  async function worker() {
    for (;;) {
      const entry = queue.shift();
      if (!entry) return;
      const response = await fetch(
        `${SUPABASE_URL}/storage/v1/object/${STORAGE_PREFIX}/${entry.file}`,
        {
          method: "POST",
          headers: {
            apikey: serviceKey as string,
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": "audio/mpeg",
            "x-upsert": "true",
          },
          body: readFileSync(join(AUDIO_DIR, entry.file)),
        },
      );
      if (!response.ok)
        throw new Error(
          `upload ${entry.file}: HTTP ${response.status} ${await response.text()}`,
        );
      uploaded++;
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`Upload concluído: ${uploaded} arquivos em ${STORAGE_PREFIX}/.`);
}

void main();
