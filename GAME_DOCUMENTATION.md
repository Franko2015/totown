# Documentación Completa del Juego - Shooter 2D Top-Down

## 📋 Información General

**Nombre**: Shooter 2D Top-Down  
**Género**: Juego de acción arcade, shooter roguelike  
**Vista**: Top-down isométrica  
**Plataforma**: Web (HTML5 Canvas, JavaScript modular ES6)  
**Género secundario**: Survival wave-based, roguelike de progresión  

## 🎮 Mecánica Principal de Juego

El juego es un **survival shooter** donde el jugador debe sobrevivir oleadas de enemigos cada vez más fuertes, ganar experiencia, subir de nivel y mejorarse para llegar al nivel 10 donde se enfrenta al **Boss final**.

### Ciclo de Juego
1. El jugador aparece en el centro del mapa
2. Se envían oleadas de enemigos (comienzan simples, se complican)
3. El jugador debe matar enemigos para ganar XP
4. Al acumular suficiente XP → **Sube de nivel**
5. Al subir de nivel → **Gana 1 punto de habilidad** en su "bolsa"
6. Se abre la **pantalla de mejoras** (pausa el juego)
7. El jugador puede gastar puntos para mejorar habilidades O guardarlos para después
8. El jugador puede revertir mejoras para recuperar puntos (botón "−")
9. Este ciclo continúa infinitamente en todos los niveles
10. Los puntos se acumulan indefinidamente

---

## 🗺️ Mundo del Juego

### Dimensiones del Mundo
- **Ancho**: 2400 píxeles
- **Alto**: 1600 píxeles
- **Tamaño de Tile**: 160 píxeles
- **Columnas**: 15
- **Filas**: 10

### Biomas (Generados Procedimentalmente)
El mapa es generado aleatoriamente usando ruido Perlin simplificado. Los biomas disponibles son:

| Bioma | Código | Descripción | Frecuencia |
|-------|--------|-------------|-----------|
| **Agua** | 0 | Zona acuática | 12% |
| **Pasto** | 1 | Terreno normal | 33% |
| **Bosque** | 2 | Vegetación densa | 30% |
| **Arena** | 3 | Desierto | 25% |

### Cámara
- **Ancho de pantalla**: Completa el canvas (ajustable)
- **Tipo**: Sigue al jugador (centerrada en posición del jugador)
- **Límites**: Restricción al mundo (no scroll infinito)

---

## 👤 Jugador (Player)

### Estadísticas Base
| Stat | Valor Base | Rango Típico | Escala |
|------|-----------|--------------|--------|
| **Velocidad** | 320 px/s | 320-520 px/s | +40 por mejora (max 5) |
| **HP Máximo** | 100 | 100-∞ | +20 HP por mejora |
| **Daño** | 25 | 25-∞ | +8 daño por mejora |
| **Defensa** | 0 | 0-∞ | +20 armor por mejora |
| **Cooldown Disparo** | 0.18s | 0.05-0.18s | -0.02s por mejora |

### Mecánicas del Jugador

#### Movimiento
- **Controles**: WASD (teclado) o Left Stick (móvil)
- **Velocidad**: Escala con mejoras de velocidad
- **Normalización**: Movimiento diagonal normalizado (no hay "speed boost")
- **Límites**: Confinado al mapa (2400x1600)

#### Sistema de Disparo
- **Apuntado**: Ratón (desktop) o Right Stick (móvil)
- **Velocidad de bala**: 900 px/s
- **Cooldown**: Reducible de 0.18s a 0.05s mínimo
- **Daño**: Escalable indefinidamente

#### Sistema de Cañones

El sistema de fuego tiene **3 niveles** de complejidad:

##### Nivel 0: Sin Mejoras
- **Cantidad de balas**: 1
- **Patrón**: Disparo directo al cursor
- **Velocidad**: 900 px/s

