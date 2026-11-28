# TIBOCS — Asalto a Totown

Shooter top-down (twin-stick) para navegador, en HTML5 Canvas y JavaScript (módulos ES). No tiene dependencias ni paso de compilación.

## Cómo ejecutarlo

Los módulos ES no cargan desde `file://`, así que hay que servir la carpeta con cualquier servidor estático:

```bash
npx serve .            # o: python -m http.server 8000
```

Después se abre `http://localhost:8000` (o el puerto que indique el servidor).

## Historia

Año 2099. El magnate **Carlitos Trum** quiere demoler Totown para levantar la Torre Trum. Tibocs pilota el caza **Chispa-7** de la Resistencia, guiado por radio por **Nora**, con la mecánica **Maya** y la vendedora de tacos **Doña Rosa**.

La campaña (`js/data/chapters.js`) tiene **3 actos, 10 misiones principales (una secreta) y 4 secundarias**, unas 2 horas. Se juega desde la **Base de la Resistencia**: un mapa de misiones con informe previo (objetivos, peligros, recompensas, equipo necesario) y conversaciones entre misiones.

| Acto | Misión | Escenario | Jefe |
|---|---|---|---|
| I | 1 · Suburbios Oxidados | suburbios | **El Recolector**: embiste; si choca queda aturdido |
| I | 2 · Obras de la Avenida | obras (caen escombros) | **La Demoledora**: bola de demolición giratoria, escombros y ladrillos |
| I | 3 · Mercado Neón | mercado | **Gemelas Voltio**: dos jefas unidas por un rayo |
| II | 4 · Barrio Alto | barrio | **Notaria Cláusula**: muros de contratos con un hueco, sellos y zonas de multa |
| II | 5 · Planta Hidroeléctrica | planta (vapor) | **Núcleo Hidra**: escudo de cápsulas y láseres |
| II | 6A · Puerto *o* 6B · Metro | puerto (bombardeo) / metro (trenes) | **Almirante Ancla** (submarino, torpedos y minas) / **Expreso Trum** (locomotora protegida por vagones) |
| III | 7 · Distrito Financiero | financiero | **Spectra**: teletransporte y ecos |
| III | 8 · Centro de Datos | datos (láseres) | **TrumCloud** (copia): láseres giratorios, lluvia de datos |
| III | 9 · Torre Trum | torre | **Carlitos Trum**: 3 fases |
| III | 10 · Planta 100 (secreta) | datos | **TrumCloud** completo |

Secundarias: **La Ruta del Taco** (escolta; da descuento en el Taller), **Cementerio de Chatarra** (para conseguir chatarra; repetible), **Noche sin Luz** (da el Seguro antiembargo) y la ruta 6A/6B que no elegiste.

**Objetivos**: eliminar, resistir, recoger, destruir, **rescatar** (jaulas), **defender** (escuela, clínica, barricada: si cae, misión fallida), **escoltar** (el vehículo solo avanza si estás cerca), **capturar zonas** (quedarse dentro; los enemigos dentro la ralentizan) y **contrarreloj**. Los enemigos con aro rojo son saboteadores que van a por lo que proteges. Cada escenario puede tener su **peligro**: escombros, vapor, trenes, bombardeo o láseres.

**Decisiones**: en 5 momentos eliges qué hacer (reprogramar o desguazar al Recolector, perdonar o entregar a las Gemelas, quemar o guardar los contratos, dar la energía a la ciudad o al Chispa, escuchar o arrestar a Spectra) y además la ruta Puerto/Metro. Tienen consecuencias: aliados (el dron Chatarrín), chatarra, misiones más fáciles (un generador o un cañón menos), +15% de daño, diálogos distintos y **3 finales**: «Totown libre» (buena reputación), «La Torre de Tibocs» (mala reputación) y el **final verdadero** en la Planta 100 (requiere guardar las pruebas y escuchar a Spectra).

