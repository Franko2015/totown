export default class SpawnSystem{
  constructor(game){
    this.game = game
    this.queue = []
  }

  queueSpawn(type){ this.queue.push(type) }

  update(dt){
    // spawn a couple per frame from the queue
    if(this.queue.length === 0) return
    const toSpawn = Math.min(2, this.queue.length)
    for(let i=0;i<toSpawn;i++){
      const type = this.queue.shift()
      const pos = this._outsideViewportPos()
      this.game.spawnEnemy(type, pos.x, pos.y)
    }
  }

  _outsideViewportPos(){
    const cam = this.game.camera
    // spawn outside camera rect
    const margin = 160
    const side = Math.floor(Math.random()*4)
    let x,y
    if(side===0){ // left
      x = cam.x - margin - Math.random()*200; y = cam.y + Math.random()*cam.viewH
    } else if(side===1){ // right
      x = cam.x + cam.viewW + margin + Math.random()*200; y = cam.y + Math.random()*cam.viewH
    } else if(side===2){ // top
      x = cam.x + Math.random()*cam.viewW; y = cam.y - margin - Math.random()*200
    } else { // bottom
      x = cam.x + Math.random()*cam.viewW; y = cam.y + cam.viewH + margin + Math.random()*200
    }
    // clamp to world
    x = Math.max(0, Math.min(x, this.game.worldWidth-20))
    y = Math.max(0, Math.min(y, this.game.worldHeight-20))
    return {x,y}
  }
}
