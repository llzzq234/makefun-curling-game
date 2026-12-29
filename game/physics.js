// Stone physics: sliding friction, curl from rotation, elastic
// stone-stone collisions, sweeping reduces friction and curl.
const Physics = (() => {
  const FRICTION = 26; // px/s^2 deceleration
  const CURL = 7.5; // lateral acceleration per unit spin
  function step(stones, dt, sweeping) {
    let moving = false;
    for (const s of stones) {
      const speed = Math.hypot(s.vx, s.vy);
      if (speed < 2) { s.vx = 0; s.vy = 0; continue; }
      moving = true;
      const fric = sweeping && s === stones[stones.length - 1] ? FRICTION * 0.55 : FRICTION;
      const dec = Math.min(speed, fric * dt);
      s.vx -= (s.vx / speed) * dec;
      s.vy -= (s.vy / speed) * dec;
      const curlScale = sweeping && s === stones[stones.length - 1] ? 0.45 : 1;
      s.vy += s.spin * CURL * curlScale * dt * (speed / 220);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.trail.push([s.x, s.y]);
      if (s.trail.length > 220) s.trail.shift();
    }
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const min = a.r + b.r;
        if (dist > 0 && dist < min) {
          const nx = dx / dist, ny = dy / dist;
          const overlap = (min - dist) / 2;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) {
            const impulse = rel * 0.92;
            a.vx -= impulse * nx; a.vy -= impulse * ny;
            b.vx += impulse * nx; b.vy += impulse * ny;
            b.spin += (a.spin - b.spin) * 0.3;
          }
        }
      }
    }
    return moving;
  }
  return { step };
})();
