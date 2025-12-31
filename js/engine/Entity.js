export default class Entity{
  constructor(game, x=0, y=0, w=32, h=32){
    this.game = game
    this.x = x
    this.y = y
    this.w = w
    this.h = h
    this.vx = 0
    this.vy = 0
    this.alive = true
  }

  update(dt){}

  draw(ctx){
    ctx.fillStyle = 'white'
    ctx.fillRect(this.x, this.y, this.w, this.h)
  }
}
