import test from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../lib/catalog";
import { allContent } from "../lib/activity-content";
import { audioPhrases } from "../lib/audio-phrases";
import {
  generatedPhraseAudio,
  generatedWordAudio,
  normalizeAudioText,
} from "../lib/generated-audio";
import { spokenWordForm, syllables } from "../lib/syllables";

test("palavra falada: inteiro, sílabas pausadas, inteiro de novo", () => {
  // Truque fonético: a sílaba falada é "sã" para a fricativa soar clara
  // (a separação escrita continua ma-çã, ver auditoria abaixo).
  assert.equal(spokenWordForm("MAÇÃ"), "Maçã. Ma... sã. Maçã!");
  assert.equal(
    spokenWordForm("CACHORRO"),
    "Cachorro. Ca... chor... ro. Cachorro!",
  );
  assert.equal(
    spokenWordForm("BORBOLETA"),
    "Borboleta. Bor... bo... le... ta. Borboleta!",
  );
  // Monossílabo não se divide.
  assert.equal(spokenWordForm("SOL"), "Sol... sol!");
  assert.equal(spokenWordForm("PÃO"), "Pão... pão!");
});

test("toda palavra falada do catálogo tem sílaba e áudio gerado", () => {
  const kindById = new Map(catalog.map((a) => [a.id, a.kind]));
  const words = new Set<string>();
  for (const [id, content] of Object.entries(allContent)) {
    for (const round of content.rounds) {
      for (const choice of round.choices) words.add(choice.name);
      if (round.matchPairs)
        for (const pair of round.matchPairs) {
          words.add(pair.from.name);
          words.add(pair.to.name);
        }
      // Sequência fala frases de etapa, não a palavra-resposta.
      if (
        kindById.get(id) !== "sentence" &&
        kindById.get(id) !== "sequence" &&
        kindById.get(id) !== "matching"
      )
        words.add(round.answer);
    }
  }
  assert.ok(words.size > 200);
  for (const word of words) {
    assert.ok(syllables[word], `sem separação silábica: ${word}`);
    const url = generatedWordAudio(word);
    assert.ok(
      url,
      `sem áudio gerado: ${word} (rode scripts/generate-audio.ts)`,
    );
    // Os MP3s vivem no Supabase Storage, não no repo.
    assert.match(
      url,
      /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/activity-audio\/generated\/[a-f0-9]{20}\.mp3$/,
      `URL inesperada para ${word}: ${url}`,
    );
  }
});

test("frases fixas têm áudio gerado e nenhum elogio", () => {
  for (const phrase of Object.values(audioPhrases)) {
    const url = generatedPhraseAudio(phrase);
    assert.ok(
      url,
      `sem áudio gerado: ${phrase} (rode scripts/generate-audio.ts)`,
    );
    assert.match(
      url,
      /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/activity-audio\/generated\/[a-f0-9]{20}\.mp3$/,
      `URL inesperada para ${phrase}: ${url}`,
    );
    assert.doesNotMatch(phrase, /muito bem|parabéns|você conseguiu|que legal/i);
  }
});

test("normalização da chave do manifesto", () => {
  assert.equal(normalizeAudioText("  Maçã. "), "maçã");
  assert.equal(
    normalizeAudioText("Qual figura   vem agora?"),
    "qual figura vem agora",
  );
  assert.equal(generatedWordAudio("maçã"), generatedWordAudio("MAÇÃ"));
});

test("auditoria silábica: sílabas remontam a palavra (dígrafos intactos)", () => {
  // Ex.: maçã é ma-çã, nunca ma-cã — a junção tem de reproduzir a grafia.
  for (const [word, parts] of Object.entries(syllables)) {
    if (word === "SKATE") continue; // grafia inglesa, pronúncia pt-BR
    const joined = parts.join("");
    const expected = word.toLowerCase().replace(/[\s-]/g, "");
    assert.equal(
      joined,
      expected,
      `separação errada: ${word} -> ${parts.join("-")}`,
    );
  }
  assert.deepEqual(syllables["MAÇÃ"], ["ma", "çã"]);
  assert.deepEqual(syllables["MAÇÃ VERMELHA"], [
    "ma",
    "çã",
    "ver",
    "me",
    "lha",
  ]);
});
