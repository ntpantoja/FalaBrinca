"use client";
import { useEffect } from "react";
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      void navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => registration.update())
        .catch((error) => {
          console.warn("Não foi possível registrar o service worker.", error);
          window.dispatchEvent(
            new CustomEvent("sw-register-failed", { detail: error }),
          );
        });
  }, []);
  return null;
}
