'use strict';

const Patrol = (() => {
  // Ranges are in playfield units, durations in seconds.
  const sense = 94;
  const breakRange = 132;
  const followSeconds = 0.82;
  const recoverSeconds = 2.65;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const between = (min, max, rng) => min + rng() * (max - min);
  const point = (width, height, rng) => ({
    x: between(26, width - 26, rng),
    y: between(30, height - 26, rng)
  });

  // Pick a random start point kept away from the ship and the gate.
  function spawn(width, height, ship, gate, rng = Math.random) {
    let position = point(width, height, rng);
    for (let i = 0; i < 24 && (distance(position, ship) < 135 || distance(position, gate) < 58); i++) {
      position = point(width, height, rng);
    }
    if (distance(position, ship) < 135 || distance(position, gate) < 58) {
      position = [{ x: 36, y: height / 2 }, { x: width - 36, y: height / 2 }]
        .sort((a, b) => distance(b, ship) - distance(a, ship))[0];
    }
    return { ...position, goal: null, follow: 0, cooldown: between(.7, 1.4, rng), angle: between(-Math.PI, Math.PI, rng) };
  }

  // Advance one drone by dt seconds: chase the player or head to a waypoint.
  function step(drone, player, speed, dt, width, height, rng = Math.random) {
    drone.cooldown = Math.max(0, drone.cooldown - dt);
    if (drone.follow > 0) {
      drone.follow = Math.max(0, drone.follow - dt);
      if (distance(drone, player) >= breakRange) drone.follow = 0;
      if (drone.follow === 0) {
        drone.goal = null;
        drone.cooldown = recoverSeconds;
      }
    } else if (drone.cooldown === 0 && distance(drone, player) < sense) {
      drone.follow = followSeconds;
    }

    if (!drone.follow && (!drone.goal || distance(drone, drone.goal) < 8)) {
      let next = point(width, height, rng);
      for (let i = 0; i < 4 && distance(drone, next) < 96; i++) next = point(width, height, rng);
      drone.goal = next;
    }

    const target = drone.follow ? player : drone.goal;
    const dx = target.x - drone.x;
    const dy = target.y - drone.y;
    const length = Math.hypot(dx, dy);
    if (length < .1) return;
    const travel = Math.min(length, speed * (drone.follow ? 1.22 : 1) * dt);
    drone.x += dx / length * travel;
    drone.y += dy / length * travel;
    drone.angle = Math.atan2(dy, dx);
  }

  return { spawn, step };
})();

if (typeof module !== 'undefined') module.exports = Patrol;
