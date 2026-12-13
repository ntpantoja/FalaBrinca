import test from "node:test";
import assert from "node:assert/strict";
import { validateActivity, safeMediaUrl } from "../lib/content-validation";
import { catalog } from "../lib/catalog";
import { allContent } from "../lib/activity-content";
import { sequencePictures } from "../lib/pictures";
const example = () => ({
  ...catalog[0],
  published: true,
  revision: 1,
  content: { id: catalog[0].id, rounds: allContent[catalog[0].id].rounds },
});
test("editor valida todas as atividades importadas e remove campos de permissão injetados", () => {
  for (const a of catalog) {
    const value = validateActivity({
      ...a,
      published: true,
      content: {
        id: a.id,
        rounds: allContent[a.id].rounds.map((r) =>
          r.words ? { ...r, sequence: sequencePictures(r.words) } : r,
        ),
      },
    });
    assert.ok(value, a.id);
    assert.equal(Object.hasOwn(value, "isMaster"), false);
  }
  assert.equal(
    validateActivity({ ...example(), isMaster: true })?.title,
    catalog[0].title,
  );
});
test("editor rejeita categorias, níveis, imagens inseguras e respostas ambíguas", () => {
  for (const changed of [
    { category: "admin" },
    { difficulty: "beginner", kind: "admin" },
    { id: "../admin" },
    { published: "true" },
    { content: { id: "x", rounds: [] } },
  ])
    assert.equal(validateActivity({ ...example(), ...changed }), null);
  const bad = example();
  bad.content.rounds = structuredClone(bad.content.rounds);
  bad.content.rounds[0].choices[0].image_url = "javascript:alert(1)";
  assert.equal(validateActivity(bad), null);
  assert.equal(safeMediaUrl("http://exemplo.com/a.png"), false);
  assert.equal(safeMediaUrl("https://exemplo.com/a.png"), true);
});

test("áudios gravados são preservados nas figuras e sequências; URLs inseguras são rejeitadas", () => {
  const a = structuredClone(example());
  a.content.rounds[0].choices[0].audio_url =
    "https://example.com/words/gato.webm";
  assert.equal(
    validateActivity(a)?.content.rounds[0].choices[0].audio_url,
    "https://example.com/words/gato.webm",
  );
  a.content.rounds[0].choices[0].audio_url = "javascript:alert(1)";
  assert.equal(validateActivity(a), null);
  const advanced = catalog.find((c) => c.kind === "sentence")!;
  const round = allContent[advanced.id].rounds[0];
  const sequence = sequencePictures(round.words!);
  sequence[0].audio_url = "https://example.com/palavra.m4a";
  const result = validateActivity({
    ...advanced,
    published: true,
    content: { id: advanced.id, rounds: [{ ...round, sequence }] },
  });
  assert.equal(
    result?.content.rounds[0].sequence?.[0].audio_url,
    sequence[0].audio_url,
  );
});

test("cena valida com imagem em todas as perguntas e preserva anyAnswer", () => {
  const scene = catalog.find((a) => a.kind === "scene")!;
  const value = validateActivity({
    ...scene,
    published: true,
    content: { id: scene.id, rounds: allContent[scene.id].rounds },
  });
  assert.ok(value);
  assert.equal(value.kind, "scene");
  assert.ok(value.content.rounds.every((r) => r.scene));
  assert.equal(value.content.rounds.filter((r) => r.anyAnswer).length, 1);
  const semCena = structuredClone(allContent[scene.id].rounds);
  delete semCena[0].scene;
  assert.equal(
    validateActivity({
      ...scene,
      published: true,
      content: { id: scene.id, rounds: semCena },
    }),
    null,
  );
});

test("sequência valida com etapas e frases; sem frase de etapa, rejeita", () => {
  const sequence = catalog.find((a) => a.kind === "sequence")!;
  const value = validateActivity({
    ...sequence,
    published: true,
    content: { id: sequence.id, rounds: allContent[sequence.id].rounds },
  });
  assert.ok(value);
  assert.equal(value.kind, "sequence");
  assert.equal(value.content.rounds[0].sequence?.length, 4);
  assert.equal(value.content.rounds[0].stepPhrases?.length, 4);
  const semFrases = structuredClone(allContent[sequence.id].rounds);
  delete semFrases[0].stepPhrases;
  assert.equal(
    validateActivity({
      ...sequence,
      published: true,
      content: { id: sequence.id, rounds: semFrases },
    }),
    null,
  );
});

test("ligar as figuras valida com 3 pares e frases; sem frase, rejeita", () => {
  const matching = catalog.find((a) => a.kind === "matching")!;
  const value = validateActivity({
    ...matching,
    published: true,
    content: { id: matching.id, rounds: allContent[matching.id].rounds },
  });
  assert.ok(value);
  assert.equal(value.kind, "matching");
  assert.equal(value.content.rounds[0].matchPairs?.length, 3);
  const semFrase = structuredClone(allContent[matching.id].rounds);
  semFrase[0].matchPairs![0].phrase = "";
  assert.equal(
    validateActivity({
      ...matching,
      published: true,
      content: { id: matching.id, rounds: semFrase },
    }),
    null,
  );
});
