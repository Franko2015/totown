export default class UpgradeSystem {
  constructor(game) {
    this.game = game
    // Track upgrade levels per type
    // Velocidad: max 5
    // Daño: sin límite
    // Defensa: sin límite
    // Mejoras de disparo: Doble cañón (max 3), Velocidad de disparo (sin límite), Triple cañón (desbloqueable)
    this.upgradeStats = {
      speed: { level: 0, max: 5, perLevel: 40 },
      damage: { level: 0, max: null, perLevel: 15 }, // null = sin límite
      defense: { level: 0, max: null, perLevel: 20 }, // null = sin límite
      dualShot: { level: 0, max: 3, perLevel: 1 }, // Doble cañón - nivel 1-3 (siempre 2 balas, varía el spread)
      fireRate: { level: 0, max: null, perLevel: 0.1 }, // Velocidad de disparo, sin límite
      tripleShot: { level: 0, max: 1, perLevel: 1 } // Triple cañón - solo 1 nivel (3 balas), requiere dualShot >= 3
    }
    // After level 10, these upgrades are locked
    this.lockedAfterLevel10 = false
  }

  canApplyUpgrade(upgradeType) {
    const stats = this.upgradeStats[upgradeType]
    if (!stats) return false
    
    // Antes del nivel 11: los upgrades se mejoran automáticamente (siempre disponibles si no están al max)
    // Después del nivel 11: todos los upgrades disponibles pueden mejorarse si tienen puntos de habilidad
    // (el consumo de puntos se verifica en applyUpgrade() de game.js)
    
    // Triple shot solo se desbloquea si dual shot >= 3
    if (upgradeType === 'tripleShot' && this.upgradeStats.dualShot.level < 3) return false
    
    // Check if upgrade is at max (pero solo antes del nivel 11)
    if (this.game.level <= 10) {
      if (stats.max !== null && stats.level >= stats.max) return false
    } else {
      // Nivel 11+: los upgrades con max también pueden mejorarse indefinidamente
      // No hay límite después del nivel 10
    }
    
    return true
  }

  applyUpgrade(upgradeType) {
    if (!this.canApplyUpgrade(upgradeType)) return false
    
    const player = this.game.player
    if (!player) return false

    const stats = this.upgradeStats[upgradeType]
    stats.level += 1

    // Lock upgrades at level 10 first time
    if (this.game.level === 10) {
      this.lockedAfterLevel10 = false
    }

    // Apply the actual upgrade
    if (upgradeType === 'speed') {
      player.speed = Math.min(900, player.speed + stats.perLevel)
    } else if (upgradeType === 'damage') {
      player.damage = (player.damage || 25) + stats.perLevel
    } else if (upgradeType === 'defense') {
      player.maxHp = player.maxHp + stats.perLevel
      player.hp = Math.min(player.hp + stats.perLevel, player.maxHp)
    } else if (upgradeType === 'dualShot') {
      // Doble Cañón:
      // Nivel 1: Agrega 1 cañón (total 2 balas, spread mínimo 0.05)
      // Nivel 2: Mejora puntería (spread 0.12)
      // Nivel 3: Mejora más la puntería (spread 0.20) + DESBLOQUEA Triple Cañón
      player.dualShotLevel = (player.dualShotLevel || 0) + 1
      console.log(`✅ Doble Cañón mejorado a nivel ${player.dualShotLevel}/3 - Disparas 2 balas`)
    } else if (upgradeType === 'fireRate') {
      player.shootCooldown = Math.max(0.05, player.shootCooldown - stats.perLevel)
    } else if (upgradeType === 'tripleShot') {
      // Triple Cañón:
      // Se desbloquea SOLO cuando Doble Cañón alcanza nivel 3
      // Agrega 1 bala en el centro (total 3 balas: 2 del Doble + 1 del Triple)
      player.tripleShotLevel = (player.tripleShotLevel || 0) + 1
      console.log(`✅ Triple Cañón activado - Ahora disparas 3 balas (Requiere Doble Cañón nivel 3)`)
    }

    return true
  }

  getUpgradeLevel(upgradeType) {
    return this.upgradeStats[upgradeType]?.level || 0
  }

  removeUpgrade(upgradeType) {
    if (this.game.level <= 10) return false
    
    const player = this.game.player
    if (!player) return false

    const stats = this.upgradeStats[upgradeType]
    if (!stats || stats.level <= 0) return false
    
    // Revert the upgrade
    if (upgradeType === 'speed') {
      player.speed = Math.max(320, player.speed - stats.perLevel)
    } else if (upgradeType === 'damage') {
      player.damage = Math.max(25, (player.damage || 25) - stats.perLevel)
    } else if (upgradeType === 'defense') {
      const maxHpLoss = stats.perLevel
      const newMaxHp = Math.max(100, player.maxHp - maxHpLoss)
      const hpLoss = player.maxHp - newMaxHp
      player.maxHp = newMaxHp
      player.hp = Math.max(1, player.hp - hpLoss)
    } else if (upgradeType === 'dualShot') {
      // Si quito Doble Cañón también quito Triple si estaba activo
      if (player.dualShotLevel === 3 && player.tripleShotLevel > 0) {
        player.tripleShotLevel = 0
        this.upgradeStats['tripleShot'].level = 0
      }
      player.dualShotLevel = Math.max(0, player.dualShotLevel - 1)
    } else if (upgradeType === 'fireRate') {
      player.shootCooldown = Math.min(1.0, player.shootCooldown + stats.perLevel)
    } else if (upgradeType === 'tripleShot') {
      player.tripleShotLevel = Math.max(0, player.tripleShotLevel - 1)
    }
    
    stats.level -= 1
    return true
  }

  reset() {
    Object.keys(this.upgradeStats).forEach(key => {
      this.upgradeStats[key].level = 0
    })
    this.lockedAfterLevel10 = false
  }
}
