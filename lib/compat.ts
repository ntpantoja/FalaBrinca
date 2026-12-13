/**
 * Compatibilidade com Safari antigo (iPad da família): crypto.randomUUID e
 * structuredClone só existem do Safari 15.4 em diante. Sem alternativa, uma
 * exceção dentro do "voltar" impedia a troca de tela e o botão parecia morto.
 */
export function safeId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto)
      return crypto.randomUUID();
  } catch {}
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function cloneData<T>(value: T): T {
  try {
    if (typeof structuredClone === "function") return structuredClone(value);
  } catch {}
  return JSON.parse(JSON.stringify(value)) as T;
}
