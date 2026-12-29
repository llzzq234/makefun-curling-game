// Granite & Ice: a complete curling game. You (red) vs AI (yellow),
// 8 ends, 8 stones each per end, hammer alternates by scoring.
// Aim with mouse, set weight with the meter, Q/E for turn, click to
// deliver, hold SPACE or mouse to sweep. R restarts the match.
const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const HOUSE = { x: 880, y: 330, r: 118 };
const HACK = { x: 130, y: 330 };
const STONE_R = 17;
const ENDS = 8, STONES_PER_END = 8;

let stones, end, thrown, score, hammer, phase, aim, weight, spin, sweeping, message, demo;
function resetMatch() {
  score = { red: 0, yellow: 0 };
  end = 1; hammer = "yellow";
  resetEnd();
}
function resetEnd() {
  stones = []; thrown = { red: 0, yellow: 0 };
  phase = "aim"; aim = { x: HOUSE.x, y: HOUSE.y }; weight = 0.62; spin = 1;
  sweeping = false;
  message = "End " + end + " — your stone. Aim, set weight, click to deliver.";
}
function currentTeam() {
  const total = thrown.red + thrown.yellow;
  const first = hammer === "red" ? "yellow" : "red";
  return total % 2 === 0 ? first : hammer;
}
function deliver(team, targetX, targetY, w, sp) {
  const dx = targetX - HACK.x, dy = targetY - HACK.y;
  const dist = Math.hypot(dx, dy);
  const speed = 150 + w * 230;
  stones.push({ x: HACK.x, y: HACK.y, vx: (dx / dist) * speed, vy: (dy / dist) * speed, r: STONE_R, team, spin: sp, trail: [] });
  thrown[team]++;
  phase = "sliding";
}
function endScore() {
  const inHouse = stones.filter((s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) < HOUSE.r + STONE_R)
    .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y));
  if (!inHouse.length) return { team: null, points: 0 };
  const winner = inHouse[0].team;
  let points = 0;
  for (const s of inHouse) { if (s.team === winner) points++; else break; }
  return { team: winner, points };
}
function finishEnd() {
  const result = endScore();
  if (result.team) {
    score[result.team] += result.points;
    hammer = result.team === "red" ? "yellow" : "red";
    message = (result.team === "red" ? "You score " : "Yellow scores ") + result.points + " in end " + end + ".";
  } else {
    message = "Blank end " + end + ". Hammer stays.";
  }
  if (end >= ENDS) {
    phase = "over";
    message += score.red > score.yellow ? " You win the match!" : score.red < score.yellow ? " Yellow wins the match." : " A tied match!";
    message += " Press R to play again.";
  } else {
    end++;
    setTimeout(resetEnd, 2600);
    phase = "between";
  }
}
function update(dt) {
  if (phase === "sliding") {
    const moving = Physics.step(stones, dt, sweeping);
    stones = stones.filter((s) => s.x > -40 && s.x < W + 40 && s.y > 60 && s.y < H - 20);
    if (!moving) {
      if (thrown.red + thrown.yellow >= STONES_PER_END * 2) finishEnd();
      else if (currentTeam() === "yellow") {
        phase = "ai";
        setTimeout(() => { const shot = AI.chooseShot(stones, HOUSE, "yellow"); deliver("yellow", shot.targetX, shot.targetY, shot.weight * 0.72, shot.spin); }, 900);
      } else { phase = "aim"; message = "Your stone. Sweep with SPACE while it slides."; }
    }
  }
}
function drawSheet() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#dceef7"); grad.addColorStop(0.5, "#f4fbff"); grad.addColorStop(1, "#cfe6f2");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(90,140,170,.25)";
  for (let x = 0; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, H - 30); ctx.stroke(); }
  ctx.fillStyle = "#17384a"; ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = "#fff"; ctx.font = "bold 25px Georgia"; ctx.fillText("GRANITE & ICE", 24, 40);
  ctx.font = "bold 20px Arial";
  ctx.fillStyle = "#ff6b5e"; ctx.fillText("YOU " + score.red, 430, 40);
  ctx.fillStyle = "#ffd94d"; ctx.fillText("YELLOW " + score.yellow, 560, 40);
  ctx.fillStyle = "#fff"; ctx.fillText("END " + end + "/" + ENDS, 730, 40);
  ctx.fillText("HAMMER: " + hammer.toUpperCase(), 850, 40);
  // house rings
  const rings = [[HOUSE.r, "#2f6fb2"], [HOUSE.r * 0.66, "#ffffff"], [HOUSE.r * 0.4, "#d64541"], [HOUSE.r * 0.16, "#ffffff"]];
  for (const [r, color] of rings) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = "#d64541"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(HOUSE.x, 80); ctx.lineTo(HOUSE.x, H - 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(60, HOUSE.y); ctx.lineTo(W - 40, HOUSE.y); ctx.stroke();
  ctx.strokeStyle = "#2f6fb2"; ctx.beginPath(); ctx.moveTo(HOUSE.x - HOUSE.r - 46, 80); ctx.lineTo(HOUSE.x - HOUSE.r - 46, H - 40); ctx.stroke();
  ctx.fillStyle = "#17384a"; ctx.font = "15px Arial";
  ctx.fillText("hog line", HOUSE.x - HOUSE.r - 84, 96);
  ctx.fillText("tee", HOUSE.x + 8, HOUSE.y - 8);
  // hack
  ctx.fillStyle = "#333"; ctx.fillRect(HACK.x - 22, HACK.y - 5, 44, 10);
}
function drawStones() {
  for (const s of stones) {
    ctx.strokeStyle = s.team === "red" ? "rgba(214,69,65,.35)" : "rgba(220,170,20,.4)";
    ctx.lineWidth = 5; ctx.beginPath();
    s.trail.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  }
  for (const s of stones) {
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.arc(s.x + 3, s.y + 5, s.r, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, s.r);
    g.addColorStop(0, "#fdfdfd"); g.addColorStop(1, "#8d99a3");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    ctx.strokeStyle = "#5c6a73"; ctx.stroke();
    ctx.fillStyle = s.team === "red" ? "#d64541" : "#f2c018";
    ctx.beginPath(); ctx.arc(s.x, s.y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#333"; ctx.fillRect(s.x - 7, s.y - 2, 14, 4);
  }
}
function drawAim() {
  if (phase !== "aim" || currentTeam() !== "red") return;
  ctx.strokeStyle = "rgba(23,56,74,.65)"; ctx.setLineDash([8, 7]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y);
  ctx.quadraticCurveTo((HACK.x + aim.x) / 2, (HACK.y + aim.y) / 2 + spin * 46, aim.x, aim.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#d64541"; ctx.beginPath(); ctx.arc(aim.x, aim.y, 13, 0, 7); ctx.stroke();
  // weight meter
  ctx.fillStyle = "#17384a"; ctx.fillRect(24, H - 44, 320, 18);
  const wg = ctx.createLinearGradient(24, 0, 344, 0);
  wg.addColorStop(0, "#57b06a"); wg.addColorStop(0.65, "#f2c018"); wg.addColorStop(1, "#d64541");
  ctx.fillStyle = wg; ctx.fillRect(26, H - 42, 316 * weight, 14);
  ctx.fillStyle = "#17384a"; ctx.font = "bold 15px Arial";
  ctx.fillText("WEIGHT (↑/↓)  TURN " + (spin > 0 ? "↻" : "↺") + " (Q/E)  CLICK = DELIVER", 24, H - 54);
}
function draw() {
  drawSheet(); drawStones(); drawAim();
  ctx.fillStyle = "#17384a"; ctx.font = "bold 18px Arial";
  ctx.fillText(message, 380, H - 16);
  if (sweeping && phase === "sliding") {
    const s = stones[stones.length - 1];
    if (s) { ctx.strokeStyle = "#2f6fb2"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(s.x + 18, s.y - 26); ctx.lineTo(s.x + 44, s.y + 18); ctx.stroke(); ctx.fillStyle = "#2f6fb2"; ctx.fillText("SWEEP!", s.x + 30, s.y - 34); }
  }
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
canvas.addEventListener("mousemove", (e) => { const r = canvas.getBoundingClientRect(); aim.x = e.clientX - r.left; aim.y = e.clientY - r.top; });
canvas.addEventListener("mousedown", () => {
  if (phase === "aim" && currentTeam() === "red") deliver("red", aim.x, aim.y, weight, spin);
  else sweeping = true;
});
addEventListener("mouseup", () => sweeping = false);
addEventListener("keydown", (e) => {
  if (e.code === "Space") { sweeping = true; e.preventDefault(); }
  if (e.key === "ArrowUp") weight = Math.min(1, weight + 0.03);
  if (e.key === "ArrowDown") weight = Math.max(0.1, weight - 0.03);
  if (e.key === "q" || e.key === "Q") spin = -1;
  if (e.key === "e" || e.key === "E") spin = 1;
  if (e.key === "r" || e.key === "R") resetMatch();
});
addEventListener("keyup", (e) => { if (e.code === "Space") sweeping = false; });
// Demo scene for screenshots: ?demo=1 shows a mid-end house.
demo = new URLSearchParams(location.search).get("demo");
resetMatch();
if (demo) {
  const placed = [
    ["red", 856, 306], ["yellow", 902, 352], ["red", 828, 366], ["yellow", 938, 300],
    ["red", 742, 330], ["yellow", 872, 268], ["red", 910, 402], ["yellow", 806, 292],
  ];
  for (const [team, x, y] of placed) {
    const trail = [];
    for (let i = 0; i <= 24; i++) trail.push([HACK.x + (x - HACK.x) * i / 24, HACK.y + (y - HACK.y) * i / 24 + Math.sin(i / 24 * 3.1) * 22]);
    stones.push({ x, y, vx: 0, vy: 0, r: STONE_R, team, spin: 1, trail });
    thrown[team]++;
  }
  score = { red: 3, yellow: 2 }; end = 5; hammer = "red";
  phase = "aim"; message = "End 5 — draw to the button or take out yellow?";
}
requestAnimationFrame(frame);
