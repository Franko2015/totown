export default class Camera{
  constructor(viewW, viewH, worldW, worldH){
    this.viewW = viewW
    this.viewH = viewH
    this.worldW = worldW
    this.worldH = worldH
    this.x = 0
    this.y = 0
  }

  follow(entity){
    this.x = Math.round(entity.x + entity.w/2 - this.viewW/2)
    this.y = Math.round(entity.y + entity.h/2 - this.viewH/2)
    // clamp
    this.x = Math.max(0, Math.min(this.x, this.worldW - this.viewW))
    this.y = Math.max(0, Math.min(this.y, this.worldH - this.viewH))
  }

  worldToScreen(px, py){
    return {x: px - this.x, y: py - this.y}
  }

  screenToWorld(sx, sy){
    return {x: sx + this.x, y: sy + this.y}
  }
}
