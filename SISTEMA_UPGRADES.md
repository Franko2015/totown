# Sistema de Mejoras - Guía Completa

## 🎯 Resumen del Sistema

El sistema de mejoras (upgrades) tiene 6 categorías diferentes, cada una con comportamientos únicos:

---

## 📊 Categorías de Mejoras

### 1. **Velocidad** (Speed)
- **Máximo**: 5 niveles
- **Por nivel**: +40 velocidad de movimiento
- **X2 XP**: NO afecta (mejora de stats, no XP)
- **Descripción**: Aumenta la velocidad del jugador

### 2. **Daño** (Damage)
- **Máximo**: SIN LÍMITE (∞)
- **Por nivel**: +8 daño
- **X2 XP**: NO afecta (mejora de stats, no XP)
- **Descripción**: Aumenta el daño de todas las balas

### 3. **Defensa** (Defense)
- **Máximo**: SIN LÍMITE (∞)
- **Por nivel**: +20 HP máximo
- **X2 XP**: NO afecta (mejora de stats, no XP)
- **Descripción**: Aumenta la salud máxima

### 4. **Doble Cañón** (Dual Shot)
- **Máximo**: 1 nivel (solo se mejora UNA vez)
- **Efecto en juego**: 
  - **Desactivado**: 1 bala (solo centro)
  - **Activado**: 2 balas (centro + 1 lateral)
- **X2 XP**: NO afecta (mejora de stats, no XP)
- **Desbloquea**: Triple Cañón cuando llega a nivel 1

### 5. **Velocidad de Disparo** (Fire Rate)
- **Máximo**: SIN LÍMITE (∞)
- **Por nivel**: -0.02 segundos de cooldown
- **Mínimo**: 0.05 segundos (máx velocidad)
- **X2 XP**: NO afecta (mejora de stats, no XP)
- **Descripción**: Reduce el tiempo entre disparos

### 6. **Triple Cañón** (Triple Shot)
- **Máximo**: 1 nivel (solo se mejora UNA vez)
- **Requisito**: SOLO SE DESBLOQUEA cuando Doble Cañón está activado (nivel 1)
- **Efecto en juego**:
  - Se activa DESPUÉS del Doble Cañón
  - Agrega 1 bala más al lado opuesto
  - **Total con ambos**: 3 balas (centro + 2 laterales)
- **X2 XP**: NO afecta (mejora de stats, no XP)

---

## ⚠️ Restricciones

### Nivel 10+
Después de alcanzar nivel 10, **NO se pueden aplicar más mejoras**. Los botones estarán deshabilitados con tooltip: "Mejoras bloqueadas después del nivel 10"

---

## 🚀 Sistema de X2 XP

### ¿QUÉ se duplica con X2 XP?
- ✅ **XP ganado matando enemigos** (10 XP normal → 20 XP con x2)
- ✅ **XP de bomb pickup** (cuando mata todos los enemigos)
- ✅ **Duración**: 8 segundos

### ¿QUÉ NO se duplica con X2 XP?
- ❌ **Mejoras de upgrades**: Velocidad, Daño, Defensa, etc.
- ❌ **Niveles de disparos**: Doble Cañón, Triple Cañón, Fire Rate
- ❌ **Beneficios de upgrades**: Los +40 de velocidad son +40, no varían
- ❌ **Curación**: El heal pickup cura 10% siempre

**Resumen**: El X2 XP SOLO afecta el XP que recolectas, NO cómo te mejoras o cuánto te mejora cada upgrade.

---

## 🎮 Flujo de Mejora Típico

1. **Matas enemigos** → Ganas XP (x2 si está activo el bonus)
2. **Acumulas XP** → Subes de nivel
3. **Subes de nivel** → Se abre pantalla de mejora (pausa el juego)
4. **Eliges una mejora** → Se aplica el upgrade
5. **Continúas** → Vuelve el juego

---

## 🔓 Desbloqueo del Triple Cañón

Para tener Triple Cañón, DEBES seguir este orden:

1. Mejora **Doble Cañón** (1 sola vez) → Ahora disparas 2 balas
2. **AHORA** se desbloquea el botón de Triple Cañón
3. Mejora **Triple Cañón** (1 sola vez) → Ahora disparas 3 balas

Si intentas mejorar Triple Cañón sin tener Doble Cañón:
- ❌ El botón estará deshabilitado
- ❌ Verás tooltip: "🔒 Bloqueado - Requiere Doble Cañón"
- ❌ En pantalla verás: "Triple Cañón: 🔒 Requiere Doble Cañón"

---

## 📊 Comparativa de Disparos

| Estado | Centro | Lateral 1 | Lateral 2 | Total |
|--------|--------|-----------|-----------|-------|
| Sin mejoras | ✅ | ❌ | ❌ | **1 bala** |
| Con Doble Cañón | ✅ | ✅ | ❌ | **2 balas** |
| Con Doble + Triple | ✅ | ✅ | ✅ | **3 balas** |

---

## 📱 Indicadores Visuales

### En la Pantalla Principal:
- **Cyan (azul claro)**: Upgrade activo (tiene nivel 1)
- **Naranja**: Upgrade al máximo nivel (en aquellos con límite)
- **Gris**: Upgrade sin usar (nivel 0)
- **🔒 Rojo oscuro**: Upgrade bloqueado (Triple Cañón sin Doble Cañón)

### En el Botón de Mejora:
- **Opacidad normal**: Disponible para mejorar
- **Opacidad 50%**: NO disponible (bloqueado o ya mejorado al máximo)
- **Fondo rojo**: Triple Cañón bloqueado (sin Doble Cañón)

---

## 🐛 Debugging

Si algo no funciona, abre la consola (F12) y verás mensajes como:
```
✅ Doble Cañón activado - Ahora disparas 2 balas
✅ Triple Cañón activado - Ahora disparas 3 balas
```

Si no ves estos mensajes, los upgrades no se están aplicando correctamente.
