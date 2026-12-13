"use client";
import Link from "next/link";
import { authenticatedFetch, sessionForRequest } from "../../lib/session";
import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { browserAuth } from "../../lib/supabase-browser";
import { signOutLocal } from "../../lib/logout";
import {
  PLANS,
  AVAILABLE_PLAN_IDS,
  RECOMMENDED_PLAN_ID,
  type AvailablePlanId,
  type PlanId,
} from "../../lib/plan";
import { type FamilyProfile } from "../../lib/profile";
import { BrandLogo } from "../../components/brand-logo";

type Account = {
  active: boolean;
  testCheckoutEnabled?: boolean;
  testCheckoutSetup?: { status: string; message: string };
  testBillingUnavailable?: boolean;
  canTestPurchase?: boolean;
  isTestSubscription?: boolean;
  testSubscriptionStatus?: string | null;
  testCancelAtPeriodEnd?: boolean;
  plan?: PlanId;
  status: string;
  canManage: boolean;
  isMaster?: boolean;
  cancelAtPeriodEnd?: boolean;
  periodEnd?: string;
};
const statuses: Record<string, string> = {
  master: "Acesso master",
  active: "Ativa",
  trialing: "Período de teste",
  past_due: "Pagamento pendente",
  unpaid: "Pagamento não concluído",
  canceled: "Cancelada",
  incomplete: "Pagamento em andamento",
  incomplete_expired: "Pagamento expirado",
  paused: "Pausada",
  none: "Sem assinatura",
};
export default function AccountPage() {
  const [selectedPlan, setSelectedPlan] =
    useState<AvailablePlanId>(RECOMMENDED_PLAN_ID);
  const [connectionError, setConnectionError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [managing, setManaging] = useState(false);
  const [mode, setMode] = useState<"signup" | "login" | "reset">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [account, setAccount] = useState<Account | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(true);
  const [checkoutConfirming, setCheckoutConfirming] = useState(false);
  const [profile, setProfile] = useState<FamilyProfile | null>(null);
  const [profileState, setProfileState] = useState<
    "loading" | "edit" | "ready" | "error"
  >("loading");
  const [guardian, setGuardian] = useState("");
  const [child, setChild] = useState("");
  const [consent, setConsent] = useState(false);
  async function refresh() {
    setLoadingAccount(true);
    try {
      const response = await authenticatedFetch("/api/account", {
        cache: "no-store",
      });
      const data: Account & { error?: unknown } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok)
        throw new Error(
          typeof data.error === "string" && data.error
            ? data.error
            : "Não foi possível consultar sua assinatura.",
        );
      setAccount(data);
      return data;
    } catch (e) {
      setMessage(
        e instanceof Error && e.message
          ? e.message
          : "Não foi possível consultar sua assinatura.",
      );
    } finally {
      setLoadingAccount(false);
    }
  }
  async function loadProfile() {
    setProfileState("loading");
    try {
      const response = await authenticatedFetch("/api/profile", {
        cache: "no-store",
      });
      const data: { error?: unknown; profile?: FamilyProfile } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok)
        throw new Error(
          typeof data.error === "string" && data.error
            ? data.error
            : "Não foi possível carregar o perfil.",
        );
      setProfile(data.profile ?? null);
      if (data.profile) {
        setGuardian(data.profile.guardian_name);
        setChild(data.profile.child_first_name);
        setProfileState("ready");
      } else setProfileState("edit");
    } catch (e) {
      setProfileState("error");
      setMessage(
        e instanceof Error && e.message
          ? e.message
          : "Não foi possível carregar o perfil.",
      );
    }
  }
  useEffect(() => {
    const auth = browserAuth();
    setConfigured(!!auth);
    if (!auth) {
      setReady(true);
      return;
    }
    let alive = true;
    let changed = false;
    const {
      data: { subscription },
    } = auth.auth.onAuthStateChange((_event, session) => {
      changed = true;
      if (alive) {
        setUser(session?.user ?? null);
        setReady(true);
        if (session) {
          setPending("");
          try {
            sessionStorage.removeItem("falabrinca-pending-email");
          } catch {}
        }
      }
    });
    void sessionForRequest()
      .then((session) => {
        if (alive && !changed) {
          setUser(session?.user ?? null);
          setReady(true);
        }
      })
      .catch((error) => {
        if (alive) {
          setConnectionError(
            error instanceof Error
              ? error.message
              : "Não foi possível reconectar.",
          );
          setReady(true);
        }
      });
    try {
      const stored = sessionStorage.getItem("falabrinca-pending-email");
      if (stored) {
        setPending(stored);
        setEmail(stored);
      }
    } catch {}
    const params = new URLSearchParams(window.location.search);
    setManaging(params.get("gerenciar") === "1");
    if (params.get("modo") === "login") setMode("login");
    if (params.has("assinatura"))
      setMessage(
        "Escolha uma modalidade de pagamento para acessar a biblioteca de atividades.",
      );
    if (params.has("checkout"))
      setMessage(
        params.get("checkout") === "success"
          ? "Você voltou do pagamento. Estamos conferindo a liberação do seu acesso."
          : "O checkout foi fechado. Você pode escolher a assinatura quando quiser.",
      );
    if (params.has("reenviar")) setMode("signup");
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (user) {
      setGuardian(
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name.slice(0, 80)
          : "",
      );
      void refresh().then((result) => {
        if (!result?.isMaster) void loadProfile();
      });
    } else {
      setProfile(null);
      setAccount(null);
      setGuardian("");
      setChild("");
    }
  }, [user?.id]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const auth = browserAuth();
    if (!auth) return;
    setBusy(true);
    setMessage("");
    try {
      if (mode === "reset") {
        const { error } = await auth.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/recuperar-senha`,
        });
        if (error) throw error;
        setMessage(
          "Se houver uma conta com esse e-mail, você receberá as instruções de recuperação.",
        );
      } else if (mode === "signup") {
        const { data, error } = await auth.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/continuar`,
          },
        });
        // Supabase can return an obfuscated user with no identities for an
        // existing confirmed account instead of an explicit duplicate error.
        if (
          error?.code === "user_already_exists" ||
          (!error && !data.session && data.user?.identities?.length === 0)
        ) {
          setPassword("");
          setPending("");
          setCooldown(0);
          setMode("login");
          try {
            sessionStorage.removeItem("falabrinca-pending-email");
          } catch {}
          setMessage(
            "Este e-mail já está cadastrado. Entre com sua senha ou com Google. Se esqueceu a senha, toque em Esqueci minha senha.",
          );
          return;
        }
        if (error) throw error;
        setPassword("");
        if (!data.session) {
          setPending(email.trim());
          setCooldown(60);
          try {
            sessionStorage.setItem("falabrinca-pending-email", email.trim());
          } catch {}
        } else setMessage("Acesso confirmado! Vamos conhecer sua família.");
      } else {
        const { error } = await auth.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setPassword("");
        setPending("");
        setMessage("Que bom ter você aqui!");
      }
    } catch {
      setMessage(
        mode === "login"
          ? "Não foi possível entrar. Confira e-mail, senha e a confirmação do cadastro."
          : "Não foi possível concluir agora. Confira os dados e tente novamente em alguns instantes.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    const auth = browserAuth();
    if (!auth) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await auth.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/continuar`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch {
      setMessage(
        "Não foi possível abrir o Google. Verifique sua conexão e tente novamente, ou entre com seu e-mail.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    const auth = browserAuth();
    if (!auth || cooldown) return;
    setBusy(true);
    const { error } = await auth.auth.resend({
      type: "signup",
      email: pending || email,
      options: { emailRedirectTo: `${window.location.origin}/auth/continuar` },
    });
    setCooldown(60);
    setMessage(
      error
        ? "Não foi possível reenviar agora. Aguarde um minuto e tente novamente."
        : "Solicitamos o reenvio da confirmação. Se a conta ainda não estiver confirmada, confira seu e-mail e use o link mais recente.",
    );
    setBusy(false);
  }
  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await authenticatedFetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guardian_name: guardian,
          child_first_name: child,
          consent,
        }),
      });
      const data: { error?: unknown; profile?: FamilyProfile } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok)
        throw new Error(
          typeof data.error === "string" && data.error
            ? data.error
            : "Não foi possível salvar.",
        );
      setProfile(data.profile ?? null);
      setProfileState("ready");
      setConsent(false);
      setMessage("Perfil salvo. Agora você pode confirmar sua assinatura.");
      requestAnimationFrame(() =>
        document
          .getElementById("assinar")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  async function billing(path: "checkout" | "portal", testPurchase = false) {
    setBusy(true);
    setMessage("");
    try {
      const response = await authenticatedFetch(`/api/${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body:
          path === "checkout"
            ? JSON.stringify({
                plan: testPurchase ? "monthly" : selectedPlan,
                ...(testPurchase ? { testPurchase: true } : {}),
              })
            : undefined,
      });
      const data: { error?: unknown; url?: string } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok || !data.url)
        throw new Error(
          typeof data.error === "string" && data.error
            ? data.error
            : "Pagamento indisponível.",
        );
      window.location.assign(data.url);
    } catch (e) {
      setMessage(
        e instanceof Error && e.message
          ? e.message
          : "Não foi possível continuar.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    const ok = await signOutLocal();
    if (!ok) setMessage("Não foi possível sair. Tente novamente.");
    else {
      setUser(null);
      setProfile(null);
      setAccount(null);
      setPending("");
      setMessage("Você saiu da conta.");
    }
    setBusy(false);
  }
  async function deleteNames() {
    if (
      !window.confirm(
        "Apagar os nomes da família? Isso não cancela a assinatura nem apaga o progresso neste dispositivo.",
      )
    )
      return;
    setBusy(true);
    try {
      const response = await authenticatedFetch("/api/profile", {
        method: "DELETE",
      });
      if (!response.ok) throw new Error();
      setProfile(null);
      setGuardian("");
      setChild("");
      setProfileState("edit");
      setMessage("Os nomes foram apagados.");
    } catch {
      setMessage("Não foi possível apagar os nomes. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  // An active subscriber stays on /conta: the account page is where they
  // manage the subscription. Only the master account is sent to /admin.
  useEffect(() => {
    if (!managing && user && account?.isMaster)
      window.location.replace("/admin");
  }, [managing, user?.id, account?.isMaster]);
  useEffect(() => {
    if (account?.isMaster && window.location.hash === "#teste-compra")
      requestAnimationFrame(() =>
        document
          .getElementById("teste-compra")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
  }, [account?.isMaster]);
  useEffect(() => {
    if (
      !user ||
      account?.active ||
      new URLSearchParams(window.location.search).get("checkout") !== "success"
    )
      return;
    let count = 0;
    setCheckoutConfirming(true);
    const timer = setInterval(() => {
      count++;
      void refresh();
      if (count >= 8) {
        clearInterval(timer);
        setCheckoutConfirming(false);
        setMessage(
          "Ainda estamos confirmando seu pagamento. Atualize o status.",
        );
      }
    }, 2000);
    return () => {
      clearInterval(timer);
      setCheckoutConfirming(false);
    };
  }, [user?.id, account?.active]);
  if (connectionError)
    return (
      <main className="auth-bridge">
        <section className="account-card">
          <h1>Vamos reconectar?</h1>
          <p role="status">{connectionError}</p>
          <button className="primary" onClick={() => window.location.reload()}>
            Tentar novamente
          </button>
        </section>
      </main>
    );
  return (
    <main className="auth-entry">
      <header className="auth-entry-brand">
        <BrandLogo size={88} className="brand-logo" />
        <h1>
          Fala<span>Brinca</span>
        </h1>
        <p>Vamos praticar juntos! 🌈</p>
      </header>
      <div className="entry-steps" aria-label="Etapas de acesso">
        <span className={user ? "done" : "current"}>1 · Conta</span>
        <i>→</i>
        <span
          className={
            profileState === "ready" || account?.isMaster
              ? "done"
              : user
                ? "current"
                : ""
          }
        >
          2 · Perfil
        </span>
        <i>→</i>
        <span
          className={
            account?.active
              ? "done"
              : user && profileState === "ready"
                ? "current"
                : ""
          }
        >
          3 · Assinatura
        </span>
      </div>
      <div className="entry-grid">
        <section className="entry-form kids-card">
          {!ready ? (
            <p role="status">Preparando seu acesso…</p>
          ) : !configured ? (
            <div className="entry-unavailable">
              <h2>Cadastro em preparação</h2>
              <p>
                O serviço de contas ainda está sendo configurado. Tente
                novamente em alguns instantes.
              </p>
            </div>
          ) : user ? (
            <>
              <div className="signed-in">
                <span>✓ Conectado</span>
                <small>{user.email}</small>
              </div>
              {account?.isMaster ? (
                <div>
                  <h2>Acesso master liberado</h2>
                  <p>
                    Sua conta pode acessar o aplicativo e administrar o
                    conteúdo.
                  </p>
                  <Link
                    className="kids-action purple-action"
                    href="/atividades"
                  >
                    Abrir aplicativo →
                  </Link>
                  <Link className="kids-action outlined-action" href="/admin">
                    Painel master
                  </Link>
                </div>
              ) : profileState === "loading" ? (
                <p>Carregando seu perfil…</p>
              ) : profileState === "error" ? (
                <div>
                  <h2>Vamos tentar de novo?</h2>
                  <p>Não foi possível carregar os dados do perfil.</p>
                  <button
                    className="kids-action outlined-action"
                    onClick={() => void loadProfile()}
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : profileState === "edit" ? (
                <>
                  <h2>Complete seu perfil ✨</h2>
                  <p className="entry-copy">
                    Seu acesso já está confirmado. Preencha os nomes e continue
                    para a assinatura.
                  </p>
                  <form className="account-form" onSubmit={saveProfile}>
                    <label>
                      Seu nome
                      <input
                        required
                        autoComplete="name"
                        minLength={2}
                        maxLength={80}
                        value={guardian}
                        onChange={(e) => setGuardian(e.target.value)}
                      />
                    </label>
                    <label>
                      Primeiro nome da criança
                      <input
                        required
                        autoComplete="off"
                        minLength={2}
                        maxLength={40}
                        value={child}
                        onChange={(e) => setChild(e.target.value)}
                      />
                      <small>
                        Usado apenas para personalizar as boas-vindas.
                      </small>
                    </label>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        required
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                      />
                      Tenho mais de 18 anos e autorização legal para cadastrar o
                      primeiro nome da criança, conforme a{" "}
                      <Link href="/privacidade">
                        Política de Privacidade
                      </Link>{" "}
                      e as{" "}
                      <Link href="/informacoes">
                        informações de privacidade
                      </Link>
                      .
                    </label>
                    <button
                      className="kids-action purple-action"
                      disabled={busy}
                    >
                      {busy ? "Salvando…" : "Continuar para assinatura →"}
                    </button>
                  </form>
                </>
              ) : (
                <div className="entry-profile">
                  <h2>Olá, {profile?.guardian_name.split(" ")[0]}! 👋</h2>
                  <p>Perfil de {profile?.child_first_name} preparado.</p>
                  <button
                    className="entry-link"
                    onClick={() => {
                      setProfileState("edit");
                      setConsent(false);
                    }}
                  >
                    Editar perfil
                  </button>
                  {managing && (
                    <button
                      className="entry-link"
                      disabled={busy}
                      onClick={() => void deleteNames()}
                    >
                      Apagar os nomes cadastrados
                    </button>
                  )}
                </div>
              )}
              {(account?.isMaster ||
                account?.testCheckoutEnabled ||
                account?.testSubscriptionStatus) && (
                <section
                  id="teste-compra"
                  className="entry-membership billing-test-card"
                  aria-label="Compra privada de teste"
                >
                  <h3>Compra de teste · R$ 5,00/mês</h3>
                  {account.testCheckoutSetup && (
                    <p className="billing-test-setup" role="status">
                      {account.testCheckoutSetup.message}
                    </p>
                  )}
                  <p>
                    Exclusivo da conta autorizada. Este teste cria uma
                    assinatura mensal de R$ 5,00, com renovação automática até
                    cancelar. Os planos dos clientes continuam em R$ 19,90/mês e R$
                    179,90/ano.
                  </p>
                  <p>
                    No modo de produção do Stripe, o valor é cobrado de verdade.
                    Após conferir o processo, cancele a assinatura de teste em
                    Gerenciar pagamento e cancelamento.
                  </p>
                  {account.testBillingUnavailable && (
                    <p>
                      Não foi possível consultar o teste agora. Seu acesso
                      master continua ativo; tente atualizar o status em
                      instantes.
                    </p>
                  )}
                  {account.testSubscriptionStatus && (
                    <p>
                      Assinatura de teste:{" "}
                      {statuses[account.testSubscriptionStatus] ??
                        account.testSubscriptionStatus}
                      {account.testCancelAtPeriodEnd
                        ? " · Renovação cancelada"
                        : ""}
                      .
                    </p>
                  )}
                  <button
                    className="kids-action gold-action"
                    disabled={
                      busy || loadingAccount || !account.canTestPurchase
                    }
                    onClick={() => void billing("checkout", true)}
                  >
                    Testar compra por R$ 5,00/mês
                  </button>
                  <button
                    className="entry-link"
                    disabled={busy || loadingAccount}
                    onClick={() => void refresh()}
                  >
                    Atualizar status do teste
                  </button>
                </section>
              )}
              <section className="entry-membership">
                <h3>Seu acesso</h3>
                {account?.plan && (
                  <p>
                    {account.isTestSubscription
                      ? "Assinatura de teste · R$ 5,00/mês"
                      : PLANS[account.plan].name}
                  </p>
                )}
                <Link className="entry-link" href="/dispositivos">
                  Gerenciar meus dispositivos (até 3)
                </Link>
                <span className="status-badge">
                  {loadingAccount
                    ? "Consultando…"
                    : account
                      ? (statuses[account.status] ?? "Em análise")
                      : "Aguardando consulta"}
                </span>
                {account?.periodEnd && (
                  <p>
                    {account.cancelAtPeriodEnd || account.plan === "yearly_pass"
                      ? "Acesso até"
                      : "Fim do período atual"}
                    :{" "}
                    {new Date(account.periodEnd).toLocaleDateString("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                    })}
                    .
                  </p>
                )}
                {account?.cancelAtPeriodEnd && (
                  <p>
                    A renovação foi cancelada. Você mantém acesso pelo período
                    pago.
                  </p>
                )}
                {!account?.active && (
                  <>
                    {checkoutConfirming && (
                      <p role="status">Confirmando seu pagamento…</p>
                    )}
                    <button
                      className="entry-link"
                      disabled={busy || loadingAccount}
                      onClick={() => void refresh()}
                    >
                      Atualizar status do pagamento
                    </button>
                  </>
                )}
                {account?.active && (
                  <Link
                    className="kids-action purple-action"
                    href="/atividades"
                  >
                    Voltar ao aplicativo →
                  </Link>
                )}
                {account?.canManage && (
                  <button
                    className="kids-action outlined-action"
                    disabled={busy}
                    onClick={() => void billing("portal")}
                  >
                    Gerenciar pagamento e cancelamento
                  </button>
                )}
              </section>
              <button
                className="entry-link muted-action"
                disabled={busy}
                onClick={() => void logout()}
              >
                Sair da conta
              </button>
            </>
          ) : pending ? (
            <div className="email-check">
              <span className="email-illustration">
                ✉️<b>✓</b>
              </span>
              <h2>Confirme seu e-mail 💌</h2>
              <p>
                Confira a caixa de entrada de <strong>{pending}</strong>.
              </p>
              <ol>
                <li>
                  <b>1</b>
                  <span>
                    Abra a mensagem de confirmação. Veja também o spam ou lixo
                    eletrônico.
                  </span>
                </li>
                <li>
                  <b>2</b>
                  <span>
                    Toque no link <strong>Confirmar e-mail</strong> da mensagem
                    mais recente.
                  </span>
                </li>
                <li>
                  <b>3</b>
                  <span>
                    Você volta conectado, preenche seu nome e o primeiro nome da
                    criança e confirma a assinatura. Não precisa digitar a senha
                    novamente.
                  </span>
                </li>
              </ol>
              <button
                className="kids-action outlined-action"
                disabled={busy || cooldown > 0}
                onClick={() => void resend()}
              >
                {cooldown ? `Reenviar em ${cooldown}s` : "Reenviar confirmação"}
              </button>
              <button
                className="entry-link"
                onClick={() => {
                  setPending("");
                  setMode("login");
                  try {
                    sessionStorage.removeItem("falabrinca-pending-email");
                  } catch {}
                }}
              >
                Usar outro e-mail ou entrar
              </button>
            </div>
          ) : (
            <>
              <div
                className="auth-tabs"
                role="group"
                aria-label="Tipo de acesso"
              >
                <button
                  className={mode === "signup" ? "active" : ""}
                  onClick={() => {
                    setMode("signup");
                    setMessage("");
                  }}
                >
                  Criar conta
                </button>
                <button
                  className={mode === "login" ? "active" : ""}
                  onClick={() => {
                    setMode("login");
                    setMessage("");
                  }}
                >
                  Já tenho conta
                </button>
              </div>
              <h2>
                {mode === "signup"
                  ? "Comece sua jornada ✨"
                  : mode === "login"
                    ? "Bom ter você de volta!"
                    : "Recupere seu acesso"}
              </h2>
              <p className="entry-copy">
                {mode === "signup"
                  ? "Cadastre-se e escolha seu plano para começar."
                  : mode === "login"
                    ? "Entre para continuar de onde parou."
                    : "Enviaremos um link para criar uma nova senha."}
              </p>
              {mode !== "reset" && (
                <>
                  <button
                    className="google-button"
                    disabled={busy}
                    onClick={() => void google()}
                  >
                    <span className="google-letter" aria-hidden="true">
                      G
                    </span>
                    Continuar com Google
                  </button>
                  <div className="auth-divider">
                    <span>ou use seu e-mail</span>
                  </div>
                </>
              )}
              <form className="account-form" onSubmit={submit}>
                <label>
                  E-mail
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                  />
                </label>
                {mode !== "reset" && (
                  <label>
                    Senha
                    {mode === "signup" && (
                      <small>Pelo menos 8 caracteres.</small>
                    )}
                    <div className="password-field">
                      <input
                        aria-label="Senha"
                        required
                        type={showPassword ? "text" : "password"}
                        minLength={mode === "signup" ? 8 : 1}
                        maxLength={128}
                        autoComplete={
                          mode === "signup"
                            ? "new-password"
                            : "current-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={
                          showPassword ? "Ocultar senha" : "Mostrar senha"
                        }
                        onClick={() => setShowPassword((v) => !v)}
                      >
                        {showPassword ? "◉" : "◎"}
                      </button>
                    </div>
                  </label>
                )}
                {mode === "signup" && (
                  <label className="checkbox">
                    <input type="checkbox" required />
                    Tenho mais de 18 anos e li os{" "}
                    <Link href="/termos">Termos de Uso</Link>, a{" "}
                    <Link href="/privacidade">Política de Privacidade</Link>{" "}
                    e as{" "}
                    <Link href="/informacoes">
                      informações de uso, privacidade e assinatura
                    </Link>
                    .
                  </label>
                )}
                <button className="kids-action purple-action" disabled={busy}>
                  {busy
                    ? "Aguarde…"
                    : mode === "signup"
                      ? "Criar minha conta"
                      : mode === "login"
                        ? "Entrar"
                        : "Enviar instruções"}
                </button>
              </form>
              {mode === "login" && (
                <button
                  className="entry-link"
                  onClick={() => {
                    setMode("reset");
                    setMessage("");
                  }}
                >
                  Esqueci minha senha
                </button>
              )}
            </>
          )}
          <div className="entry-feedback" role="status" aria-live="polite">
            {message}
          </div>
        </section>
        <aside className="entry-plan kids-card" id="assinar">
          <span className="entry-plan-label">ESCOLHA SEU ACESSO</span>
          <h2>Um mundo para descobrir 🌈</h2>
          <fieldset className="plan-options">
            <legend>Modalidade de pagamento</legend>
            {AVAILABLE_PLAN_IDS.map((id) => {
              const plan = PLANS[id];
              return (
                <label
                  key={id}
                  className={
                    selectedPlan === id
                      ? "plan-option selected"
                      : id === RECOMMENDED_PLAN_ID
                        ? "plan-option recommended"
                        : "plan-option"
                  }
                >
                  <input
                    type="radio"
                    name="billing-plan"
                    value={id}
                    checked={selectedPlan === id}
                    onChange={() => setSelectedPlan(id)}
                  />
                  <span>
                    <strong>
                      {plan.name} · {plan.label}
                      {id === "monthly" ? "/mês" : "/ano"}
                      {id === RECOMMENDED_PLAN_ID && (
                        <em className="plan-badge">Recomendado · ~25% off</em>
                      )}
                    </strong>
                    <small>{plan.description}</small>
                  </span>
                </label>
              );
            })}
          </fieldset>
          <p>
            <strong>
              7 dias grátis, depois R$ 19,90/mês ou R$ 179,90/ano — o anual
              sai por R$ 14,99/mês. Cancele quando quiser, sem pagar nada no
              teste.
            </strong>
          </p>
          <ul>
            <li>Atividades visuais com áudio e repetição.</li>
            <li>Oito categorias para explorar.</li>
            <li>Progresso, metas e recompensas.</li>
            <li>Painel dos pais, quebra-cabeças e memória.</li>
          </ul>
          <p>
            Até três dispositivos cadastrados por conta. Nos planos recorrentes,
            cancelar a renovação mantém o acesso pelo período pago. O anual é
            cobrado de uma vez, sem parcelamento.
          </p>
          <p>
            Seu progresso fica salvo na sua conta e acompanha você em todos os
            aparelhos.
          </p>
          <button
            className="kids-action purple-action"
            disabled={
              !ready ||
              !configured ||
              !user ||
              busy ||
              loadingAccount ||
              !account ||
              account.active ||
              profileState !== "ready" ||
              !["none", "canceled", "incomplete_expired"].includes(
                account.status,
              )
            }
            onClick={() => void billing("checkout")}
          >
            {account?.isMaster
              ? "Acesso master liberado"
              : account?.active
                ? "Seu acesso está ativo"
                : !user
                  ? "Crie sua conta ou entre para assinar"
                  : `Assinar por ${PLANS[selectedPlan].label}${selectedPlan === "monthly" ? "/mês" : "/ano"}`}
          </button>
          <small>
            Você confirma o pagamento no checkout seguro do Stripe. Criar uma
            conta, por si só, não gera cobrança. Durante os 7 dias de teste,
            nenhum valor é cobrado.
          </small>
          <Link className="entry-link" href="/informacoes">
            Uso e privacidade
          </Link>
        </aside>
      </div>
      <p className="entry-disclaimer">
        Recurso educativo. Não substitui avaliação ou terapia fonoaudiológica.
      </p>
    </main>
  );
}
