// Bloquear F5 (refresh) durante el juego
window.addEventListener('keydown', function(e) {
  // F5 o Ctrl+R
  if (e.key === 'F5' || (e.ctrlKey && e.key === 'r')) {
    e.preventDefault()
    e.stopPropagation()
    return false
  }
}, { capture: true })

// Prevenir refresh con botón derecho -> recargar
window.addEventListener('beforeunload', function(e) {
  // Solo prevenir si el juego está corriendo
  if (window.game && window.game.started && !window.game.gameOver) {
    e.preventDefault()
    e.returnValue = ''
  }
})
