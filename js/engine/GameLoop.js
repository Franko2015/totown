export default class GameLoop{
  constructor(updateFn, renderFn){
    this.updateFn = updateFn
    this.renderFn = renderFn
    this._running = false
    this._last = 0
    this._rafId = null
  }

  start(){
    this._running = true
    this._last = performance.now()
    this._loop(this._last)
  }

  stop(){
    this._running = false
    if(this._rafId) cancelAnimationFrame(this._rafId)
  }

  _loop(now){
    if(!this._running) return
    const dt = (now - this._last)/1000
    this._last = now
    if(this.updateFn) this.updateFn(dt)
    if(this.renderFn) this.renderFn()
    this._rafId = requestAnimationFrame(this._loop.bind(this))
  }
}
