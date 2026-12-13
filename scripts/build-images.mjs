// Recorta as grades de ilustrações geradas (4x4) em imagens individuais
// WebP (staging local em public/images/, fora do git) e reescreve
// lib/image-manifest.json com as URLs públicas do Supabase Storage
// (bucket activity-media, prefixo generated/).
//
// Uso: node --conditions=react-server --import tsx scripts/build-images.mjs [pasta-dos-assets]
// A pasta deve conter grades/ e cenas/ com os PNGs gerados
// (media-generation-grade-palavras-NN-*.png, grade-categorias-formatos,
// cena-<nome>-*.png). Para grades regeneradas, vale o PNG mais recente.
//
// A ordem das palavras nas grades 02-20 é a frequência decrescente das
// figuras no conteúdo (mesma coleta de scripts/generate-audio.ts),
// excluindo as 15 palavras da grade 01.
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { allContent } from "../lib/activity-content.ts";
import { sequencePictures } from "../lib/pictures.ts";

const assetsDir = process.argv[2] ?? "../falabrinca-assets";
const PUBLIC_BASE =
  "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated";
const slug = (name) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const normalize = (name) =>
  name
    .replace(/^\d+:/, "")
    .trim()
    .toUpperCase()
    .replace(/^(O|A|NA|NO|UM|UMA)\s+/, "");

async function newestPng(dir, prefix) {
  const files = (await readdir(dir)).filter(
    (f) => f.startsWith(prefix) && f.endsWith(".png"),
  );
  if (!files.length) throw new Error(`Nenhum PNG ${prefix}* em ${dir}`);
  const withTime = await Promise.all(
    files.map(async (f) => ({
      file: path.join(dir, f),
      time: (await stat(path.join(dir, f))).mtimeMs,
    })),
  );
  return withTime.sort((a, b) => b.time - a.time)[0].file;
}

async function sliceGrid(file, cols, rows, names, outDir, size) {
  const { width, height } = await sharp(file).metadata();
  const cellW = width / cols;
  const cellH = height / rows;
  // Recorta o miolo da célula (92%) para não pegar a faixa branca nem a
  // célula vizinha; o fundo pastel da ilustração preenche o resto.
  const insetX = cellW * 0.04;
  const insetY = cellH * 0.04;
  for (const [index, name] of names.entries()) {
    if (!name) continue;
    const left = Math.round((index % cols) * cellW + insetX);
    const top = Math.round(Math.floor(index / cols) * cellH + insetY);
    await sharp(file)
      .extract({
        left,
        top,
        width: Math.round(cellW - insetX * 2),
        height: Math.round(cellH - insetY * 2),
      })
      .resize(size, size)
      .webp({ quality: 75 })
      .toFile(path.join(outDir, `${slug(name)}.webp`));
  }
}

// Palavras por frequência, como nas grades geradas.
// Palavras ilustradas fora das grades 01-20 (grade de extras) e etapas
// das sequências (imagens próprias em sequencias/): ficam fora da
// contagem das grades e têm as entradas do manifesto preservadas.
const EXTRA_WORDS = new Set([
  "BOLO",
  "FESTA",
  "BALDE",
  "MÉDICA",
  "CONSULTÓRIO",
  "FEIRA",
  "ESCORREGADOR",
  "MAMÃE",
]);
const counts = new Map();
for (const content of Object.values(allContent))
  for (const round of content.rounds) {
    if (round.stepPhrases) continue;
    const choices = [...round.choices];
    if (round.words) choices.push(...sequencePictures(round.words));
    if (round.sequence) choices.push(...round.sequence);
    for (const choice of choices) {
      const key = normalize(choice.name);
      if (EXTRA_WORDS.has(key)) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
const grade01 = [
  "BOLA",
  "FLOR",
  "MENINO",
  "AZUL",
  "LARANJA",
  "VERMELHO",
  "COLHER",
  "FELIZ",
  "LIVRO",
  "AMARELO",
  "ÁRVORE",
  "MENINA",
  "ROXO",
  "SAPATO",
  "TRISTE",
  null,
];
const rest = [...counts.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([name]) => name)
  .filter((name) => !grade01.includes(name));

const wordsDir = "public/images/palavras";
await mkdir(wordsDir, { recursive: true });
await mkdir("public/images/categorias", { recursive: true });
await mkdir("public/images/formatos", { recursive: true });
await mkdir("public/images/cenas", { recursive: true });

const manifest = {};
for (const name of grade01)
  if (name) manifest[name] = `${PUBLIC_BASE}/palavras/${slug(name)}.webp`;
for (const name of rest) manifest[name] = `${PUBLIC_BASE}/palavras/${slug(name)}.webp`;
for (const name of EXTRA_WORDS)
  manifest[name] = `${PUBLIC_BASE}/palavras/${slug(name)}.webp`;

await sliceGrid(
  await newestPng(
    path.join(assetsDir, "grades"),
    "media-generation-grade-palavras-01-",
  ),
  4,
  4,
  grade01,
  wordsDir,
  384,
);
for (let grid = 2; grid <= 20; grid++) {
  const names = rest.slice((grid - 2) * 16, (grid - 1) * 16);
  const file = await newestPng(
    path.join(assetsDir, "grades"),
    `media-generation-grade-palavras-${String(grid).padStart(2, "0")}-`,
  );
  await sliceGrid(file, 4, 4, names, wordsDir, 384);
}

const categories = [
  "animais",
  "alimentos",
  "cores",
  "objetos",
  "emocoes",
  "transportes",
  "acoes",
  "natureza",
];
const formats = [
  "palavras-e-frases",
  "quebra-cabecas",
  "jogos-de-memoria",
  "cenas",
];
const categoryFile = await newestPng(
  path.join(assetsDir, "grades"),
  "media-generation-grade-categorias-formatos-",
);
await sliceGrid(
  categoryFile,
  4,
  3,
  categories,
  "public/images/categorias",
  512,
);
// Formatos são a última linha da grade: recorta com nomes vazios nas 2 primeiras.
await sliceGrid(
  categoryFile,
  4,
  3,
  [...Array(8).fill(null), ...formats],
  "public/images/formatos",
  512,
);

const scenes = [
  "cena-hora-de-comer",
  "cena-cachorro-no-parque",
  "cena-escovar-os-dentes",
  "cena-passeio-de-carro",
  "cena-regando-a-flor",
  "cena-hora-de-dormir",
  "cena-aniversario",
  "cena-na-praia",
  "cena-dia-de-chuva",
  "cena-no-medico",
  "cena-na-feira",
  "cena-no-parquinho",
];
for (const scene of scenes) {
  const file = await newestPng(
    path.join(assetsDir, "cenas"),
    `media-generation-${scene}-`,
  );
  await sharp(file)
    .resize(1024, 683)
    .webp({ quality: 78 })
    .toFile(`public/images/cenas/${scene}.webp`);
}

const sorted = Object.fromEntries(
  Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
);
await writeFile(
  "lib/image-manifest.json",
  JSON.stringify(sorted, null, 2) + "\n",
);
console.log(
  `OK: ${Object.keys(sorted).length} palavras, 8 categorias, 4 formatos, 12 cenas.`,
);
console.log(
  "Upload pendente: suba public/images/** para activity-media/generated/ " +
    "no Supabase Storage (mesma estrutura de pastas) antes de publicar o manifesto.",
);
