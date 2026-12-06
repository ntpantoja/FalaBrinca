import test from "node:test";
import assert from "node:assert/strict";
import { matchesPlan, hasAccess } from "../lib/plan.ts";
const price = {
  active: true,
  unit_amount: 1990,
  currency: "brl",
  type: "recurring",
  recurring: { interval: "month", interval_count: 1 },
};
test("só aceita preço ativo de R$ 19,90 por mês em BRL", () => {
  assert.equal(matchesPlan(price), true);
  for (const override of [
    { active: false },
    { unit_amount: 500 },
    { unit_amount: 5000 },
    { currency: "usd" },
    { type: "one_time" },
    { recurring: { interval: "year", interval_count: 1 } },
    { recurring: { interval: "month", interval_count: 3 } },
    { recurring: null },
  ])
    assert.equal(matchesPlan({ ...price, ...override }), false);
});
test("acesso exige assinatura ativa ou teste e o preço correto", () => {
  const subscription = {
    status: "active",
    items: { data: [{ price: { id: "price_expected" } }] },
  };
  assert.equal(hasAccess(subscription, "price_expected"), true);
  assert.equal(
    hasAccess({ ...subscription, status: "trialing" }, "price_expected"),
    true,
  );
  for (const status of [
    "past_due",
    "unpaid",
    "paused",
    "canceled",
    "incomplete",
    "incomplete_expired",
  ])
    assert.equal(
      hasAccess({ ...subscription, status }, "price_expected"),
      false,
    );
  assert.equal(hasAccess(subscription, "price_other"), false);
  assert.equal(
    hasAccess({ ...subscription, items: { data: [] } }, "price_expected"),
    false,
  );
});

import { PLANS, isPlanId, passEnd, RECOMMENDED_PLAN_ID } from "../lib/plan.ts";
import { estimateSales } from "../lib/commercial.ts";
test("preços mensal/anual e passe legado exigem tipo e intervalo corretos", () => {
  assert.equal(PLANS.monthly.amount, 1990);
  assert.equal(PLANS.annual.amount, 17990);
  assert.equal(PLANS.yearly_pass.amount, 50000);
  const yearly = {
    ...price,
    unit_amount: 17990,
    recurring: { interval: "year", interval_count: 1 },
  };
  assert.equal(matchesPlan(yearly, "annual"), true);
  assert.equal(matchesPlan(yearly, "monthly"), false);
  assert.equal(
    matchesPlan(
      { ...yearly, recurring: { interval: "month", interval_count: 1 } },
      "annual",
    ),
    false,
  );
  const pass = {
    ...price,
    unit_amount: 50000,
    type: "one_time",
    recurring: null,
  };
  assert.equal(matchesPlan(pass, "yearly_pass"), true);
  assert.equal(
    matchesPlan(
      {
        ...pass,
        type: "recurring",
        recurring: { interval: "year", interval_count: 1 },
      },
      "yearly_pass",
    ),
    false,
  );
  assert.equal(isPlanId("discount"), false);
  assert.equal(isPlanId("annual"), true);
});
test("anual recomendado equivale a R$ 14,99/mês, cerca de 25% abaixo do mensal", () => {
  assert.equal(RECOMMENDED_PLAN_ID, "annual");
  assert.ok(Math.abs(PLANS.annual.amount / 12 - 1499.1667) < 0.01);
  const discount =
    (PLANS.monthly.amount * 12 - PLANS.annual.amount) /
    (PLANS.monthly.amount * 12);
  assert.ok(discount > 0.24 && discount < 0.25);
});
test("passe termina em um ano de calendário e trata 29 de fevereiro", () => {
  assert.equal(
    passEnd(Date.parse("2024-02-29T10:00:00Z") / 1000),
    "2025-02-28T10:00:00.000Z",
  );
  assert.equal(
    passEnd(Date.parse("2026-11-12T10:00:00Z") / 1000),
    "2027-11-12T10:00:00.000Z",
  );
});
test("simulação separa entrada de caixa, recorrência e equivalente dos passes", () => {
  const value = estimateSales(10, 2, 3, 100, 5, 2);
  assert.equal(value.gross, 2058.8);
  assert.ok(Math.abs(value.mrr - (199 + 359.8 / 12)) < 0.000001);
  assert.equal(value.passEquivalent, 125);
  assert.ok(Math.abs(value.estimatedBalance - 1825.86) < 0.000001);
});

import { matchesTestPrice } from "../lib/billing-test";
test("preço privado exige R$ 5 em BRL por mês, sem aceitar cobrança única ou anual", () => {
  const p = {
    active: true,
    unit_amount: 500,
    currency: "brl",
    type: "recurring",
    recurring: { interval: "month", interval_count: 1 },
  };
  assert.equal(matchesTestPrice(p), true);
  for (const change of [
    { unit_amount: 5000 },
    { currency: "usd" },
    { active: false },
    { type: "one_time" },
    { recurring: { interval: "year", interval_count: 1 } },
  ])
    assert.equal(matchesTestPrice({ ...p, ...change }), false);
});

import { billingTestSetup } from "../lib/billing-test";
test("diagnóstico do teste distingue variável ausente, desativação e conta diferente", () => {
  const keys = [
    "STRIPE_TEST_PRICE_ID",
    "BILLING_TEST_ENABLED",
    "BILLING_TEST_USER_ID",
    "MASTER_USER_ID",
  ] as const;
  const previous = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    delete process.env.STRIPE_TEST_PRICE_ID;
    assert.equal(billingTestSetup("owner").status, "missing_price");
    process.env.STRIPE_TEST_PRICE_ID = "price_private_test";
    process.env.BILLING_TEST_ENABLED = "false";
    assert.equal(billingTestSetup("owner").status, "disabled");
    process.env.BILLING_TEST_ENABLED = "true";
    process.env.MASTER_USER_ID = "owner";
    process.env.BILLING_TEST_USER_ID = "another";
    assert.equal(billingTestSetup("owner").status, "different_account");
    delete process.env.BILLING_TEST_USER_ID;
    assert.equal(billingTestSetup("owner").status, "ready");
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
