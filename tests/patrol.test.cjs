const test = require('node:test');
const assert = require('node:assert/strict');
const Patrol = require('../docs/patrol.js');

function rngFor(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

const W = 480;
const H = 530;
const away = { x: 1000, y: 1000 };
const tick = (drone, player = away, rng = rngFor(7)) => Patrol.step(drone, player, 85, 1 / 60, W, H, rng);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('random drone spawns start clear of the ship and gate', () => {
  const rng = rngFor(42);
  const ship = { x: 240, y: 471 };
  const gate = { x: 80, y: 67 };
  for (let i = 0; i < 200; i++) {
    const drone = Patrol.spawn(W, H, ship, gate, rng);
    assert(distance(drone, ship) >= 135);
    assert(distance(drone, gate) >= 58);
  }
});

test('a drone roams across the arena without leaving it', () => {
  const rng = rngFor(42);
  const drone = { x: 240, y: 260, follow: 0, cooldown: 0, goal: null };
  const extrema = { left: W, right: 0, top: H, bottom: 0 };
  for (let i = 0; i < 36000; i++) {
    tick(drone, away, rng);
    assert(drone.x >= 26 && drone.x <= W - 26 && drone.y >= 30 && drone.y <= H - 26);
    extrema.left = Math.min(extrema.left, drone.x);
    extrema.right = Math.max(extrema.right, drone.x);
    extrema.top = Math.min(extrema.top, drone.y);
    extrema.bottom = Math.max(extrema.bottom, drone.y);
  }
  assert(extrema.left < 60 && extrema.right > 420 && extrema.top < 60 && extrema.bottom > 470);
});

test('a nearby player triggers a short chase, followed by a cooldown', () => {
  const drone = { x: 150, y: 200, follow: 0, cooldown: 0, goal: null };
  const player = { x: 200, y: 200 };
  tick(drone, player);
  assert(drone.follow > 0 && drone.x > 150);
  for (let i = 0; i < 50; i++) tick(drone, player);
  assert.equal(drone.follow, 0);
  assert(drone.cooldown >= 2.5);
  tick(drone, player);
  assert.equal(drone.follow, 0);
});

test('a chase stops early when the player escapes detection range', () => {
  const drone = { x: 150, y: 200, follow: .5, cooldown: 0, goal: null };
  tick(drone, away);
  assert.equal(drone.follow, 0);
  assert(drone.cooldown > 0 && drone.goal);
});

test('pursuit thresholds at exactly 94 and 132 preserve their intended boundaries', () => {
  const patrol = { x:150, y:200, follow:0, cooldown:0, goal:{x:150,y:200} };
  tick(patrol, { x:244, y:200 });
  assert.equal(patrol.follow, 0);
  const pursuing = { x:150, y:200, follow:.5, cooldown:0, goal:null };
  tick(pursuing, { x:282, y:200 });
  assert.equal(pursuing.follow, 0);
  assert.equal(pursuing.cooldown, 2.65);
});