##### Nivel 1-3: Doble Cañón (Dual Shot)
- **Requisito**: Mejora "Doble Cañón"
- **Cantidad de balas**: 2 (siempre)
- **Patrón**: Divergente en ángulo
- **Variación por nivel**:
  - Nivel 1: Spread = 0.05 radianes (puntería cerrada)
  - Nivel 2: Spread = 0.12 radianes (puntería media)
  - Nivel 3: Spread = 0.20 radianes (puntería abierta)
- **DESBLOQUEA**: Triple Cañón cuando alcanza nivel 3

##### Nivel 1: Triple Cañón (Triple Shot)
- **Requisito**: Doble Cañón en nivel 3
- **Cantidad de balas**: 3 (2 del doble + 1 al centro)
- **Patrón**: 2 divergentes + 1 directo
- **Max**: 1 mejora (no se puede mejorar más)

#### Invulnerabilidad
- **Duración**: Configurable (típicamente 0.5 segundos)
- **Trigger**: Al recibir daño
- **Visual**: El jugador parpadea en color claro

#### Sistema de Vida
- **Cálculo de daño**: `daño_final = damage - defense` (mínimo 0)
- **Game Over**: Cuando HP ≤ 0
- **Curación**: Solo disponible mediante pickup "heal" (+10% max HP)

#### Bonificaciones Temporales

##### X2 XP (Bonus Multiplicador)
- **Duración**: 8 segundos
- **Fuente**: Pickup tipo "xp2x" (drop de enemigos al morir todos en oleada)
- **Efecto**: Duplica SOLO el XP recolectado, NO afecta mejoras
- **Visual**: Aura o indicador en interfaz

---

## 🌊 Sistema de Oleadas (Wave System)

### Progresión de Oleadas

| Oleada | Enemigos | Mezcla | Notas |
|--------|----------|--------|-------|
| 1 | 3 | 80% básicos | Introducción |
| 2 | 5 | 70% básicos + 10% rápidos | Primeros rápidos |
| 3 | 6 | 60% básicos + mix | Variedad |
| 5+ | 9-13 | 50% básicos + 30% rápidos + 20% tanks | Más tanks |
| 10+ | 40 (máx) | Mezcla equilibrada | Oleadas máximas |

### Fórmula de Conteo
```
count = min(3 + floor(wave * 1.5), 40)
```
- Comienza con 3 enemigos
- Añade 1.5 enemigos por oleada
- Máximo 64 enemigos por oleada

### Mezcla de Tipos
```javascript
- 10% × wave de enemigos tank (capped at 50%)
- 20% de enemigos rápidos
- Resto enemigos básicos
```

### Espawning
- **Delay entre oleadas**: 2 segundos después de matar el último enemigo
- **Patrón**: Los enemigos aparecen gradualmente (no todos simultáneamente)
- **Ubicación**: Bordes del mapa (fuera de pantalla)

### Miniboss
- **Aparece**: Nivel 5 en adelante (excepto nivel 10)
- **Cantidad**: 1 por oleada
- **Estadísticas**: Ver sección Miniboss

### Boss Final
- **Aparece**: Nivel 10
- **Cantidad**: 1 única pelea
- **Recompensa**: Victoria / Nivel adicional

---

## 👾 Tipos de Enemigos

### 1. Enemigo Básico (Basic)
```
Tipo: 'basic'
Color: Amarillo (#ffd27b)
```

| Stat | Valor | Escala |
|------|-------|--------|
| **Velocidad** | 120 px/s | N/A |
| **HP** | 60 × 1.05^(nivel-1) | +7% por nivel |
| **Contacto** | 35 daño | N/A |
| **Tamaño** | 32×32 px | N/A |
| **Patrón** | Persigue al jugador | N/A |

### 2. Enemigo Rápido (Fast)
```
Tipo: 'fast'
Color: Rojo (#ff7b7b)
Tamaño: 85% del enemigo básico
```

