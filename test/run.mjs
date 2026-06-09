import assert from 'node:assert/strict';
import {
  COLS,
  LINE_SCORES,
  PIECE_TYPES,
  TETROMINOES,
  applyLineScore,
  calculateLineScore,
  clearLines,
  collidesWithBounds,
  createEmptyBoard,
  getDropInterval,
  getLevelFromScore,
  getShape,
  getSpawnX,
  isValidPosition,
  rotateClockwise,
} from '../gameLogic.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
}

console.log('gameLogic tests\n');

test('rotateClockwise 3x3', () => {
  const input = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  assert.deepEqual(rotateClockwise(input), [[7, 4, 1], [8, 5, 2], [9, 6, 3]]);
});

test('getShape rotation 0', () => {
  assert.deepEqual(getShape('O', 0), TETROMINOES.O.shape);
});

test('4줄 클리어 점수 800', () => {
  assert.equal(calculateLineScore(4), 800);
  assert.equal(LINE_SCORES[4], 800);
});

test('clearLines 4줄', () => {
  const board = createEmptyBoard();
  [16, 17, 18, 19].forEach((row) => {
    board[row] = Array(COLS).fill('O');
  });
  assert.equal(clearLines(board), 4);
});

test('isValidPosition 빈 보드', () => {
  assert.equal(isValidPosition(createEmptyBoard(), 'T', 3, 0, 0), true);
});

test('isValidPosition 벽 밖', () => {
  assert.equal(isValidPosition(createEmptyBoard(), 'I', -1, 0, 0), false);
  assert.equal(collidesWithBounds('I', -1, 0, 0), true);
});

test('getLevelFromScore 600 → 레벨 2', () => {
  assert.equal(getLevelFromScore(600), 2);
});

test('getDropInterval 최소 120ms', () => {
  assert.equal(getDropInterval(99999), 120);
});

test('applyLineScore 2줄', () => {
  const result = applyLineScore(100, 1, 2);
  assert.equal(result.score, 400);
  assert.equal(result.totalLines, 3);
});

test('PIECE_TYPES 7종', () => {
  assert.equal(PIECE_TYPES.length, 7);
});

test('getSpawnX O블록', () => {
  assert.equal(getSpawnX('O'), 4);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
