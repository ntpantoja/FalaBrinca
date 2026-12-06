"use client";
import Link from "next/link";
import { authenticatedFetch, SessionExpiredError } from "../../lib/session";
import { useEffect, useState } from "react";
type Device = { id: string; label: string; current: boolean; lastSeen: string };
const REQUEST_TIMEOUT_MS = 15000;
export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [confirmDeviceId, setConfirmDeviceId] = useState<string | null>(null);
  async function api(
    method = "GET",
    id?: string,
    errorLabel = "Falha ao consultar dispositivos",
  ) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;
    try {
      response = await authenticatedFetch(
        `/api/devices${method === "POST" ? "?reactivate=1" : ""}`,
        {
          method,
          headers: { "Content-Type": "application/json" },
          body: id ? JSON.stringify({ id }) : undefined,
          signal: controller.signal,
        },
      );
    } catch (error) {
      if (controller.signal.aborted)
        throw new Error("A solicitação demorou demais. Tente novamente.");
      if (error instanceof SessionExpiredError)
        window.location.replace("/conta?modo=login");
      throw error;
    } finally {
      clearTimeout(timer);
    }
    let data: { error?: string; devices?: Device[]; remaining?: number } = {};
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch {
        data = {};
      }
    }
    if (!response.ok)
      throw new Error(data.error || `${errorLabel} (HTTP ${response.status})`);
    return data;
  }
  async function load(): Promise<Device[] | null> {
    try {
      const data = await api();
      const list = data.devices ?? [];
      setDevices(list);
      setReady(true);
      return list;
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Falha ao consultar dispositivos.",
      );
      return null;
    }
  }
  useEffect(() => {
    void load();
  }, []);
  function requestDisconnect(device: Device) {
    setConfirmDeviceId(device.id);
    setMessage(
      `Confirme a desconexão de ${device.label}. Esse aparelho precisará ser ativado novamente para abrir atividades.`,
    );
  }
  function cancelDisconnect() {
    setConfirmDeviceId(null);
    setMessage("Desconexão cancelada. O dispositivo continua conectado.");
  }
  async function confirmDisconnect(device: Device) {
    setConfirmDeviceId(null);
    setBusy(true);
    setMessage("");
    try {
      await api("DELETE", device.id, "Falha ao desconectar");
      const refreshed = await load();
      if (refreshed === null) {
        setMessage(
          "Não foi possível confirmar a desconexão. Atualize a página e verifique a lista de dispositivos.",
        );
        return;
      }
      if (refreshed.some((d) => d.id === device.id)) {
        setMessage("Não foi possível desconectar. Tente novamente.");
        return;
      }
      setMessage("Dispositivo desconectado. A vaga está disponível.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Falha ao desconectar.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function activate() {
    setBusy(true);
    setMessage("");
    try {
      await api("POST", undefined, "Falha ao ativar");
      window.location.assign("/atividades");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao ativar.");
      setBusy(false);
    }
  }
  return (
    <main className="commercial-page">
      <Link className="brand" href="/">
        FalaBrinca
      </Link>
      <section className="kids-card">
        <h1>Seus dispositivos</h1>
        <p>
          Até três dispositivos por conta. Cada navegador ou perfil de navegador
          conta como um dispositivo. Para usar um quarto, desconecte um dos
          anteriores.
        </p>
        <p>
          Limpar os dados do navegador pode criar um novo dispositivo; você pode
          liberar a vaga antiga aqui.
        </p>
        <p role="status">{message}</p>
        {ready && <p>{devices.length} de 3 vagas ocupadas</p>}
        <div className="device-list">
          {devices.map((d) => (
            <article key={d.id}>
              <div>
                <strong>
                  {d.label}
                  {d.current ? " · Este dispositivo" : ""}
                </strong>
                <p>
                  Último uso:{" "}
                  {new Date(d.lastSeen).toLocaleString("pt-BR", {
                    timeZone: "America/Sao_Paulo",
                  })}
                </p>
              </div>
              {confirmDeviceId === d.id ? (
                <div>
                  <p>
                    Desconectar {d.label}? Esse aparelho precisará ser ativado
                    novamente para abrir atividades.
                  </p>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => void confirmDisconnect(d)}
                  >
                    Confirmar desconexão
                  </button>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={cancelDisconnect}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => requestDisconnect(d)}
                >
                  Desconectar
                </button>
              )}
            </article>
          ))}
        </div>
        <button
          className="primary"
          disabled={busy || !ready}
          onClick={() => void activate()}
        >
          {busy ? "Aguarde…" : "Ativar este dispositivo e continuar"}
        </button>
        <p>
          <Link href="/conta?gerenciar=1">Voltar à minha conta</Link>
        </p>
      </section>
    </main>
  );
}
