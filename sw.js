// Service worker de TIBOCS: permite instalar el juego y jugar sin conexión.
// Estrategia: red primero (siempre la última versión si hay conexión) y caché como respaldo.
// El ranking (/api/) nunca se cachea.
const VERSION = 'tibocs-v2'
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './img/boss.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './js/AudioManager.js',
  './js/ParticleSystem.js',
  './js/data/chapters.js',
  './js/data/daily.js',
  './js/data/difficulty.js',
  './js/data/enemies.js',
  './js/data/items.js',
  './js/data/meta.js',
  './js/data/upgrades.js',
  './js/engine/Camera.js',
  './js/engine/Controllers.js',
  './js/engine/Input.js',
  './js/engine/util.js',
  './js/entities/Ally.js',
  './js/entities/Enemy.js',
  './js/entities/Friendly.js',
  './js/entities/Pickup.js',
  './js/entities/Player.js',
  './js/entities/Projectile.js',
  './js/entities/Structure.js',
  './js/entities/bosses/Ancla.js',
  './js/entities/bosses/Boss.js',
  './js/entities/bosses/Clausula.js',
  './js/entities/bosses/Expreso.js',
  './js/entities/bosses/Gemelas.js',
  './js/entities/bosses/Grua.js',
  './js/entities/bosses/Hidra.js',
  './js/entities/bosses/Recolector.js',
  './js/entities/bosses/Spectra.js',
  './js/entities/bosses/Trum.js',
  './js/entities/bosses/TrumCloud.js',
  './js/entities/bosses/index.js',
  './js/game.js',
  './js/main.js',
  './js/systems/Arena.js',
  './js/systems/Director.js',
  './js/systems/Online.js',
  './js/systems/SaveSystem.js',
  './js/ui/HUD.js',
  './js/ui/Portraits.js',
  './js/ui/UI.js',
]

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION)
    // de uno en uno: si falta un archivo, el resto se guarda igual
    await Promise.all(ASSETS.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k)
    await self.clients.claim()
  })())
})

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)) }

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  e.respondWith((async () => {
    const cache = await caches.open(VERSION)
    const net = fetch(req).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone())
      return res
    })
    net.catch(() => {})
    try {
      return await Promise.race([net, timeout(4000)])
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true })
      if (hit) return hit
      if (req.mode === 'navigate') {
        const home = (await cache.match('./index.html')) || (await cache.match('./'))
        if (home) return home
      }
      return net // red lenta sin copia en caché: esperar a la red
    }
  })())
})