| Stat | Valor | Escala |
|------|-------|--------|
| **Velocidad** | 200 px/s | N/A |
| **HP** | 30 × 1.05^(nivel-1) | +7% por nivel |
| **Contacto** | 30 daño | N/A |
| **Tamaño** | 27×27 px | N/A |
| **Patrón** | Persigue agresivo | N/A |

### 3. Enemigo Tanque (Tank)
```
Tipo: 'tank'
Color: Azul (#7b9cff)
Tamaño: 120% del enemigo básico
```

| Stat | Valor | Escala |
|------|-------|--------|
| **Velocidad** | 90 px/s | N/A |
| **HP** | 180 × 1.05^(nivel-1) | +10% por nivel |
| **Contacto** | 40 daño | N/A |
| **Tamaño** | 38×38 px | N/A |
| **Patrón** | Persigue lento |Dispara cada 1.5s |
| **Proyectiles** | 1 por disparo | Velocidad 350 px/s |
| **Daño Proyectil** | 35 | N/A |

#### Comportamiento del Tank
- Persigue al jugador como los demás
- **Cada 1.5 segundos**: Dispara 1 bala hacia la posición actual del jugador
- Las balas son del tipo "EnemyBullet" (rojo)
- Velocidad de bala: 350 px/s

---

## 🚀 Miniboss

```
Tipo: MiniBoss
Color: Naranja/Dorado
Tamaño: Mayor que enemigos normales
```

| Stat | Valor | Escala |
|------|-------|--------|
| **Velocidad** | Configurable | Típicamente 100 px/s |
| **HP** | 150 × 1.05^(nivel-1) | Más alto que tanks |
| **Contacto** | Variable | 50% daño |
| **Patrón** | Similar a Boss | Combina persecución + disparo |
| **Frecuencia** | Cada nivel después del nivel 5 | 1 por oleada |

### Comportamiento
- Aparece en oleadas de nivel 5 en adelante
- Patrón de combate similar al Boss (pero menos extremo)
- Desaparece cuando es eliminado (1 por oleada)

---

## 👑 Boss Final

```
Tipo: Boss
Color: Rojo (#FF0000)
Aparición: Cada 10 niveles
Cantidad: 1
```

| Stat | Valor | Escala |
|------|-------|--------|
| **Velocidad** | 100 px/s | N/A |
| **HP Base** | 3000 × 1.05^(nivel-10) | +40% por nivel sobre 10 |
| **Contacto** | 50% daño | N/A |
| **Tamaño** | 64×64 px | N/A |
| **Distancia Persecución** | 150 px | N/A |
| **Intervalo Disparo** | 0.8 segundos | N/A |
| **Balas por Disparo** | 5 (ráfaga) | N/A |
| **Daño por Bala** | 40 | N/A |
| **Velocidad Bala** | 400 px/s | N/A |

### Patrón de Ataque
1. **Persecución**: Se acerca al jugador
2. **Detención**: Se detiene a 150px del jugador
3. **Disparo en Ráfaga**: Cada 0.8s dispara 5 balas en arco
4. **Patrón Angular**: Las balas se despliegan en ±30 grados (π/6 radianes)

### Comportamiento
- Más lento que muchos enemigos pero más resistente
- Patrón predecible pero efectivo
- Balas más lentas que el jugador puede esquivar

---

## 💥 Proyectiles

### Bala del Jugador (Bullet)
```
Origen: Posición del jugador
Color: Típicamente verde/azul
Velocidad: 900 px/s
Tamaño: Pequeño (punta de flecha)
```

| Propiedad | Valor |
|-----------|-------|
| **Velocidad** | 900 px/s |
| **Daño** | player.damage (25 base) |
| **Radio Colisión** | Pequeño |
| **Duración** | Indefinida (hasta salir del mapa) |
| **Rebote** | No |

### Bala del Enemigo (EnemyBullet)
```
Origen: Posición del enemigo
Color: Rojo (#FF0000)
Velocidad: Varía por fuente
Tamaño: Similar a bala del jugador
```

