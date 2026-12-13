const CACHE = "falabrinca-v12";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(["/manifest.webmanifest"])),
  );
  self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("falabrinca-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Áudios pré-gerados no Supabase Storage (bucket público activity-audio):
  // cache-first para repetir sem baixar de novo. O fetch em modo CORS
  // (o Storage responde Access-Control-Allow-Origin: *) gera resposta
  // cacheável, ao contrário do pedido opaco do elemento de áudio.
  // Imagens geradas e marca (activity-media) também: o Storage responde
  // "private, no-cache", então sem isto cada tela rebaixa as ilustrações.
  // Nomes são estáveis; troca de arte sobe a versão do cache acima.
  if (
    event.request.method === "GET" &&
    url.hostname.endsWith(".supabase.co") &&
    (url.pathname.startsWith(
      "/storage/v1/object/public/activity-audio/generated/",
    ) ||
      url.pathname.startsWith(
        "/storage/v1/object/public/activity-media/generated/",
      ) ||
      url.pathname.startsWith("/storage/v1/object/public/activity-media/brand/"))
  ) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request.url, { mode: "cors" }).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches
                .open(CACHE)
                .then((cache) => cache.put(event.request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    event.request.mode === "navigate"
  )
    return;
  if (
    [
      "/api/",
      "/auth/",
      "/conta",
      "/recuperar-senha",
      "/atividades",
      "/admin",
      "/dispositivos",
      "/informacoes",
      "/termos",
      "/privacidade",
    ].some((path) => url.pathname.startsWith(path)) ||
    url.search ||
    event.request.headers.has("authorization") ||
    event.request.headers.has("rsc")
  )
    return;
  if (
    url.pathname.startsWith("/_next/static/") ||
    [
      "/manifest.webmanifest",
    ].includes(url.pathname)
  )
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches
                .open(CACHE)
                .then((cache) => cache.put(event.request, copy));
            }
            return response;
          }),
      ),
    );
});
