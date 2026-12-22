import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  PITCH_TALL,
  PITCH_WIDE,
  SAFE,
  YAW0,
  fitCamera,
  framePoints,
  smallestCell,
} from '../src/games/princess-path/frame.js';
import { generateLevel } from '../src/games/princess-path/gen.js';
import { levels } from '../src/games/princess-path/levels.js';

const IPADS = [[1024, 768], [768, 1024], [1133, 744], [1366, 1024]];

function framed(level, width, height) {
  const camera = new PerspectiveCamera(38, width / height, 0.1, 160);
  const { points, focus } = framePoints(level);
  fitCamera(camera, points, focus, YAW0, width < height ? PITCH_TALL : PITCH_WIDE, width, height);
  return { camera, points };
}

test('every piece a finger can turn stays at least 80 px across on an iPad, both ways round', () => {
  for (const [width, height] of IPADS) {
    for (const level of levels) {
      const { camera } = framed(level, width, height);
      const size = smallestCell(camera, level, width, height);
      assert.ok(size >= 80, `level ${level.id} at ${width}x${height} is ${Math.round(size)} px`);
    }
  }
});

test('the road, the friends and the prize stay clear of the corner buttons and the Yay', () => {
  const point = new Vector3();
  for (const [width, height] of IPADS) {
    for (const level of levels) {
      const { camera, points } = framed(level, width, height);
      for (const spot of points) {
        point.copy(spot).project(camera);
        const x = (point.x * 0.5 + 0.5) * width;
        const y = (-point.y * 0.5 + 0.5) * height;
        const name = `level ${level.id} at ${width}x${height}`;
        assert.ok(x >= SAFE.side - 1 && x <= width - SAFE.side + 1, `${name} x ${x}`);
        assert.ok(y >= SAFE.top - 1 && y <= height - SAFE.bottom + 1, `${name} y ${y}`);
      }
    }
  }
});

test('surprise islands keep pieces big enough to tap too', () => {
  for (let difficulty = 1; difficulty <= 4; difficulty += 1) {
    for (let seed = 1; seed <= 40; seed += 1) {
      const level = generateLevel(seed * 131, difficulty);
      for (const [width, height] of [[1024, 768], [1133, 744], [768, 1024]]) {
        const { camera } = framed(level, width, height);
        const size = smallestCell(camera, level, width, height);
        assert.ok(size >= 80, `surprise ${seed * 131}/${difficulty} at ${width}x${height} is ${Math.round(size)} px`);
      }
    }
  }
});
