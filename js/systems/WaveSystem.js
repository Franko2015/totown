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
    if(this.game.enemies.length === 0 && this.timeSinceLast >= this.nextWaveDelay){
      this.startNextWave()
    }
  }

  startNextWave(){
    this.wave += 1
    this.game.wave = this.wave
    this.timeSinceLast = 0
    const count = Math.min(3 + Math.floor(this.wave * 1.5), 40)
    // spawn mix
    for(let i=0;i<count;i++){
      const t = (Math.random() < Math.min(0.1*this.wave,0.5)) ? 'tank' : (Math.random()<0.2 ? 'fast' : 'basic')
      this.game.spawnSystem.queueSpawn(t)
    }
    
    // Spawn miniboss at level 5 and onwards (excluding level 10 which has the boss)
    if (this.game.level >= 5 && this.game.level !== 10 && !this.game.miniBoss) {
      this.game._spawnMiniBoss()
    }
  }
}
