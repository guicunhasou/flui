/* global self, caches */
// Apenas arquivos públicos do app; preferências e avaliações continuam no AsyncStorage.
// Preenchido a partir da exportação estática por prepare-offline-assets.cjs.
const VERSION = "BUILD_VERSION";
const SCOPE = new URL(self.registration.scope);
const AT_ROOT = SCOPE.pathname === "/";
const CACHE_PREFIX = AT_ROOT ? "flui-offline-" : `flui-${encodeURIComponent(SCOPE.pathname)}-offline-`;
const CACHE = CACHE_PREFIX + VERSION;

function scopedPath(path) {
  return SCOPE.pathname + path.slice(1);
}

function withinScope(url) {
  // The original host serves both builds. The root worker must skip the prefixed build.
  if (AT_ROOT && (url.pathname === "/flui" || url.pathname.startsWith("/flui/"))) return false;
  return url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
}
const PAGES = ["/", "/map", "/search", "/point-details", "/settings", "/profile", "/review", "/trip-planner", "/onboarding", "/loading"].map(scopedPath);
const ASSETS = new Set(["script", "style", "image", "font"]);
const LOCAL_ASSETS = ["/vendor/leaflet.css", "/vendor/leaflet.js", "/canvaskit.wasm", ...["pronta", "ouvindo", "pensando", "explicando", "erro", "atencao", "offline"].map(status => `/vendor/fluia-orb-${status}.png`)].map(scopedPath);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const assets = new Set(LOCAL_ASSETS.map(path => new URL(path, SCOPE).href));
    await Promise.all(PAGES.map(async (path) => {
      const response = await fetch(path, { cache: "reload" });
      if (!response.ok) throw new Error("Não foi possível preparar a consulta offline.");
      const html = await response.clone().text();
      await cache.put(path, response);
      for (const match of html.matchAll(/<(?:script|link|img)\b[^>]*(?:src|href)=["']([^"']+)["']/gi)) {
        const url = new URL(match[1], new URL(path, SCOPE));
        if (withinScope(url)) assets.add(url.href);
      }
    }));
    const manifestResponse = await fetch(scopedPath("/offline-assets.json"), { cache: "reload" });
    if (!manifestResponse.ok) throw new Error("Exportação sem manifesto de fotos offline.");
    const manifest = await manifestResponse.json();
    if (manifest.version !== 2 || !Array.isArray(manifest.assets) || !manifest.assets.length
      || !Array.isArray(manifest.scripts) || !manifest.scripts.length) {
      throw new Error("Manifesto offline inválido.");
    }
    for (const asset of manifest.assets) {
      if (typeof asset !== "string" || !/^\/assets\/src\/assets\/(?:user|stations|map|onboarding|images)\/[\w.@-]+\.(?:webp|png|jpe?g)$/i.test(asset)) throw new Error("Imagem fora dos recursos locais do app.");
      assets.add(new URL(scopedPath(asset), SCOPE).href);
    }
    for (const script of manifest.scripts) {
      if (typeof script !== "string" || !/^\/_expo\/static\/js\/web\/[\w.-]+\.js$/.test(script)) {
        throw new Error("Script fora da exportação web.");
      }
      assets.add(new URL(scopedPath(script), SCOPE).href);
    }
    await cache.addAll([...assets]);
    // A nova versão ativa quando as abas da versão anterior forem fechadas.
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || !withinScope(url)) return;
  const navigation = request.mode === "navigate";
  if (!navigation && !ASSETS.has(request.destination) && !LOCAL_ASSETS.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (!navigation) {
      const stored = await cache.match(request);
      if (stored) return stored;
    }
    const findCachedResponse = async () => (
      await cache.match(request) || (navigation && await cache.match(url.pathname))
    );
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(request, { signal: controller.signal });
      if (navigation && response.status >= 500) {
        return (await findCachedResponse()) || response;
      }
      if (response.ok && response.type !== "opaque") {
        // Falha/quota de cache não pode transformar uma resposta online em erro.
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch {
      const stored = await findCachedResponse();
      if (stored) return stored;
      return new Response("Abra o Flui uma vez com conexão para preparar a consulta offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    } finally {
      clearTimeout(timer);
    }
  })());
});
