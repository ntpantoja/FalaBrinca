import manifest from "./image-manifest.json" with { type: "json" };
import type { ActivityContent, Choice } from "./catalog";

/**
 * Ilustrações profissionais geradas para as figuras do app, hospedadas no
 * bucket público activity-media do Supabase Storage (prefixo generated/,
 * mesmo padrão dos áudios profissionais — binários não vão pelo conector
 * do GitHub) e mapeadas em lib/image-manifest.json por palavra
 * normalizada (maiúsculas, sem artigo inicial e sem índice de sequência).
 * Precedência ao servir a atividade: imagem manual do admin (HTTPS) >
 * ilustração do manifesto > emoji. Os SVGs antigos de /puzzles/ (emoji
 * sobre fundo pastel) são substituíveis pelo manifesto.
 */
const imageManifest = manifest as Record<string, string>;

export function normalizeImageWord(name: string): string {
  return name
    .replace(/^\d+:/, "")
    .trim()
    .toUpperCase()
    .replace(/^(O|A|NA|NO|UM|UMA)\s+/, "");
}

/** Ilustração gerada da palavra, se existir no manifesto. */
export function generatedWordImage(name: string): string | undefined {
  return imageManifest[normalizeImageWord(name)];
}

/** Ilustração completa de cada cena do modo Cenas, por id da atividade. */
export const sceneImages: Record<string, string> = {
  "cena-hora-de-comer":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-hora-de-comer.webp",
  "cena-cachorro-no-parque":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-cachorro-no-parque.webp",
  "cena-escovar-os-dentes":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-escovar-os-dentes.webp",
  "cena-passeio-de-carro":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-passeio-de-carro.webp",
  "cena-regando-a-flor":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-regando-a-flor.webp",
  "cena-hora-de-dormir":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-hora-de-dormir.webp",
  "cena-aniversario":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-aniversario.webp",
  "cena-na-praia":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-na-praia.webp",
  "cena-dia-de-chuva":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-dia-de-chuva.webp",
  "cena-no-medico":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-no-medico.webp",
  "cena-na-feira":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-na-feira.webp",
  "cena-no-parquinho":
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/cenas/cena-no-parquinho.webp",
};

/** Ilustração de cada categoria na tela de escolha. */
export const categoryImages: Record<string, string> = {
  animals:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/animais.webp",
  foods:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/alimentos.webp",
  colors:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/cores.webp",
  objects:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/objetos.webp",
  emotions:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/emocoes.webp",
  transports:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/transportes.webp",
  actions:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/acoes.webp",
  nature:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/categorias/natureza.webp",
};

/** Ilustração de cada tipo de jogo na tela inicial. */
export const formatImages: Record<string, string> = {
  learning:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/formatos/palavras-e-frases.webp",
  puzzle:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/formatos/quebra-cabecas.webp",
  memory:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/formatos/jogos-de-memoria.webp",
  scene:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/formatos/cenas.webp",
  sequence:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/formatos/sequencias.webp",
  matching:
    "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated/formatos/ligar-as-figuras.webp",
};

function withGeneratedImage(choice: Choice): Choice {
  // Imagem manual enviada pelo admin (HTTPS) sempre vence.
  if (choice.image_url && choice.image_url.startsWith("https://"))
    return choice;
  const image = generatedWordImage(choice.name);
  return image ? { ...choice, image_url: image } : choice;
}

/**
 * Aplica as ilustrações geradas ao conteúdo servido da atividade, sem
 * alterar o banco: figuras ganham image_url do manifesto e cenas ganham
 * scene_image_url. Sem ilustração, o emoji continua como fallback.
 */
export function withGeneratedImages(content: ActivityContent): ActivityContent {
  const sceneImage = sceneImages[content.id];
  return {
    ...content,
    rounds: content.rounds.map((round) => ({
      ...round,
      ...(sceneImage ? { scene_image_url: sceneImage } : {}),
      choices: round.choices.map(withGeneratedImage),
      ...(round.sequence
        ? { sequence: round.sequence.map(withGeneratedImage) }
        : {}),
      ...(round.matchPairs
        ? {
            matchPairs: round.matchPairs.map((pair) => ({
              ...pair,
              from: withGeneratedImage(pair.from),
              to: withGeneratedImage(pair.to),
            })),
          }
        : {}),
    })),
  };
}
