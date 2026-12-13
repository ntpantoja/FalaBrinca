import test from "node:test";
import assert from "node:assert/strict";
import { allContent } from "../lib/activity-content";
import { activityGroup } from "../lib/activity-groups";
import {
  categoryImages,
  formatImages,
  generatedWordImage,
  normalizeImageWord,
  sceneImages,
  withGeneratedImages,
} from "../lib/generated-images";
import { sequencePictures } from "../lib/pictures";

const STORAGE_URL =
  /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/activity-media\/generated\/(palavras|categorias|formatos|cenas)\/[a-z0-9-]+\.webp$/;

test("toda figura do conteúdo tem ilustração gerada no Storage", () => {
  const words = new Set<string>();
  for (const content of Object.values(allContent))
    for (const round of content.rounds) {
      // Etapas das sequências têm ilustração própria (sequencias/).
      if (round.stepPhrases) continue;
      const choices = [...round.choices];
      if (round.words) choices.push(...sequencePictures(round.words));
      if (round.sequence) choices.push(...round.sequence);
      if (round.matchPairs)
        for (const pair of round.matchPairs) choices.push(pair.from, pair.to);
      for (const choice of choices) words.add(normalizeImageWord(choice.name));
    }
  assert.ok(words.size > 300);
  for (const word of words) {
    const url = generatedWordImage(word);
    assert.ok(url, `sem ilustração: ${word} (rode scripts/build-images.mjs)`);
    assert.match(url, STORAGE_URL, `URL inesperada para ${word}: ${url}`);
  }
});

test("cenas, categorias e formatos têm ilustração no Storage", () => {
  assert.equal(Object.keys(sceneImages).length, 12);
  assert.equal(Object.keys(categoryImages).length, 8);
  assert.equal(Object.keys(formatImages).length, 6);
  for (const url of [
    ...Object.values(sceneImages),
    ...Object.values(categoryImages),
    ...Object.values(formatImages),
  ])
    assert.match(url, STORAGE_URL, `URL inesperada: ${url}`);
});

test("imagem manual do admin vence; SVG antigo e ausência usam o manifesto", () => {
  const content = {
    id: "cena-hora-de-comer",
    rounds: [
      {
        choices: [
          {
            name: "MAÇÃ",
            emoji: "🍎",
            image_url: "https://exemplo.com/maca.webp",
          },
          { name: "BANANA", emoji: "🍌", image_url: "/puzzles/banana.svg" },
          { name: "UVA", emoji: "🍇" },
          { name: "PALAVRA-INEXISTENTE", emoji: "❓" },
        ],
        answer: "MAÇÃ",
      },
    ],
  };
  const served = withGeneratedImages(content as never);
  const [manual, replaced, filled, fallback] = served.rounds[0].choices;
  assert.equal(manual.image_url, "https://exemplo.com/maca.webp");
  assert.match(replaced.image_url!, /\/generated\/palavras\/banana\.webp$/);
  assert.match(filled.image_url!, /\/generated\/palavras\/uva\.webp$/);
  assert.equal(fallback.image_url, undefined);
  assert.match(
    served.rounds[0].scene_image_url!,
    /\/generated\/cenas\/cena-hora-de-comer\.webp$/,
  );
});

test("atividades separadas por tipo: quebra-cabeça e memória fora das palavras", () => {
  assert.equal(activityGroup("figures"), "learning");
  assert.equal(activityGroup("association"), "learning");
  assert.equal(activityGroup("sentence"), "learning");
  assert.equal(activityGroup("puzzle"), "puzzle");
  assert.equal(activityGroup("memory"), "memory");
  assert.equal(activityGroup("scene"), "scene");
  assert.equal(activityGroup("sequence"), "sequence");
  assert.equal(activityGroup("matching"), "matching");
});
