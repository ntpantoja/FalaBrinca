"use client";
import { useEffect } from "react";
export function PwaRegister() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    // Versão nova publicada: recarrega uma vez para o aparelho não ficar
    // preso numa versão antiga (botão "voltar" parecia morto no iPad).
    let reloading = false;
    const hadController = !!navigator.serviceWorker.controller;
    const onControllerChange = () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );
    let registration: ServiceWorkerRegistration | undefined;
    const checkForUpdate = () => {
      if (document.visibilityState === "visible")
        void registration?.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", checkForUpdate);
    void navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        registration = reg;
        return reg.update();
      })
      .catch((error) => {
        console.warn("Não foi possível registrar o service worker.", error);
        window.dispatchEvent(
          new CustomEvent("sw-register-failed", { detail: error }),
        );
      });
    return () => {
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
      document.removeEventListener("visibilitychange", checkForUpdate);
    };
  }, []);
  return null;
}
