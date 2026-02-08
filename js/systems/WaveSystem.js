export default class WaveSystem{
  constructor(game){
    this.game = game
    this.wave = 0
    this.timeSinceLast = 0
    this.nextWaveDelay = 2
  }

  reset(){
    this.wave = 0
    this.timeSinceLast = 0
  }

  update(dt){
    this.timeSinceLast += dt
    const noEnemies = this.game.enemies.length === 0
    const noBoss = !this.game.boss
    const noMiniBoss = !this.game.miniBoss
    if(noEnemies && noBoss && noMiniBoss && this.timeSinceLast >= this.nextWaveDelay){
      this.startNextWave()
    }
  }

  startNextWave(){
    this.wave += 1
    this.game.wave = this.wave
    this.timeSinceLast = 0
    
    // Spawn boss cada 10 rondas (una vez por oleada)
    const isBossWave = (this.wave % 10 === 0)
    if (isBossWave) {
      this.game._spawnBoss()
      // Además del boss, spawnear enemigos azules que disparan
      const shooterCount = Math.min(2 + Math.floor(this.wave * 0.6), 8)
      for(let i=0;i<shooterCount;i++){
        this.game.spawnSystem.queueSpawn('shooter')
      }
      return
    }
    
    const count = Math.min(3 + Math.floor(this.wave * 1.5), 40)
    // spawn mix
    for(let i=0;i<count;i++){
      const t = (Math.random() < Math.min(0.1*this.wave,0.5)) ? 'tank' : (Math.random()<0.2 ? 'fast' : 'basic')
      this.game.spawnSystem.queueSpawn(t)
    }
    
    // Spawn miniboss desde nivel 5 en adelante: 1 por oleada (excepto oleadas de boss)
    if (this.game.level >= 5 && !this.game.miniBoss) {
      this.game._spawnMiniBoss()
    }
  }
}
