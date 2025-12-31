export default class Camera{
  constructor(viewW, viewH, worldW, worldH){
    this.viewW = viewW
    this.viewH = viewH
    this.worldW = worldW
    this.worldH = worldH
    this.x = 0
    this.y = 0
    this.zoom = 1
  }

  follow(entity){
    const vw = this.viewW / this.zoom
    const vh = this.viewH / this.zoom
    this.x = Math.round(entity.x + entity.w/2 - vw/2)
    this.y = Math.round(entity.y + entity.h/2 - vh/2)
    // clamp to world bounds considering visible size
    this.x = Math.max(0, Math.min(this.x, this.worldW - vw))
    this.y = Math.max(0, Math.min(this.y, this.worldH - vh))
  }

  worldToScreen(px, py){
    return {x: (px - this.x) * this.zoom, y: (py - this.y) * this.zoom}
  }

  screenToWorld(sx, sy){
    return {x: sx / this.zoom + this.x, y: sy / this.zoom + this.y}
  }
}
