// Simple AABB collision and small optimization helpers
export function aabbIntersect(a,b){
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function distanceSq(ax,ay,bx,by){
  const dx = ax-bx, dy = ay-by; return dx*dx+dy*dy
}
