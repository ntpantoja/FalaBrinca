import test from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../lib/catalog";
import { allContent } from "../lib/activity-content";
import { sequencePictures } from "../lib/pictures";
import { parseProfile } from "../lib/profile";
test("168 atividades distintas e 492 rodadas completas, por categoria e dificuldade", () => {
  assert.equal(catalog.length, 168);
  assert.equal(new Set(catalog.map((a) => a.id)).size, 168);
  assert.equal(catalog.filter((a) => a.kind === "sentence").length, 21);
  assert.equal(catalog.filter((a) => a.difficulty === "beginner").length, 136);
  assert.equal(catalog.filter((a) => a.kind === "scene").length, 12);
  assert.equal(catalog.filter((a) => a.kind === "sequence").length, 6);
  assert.equal(catalog.filter((a) => a.kind === "matching").length, 6);
  for (const category of [
    "animals",
    "objects",
    "foods",
    "colors",
    "emotions",
    "transports",
    "actions",
    "nature",
  ])
    assert.ok(
      catalog.some(
        (a) => a.category === category && a.difficulty === "beginner",
      ),
      category,
    );
  for (const a of catalog)
    assert.ok(
      [
        "animals",
        "objects",
        "foods",
        "colors",
        "emotions",
        "transports",
        "actions",
        "nature",
      ].includes(a.category),
    );
  assert.equal(
    catalog.reduce((n, a) => n + allContent[a.id].rounds.length, 0),
    492,
  );
  for (const activity of catalog) {
    const content = allContent[activity.id];
    assert.ok(content, activity.id);
    // Cenas têm 4 perguntas; sequências, 1 historinha; o resto, 3 rodadas.
    assert.equal(
      content.rounds.length,
      activity.kind === "scene"
        ? 4
        : activity.kind === "sequence" || activity.kind === "matching"
          ? 1
          : 3,
    );
    for (const round of content.rounds) {
      assert.ok(round.prompt);
      if (round.words) {
        const pictures = sequencePictures(round.words);
        assert.ok(pictures.length >= 2);
        assert.equal(
          new Set(pictures.map((p) => p.emoji)).size,
          pictures.length,
          `Figuras repetidas: ${activity.id}`,
        );
        assert.equal(
          pictures.some(
            (p) => p.emoji === "✨" && !round.words!.includes("BRILHA"),
          ),
          false,
        );
      } else if (activity.kind === "sequence") {
        assert.equal(round.sequence?.length, 4);
        assert.equal(round.stepPhrases?.length, 4);
        assert.equal(
          new Set(round.sequence!.map((c) => c.name)).size,
          4,
          `Etapas repetidas: ${activity.id}`,
        );
        for (const [i, step] of round.sequence!.entries()) {
          assert.ok(step.image_url?.endsWith(`/${activity.id}-${i + 1}.webp`));
          assert.ok(round.stepPhrases![i].length >= 8);
        }
      } else if (activity.kind === "matching") {
        assert.equal(round.matchPairs?.length, 3);
        assert.equal(
          new Set(round.matchPairs!.map((pair) => pair.from.name)).size,
          3,
        );
        assert.equal(
          new Set(round.matchPairs!.map((pair) => pair.to.name)).size,
          3,
        );
        for (const pair of round.matchPairs!)
          assert.ok(pair.phrase.length >= 8, pair.phrase);
      } else if (activity.kind === "puzzle") {
        assert.equal(round.choices.length, 1);
        assert.equal(round.choices[0].name, round.answer);
        assert.ok(round.choices[0].image_url?.startsWith("/puzzles/"));
      } else {
        assert.equal(round.choices.length, 3);
        assert.equal(
          round.choices.filter((c) => c.name === round.answer).length,
          1,
        );
        assert.equal(new Set(round.choices.map((c) => c.emoji)).size, 3);
      }
    }
  }
});
test("perfil valida nomes, limites e autorização do responsável", () => {
  assert.deepEqual(
    parseProfile({
      guardian_name: " Ana  Maria ",
      child_first_name: "João",
      consent: true,
    }),
    {
      guardian_name: "Ana Maria",
      child_first_name: "João",
      consent_version: "2026-10-28",
    },
  );
  for (const input of [
    null,
    {},
    { guardian_name: "Ana", child_first_name: "João", consent: false },
    { guardian_name: "A", child_first_name: "João", consent: true },
    { guardian_name: "Ana", child_first_name: "<script>", consent: true },
    { guardian_name: "Ana", child_first_name: "a".repeat(41), consent: true },
  ])
    assert.equal(parseProfile(input), null);
});

test("frases do dia a dia: pedidos funcionais em nível iniciante", () => {
  const ids = [
    "frases-eu-quero-comer",
    "frases-eu-quero-lanche",
    "frases-eu-quero-fazer",
    "frases-eu-quero-cuidar",
    "frases-mamae-eu-quero",
  ];
  const answers: string[] = [];
  for (const id of ids) {
    const activity = catalog.find((a) => a.id === id)!;
    assert.ok(activity, id);
    assert.equal(activity.kind, "sentence");
    assert.equal(activity.difficulty, "beginner");
    for (const round of allContent[id].rounds) {
      assert.ok(round.words && round.words.length >= 3, id);
      answers.push(round.answer);
    }
  }
  // Pedidos citados pelo Neto estão no conteúdo.
  for (const expected of [
    "EU QUERO ÁGUA",
    "MAMÃE EU QUERO ÁGUA",
    "EU QUERO FEIJÃO",
    "EU QUERO COMER",
    "EU QUERO JANTAR",
  ])
    assert.ok(answers.includes(expected), expected);
});
