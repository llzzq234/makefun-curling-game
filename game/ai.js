// Opponent AI: chooses draw or take-out by the house situation,
// aims with human-like error, picks weight and turn.
const AI = (() => {
  function chooseShot(stones, house, team) {
    const mine = stones.filter((s) => s.team === team);
    const theirs = stones.filter((s) => s.team !== team);
    const closest = (list) => list.reduce((best, s) => {
      const d = Math.hypot(s.x - house.x, s.y - house.y);
      return !best || d < best.d ? { s, d } : best;
    }, null);
    const myBest = closest(mine), theirBest = closest(theirs);
    let targetX = house.x, targetY = house.y, weight = 1;
    if (theirBest && theirBest.d < house.r && (!myBest || theirBest.d < myBest.d)) {
      targetX = theirBest.s.x; targetY = theirBest.s.y; weight = 1.35; // take-out
    } else if (myBest && myBest.d < 40) {
      targetX = house.x - 70; targetY = house.y + (Math.random() < 0.5 ? -55 : 55); weight = 0.97; // guard
    }
    const err = () => (Math.random() + Math.random() - 1) * 12;
    return { targetX: targetX + err(), targetY: targetY + err(), weight: weight * (0.97 + Math.random() * 0.06), spin: Math.random() < 0.5 ? -1 : 1 };
  }
  return { chooseShot };
})();