**Equipo necesario**: la Planta exige el *Blindaje térmico*, el Distrito el *Módulo de hackeo* y la Torre los *Propulsores de altura*, que se compran en el Taller con chatarra.

Cada misión tiene diálogos, mensajes de radio, un *checkpoint* antes del jefe y un rango (S/A/B/C) según el tiempo y el daño recibido. Las partidas antiguas de 5 capítulos se migran conservando los rangos.

## Modos y dificultades

- **Historia**: 5 capítulos que se desbloquean en orden. Desde el capítulo 2 empiezas con mejoras de "equipamiento".
- **Supervivencia**: oleadas infinitas con un jefe cada 5 oleadas (rotan los 10 jefes), cada vez más fuerte. Se elige entre **11 mapas**, que se desbloquean al completarlos en la Historia. Top 10 local y **ranking mundial** por dificultad.
- **Reto diario**: cada día (UTC) todo el mundo juega con la misma arena, 2 modificadores (Enjambre, Cañón de cristal, Desfile de jefes…) y 2 mejoras iniciales, sin las mejoras del Taller. Intentos ilimitados; en el ranking mundial del día cuenta tu mejor marca. Se define en `js/data/daily.js`.
- **Cooperativo local**: 2 jugadores en la misma pantalla (2 mandos, o mando + teclado y ratón), en Supervivencia o Historia. Cada uno se une pulsando A / Enter en la sala. Si una nave cae queda **derribada**: el compañero la rescata quedándose 2 s a su lado (y en Supervivencia vuelve sola al acabar la oleada). La partida termina cuando caen las dos. Al subir de nivel eligen mejora los dos, por turnos. Las partidas cooperativas no van al ranking mundial.
- **Dificultades**: Recluta, Piloto, Veterano y Pesadilla (se desbloquea al terminar la historia). Cambian la vida y el daño de los enemigos, la cantidad de enemigos, la velocidad de las balas y el multiplicador de puntos.

## Controles

| Acción | Teclado y ratón | Mando (mapeo estándar) | Táctil |
|---|---|---|---|
| Moverse | WASD / flechas | Stick izq. / cruceta | Stick izq. |
| Apuntar | Ratón | Stick der. (con asistencia opcional) | Stick der. |
| Disparar | Clic izq. | RT o stick der. (disparo automático) | Stick der. |
| Impulso (invulnerable) | Espacio / Shift | A / LB | Botón ⇶ |
| Pulso EMP | Q / E / clic der. | RB / Y | Botón ϟ |
| Pausa | Esc / P | START / SELECT | II |
| Menús | Flechas + Enter / Esc | Cruceta o stick + A / B | Toque |

El mando vibra si el navegador lo admite. Los textos de ayuda en pantalla cambian según el último dispositivo que se haya usado.

**Reasignar botones**: Opciones → Botones del mando. Se pueden cambiar Disparar, Impulso, EMP, Pausa, Aceptar y Volver; la configuración se guarda por modelo de mando (`settings.padMaps[gamepad.id]`), así dos mandos distintos pueden tener mapas distintos. Útil para mandos genéricos con mapeo no estándar.

## Sistemas

