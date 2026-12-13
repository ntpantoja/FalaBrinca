import test from "node:test";
import assert from "node:assert/strict";
import { cloneData, safeId } from "../lib/compat";

test("safeId gera ids únicos mesmo sem crypto.randomUUID (Safari antigo)", () => {
  const ids = new Set(Array.from({ length: 200 }, () => safeId()));
  assert.equal(ids.size, 200);
  for (const id of ids) assert.ok(id.length >= 8);
});

test("cloneData copia profunda sem compartilhar referências", () => {
  const original = { practice: { sessions: [{ id: "a" }] }, stars: 3 };
  const copy = cloneData(original);
  assert.deepEqual(copy, original);
  copy.practice.sessions[0].id = "b";
  assert.equal(original.practice.sessions[0].id, "a");
});