| Propiedad | Valor (Tank) | Valor (Boss) |
|-----------|--------------|--------------|
| **Velocidad** | 350 px/s | 400 px/s |
| **Daño** | 30 | 35 |
| **Generador** | Tank (cada 1.5s) | Boss (cada 0.8s × 5) |

### Sistema de Colisión
- **Tipo**: AABB (Axis-Aligned Bounding Box)
- **Registros**: Bala vs Enemigo, Bala Enemiga vs Jugador
- **Detección**: Cada frame durante update
- **Resolución**: Destrucción inmediata del proyectil

---

## 🎁 Sistema de Pickups

Cuando se matan **TODOS** los enemigos de una oleada, el último enemigo dropea un pickup.

### Tipos de Pickup

#### 1. XP Doble (xp2x)
```
Tipo: 'xp2x'
Color: Amarillo brillante / Azul
Efecto: Duplica XP ganado
Duración: 15 segundos
Recolección: Automática (lugar de muerte del enemigo)
```

**Comportamiento**:
- Cuando se recoge: `player.xp2xActive = true`
- Timer: `player.xp2xTimer = 15`
- Efecto: Todos los XP ganados se multiplican ×2
- **NO afecta**: Mejoras de upgrades (siguen siendo +40, +8, etc.)

#### 2. Curación (heal)
```
Tipo: 'heal'
Color: Verde / Rojo
Efecto: Cura 10% del HP máximo
Cantidad: Fija (+10% maxHp)
Recolección: Automática (lugar de muerte del enemigo)
```

**Comportamiento**:
- Se activa solo una vez al recoger
- Cura: `player.hp += floor(player.maxHp * 0.1)`
- Máximo: No puede superar maxHp

#### 3. Bomba (bomb)
```
Tipo: 'bomb'
Color: Rojo/Negro
Efecto: Mata TODOS los enemigos vivos
Recolección: Automática (lugar de muerte del enemigo)
```

**Comportamiento**:
- Elimina todos los enemigos (da 600 XP por ellos)
- Genera ráfaga de pickups si hay muchos enemigos
- Útil estratégico en oleadas difíciles

### Mecánica de Recolección
```javascript
- Los pickups no se mueven
- Velocidad proporcional a distancia (max 400 px/s)
- Radio de colisión simple (AABB)
- Despawning: Desaparecen si no se recogen en 5 segundos
```

---

## 📊 Sistema de Experiencia y Niveles

### Progresión de XP

| Nivel | XP Acumulado | XP Requerido | Incremento |
|-------|--------------|--------------|-----------|
| 1 | 0 | 100 | - |
| 2 | 100 | 100 | 100 |
| 3 | 200 | 100 | 100 |
| 4 | 300 | 100 | 100 |
| 5 | 400 | 100 | 100 |
| 6+ | Variable | 100 (base) | Configurable |

### Ganancia de XP
- **Matar enemigo básico**: 10 XP
- **Matar enemigo rápido**: 10 XP
- **Matar enemigo tanque**: 10 XP
- **Matar miniboss**: Variable (típicamente 50-100)
- **Matar boss**: Variable (típicamente 500-800)
- **Con X2 XP activo**: Todos se multiplican ×2

### Subida de Nivel
1. Acumula XP suficiente
2. **Automáticamente** sube de nivel
3. **Gana 1 punto de habilidad** (se suma a la bolsa)
4. **Pausa el juego** - Muestra pantalla de mejoras
5. Jugador puede:
   - Gastar puntos mejorando habilidades (botón "+")
   - Revertir mejoras anteriores (botón "−")
   - Guardar puntos para después (sin obligación)
6. Cierra el diálogo cuando quiera
7. Juego continúa

### Límite de Mejoras
- **Desde nivel 1**: Se gana 1 punto de habilidad por cada nivel
- **Cada mejora cuesta**: 1 punto de habilidad
- **Sistema unificado**: Es el mismo en todos los niveles (no hay cambio en nivel 10)
- **Puntos de habilidad**: Se pueden acumular si no se gastan
- **Edición de mejoras**: Se pueden revertir mejoras para recuperar puntos (botón "−")

