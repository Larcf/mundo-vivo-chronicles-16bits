// Service Worker para offline functionality
const CACHE_NAME = 'mundo-vivo-v1';
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/style.css',
    '/src/main.js',
    '/src/engine/Renderer.js',
    '/src/engine/Physics.js',
    '/src/engine/Audio.js',
    '/src/engine/State.js',
    '/src/game/entities/Player.js',
    '/src/game/entities/NPC.js',
    '/src/game/entities/Enemy.js',
    '/src/game/world/MapLoader.js',
    '/src/game/world/ChunkSystem.js',
    '/src/game/world/TimeSystem.js',
    '/src/game/systems/CombatSystem.js',
    '/src/game/systems/EconomySystem.js',
    '/src/game/systems/MagicSystem.js',
    '/src/game/systems/HousingSystem.js',
    '/src/ui/InventoryUI.js',
    '/src/ui/DialogueUI.js',
    '/src/ui/HUD.js',
    '/src/utils/storage.js',
    '/src/utils/math.js',
    '/src/utils/helpers.js'
];

// Instalação
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('📦 Cache instalado');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => self.skipWaiting())
    );
});

// Ativação
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('🗑️ Removendo cache antigo:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Interceptar requisições
self.addEventListener('fetch', (event) => {
    // Ignorar requisições não GET
    if (event.request.method !== 'GET') return;
    
    // Ignorar requisições para analytics
    if (event.request.url.includes('analytics')) return;
    
    event.respondWith(
        caches.match(event.request)
            .then((response) => {
                // Retornar do cache se encontrado
                if (response) {
                    return response;
                }
                
                // Buscar da rede
                return fetch(event.request)
                    .then((networkResponse) => {
                        // Não cachear respostas inválidas
                        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                            return networkResponse;
                        }
                        
                        // Clonar resposta para cache
                        const responseToCache = networkResponse.clone();
                        caches.open(CACHE_NAME)
                            .then((cache) => {
                                cache.put(event.request, responseToCache);
                            });
                        
                        return networkResponse;
                    })
                    .catch(() => {
                        // Fallback para página offline
                        if (event.request.headers.get('accept').includes('text/html')) {
                            return caches.match('/index.html');
                        }
                        
                        // Fallback para assets
                        return caches.match(event.request);
                    });
            })
    );
});

// Mensagens do app
self.addEventListener('message', (event) => {
    if (event.data.action === 'skipWaiting') {
        self.skipWaiting();
    }
});