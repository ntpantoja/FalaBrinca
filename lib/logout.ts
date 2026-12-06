// Sair da conta neste navegador, sem tocar na assinatura nem nos dispositivos.
//
// O logout é só local (scope "local" no Supabase): ele limpa a sessão deste
// navegador, mas NÃO libera uma vaga de dispositivo. O aparelho continua
// registrado até ser desconectado em /dispositivos. Quem chama decide o que
// fazer depois (limpar o estado local, redirecionar, mostrar mensagem).
import { browserAuth } from "./supabase-browser";

export async function signOutLocal(): Promise<boolean> {
  const auth = browserAuth();
  if (!auth) return false;
  const { error } = await auth.auth.signOut({ scope: "local" });
  return !error;
}
