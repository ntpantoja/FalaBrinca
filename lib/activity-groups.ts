import type { ActivityKind } from "./catalog";
export const activityGroups = {
  learning: "Palavras e frases",
  puzzle: "Quebra-cabeças",
  memory: "Jogos de memória",
  scene: "Cenas",
  sequence: "Sequências",
  matching: "Ligar as figuras",
} as const;
export type ActivityGroup = keyof typeof activityGroups;
export function activityGroup(kind: ActivityKind): ActivityGroup {
  return kind === "puzzle" ||
    kind === "memory" ||
    kind === "scene" ||
    kind === "sequence" ||
    kind === "matching"
    ? kind
    : "learning";
}
