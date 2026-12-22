import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { framePoints, placeCamera } from '../src/games/princess-path/frame.js';
import { generateLevel } from '../src/games/princess-path/gen.js';
import { levels } from '../src/games/princess-path/levels.js';
import {
  FOV,
  PITCH_TALL,
  PITCH_WIDE,
  YAW0,
  hiddenSpots,
  screenBox,
} from '../src/games/princess-path/sight.js';

const IPADS = [[1024, 768], [768, 1024], [1133, 744], [1366, 1024]];

test('the plain camera sums match what three.js draws', () => {
  for (const level of [levels[0], levels[13], levels[49]]) {
    const { points, focus } = framePoints(level);
    for (const [width, height] of IPADS) {
      const pitch = width < height ? PITCH_TALL : PITCH_WIDE;
      const camera = new PerspectiveCamera(FOV, width / height, 0.1, 160);
      placeCamera(camera, focus, 14, YAW0, pitch);
      camera.updateProjectionMatrix();
      const box = screenBox(points, focus, 14, YAW0, pitch, width, height);
      const scratch = new Vector3();
      let minX = Infinity;
      let maxY = -Infinity;
      for (const point of points) {
        scratch.copy(point).project(camera);
        minX = Math.min(minX, (scratch.x * 0.5 + 0.5) * width);
        maxY = Math.max(maxY, (-scratch.y * 0.5 + 0.5) * height);
      }
      assert.ok(Math.abs(box.minX - minX) < 0.01, `level ${level.id} ${width}x${height}`);
      assert.ok(Math.abs(box.maxY - maxY) < 0.01, `level ${level.id} ${width}x${height}`);
    }
  }
});

test('nothing tall hides the princess, the prize or a piece to tap', () => {
  for (const [width, height] of IPADS) {
    for (const level of levels) {
      assert.deepEqual(hiddenSpots(level, width, height), [], `level ${level.id} at ${width}x${height}`);
    }
  }
});

test('surprise islands keep everything in plain view too', () => {
  for (let difficulty = 1; difficulty <= 4; difficulty += 1) {
    for (let seed = 1; seed <= 60; seed += 1) {
      const level = generateLevel(seed * 53, difficulty);
      for (const [width, height] of IPADS) {
        assert.deepEqual(hiddenSpots(level, width, height), [], `surprise ${seed * 53}/${difficulty} at ${width}x${height}`);
      }
    }
  }
});
