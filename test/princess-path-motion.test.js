import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { cellBox, cellCenter, controlPads, layoutBoard, overlaps } from '../src/games/princess-path/board.js';
import { footDown, gait } from '../src/games/princess-path/gait.js';
import { generateLevel } from '../src/games/princess-path/gen.js';
import { levels } from '../src/games/princess-path/levels.js';
import { footprint, startsOf } from '../src/games/princess-path/path.js';
import { createSpring, springSettled, stepSpring } from '../src/games/princess-path/spring.js';
import { createTable, LIFT_ACCEL, SLIDE_ACCEL } from '../src/games/princess-path/table.js';
import { FINGER } from '../src/kit/touch.js';

const IPADS = [[1024, 768], [768, 1024], [1133, 744], [1366, 1024]];

test('a tile turn overshoots by a few degrees and then rests', () => {
  const spin = createSpring(0, 0.25);
  let peak = 0;
  for (let i = 0; i < 140; i += 1) {
    stepSpring(spin, 16.67);
    peak = Math.max(peak, spin.value);
  }
  const degrees = (peak - 0.25) * 90;
  assert.ok(degrees > 4 && degrees < 12, `overshoot ${degrees.toFixed(1)}°`);
  assert.ok(springSettled(spin, 0.01));
  assert.ok(Math.abs(spin.value - 0.25) < 0.01);
});

test('a long pause does not fling the spring', () => {
  const spin = createSpring(0, 1);
  stepSpring(spin, 5000);
  assert.ok(Math.abs(spin.value) < 3);
  assert.ok(Number.isFinite(spin.vel));
});

test('left and right feet trade places across a stride', () => {
  const plant = gait(0, { scale: 10 });
  assert.ok(plant.swingL > 0 && plant.swingR < 0);
  assert.ok(plant.bob < 1);
  const mid = gait(0.25, { scale: 10 });
  assert.ok(mid.bob > plant.bob);
  assert.ok(Math.abs(mid.swingL) < 1);
  const swap = gait(0.5, { scale: 10 });
  assert.ok(swap.swingL < 0 && swap.swingR > 0);
  assert.ok(footDown(0) && footDown(0.5) && !footDown(0.25));
  const quiet = gait(0.25, { scale: 10, reduced: true });
  assert.equal(quiet.bob, 0);
  assert.ok(Math.abs(quiet.swingL) < Math.abs(gait(0, { scale: 10 }).swingL));
});

test('a climbing stride lifts the knee higher than a flat one', () => {
  const flat = gait(0.75, { scale: 8, climb: false });
  const up = gait(0.75, { scale: 8, climb: true });
  assert.ok(up.liftL > flat.liftL);
});

test('every island keeps a finger-sized cell clear of the corner buttons', () => {
  const islands = [
    ...levels,
    ...[1, 2, 3, 4].flatMap((difficulty) => (
      [1, 7, 20, 40].map((seed) => generateLevel(seed * 17, difficulty))
    )),
  ];
  for (const [width, height] of IPADS) {
    const pads = controlPads(width, height);
    for (const level of islands) {
      const layout = layoutBoard(level, width, height);
      assert.ok(layout.pitch + 0.01 >= FINGER, `${level.id} at ${width}x${height} is ${layout.pitch.toFixed(1)}px`);
      for (const piece of level.pieces) {
        for (const cell of footprint(piece)) {
          const head = startsOf(level).some((start) => start.x === cell.x && start.y === cell.y && start.z === cell.z)
            || (level.goal.x === cell.x && level.goal.y === cell.y && level.goal.z === cell.z);
          const box = cellBox(layout, cell, { head });
          assert.ok(box.left >= -1 && box.right <= width + 1, `${level.id} x`);
          assert.ok(box.top >= -1 && box.bottom <= height + 1, `${level.id} y ${box.top}`);
          for (const pad of pads) {
            assert.equal(overlaps(box, pad), false, `${level.id} ${piece.id} hits ${pad.name} at ${width}x${height}`);
          }
        }
      }
      const center = cellCenter(layout, level.goal);
      assert.ok(center.x > 0 && center.y > 0);
    }
  }
});

test('a wooden block glides, passes its spot, and settles', () => {
  const table = createTable();
  const block = table.block(40, 80, 64, 48, { pull: SLIDE_ACCEL, density: 0.002, frictionAir: 0.2 });
  table.aim(block, 170, 80);
  let overshoot = 0;
  let frames = 0;
  for (let i = 0; i < 90; i += 1) {
    table.step(16.67);
    const spot = table.spot(block);
    if (spot.x > 170) overshoot = Math.max(overshoot, spot.x - 170);
    frames = i;
    if (table.settled(block, 1.6)) break;
  }
  assert.ok(overshoot > 1 && overshoot < 16, `overshoot ${overshoot}`);
  assert.ok(frames < 55, `settled in ${frames} frames`);
  assert.equal(table.settled(block, 1.6), true);
  table.destroy();
});

test('the lift is heavier than a slider and still comes to rest', () => {
  const table = createTable();
  const car = table.block(40, 200, 70, 22, {
    pull: LIFT_ACCEL,
    density: 0.006,
    frictionAir: 0.18,
  });
  const chip = table.block(40, 200, 40, 20, { pull: SLIDE_ACCEL, density: 0.002, frictionAir: 0.2 });
  assert.ok(car.body.mass > chip.body.mass);
  table.aim(car, 40, 90);
  let frames = 0;
  for (let i = 0; i < 90; i += 1) {
    table.step(16.67);
    frames = i;
    if (table.settled(car, 1.8)) break;
  }
  assert.ok(frames < 70);
  assert.equal(table.settled(car, 1.8), true);
  table.destroy();
});

test('the live scene is the wooden table, with shared physics and voice', () => {
  const world = readFileSync(new URL('../src/games/princess-path/world.js', import.meta.url), 'utf8');
  const table = readFileSync(new URL('../src/games/princess-path/table.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../src/games/princess-path/game.js', import.meta.url), 'utf8');
  assert.doesNotMatch(world, /from 'three'/);
  assert.match(world, /createTable/);
  assert.match(table, /kit\/physics/);
  assert.match(game, /sound\.js/);
  assert.match(game, /createVoice/);
  assert.doesNotMatch(game, /celebrate\(/);
});
