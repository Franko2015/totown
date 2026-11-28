# TIBOCS — Asalto a Totown

Shooter top-down (twin-stick) para navegador, en HTML5 Canvas y JavaScript (módulos ES). No tiene dependencias ni paso de compilación.

## Cómo ejecutarlo

Los módulos ES no cargan desde `file://`, así que hay que servir la carpeta con cualquier servidor estático:

```bash
npx serve .            # o: python -m http.server 8000
```

Después se abre `http://localhost:8000` (o el puerto que indique el servidor).

## Historia

Año 2099. El magnate **Carlitos Trum** quiere demoler Totown para levantar la Torre Trum. Tibocs pilota el caza **Chispa-7** de la Resistencia, guiado por radio por **Nora**.

| Cap. | Zona | Objetivos | Jefe |
|---|---|---|---|
| 1 | Suburbios Oxidados | Eliminar drones · Resistir | **El Recolector**: embiste y, si choca, queda aturdido |
| 2 | Mercado Neón | Recuperar núcleos · Despejar | **Gemelas Voltio**: dos jefas unidas por un rayo; si una cae, la otra se enfurece |
| 3 | Planta Hidroeléctrica | Destruir generadores · Resistir | **Núcleo Hidra**: blindado por cápsulas, espirales y láseres giratorios |
| 4 | Distrito Financiero | Eliminar · Robar tarjetas | **Spectra**: teletransporte, ecos holográficos y láser de barrido |
| 5 | Torre Trum | Destruir cañones · Resistir | **Carlitos Trum**: 3 fases (billetes, muros de ladrillos, tarifazos teledirigidos, furia) |

Cada capítulo tiene diálogos, mensajes de radio durante la partida, un aviso antes del jefe y un *checkpoint*: si mueres contra el jefe, puedes reintentar desde ahí. Al terminar recibes un rango (S/A/B/C) según el tiempo y el daño recibido.

## Modos y dificultades

- **Historia**: 5 capítulos que se desbloquean en orden. Desde el capítulo 2 empiezas con mejoras de "equipamiento".
- **Supervivencia**: oleadas infinitas con un jefe cada 5 oleadas, cada vez más fuerte, y un top 10 local.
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

## Sistemas

- **Experiencia y mejoras**: los enemigos sueltan cristales; al subir de nivel eliges 1 de 3 mejoras entre 16 (multicañón, perforación, rebote, críticos, escudo orbital, munición explosiva, etc.).
- **EMP**: se carga eliminando enemigos; borra las balas cercanas y daña en área.
- **Combo**: las eliminaciones seguidas multiplican la puntuación (hasta x3); recibir daño lo reinicia.
- **Avisos**: líneas y círculos de colores anuncian embestidas, láseres y explosiones.
- **Guardado** (`localStorage`, clave `tibocs.save.v2`): opciones, capítulos desbloqueados, rangos y récords.

## Estructura del código

```
index.html            Pantallas (menús, pausa, mejoras, resultados, diálogo, táctil)
css/style.css
img/boss.png          Cara de Carlitos Trum (cabina del jefe y retrato)
js/main.js            Arranque, bucle principal, eventos de ventana
js/game.js            Mundo, colisiones, daño, recompensas, render
js/AudioManager.js    Música por pasos y efectos sintetizados (WebAudio)
js/ParticleSystem.js
js/engine/            Input (teclado/ratón/mando/táctil), Camera, util
js/entities/          Player, Enemy, Projectile, Pickup, Structure
js/entities/bosses/   Boss (base) + Recolector, Gemelas, Hidra, Spectra, Trum
js/systems/           Director (historia / supervivencia), Arena, SaveSystem
js/data/              chapters (historia y diálogos), enemies, upgrades, difficulty
js/ui/                UI (menús y navegación con mando), HUD, Portraits
```

Para añadir un capítulo, agrega una entrada en `js/data/chapters.js` (diálogos, objetivos y jefe) y un tema visual en `js/systems/Arena.js`.