- **Experiencia y mejoras**: los enemigos sueltan cristales; al subir de nivel eliges 1 de 3 mejoras entre 16 (multicañón, perforación, rebote, críticos, escudo orbital, munición explosiva, etc.).
- **EMP**: se carga eliminando enemigos; borra las balas cercanas y daña en área.
- **Combo**: las eliminaciones seguidas multiplican la puntuación (hasta x3); recibir daño lo reinicia.
- **Avisos**: líneas y círculos de colores anuncian embestidas, láseres y explosiones.
- **Equipo especial** (`js/data/items.js`): objetos de compra única en el Taller: Blindaje térmico, Módulo de hackeo, Propulsores de altura (necesarios en la historia), Dron de apoyo, Seguro antiembargo, Blindaje reactivo e Imán de chatarra. Funcionan en Historia, Supervivencia y Cooperativo (no en el Reto diario).
- **Taller (progresión entre partidas)**: al terminar cualquier partida ganas **Chatarra ⚙** (según puntos, eliminaciones, oleadas y rango). En el Taller se gasta en 9 mejoras permanentes (vida, daño, cadencia, velocidad, imán, EMP, impulso, críticos y más chatarra). Se aplican en Historia, Supervivencia y Cooperativo, pero no en el Reto diario. Se define en `js/data/meta.js`.
- **Guardado** (`localStorage`, clave `tibocs.save.v2`): opciones, mapas de botones, capítulos desbloqueados, rangos, récords, chatarra y mejoras del Taller, mejor marca del reto diario y un identificador anónimo para el ranking.

## Instalable (PWA)

`manifest.webmanifest` + `sw.js` hacen que el navegador ofrezca instalar el juego (en el menú aparece «Instalar el juego» cuando está disponible; en iPhone: Compartir → Añadir a pantalla de inicio). Una vez instalado se abre a pantalla completa y funciona **sin conexión**. El service worker usa «red primero, caché de respaldo», así que con conexión siempre se carga la última versión publicada. Si añades archivos nuevos al juego, agrégalos a la lista `ASSETS` de `sw.js` y sube el número de `VERSION`.

## Ranking mundial (Vercel + Upstash Redis)

El ranking lo sirve la función `api/scores.js` (Vercel la publica sola en `/api/scores`). Guarda las marcas en Upstash Redis, que tiene plan gratuito. Para activarlo:

1. En Vercel abre el proyecto → **Storage** (o **Marketplace**) → **Upstash for Redis** → **Create** y conéctalo al proyecto.
2. Eso añade las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN` (también valen `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
3. Vuelve a desplegar (Deployments → Redeploy).

Sin esas variables el juego funciona igual y el menú muestra «El ranking mundial aún no está activado». Si el jugador no tiene conexión, sus marcas se guardan y se envían más tarde.

La API valida el tablero, el identificador del jugador y que la puntuación sea plausible para el tiempo jugado, y limita a 12 envíos por minuto por IP. No es un antitrampas completo: alguien con conocimientos podría enviar marcas falsas creíbles.

## Estructura del código

```
index.html            Pantallas (menús, pausa, mejoras, resultados, diálogo, táctil)
css/style.css
img/boss.png          Cara de Carlitos Trum (cabina del jefe y retrato)
js/main.js            Arranque, bucle principal, eventos de ventana
js/game.js            Mundo, colisiones, daño, recompensas, render
js/AudioManager.js    Música por pasos y efectos sintetizados (WebAudio)
js/ParticleSystem.js
js/engine/            Input (teclado/ratón/mandos/táctil, mapa de botones), Controllers (control por jugador), Camera, util
js/entities/          Player, Enemy, Projectile, Pickup, Structure, Friendly (lo que hay que proteger/escoltar), Ally (drones aliados)
js/entities/bosses/   Boss (base) + Recolector, Grua, Gemelas, Clausula, Hidra, Ancla, Expreso, Spectra, Trum, TrumCloud
js/systems/           Director (historia / supervivencia), Arena, SaveSystem, Online (cliente del ranking)
js/data/              chapters (campaña, diálogos, decisiones y finales), enemies, upgrades, difficulty, meta e items (Taller), daily (reto diario)
js/ui/                UI (menús, taller, ranking, cooperativo, reasignar botones), HUD, Portraits
api/scores.js         Función serverless del ranking mundial (Vercel + Upstash Redis)
manifest.webmanifest  Manifiesto PWA
sw.js                 Service worker (instalación y juego sin conexión)
icons/                Iconos de la app
```

Para añadir un capítulo, agrega una entrada en `js/data/chapters.js` (diálogos, objetivos y jefe) y un tema visual en `js/systems/Arena.js`.