---

## 🔧 Sistema de Mejoras (Upgrade System)

### Sistema de Puntos de Habilidad (Skill Points)

El sistema utiliza una **"bolsa" central de puntos acumulables**:

#### Ganancia
- **Cada level up**: +1 punto a la bolsa
- Los puntos se **acumulan indefinidamente**
- No hay gasto obligatorio ni inmediato

#### Gasto
- **Cada mejora**: -1 punto de la bolsa
- Solo se gasta si el jugador lo decide
- Se puede aplicar cuando quiera dentro del menú de mejoras

#### Reversión
- **Botón "−"**: Revertir una mejora
- Al revertir: +1 punto devuelto a la bolsa
- Permite redistribuir los puntos sin castigo

#### Ejemplo de Acumulación
```
Nivel 1 → +1 punto → Puntos: 1 (no gasta, guarda)
Nivel 2 → +1 punto → Puntos: 2 (no gasta, guarda)
Nivel 3 → +1 punto → Puntos: 3
         → Mejora Daño × 3 (gasta 3 puntos)
         → Puntos: 0
Nivel 4 → +1 punto → Puntos: 1
Nivel 5 → +1 punto → Puntos: 2
         → Miniboss aparece
         → Mejora Velocidad × 2 (gasta 2 puntos)
         → Puntos: 0
```

**Características importantes**:
- **Variable central**: `availableSkillPoints` (la bolsa)
- **No hay límite**: Pueden acumularse infinitos puntos
- **Disponible siempre**: Desde nivel 1 en todos los niveles
- **Sin cambios en nivel 10**: El sistema es exactamente igual antes y después del Boss
- **Control total**: El jugador decide cuándo gastar sus puntos

### Tabla de Mejoras

| Mejora | Máximo | Por Nivel | Costo | Efecto | Desbloquea |
|--------|--------|----------|-------|--------|-----------|
| **Velocidad** | 5 | +40 px/s | 1 punto | Movimiento más rápido | N/A |
| **Daño** | ∞ | +8 | 1 punto | Más daño por bala | N/A |
| **Defensa** | ∞ | +20 HP | 1 punto | Más salud máxima | N/A |
| **Velocidad Disparo** | ∞ | -0.02s | 1 punto | Dispara más rápido | N/A |
| **Doble Cañón** | 3 | - | 1 punto | 2 balas divergentes | Triple Cañón |
| **Triple Cañón** | 1 | - | 1 punto | 3 balas totales | Requiere Doble ≥3 |

### Velocidad

- **Max**: 5 mejoras
- **Por mejora**: +40 px/s
- **Costo**: 1 punto de habilidad
- **Rango**: 320 (base) → 520 px/s (máximo)
- **Cap**: 900 px/s como máximo absoluto
- **No afecta**: Velocidad de balas (siempre 900 px/s)

### Daño

- **Max**: Sin límite (∞)
- **Por mejora**: +10 daño
- **Costo**: 1 punto de habilidad
- **Escalada**: Linear indefinida
- **Cálculo**: `finalDamage = baseDamage + (level × 10)`

### Defensa (Defense)

- **Max**: Sin límite (∞)
- **Por mejora**: +40 HP máximo
- **Costo**: 1 punto de habilidad
- **Cálculo Daño**: `daño_real = daño_enemigo - defensa (mín 0)`
- **Bonus HP**: Al mejorar, se suma a HP actual también

### Velocidad de Disparo (Fire Rate)

- **Max**: Sin límite (∞)
- **Por mejora**: -0.02 segundos
- **Costo**: 1 punto de habilidad
- **Rango**: 0.18s (base) → 0.05s (mínimo)
- **Cálculo**: `newCooldown = max(0.05, cooldown - 0.02)`
- **Escalada**: Más mejoras = disparos más rápidos

### Doble Cañón (Dual Shot)

