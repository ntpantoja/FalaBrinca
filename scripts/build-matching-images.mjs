// Recorta as ilustrações do jogo "Ligar as figuras" (13/12/2026): grade
// 3x3 das palavras novas (mel, rio, ninho, lagoa, dentes, gol, manteiga,
// frigideira) e o cartão do formato. Saída WebP em public/images/
// (staging local, fora do git) para upload ao bucket público
// activity-media, prefixo generated/. Adiciona as palavras ao manifesto.
//
// Uso: node scripts/build-matching-images.mjs [pasta-dos-assets]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const assetsDir = process.argv[2] ?? "../falabrinca-assets/ligar";
const PUBLIC_BASE =
  "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/generated";
const words = [
  "MEL", "RIO", "NINHO",
  "LAGOA", "DENTES", "GOL",
  "MANTEIGA", "FRIGIDEIRA", null,
];
const slug = (name) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

await mkdir("public/images/palavras", { recursive: true });
await mkdir("public/images/formatos", { recursive: true });

const grid = path.join(assetsDir, "ligacao-palavras-grade.png");
const { width, height } = await sharp(grid).metadata();
const cellW = width / 3;
const cellH = height / 3;
for (const [index, name] of words.entries()) {
  if (!name) continue;
  const left = Math.round((index % 3) * cellW + cellW * 0.04);
  const top = Math.round(Math.floor(index / 3) * cellH + cellH * 0.04);
  await sharp(grid)
    .extract({
      left,
      top,
      width: Math.round(cellW * 0.92),
      height: Math.round(cellH * 0.92),
    })
    .resize(512, 512)
    .webp({ quality: 78 })
    .toFile(`public/images/palavras/${slug(name)}.webp`);
}
await sharp(path.join(assetsDir, "ligacao-formato.png"))
  .resize(512, 512)
  .webp({ quality: 78 })
  .toFile("public/images/formatos/ligar-as-figuras.webp");

const manifestPath = "lib/image-manifest.json";
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
for (const name of words)
  if (name) manifest[name] = `${PUBLIC_BASE}/palavras/${slug(name)}.webp`;
const sorted = Object.fromEntries(
  Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
);
await writeFile(manifestPath, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(
  `Pronto: ${words.filter(Boolean).length} palavras + cartão do formato. ` +
    `Manifesto com ${Object.keys(sorted).length} palavras. ` +
    "Suba public/images/ para activity-media/generated/ antes de publicar.",
);
