import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyProgress,
  mergeProgress,
  parseServerProgress,
  toServerProgress,
  PROGRESS_RULE_VERSION,
  EPOCH_ISO,
  type ServerProgress,
} from "../lib/progress";
const serverProgress = (overrides: Partial<ServerProgress> = {}) => ({
  stars: 5,
  words: {
    gato: {
      word: "GATO",
      emoji: "🐱",
      category: "animals" as const,
      at: "2026-12-01T10:00:00Z",
    },
  },
  attempts: [{ at: "2026-12-01T10:00:00Z", word: "GATO", correct: true }],
  sessions: [
    {
      id: "s1",
      activityId: "figuras-animals-fazenda",
      startedAt: "2026-12-01T10:00:00Z",
      milliseconds: 60000,
    },
  ],
  daily_usage: { "2026-12-01": { milliseconds: 60000, activities: 1 } },
  rule_version: "v3",
  updated_at: "2026-12-01T10:00:00Z",
  ...overrides,
});
test("sincronização: mesclar guarda a primeira vez da palavra e o maior total de estrelas", () => {
  const local = {
    ...emptyProgress,
    stars: 8,
    practice: {
      ...emptyProgress.practice,
      words: {
        gato: {
          word: "GATO",
          emoji: "🐱",
          category: "animals" as const,
          at: "2026-11-30T09:00:00Z",
        },
        bola: {
          word: "BOLA",
          emoji: "⚽",
          category: "objects" as const,
          at: "2026-12-02T09:00:00Z",
        },
      },
    },
  };
  const merged = mergeProgress(local, serverProgress());
  assert.equal(merged.stars, 8);
  assert.equal(merged.practice.words.gato.at, "2026-11-30T09:00:00Z");
  assert.equal(merged.practice.words.bola.word, "BOLA");
});
test("sincronização: sessões unem por id e tentativas não duplicam", () => {
  const attempt = { at: "2026-12-01T10:00:00Z", word: "GATO", correct: true };
  const local = {
    ...emptyProgress,
    practice: {
      ...emptyProgress.practice,
      attempts: [
        attempt,
        { at: "2026-12-02T10:00:00Z", word: "BOLA", correct: false },
      ],
      sessions: [
        {
          id: "s1",
          activityId: "figuras-animals-fazenda",
          startedAt: "2026-12-01T10:00:00Z",
          milliseconds: 60000,
        },
        {
          id: "s2",
          activityId: "figuras-animals-fazenda",
          startedAt: "2026-12-02T10:00:00Z",
          milliseconds: 30000,
        },
      ],
    },
  };
  const merged = mergeProgress(local, serverProgress());
  assert.equal(merged.practice.attempts.length, 2);
  assert.equal(merged.practice.sessions.length, 2);
  assert.deepEqual(
    merged.practice.sessions.map((s) => s.id),
    ["s1", "s2"],
  );
});
test("sincronização: uso diário pega o maior valor do dia, sem somar duas vezes", () => {
  const local = {
    ...emptyProgress,
    practice: {
      ...emptyProgress.practice,
      dailyUsage: {
        "2026-12-01": { milliseconds: 90000, activities: 1 },
        "2026-12-02": { milliseconds: 10000, activities: 2 },
      },
    },
  };
  const merged = mergeProgress(local, serverProgress());
  assert.deepEqual(merged.practice.dailyUsage["2026-12-01"], {
    milliseconds: 90000,
    activities: 1,
  });
  assert.deepEqual(merged.practice.dailyUsage["2026-12-02"], {
    milliseconds: 10000,
    activities: 2,
  });
});
test("sincronização: carga inválida é rejeitada (estrelas negativas, vetores fora do limite, data inválida)", () => {
  assert.equal(parseServerProgress(serverProgress({ stars: -1 })), null);
  assert.equal(parseServerProgress(serverProgress({ stars: 1.5 })), null);
  assert.equal(
    parseServerProgress(serverProgress({ updated_at: "não é data" })),
    null,
  );
  assert.equal(
    parseServerProgress(serverProgress({ attempts: "não é vetor" as never })),
    null,
  );
  assert.equal(
    parseServerProgress(
      serverProgress({
        attempts: Array.from({ length: 2001 }, () => ({
          at: "2026-12-01T10:00:00Z",
          word: "GATO",
          correct: true,
        })),
      }),
    ),
    null,
  );
  assert.equal(
    parseServerProgress(
      serverProgress({
        sessions: Array.from({ length: 301 }, (_, i) => ({
          id: `s${i}`,
          activityId: "a",
          startedAt: "2026-12-01T10:00:00Z",
          milliseconds: 1,
        })),
      }),
    ),
    null,
  );
  const valid = parseServerProgress(serverProgress());
  assert.equal(valid?.stars, 5);
  assert.equal(valid?.rule_version, "v3");
});
test("sincronização: envio leva a versão da regra e a data da última mudança local", () => {
  const payload = toServerProgress(
    { ...emptyProgress, stars: 3 },
    "2026-12-06T10:00:00Z",
  );
  assert.equal(payload.stars, 3);
  assert.equal(payload.rule_version, PROGRESS_RULE_VERSION);
  assert.equal(payload.updated_at, "2026-12-06T10:00:00Z");
  assert.equal(
    toServerProgress(emptyProgress, "inválida").updated_at,
    EPOCH_ISO,
  );
});
