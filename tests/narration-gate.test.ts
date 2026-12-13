import test from "node:test";
import assert from "node:assert/strict";
import {
  AUDIO_END_MARGIN_MS,
  AUDIO_MAX_WAIT_MS,
  audioWaitMs,
  ttsWaitMs,
} from "../lib/narration-gate";

// O botão "Próxima" só libera quando a narração termina; estes prazos são
// a rede de segurança para a criança nunca ficar travada se o som falhar.

test("arquivo: espera a duração dele (ajustada pela velocidade) + margem", () => {
  assert.equal(audioWaitMs(5, 1), 5000 + AUDIO_END_MARGIN_MS);
  assert.equal(audioWaitMs(5, 0.5), 10000 + AUDIO_END_MARGIN_MS);
  assert.equal(audioWaitMs(5, 1.25), 4000 + AUDIO_END_MARGIN_MS);
});

test("arquivo: duração desconhecida ou absurda cai no teto de espera", () => {
  assert.equal(audioWaitMs(Number.NaN, 1), AUDIO_MAX_WAIT_MS);
  assert.equal(audioWaitMs(0, 1), AUDIO_MAX_WAIT_MS);
  assert.equal(audioWaitMs(600, 1), AUDIO_MAX_WAIT_MS);
});

test("voz do aparelho: espera estimada pelo texto, com teto", () => {
  assert.ok(ttsWaitMs("Macaco.") >= 3000);
  assert.ok(ttsWaitMs("Plantei o feijão na terra.") > ttsWaitMs("Macaco."));
  assert.equal(ttsWaitMs("a".repeat(1000)), 30000);
});
