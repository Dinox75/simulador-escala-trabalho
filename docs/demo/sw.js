/* Bump this name whenever a cached page or asset changes. Keep each shell complete. */
const CACHE_PREFIX = "simulador-demo-shell-";
const CACHE_NAME = `${CACHE_PREFIX}pwa-19`;
const SHELL = [
    "./", "index.html", "simulador.html", "comparador.html", "relatorio.html",
    "dados.html", "mais.html", "modelos.html", "documentacao.html", "sobre.html",
    "roadmap.html", "termos.html", "privacidade.html", "style.css", "experience.css", "orbita-theme.css", "orbital-week.css", "orbital-week.js", "script.js",
    "runtime-mode.js", "calendar-core.js", "active-selection.js", "report-core.js", "report-xlsx.js",
    "backup-core.js", "reference-core.js", "dados.js", "pwa.js", "manifest.webmanifest",
    "icons/icon-192.png", "icons/icon-512.png",
    "icons/icon-maskable-192.png", "icons/icon-maskable-512.png",
    "icons/icon-v2-192.png", "icons/icon-v2-512.png",
    "icons/icon-maskable-v2-192.png", "icons/icon-maskable-v2-512.png",
    "icons/icon-v5-192.png", "icons/icon-v5-512.png",
    "icons/icon-maskable-v5-192.png", "icons/icon-maskable-v5-512.png",
    "vendor/lucide-0.468.0.min.js", "vendor/gsap.min.js", "vendor/SplitText.min.js",
    "calendar-orbita.css", "ajuda.html", "ajuda.css", "ajuda.mjs", "ajuda-core.mjs",
    "ajuda-media/modelos.webp", "ajuda-media/consulta.webp", "interruption-drafts.js", "day-actions.mjs", "day-store.mjs", "more-motion.css", "more-motion.mjs", "escala-clara.css", "escala-clara.mjs", "escala-clara-core.mjs", "scale-scenes.css", "scale-scenes.mjs", "credits/fotos.html"
];
const OPTIONAL_ART = ["scale-art/rotating.webp", "scale-art/admin.webp", "scale-art/hours.webp", "scale-art/alternative.webp", "scale-art/options.webp"];
const shellUrls = new Set(SHELL.map((file) => new URL(file, self.registration.scope).href));
const optionalUrls = new Set(OPTIONAL_ART.map((file) => new URL(file, self.registration.scope).href));

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
            await cache.addAll(SHELL.map((file) => new Request(
                new URL(file, self.registration.scope), { cache: "reload" }
            )));
        } catch (error) {
            await caches.delete(CACHE_NAME);
            throw error;
        }
        // An update waits for a user's action, or for every old client to close.
    })());
});

self.addEventListener("message", (event) => {
    if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names
            .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
            .map((name) => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    const canonical = new URL(url.pathname, self.location.origin).href;
    const optional = optionalUrls.has(canonical);
    if (!optional && !shellUrls.has(canonical)) return;
    event.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(canonical);
        if (cached) return cached;
        const response = await fetch(request);
        if (optional && response.ok) {
            // Uma foto ausente ou uma falha no cache não invalida a instalação offline principal.
            try { await cache.put(canonical, response.clone()); } catch { /* sem espaço */ }
        }
        return response;
    }));
});
