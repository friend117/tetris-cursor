/** 보드 가로 칸 수 */
export const COLS = 10;

/** 보드 세로 칸 수 */
export const ROWS = 20;

/** 기본 낙하 간격 (밀리초, 레벨 1) */
export const BASE_DROP_INTERVAL = 500;

/** 레벨이 오를 때마다 줄이는 낙하 간격 (밀리초) */
export const DROP_SPEED_DECREMENT = 35;

/** 최소 낙하 간격 (밀리초) */
export const MIN_DROP_INTERVAL = 120;

/** 레벨이 1 오르는 데 필요한 점수 */
export const SCORE_PER_LEVEL = 600;

/** 테트로미노 종류별 모양과 색상 */
export const TETROMINOES = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: '#00f0f0',
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#f0f000',
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#a000f0',
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: '#00f000',
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: '#f00000',
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#0000f0',
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#f0a000',
  },
};

export const PIECE_TYPES = Object.keys(TETROMINOES);

export const LINE_SCORES = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

/** 빈 보드를 생성한다. */
export function createEmptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

/** 2차원 배열을 시계방향 90도 회전한다. */
export function rotateClockwise(matrix) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      rotated[col][rows - 1 - row] = matrix[row][col];
    }
  }

  return rotated;
}

/** 기본 모양에서 rotation 횟수만큼 시계방향 회전한 모양을 반환한다. */
export function getShape(type, rotation) {
  let shape = TETROMINOES[type].shape;

  for (let i = 0; i < rotation % 4; i++) {
    shape = rotateClockwise(shape);
  }

  return shape;
}

/** 피스가 차지하는 보드 칸 좌표 목록을 반환한다. */
export function getPieceCells(type, x, y, rotation = 0) {
  const activeShape = getShape(type, rotation);
  const cells = [];

  for (let row = 0; row < activeShape.length; row++) {
    for (let col = 0; col < activeShape[row].length; col++) {
      if (activeShape[row][col]) {
        cells.push({ col: x + col, row: y + row });
      }
    }
  }

  return cells;
}

/** 보드 경계와 충돌하는지 판정한다. */
export function collidesWithBounds(type, x, y, rotation = 0) {
  const cells = getPieceCells(type, x, y, rotation);

  for (const { col, row } of cells) {
    if (col < 0 || col >= COLS || row >= ROWS) {
      return true;
    }
  }

  return false;
}

/** 고정된 블록과 충돌하는지 판정한다. */
export function collidesWithBoard(board, type, x, y, rotation = 0) {
  const cells = getPieceCells(type, x, y, rotation);

  for (const { col, row } of cells) {
    if (row < 0) continue;

    if (board[row][col]) {
      return true;
    }
  }

  return false;
}

/** 해당 위치에 피스를 둘 수 있는지 판정한다. */
export function isValidPosition(board, type, x, y, rotation = 0) {
  return !collidesWithBounds(type, x, y, rotation)
    && !collidesWithBoard(board, type, x, y, rotation);
}

/** 스폰 x 좌표를 계산한다. */
export function getSpawnX(type) {
  const shapeWidth = TETROMINOES[type].shape[0].length;
  return Math.floor((COLS - shapeWidth) / 2);
}

/** 가득 찬 줄을 삭제하고 위 블록을 내린다. */
export function clearLines(board) {
  const remaining = board.filter((row) => row.some((cell) => cell === 0));
  const clearedCount = ROWS - remaining.length;

  while (remaining.length < ROWS) {
    remaining.unshift(Array(COLS).fill(0));
  }

  for (let row = 0; row < ROWS; row++) {
    board[row] = remaining[row];
  }

  return clearedCount;
}

/** 점수에 따른 레벨을 계산한다. */
export function getLevelFromScore(score) {
  return Math.floor(score / SCORE_PER_LEVEL) + 1;
}

/** 점수에 따른 자동 낙하 간격을 계산한다. */
export function getDropInterval(score) {
  const currentLevel = getLevelFromScore(score);
  return Math.max(
    MIN_DROP_INTERVAL,
    BASE_DROP_INTERVAL - (currentLevel - 1) * DROP_SPEED_DECREMENT,
  );
}

/** 지운 줄 수에 따른 점수를 반환한다. */
export function calculateLineScore(clearedCount) {
  if (clearedCount <= 0) return 0;
  return LINE_SCORES[clearedCount] ?? LINE_SCORES[4];
}

/** 점수·라인을 갱신한 결과를 반환한다. */
export function applyLineScore(score, totalLines, clearedCount) {
  if (clearedCount <= 0) {
    return { score, totalLines };
  }

  return {
    score: score + calculateLineScore(clearedCount),
    totalLines: totalLines + clearedCount,
  };
}
