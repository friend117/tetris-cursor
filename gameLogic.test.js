import { describe, expect, test } from 'vitest';
import {
  COLS,
  ROWS,
  LINE_SCORES,
  PIECE_TYPES,
  TETROMINOES,
  applyLineScore,
  calculateLineScore,
  clearLines,
  collidesWithBoard,
  collidesWithBounds,
  createEmptyBoard,
  getDropInterval,
  getLevelFromScore,
  getPieceCells,
  getShape,
  getSpawnX,
  isValidPosition,
  rotateClockwise,
} from './gameLogic.js';

describe('rotateClockwise', () => {
  test('3×3 행렬을 시계방향 90° 회전', () => {
    const input = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    expect(rotateClockwise(input)).toEqual([
      [7, 4, 1],
      [8, 5, 2],
      [9, 6, 3],
    ]);
  });
});

describe('getShape', () => {
  test('rotation 0은 원본 모양', () => {
    expect(getShape('O', 0)).toEqual(TETROMINOES.O.shape);
  });

  test('rotation 4는 rotation 0과 동일', () => {
    expect(getShape('T', 4)).toEqual(getShape('T', 0));
  });

  test('O블록은 회전해도 동일', () => {
    expect(getShape('O', 1)).toEqual(TETROMINOES.O.shape);
  });
});

describe('isValidPosition', () => {
  test('빈 보드 중앙 스폰 가능', () => {
    const board = createEmptyBoard();
    expect(isValidPosition(board, 'T', 3, 0, 0)).toBe(true);
  });

  test('왼쪽 벽 밖은 불가', () => {
    const board = createEmptyBoard();
    expect(isValidPosition(board, 'I', -1, 0, 0)).toBe(false);
    expect(collidesWithBounds('I', -1, 0, 0)).toBe(true);
  });

  test('고정 블록과 겹치면 불가', () => {
    const board = createEmptyBoard();
    board[5][4] = 'T';
    expect(isValidPosition(board, 'T', 3, 3, 0)).toBe(false);
    expect(collidesWithBoard(board, 'T', 3, 3, 0)).toBe(true);
  });
});

describe('getPieceCells', () => {
  test('T블록은 4칸을 차지', () => {
    expect(getPieceCells('T', 3, 0, 0)).toHaveLength(4);
  });
});

describe('clearLines', () => {
  test('가득 찬 1줄 삭제', () => {
    const board = createEmptyBoard();
    board[19] = Array(COLS).fill('I');
    expect(clearLines(board)).toBe(1);
    expect(board[19].every((cell) => cell === 0)).toBe(true);
  });

  test('4줄 동시 클리어', () => {
    const board = createEmptyBoard();
    [16, 17, 18, 19].forEach((row) => {
      board[row] = Array(COLS).fill('O');
    });
    expect(clearLines(board)).toBe(4);
  });

  test('빈 줄 없으면 0', () => {
    expect(clearLines(createEmptyBoard())).toBe(0);
  });
});

describe('점수·레벨', () => {
  test('4줄 클리어 점수는 800', () => {
    expect(calculateLineScore(4)).toBe(800);
    expect(LINE_SCORES[4]).toBe(800);
  });

  test('applyLineScore 누적', () => {
    const result = applyLineScore(100, 1, 2);
    expect(result.score).toBe(400);
    expect(result.totalLines).toBe(3);
  });

  test('0점 → 레벨 1', () => {
    expect(getLevelFromScore(0)).toBe(1);
  });

  test('600점 → 레벨 2', () => {
    expect(getLevelFromScore(600)).toBe(2);
  });

  test('레벨 1 drop interval 500ms', () => {
    expect(getDropInterval(0)).toBe(500);
  });

  test('최소 interval 120ms', () => {
    expect(getDropInterval(99999)).toBe(120);
  });
});

describe('getSpawnX', () => {
  test('I블록은 x=3', () => {
    expect(getSpawnX('I')).toBe(3);
  });

  test('O블록은 x=4', () => {
    expect(getSpawnX('O')).toBe(4);
  });
});

describe('PIECE_TYPES', () => {
  test('7종 테트로미노', () => {
    expect(PIECE_TYPES).toHaveLength(7);
    expect(PIECE_TYPES).toEqual(expect.arrayContaining(['I', 'O', 'T', 'S', 'Z', 'J', 'L']));
  });
});
