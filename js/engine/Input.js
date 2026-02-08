export default class Input{
  constructor(canvas){
    this.keys = {}
    this._pressed = {}
    this.mouse = {x:0,y:0,down:false,rightDown:false}
    this.canvas = canvas
    // virtual sticks state
    this.stickLeft = {x:0,y:0,active:false}
    this.stickRight = {x:0,y:0,active:false}
    this._touchIds = {}
    this._bind()
  }

  _bind(){
    window.addEventListener('keydown', e=>{
      const k = e.key.toLowerCase()
      if(!this.keys[k]) this._pressed[k] = true
      this.keys[k] = true
    })
    window.addEventListener('keyup', e=>this.keys[e.key.toLowerCase()] = false)

    this.canvas.addEventListener('mousemove', e=>{
      const rect = this.canvas.getBoundingClientRect()
      this.mouse.x = e.clientX - rect.left
      this.mouse.y = e.clientY - rect.top
      // mapping to world coords is done by game.camera.screenToWorld when needed
    })
    this.canvas.addEventListener('mousedown', e=>{ if(e.button===0) this.mouse.down=true; if(e.button===2) this.mouse.rightDown=true })
    this.canvas.addEventListener('mouseup', e=>{ if(e.button===0) this.mouse.down=false; if(e.button===2) this.mouse.rightDown=false })
    this.canvas.addEventListener('contextmenu', e=>{ e.preventDefault() })

    // touch controls for virtual joysticks
    const joyL = document.getElementById('joyLeft')
    const joyR = document.getElementById('joyRight')
    const setupJoy = (el, target)=>{
      if(!el) return
      const knob = el.querySelector('.joy-knob')
      const rect = ()=> el.getBoundingClientRect()
      const maxR = (el.offsetWidth||120)/2
      el.addEventListener('touchstart', (ev)=>{
        for(const t of ev.changedTouches){
          // assign if not assigned
          if(!this._touchIds[t.identifier]){
            this._touchIds[t.identifier] = {side:target}
            // initial position
            const r = rect()
            const cx = r.left + r.width/2
            const cy = r.top + r.height/2
            this._setStick(target, 0,0, true, cx, cy)
            if(knob) knob.style.transition='none'
          }
        }
        ev.preventDefault()
      }, {passive:false})

      el.addEventListener('touchmove', (ev)=>{
        for(const t of ev.changedTouches){
          const rec = this._touchIds[t.identifier]
          if(!rec || rec.side!==target) continue
          const r = rect()
          const cx = r.left + r.width/2
          const cy = r.top + r.height/2
          const dx = t.clientX - cx
          const dy = t.clientY - cy
          const dist = Math.hypot(dx,dy) || 1
          const nx = Math.max(-1, Math.min(1, dx / maxR))
          const ny = Math.max(-1, Math.min(1, dy / maxR))
          this._setStick(target, nx, ny, true, cx, cy)
          // move knob visually
          if(knob) knob.style.transform = `translate(${nx*40}px, ${ny*40}px)`
        }
        ev.preventDefault()
      }, {passive:false})

      el.addEventListener('touchend', (ev)=>{
        for(const t of ev.changedTouches){
          const rec = this._touchIds[t.identifier]
          if(!rec || rec.side!==target) continue
          delete this._touchIds[t.identifier]
          this._setStick(target, 0,0, false)
          if(knob){ knob.style.transition='transform 120ms ease'; knob.style.transform='translate(-50%,-50%)' }
        }
        ev.preventDefault()
      }, {passive:false})
    }
    setupJoy(joyL,'left')
    setupJoy(joyR,'right')
  }

  update(){
    // placeholder for potential buffered input
  }

  _setStick(which, nx, ny, active, cx, cy){
    if(which==='left'){
      this.stickLeft.x = nx; this.stickLeft.y = ny; this.stickLeft.active = !!active
    } else {
      this.stickRight.x = nx; this.stickRight.y = ny; this.stickRight.active = !!active
      // set mouse aiming and auto-fire when right stick active
      if(this.stickRight.active){
        // construct a synthetic mouse position relative to canvas
        const rect = this.canvas.getBoundingClientRect()
        // aim point: center of canvas plus vector scaled
        const centerX = rect.width/2
        const centerY = rect.height/2
        this.mouse.x = centerX + nx * rect.width * 0.5
        this.mouse.y = centerY + ny * rect.height * 0.5
        this.mouse.down = true
      } else {
        this.mouse.down = false
      }
    }
  }

  wasPressed(key){ return !!this._pressed[key.toLowerCase()] }

  clearPressed(){ this._pressed = {} }

  isDown(key){ return !!this.keys[key.toLowerCase()] }
}