- **Max**: 3 niveles
- **Costo**: 1 punto de habilidad por nivel
- **Efecto**: Dispara 2 balas en patrón divergente
- **Variación por Nivel**:
  - Nivel 1: Spread = 0.20 rad (cerrado)
  - Nivel 2: Spread = 0.12 rad (medio)
  - Nivel 3: Spread = 0.05 rad (abierto) + **Desbloquea Triple**
- **Patrón**: Las 2 balas divergen en ±spread respecto al ángulo de disparo
- **Velocidad**: Sigue siendo 900 px/s

### Triple Cañón (Triple Shot)

- **Max**: 1 mejora (no se mejora más)
- **Costo**: 1 punto de habilidad
- **Requisito**: **Doble Cañón en nivel 3** (obligatorio)
- **Efecto**: Agrega 1 bala al centro (total 3: 2 divergentes + 1 directo)
- **Patrón**: 
  - Bala 1: ángulo + spread
  - Bala 2: ángulo - spread
  - Bala 3: ángulo directo
- **Velocidad**: 900 px/s (todas)

### Restricciones Post-Nivel 10

El sistema de puntos de habilidad **es idéntico en todos los niveles**:

- Nivel 10 es donde aparece el Boss, pero el sistema NO cambia
- Cada nivel siempre = +1 punto a la bolsa
- Cada mejora siempre = -1 punto de la bolsa
- Se pueden acumular infinitos puntos (no hay máximo)
- Se pueden revertir mejoras en cualquier momento
- NO hay "reset de puntos" en nivel 10, solo es otro nivel más
- El jugador puede redistribuir sus puntos libremente en cualquier nivel

---

## 🎮 Controles

### Desktop (PC)
| Acción | Control |
|--------|---------|
| **Arriba** | W |
| **Abajo** | S |
| **Izquierda** | A |
| **Derecha** | D |
| **Apuntar** | Ratón (posición) |
| **Disparar** | Click izquierdo |
| **Pausa** | ESC |

### Móvil
| Acción | Control |
|--------|---------|
| **Movimiento** | Left Virtual Stick |
| **Apuntar** | Right Virtual Stick |
| **Disparar** | Click en pantalla / Toque |
| **Pausa** | Botón pausa |

---

## 🎨 Interfaz de Usuario (UI)

### Pantalla de Inicio
- **Título**: "Shooter 2D"
- **Opciones de Audio**: Checkboxes para música y efectos
- **Botón**: Iniciar juego
- **Instrucciones**: Control scheme

### HUD In-Game
- **Oleada**: Muestra número de oleada actual
- **Puntos**: Puntuación (kills × multiplicador)
- **Nivel/XP**: Barra de progreso hacia siguiente nivel
- **HP**: Barra de vida del jugador
- **Multiplicador X2 XP**: Indicador visual cuando está activo

### Pantalla de Mejora (Level Up)
- **Título**: "Nivel X - Puntos de Habilidad Disponibles: Y"
- **Opciones**: 6 mejoras disponibles (todas accesibles)
- **Sistema de Puntos**: 
  - Botón "+": Gastar 1 punto en mejora
  - Botón "−": Revertir 1 nivel, recuperar punto
  - Cada acción actualiza el contador de puntos disponibles
- **Sin cierre automático**: El diálogo permanece abierto mientras haya puntos
- **Botón cerrar**: Aparece cuando ya no hay puntos (o el jugador puede cerrar cuando quiera)
- **Acumulación**: Los puntos no gastados persisten para próximos niveles

### Pantalla de Pausa
- **Título**: "Pausa"
- **Botón**: Continuar
- **Controles de Audio**: Sliders para volumen música y SFX

### Pantalla Game Over
- **Título**: "Game Over"
- **Puntuación Final**: Mostrada prominentemente
- **Mejor Puntuación**: Comparar con récord (localStorage)
- **Botón**: Reiniciar juego

---

## 🔊 Sistema de Audio

### Música
- **Volumen Base**: 60% (0.6)
- **Controlable**: Sí (slider en pausa)
- **Loop**: Sí (música continua)
- **Fallback**: Continúa sin música si no carga

