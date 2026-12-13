// Recorta as ilustrações novas (mais cenas + sequências, 13/12/2026):
// 6 cenas completas, grade 3x3 de palavras extras, cartão do formato
// Sequências e as grades 2x2 de cada historinha. Saída WebP em
// public/images/ (staging local, fora do git) para upload ao bucket
// público activity-media, prefixo generated/ (mesma estrutura).
// Também adiciona as palavras extras ao lib/image-manifest.json.
//
// Uso: node scripts/build-new-images.mjs [pasta-dos-assets]
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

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
      .webp({ quality: 78 })
      .toFile(path.join(outDir, `${slug(name)}.webp`));
  }
}

for (const dir of ["cenas", "palavras", "formatos", "sequencias"])
  await mkdir(`public/images/${dir}`, { recursive: true });

// 6 cenas novas completas (paisagem).
const scenes = [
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

// Grade 3x3 de palavras extras (opções das cenas novas).
const extras = [
  "BOLO",
  "FESTA",
  "BALDE",
  "MÉDICA",
  "CONSULTÓRIO",
  "FEIRA",
  "ESCORREGADOR",
  "MAMÃE",
  // BEBÊ fora: o slug "bebe" já é do verbo BEBE (ele bebe suco).
  null,
];
await sliceGrid(
  await newestPng(
    path.join(assetsDir, "grades"),
    "media-generation-grade-palavras-extras-",
  ),
  3,
  3,
  extras,
  "public/images/palavras",
  384,
);

// Cartão do formato Sequências.
const formatFile = await newestPng(
  path.join(assetsDir, "grades"),
  "media-generation-grade-formatos-sequencias-",
);
await sharp(formatFile)
  .resize(512, 512)
  .webp({ quality: 78 })
  .toFile("public/images/formatos/sequencias.webp");

// Grades 2x2 das historinhas: <id>-1..4.webp na ordem das etapas.
const sequences = [
  "seq-feijao",
  "seq-borboleta",
  "seq-escovar-dentes",
  "seq-bolo",
  "seq-chuva-planta",
  "seq-banho-cachorro",
];
for (const id of sequences) {
  const file = await newestPng(
    path.join(assetsDir, "sequencias"),
    `media-generation-${id}-`,
  );
  await sliceGrid(
    file,
    2,
    2,
    [`${id}-1`, `${id}-2`, `${id}-3`, `${id}-4`],
    "public/images/sequencias",
    512,
  );
}

// Palavras extras entram no manifesto (sem apagar o que já existe).
const manifest = JSON.parse(await readFile("lib/image-manifest.json", "utf8"));
for (const name of extras)
  manifest[name] = `${PUBLIC_BASE}/palavras/${slug(name)}.webp`;
const sorted = Object.fromEntries(
  Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
);
await writeFile(
  "lib/image-manifest.json",
  JSON.stringify(sorted, null, 2) + "\n",
);
console.log(
  `OK: 6 cenas, ${extras.length} palavras extras, 1 formato, ` +
    `${sequences.length} sequências (24 etapas). Manifesto: ${Object.keys(sorted).length} palavras.`,
);
console.log(
  "Upload pendente: suba public/images/{cenas,palavras,formatos,sequencias} " +
    "para activity-media/generated/ no Supabase Storage antes de publicar.",
);
