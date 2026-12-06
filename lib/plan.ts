export const TRIAL_PERIOD_DAYS = 7;
export const PLANS = {
  monthly: {
    amount: 1990,
    currency: "brl",
    interval: "month",
    label: "R$ 19,90",
    name: "Mensal",
    description:
      "7 dias grátis, depois R$ 19,90 por mês. Renovação automática até cancelar. Cerca de R$ 0,66 por dia.",
    env: "STRIPE_PRICE_ID",
    mode: "subscription",
  },
  annual: {
    amount: 17990,
    currency: "brl",
    interval: "year",
    label: "R$ 179,90",
    name: "Anual com renovação",
    description:
      "7 dias grátis, depois R$ 179,90 por ano, cobrados de uma vez, sem parcelamento. Renovação anual automática até cancelar. Equivale a R$ 14,99/mês — cerca de 25% de desconto em relação ao mensal. Cerca de R$ 0,50 por dia.",
    env: "STRIPE_ANNUAL_PRICE_ID",
    mode: "subscription",
  },
  yearly_pass: {
    amount: 50000,
    currency: "brl",
    interval: null,
    label: "R$ 500,00",
    name: "12 meses sem renovação",
    description:
      "Pagamento único de R$ 500 por 12 meses. Sem renovação automática. Equivale a aproximadamente R$ 41,67/mês.",
    env: "STRIPE_YEAR_PASS_PRICE_ID",
    mode: "payment",
  },
} as const;
export type PlanId = keyof typeof PLANS;
// Keep the retired pass for existing entitlements, refunds and historical reports.
export const AVAILABLE_PLAN_IDS = ["monthly", "annual"] as const;
export type AvailablePlanId = (typeof AVAILABLE_PLAN_IDS)[number];
// Preço psicológico: o anual é a opção recomendada (R$ 14,99/mês, ~25% off).
export const RECOMMENDED_PLAN_ID = "annual" as const;
export function isAvailablePlanId(value: unknown): value is AvailablePlanId {
  return value === "monthly" || value === "annual";
}
export const PLAN = PLANS.monthly;
export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && Object.hasOwn(PLANS, value);
}
export function matchesPlan(
  price: {
    active: boolean;
    unit_amount: number | null;
    currency: string;
    type: string;
    recurring?: { interval: string; interval_count: number } | null;
  },
  id: PlanId = "monthly",
) {
  const plan = PLANS[id];
  return (
    price.active &&
    price.unit_amount === plan.amount &&
    price.currency === plan.currency &&
    (plan.mode === "payment"
      ? price.type === "one_time" && !price.recurring
      : price.type === "recurring" &&
        price.recurring?.interval === plan.interval &&
        price.recurring.interval_count === 1)
  );
}
export function hasAccess(
  subscription: {
    status: string;
    items: { data: Array<{ price: { id: string } }> };
  },
  priceId: string,
) {
  return (
    ["active", "trialing"].includes(subscription.status) &&
    subscription.items.data.some((item) => item.price.id === priceId)
  );
}
export function passEnd(paidAt: number) {
  const start = new Date(paidAt * 1000);
  const end = new Date(start);
  end.setUTCFullYear(start.getUTCFullYear() + 1);
  // February 29 ends on February 28 in a non-leap year.
  if (end.getUTCMonth() !== start.getUTCMonth()) end.setUTCDate(0);
  return end.toISOString();
}
