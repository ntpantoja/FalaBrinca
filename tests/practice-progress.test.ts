import test from "node:test";
import assert from "node:assert/strict";
import {
  selectionSummary,
  dailySelectionSummary,
  creditRoundStar,
  recordPracticedWord,
  COUNTING_RULE_VERSION,
  weeklyCounts,
  canRedeem,
  readPractice,
  wordKey,
} from "../lib/practice-progress";
test("seleções calculam percentual real e não inventam tentativas ou nota de fala", () => {
  assert.deepEqual(selectionSummary([]), { correct: 0, total: 0, percent: 0 });
  const at = "2026-10-28T15:00:00Z";
  assert.deepEqual(
    selectionSummary([
      { at, word: "GATO", correct: false },
      { at, word: "GATO", correct: true },
      { at, word: "BOLA", correct: true },
    ]),
    { correct: 2, total: 3, percent: 67 },
  );
});
test("regra única: 1 estrela por rodada, 0 por repetir a palavra no dia", () => {
  const empty = readPractice(undefined);
  const now = new Date("2026-12-06T15:00:00Z");
  const first = creditRoundStar(empty, "GATO", now);
  assert.equal(first.awarded, true);
  assert.equal(first.practice.ruleVersion, COUNTING_RULE_VERSION);
  // Repetir a mesma palavra no mesmo dia não dá estrela extra.
  assert.equal(creditRoundStar(first.practice, "gato", now).awarded, false);
  // Outra palavra no mesmo dia dá estrela; a mesma palavra noutro dia também.
  assert.equal(creditRoundStar(first.practice, "BOLA", now).awarded, true);
  assert.equal(
    creditRoundStar(first.practice, "GATO", new Date("2026-12-07T15:00:00Z"))
      .awarded,
    true,
  );
  // A palavra conta como praticada ao registar, sem estrela.
  const recorded = recordPracticedWord(empty, {
    name: "GATO",
    emoji: "🐱",
  }, "animals", now);
  assert.equal(Object.keys(recorded.words).length, 1);
  assert.equal(recordPracticedWord(recorded, {
    name: "gato",
    emoji: "🐱",
  }, "animals", now).words.gato.at, recorded.words.gato.at);
});
test("precisão do dia filtra tentativas de outros dias", () => {
  const attempts = [
    { at: "2026-12-06T15:00:00Z", word: "GATO", correct: false },
    { at: "2026-12-06T15:01:00Z", word: "GATO", correct: true },
    { at: "2026-12-05T15:00:00Z", word: "BOLA", correct: true },
  ];
  assert.deepEqual(dailySelectionSummary(attempts, new Date("2026-12-06T16:00:00Z")), {
    correct: 1,
    total: 2,
    percent: 50,
  });
});
test("progresso sem versão da regra é marcado como regra antiga", () => {
  const legacy = readPractice({ stars: 5 });
  assert.equal(legacy.ruleVersion, 1);
  assert.equal(legacy.legacyStars, 0);
  assert.equal(readPractice({ ruleVersion: 2, legacyStars: 5 }).legacyStars, 5);
  assert.equal(readPractice(undefined).ruleVersion, COUNTING_RULE_VERSION);
});
test("precisão usa os contadores agregados quando as tentativas são cortadas", () => {
  const at = "2026-10-28T15:00:00Z";
  assert.deepEqual(
    selectionSummary([{ at, word: "GATO", correct: true }], {
      totalAttempts: 2500,
      totalCorrect: 2000,
    }),
    { correct: 2000, total: 2500, percent: 80 },
  );
  // Sem contadores, o vetor continua valendo.
  assert.deepEqual(
    selectionSummary([{ at, word: "GATO", correct: true }]),
    { correct: 1, total: 1, percent: 100 },
  );
});
test("evolução semanal separa palavras novas das revisadas", () => {
  const chart = weeklyCounts(
    {
      gato: {
        word: "GATO",
        emoji: "🐱",
        category: "animals",
        at: "2026-10-27T15:00:00Z",
      },
      bola: {
        word: "BOLA",
        emoji: "⚽",
        category: "objects",
        at: "2026-10-28T15:00:00Z",
      },
    },
    new Date("2026-10-28T16:00:00Z"),
    [
      { at: "2026-10-28T15:00:00Z", word: "GATO", correct: true },
      { at: "2026-10-28T15:05:00Z", word: "GATO", correct: false },
      { at: "2026-10-28T15:10:00Z", word: "BOLA", correct: true },
    ],
  );
  assert.equal(chart.find((d) => d.key === "2026-10-27")?.count, 1);
  assert.equal(chart.find((d) => d.key === "2026-10-27")?.reviewed, 0);
  assert.equal(chart.find((d) => d.key === "2026-10-28")?.count, 1);
  assert.equal(chart.find((d) => d.key === "2026-10-28")?.reviewed, 1);
});
test("contadores agregados sobrevivem à leitura e rejeitam valores inválidos", () => {
  assert.equal(readPractice({}).totalAttempts, 0);
  assert.equal(readPractice({}).totalCorrect, 0);
  const safe = readPractice({ totalAttempts: 2500, totalCorrect: 2000 });
  assert.equal(safe.totalAttempts, 2500);
  assert.equal(safe.totalCorrect, 2000);
  assert.equal(readPractice({ totalAttempts: -1, totalCorrect: "x" }).totalAttempts, 0);
  assert.equal(readPractice({ totalAttempts: 5, totalCorrect: 9 }).totalCorrect, 5);
});
test("recompensas respeitam a linha inicial e só podem ser registradas uma vez", () => {
  const goal = {
    id: "1",
    title: "Brincadeira",
    target: 5,
    baseline: 10,
    createdAt: "2026-10-28T15:00:00Z",
  };
  assert.equal(canRedeem(goal, 14), false);
  assert.equal(canRedeem(goal, 15), true);
  assert.equal(
    canRedeem({ ...goal, redeemedAt: "2026-10-28T16:00:00Z" }, 20),
    false,
  );
});
test("evolução semanal usa dias de São Paulo, inclusive na virada UTC", () => {
  const chart = weeklyCounts(
    {
      gato: {
        word: "GATO",
        emoji: "🐱",
        category: "animals",
        at: "2026-10-28T01:30:00Z",
      },
      bola: {
        word: "BOLA",
        emoji: "⚽",
        category: "objects",
        at: "2026-10-28T15:00:00Z",
      },
    },
    new Date("2026-10-28T16:00:00Z"),
  );
  assert.equal(chart.length, 7);
  assert.equal(chart.find((d) => d.key === "2026-10-27")?.count, 1);
  assert.equal(chart.find((d) => d.key === "2026-10-28")?.count, 1);
});
test("dados antigos ou inválidos não quebram o novo painel", () => {
  assert.equal(readPractice(undefined).sessions.length, 0);
  const safe = readPractice({
    attempts: [{ correct: "yes" }],
    sessions: [{ milliseconds: -1 }],
    volume: 9,
    rate: 0,
    showLabels: "true",
  });
  assert.equal(safe.attempts.length, 0);
  assert.equal(safe.sessions.length, 0);
  assert.equal(safe.volume, 1);
  assert.equal(safe.rate, 0.8);
  assert.equal(safe.showLabels, false);
  assert.equal(wordKey(" GATO "), "gato");
});

test("metas diárias preservam compatibilidade e rejeitam valores inválidos", () => {
  assert.deepEqual(readPractice({}).dailyPlan, {
    minutes: null,
    activities: null,
  });
  assert.deepEqual(
    readPractice({
      dailyPlan: { minutes: -1, activities: Infinity },
      dailyUsage: { bad: { milliseconds: NaN, activities: -1 } },
    }).dailyUsage,
    {},
  );
  assert.deepEqual(
    readPractice({ dailyPlan: { minutes: 10, activities: 3 } }).dailyPlan,
    { minutes: 10, activities: 3 },
  );
});