### Efectos de Sonido (SFX)
| Efecto | Evento | Volumen |
|--------|--------|---------|
| **Disparo** | Cada bala | 0.9 |
| **Golpe Enemigo** | Hit detection | 0.9 |
| **Muerte Enemigo** | Enemy destroyed | 0.9 |
| **Daño Jugador** | Player hit | 0.9 |
| **Nivel Alcanzado** | Level up | 0.9 |
| **Sonido Inicio** | Game start | 0.9 |
| **Pickup Recolectado** | Pickup collected | 0.9 |
| **Curación** | Heal used | 0.9 |

### Controlabilidad
- **Música**: On/Off + Volumen (slider 0-1)
- **SFX**: On/Off para cada tipo
- **Persistencia**: Guardado en localStorage

---

## 📈 Estadísticas y Tracking

### Puntuación
```javascript
score = kills × (1 + level × 0.1)
// Ejemplo: 50 kills en nivel 5 = 50 × 1.5 = 75 puntos
```

### Mejor Puntuación
- **Almacenamiento**: localStorage.getItem('bestScore')
- **Persistencia**: Entre sesiones
- **Reset**: Manual (borrar caché)

### Kill Streak System
- **Objetivo**: Rastrear muertes consecutivas
- **Reset**: 3 segundos sin matar
- **Bonus**: Visual feedback (opcional)

### Milestone Messages
- **Nivel 5**: "¡Miniboss Desbloqueado!"
- **Nivel 10**: "¡Boss Final Desbloqueado!"
- **Duración**: 3 segundos visible

---

## 🔍 Sistemas de Motor (Engine)

### GameLoop
```javascript
- Update rate: Ajustable (típicamente 60 FPS)
- Render rate: Sincronizado con loop
- Delta time: Pasado a cada update()
- Frame skip: Evitado (no lag de física)
```

### Input System
```javascript
- Teclado: WASD + Mouse
- Móvil: Virtual sticks (left + right)
- Ratón: Posición + clicks
- Sticks: Análogo (0-1 en X/Y)
```

### Collision System
```javascript
- Tipo: AABB (Axis-Aligned Bounding Box)
- Detecciones:
  - Bala vs Enemigo
  - Bala Enemiga vs Jugador
  - Jugador vs Enemigo (contacto)
  - Jugador vs Pickup (colisión)
- Resolución: Basada en eventos
```

### Camera System
```javascript
- Tipo: Sigue al jugador
- Pan: Suave (centrada en posición del jugador)
- Zoom: Fijo (1.0)
- Límites: Restricción al mundo (no scroll infinito)
- Conversión: screenToWorld() y worldToScreen()
```

### Particle System
```javascript
- Efectos visuales: Explosiones, pickups
- Duración: Variable por tipo
- Velocidad: Basada en dirección + gravedad
- Fade: Desvanecimiento hacia final
```

---

## 💾 Persistencia de Datos

### localStorage Keys
```javascript
'bestScore'     → Mejor puntuación alcanzada
'volumeMusic'   → Volumen de música (0-1)
'volumeSfx'     → Volumen de SFX (0-1)
'musicEnabled'  → Booleano: música on/off
'sfxEnabled'    → Booleano: SFX on/off
```

### Sesión de Juego
```javascript
- No se guarda automáticamente durante juego
- Se resetea al reiniciar
- Mejor puntuación persiste entre sesiones
```

---

## 🎯 Mecánicas Avanzadas

### Screen Shake
```javascript
- Trigger: Eventos significativos (daño, explosión)
- Duración: Variable (típicamente 0.2-0.5s)
- Intensidad: Escalable (shakeStrength)
- Decaimiento: Lineal
```

### Kill Streak
```javascript
- Contador: Incrementa con cada kill
- Reset: 3 segundos sin matar (streakResetTime)
- Bonus: Visual feedback (opcional)
- Milestone: Notificaciones al alcanzar hitos
```

### Level Up Notifications
```javascript
- Tipo: Milestone messages
- Duración: 3 segundos
- Triggers: Niveles específicos (5, 10)
- Posición: Centro de pantalla
```

---

## 🐛 Edge Cases y Restricciones

1. **Nivel máximo**: Nivel 10 es el límite (Boss)
2. **HP máximo**: No hay límite teórico (solo mejoras disponibles)
3. **Daño máximo**: No hay límite (escala indefinida)
4. **Velocidad máxima**: Capped en 900 px/s (mismo que balas)
5. **Cooldown mínimo**: 0.05s (5 balas máx por segundo)
6. **Defensa máxima**: No hay límite (reduce daño a 0 si es muy alto)
7. **XP máximo**: No hay límite
8. **Pickups simultáneos**: Múltiples pueden coexistir
9. **Enemigos simultáneos**: Máximo 40 por oleada
10. **Miniboss**: Solo 1 por oleada (niveles 5 en adelante)
11. **Boss**: Solo 1 en nivel 10

---

## 🚀 Ideas para Futuras Mejoras (Generadas por IA)

### Mecánicas de Juego
- [ ] Sistema de armas secundarias
- [ ] Poder especiales activables (ultimate)
- [ ] Defensa activa (escudo temporal)
- [ ] Knock-back dinámico en colisiones
- [ ] Retrasos en disparo para mejorar puntería

### Enemigos
- [ ] Enemigos con patrones inteligentes (evasión)
- [ ] Enemigos kamikaze (explotan al tocar)
- [ ] Enemigos sanadores (heal a otros)
- [ ] Enemigos invulnerables temporales
- [ ] Más variedad de tipos (rango largo, etc.)

### Upgrades
- [ ] Árbol de habilidades (skill tree)
- [ ] Upgrades sinérgicos (bonuses compuestos)
- [ ] Downgrades que ofrecen bonuses
- [ ] Sistema de prestige (reinicio con bonuses)

### Progresión
- [ ] Mapas con temáticas (snow, lava, etc.)
- [x] Dificultades (easy, normal, hard)
- [x] Logros desbloqueables guardados en localStorage
- [ ] Leaderboard online
- [ ] Seasons/Events

### Visuales
- [x] Animaciones fluidas
- [ ] Efectos de luz dinámica
- [ ] Explosiones más impactantes
- [ ] Skins de personajes
- [x] Temas visuales diferentes

---

## 📊 Tabla Resumen de Valores Importantes

```javascript
// Mundo
worldWidth: 2400
worldHeight: 1600

// Jugador (Base)
playerSpeed: 320
playerMaxHp: 100
playerDamage: 30
playerShootCooldown: 0.18

// XP/Niveles
xpPerKill: 10
xpToLevel: 100 (fijo por nivel)
xpBombPickup: 100 (bonus de bomba)

// Sistema de Puntos de Habilidad
availableSkillPoints: bolsa acumulable
puntosGananciaPerLevel: 1 (cada level)
puntosCostoPerMejora: 1 (cada mejora)
puntosMaximo: ∞ (sin límite, acumulables)
puntosReversibles: true (se pueden devolver)

// Bonificaciones
x2xpDuration: 15 segundos (nueva duración)

// Enemigos
basicSpeed: 120, basicHp: 60
fastSpeed: 200, fastHp: 30
tankSpeed: 90, tankHp: 180
hpScalePerLevel: 1.05 (5%)

// Oleadas
waveDamping: min(3 + wave * 1.5, 40)
nextWaveDelay: 2 segundos

// Pickups
healAmount: 10% de maxHp
x2xpDuration: 15 segundos

// Boss
bossHp: 3000 × 1.05^(level-10)
bossDistance: 150 px
bossShootInterval: 0.8 segundos
bossBulletsPerBurst: 5
```

---

**Documento Actualizado**: 2025-02-02  
**Versión**: 1.1
**Generado para**: Análisis y mejora automática por IA
