// ============================================================
// 테트리스 핵심 데이터, 충돌 판정, 렌더링, 낙하, 키보드 조작
// ============================================================

// --- 캔버스 및 보드 크기 상수 ---

/** 보드 가로 칸 수 */
const COLS = 10;

/** 보드 세로 칸 수 */
const ROWS = 20;

/** 캔버스 DOM 요소 */
const canvas = document.getElementById('game-board');

/** 2D 렌더링 컨텍스트 */
const ctx = canvas.getContext('2d');

/** 칸 하나의 픽셀 크기 (캔버스 300×600 ÷ 10×20) */
const CELL_SIZE = canvas.width / COLS;


// --- (1) 10×20 보드 그리드 ---

/**
 * 게임 보드: ROWS × COLS 이차원 배열
 * - 0: 빈 칸
 * - 문자열(예: 'I', 'T'): 해당 테트로미노 색으로 고정된 블록
 */
const board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));


// --- (2) 7가지 테트로미노 정의 ---

/**
 * 테트로미노 종류별 모양과 색상
 *
 * shape: 2차원 배열. 1이 채워진 칸, 0이 빈 칸.
 *        각 행이 보드의 한 줄에 대응한다.
 * color: 해당 블록을 그릴 때 사용할 색상(hex)
 */
const TETROMINOES = {
  // I: 가로 4칸 직선
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: '#00f0f0',
  },

  // O: 2×2 정사각형
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#f0f000',
  },

  // T: T자 형태
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#a000f0',
  },

  // S: S자 형태
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: '#00f000',
  },

  // Z: Z자 형태
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: '#f00000',
  },

  // J: J자 형태 (왼쪽에 돌출)
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#0000f0',
  },

  // L: L자 형태 (오른쪽에 돌출)
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#f0a000',
  },
};


/** 기본 낙하 간격 (밀리초, 레벨 1) */
const BASE_DROP_INTERVAL = 500;

/** 레벨이 오를 때마다 줄이는 낙하 간격 (밀리초) */
const DROP_SPEED_DECREMENT = 35;

/** 최소 낙하 간격 (밀리초) */
const MIN_DROP_INTERVAL = 120;

/** 레벨이 1 오르는 데 필요한 점수 */
const SCORE_PER_LEVEL = 600;

/** 테트로미노 종류 목록 (랜덤 스폰용) */
const PIECE_TYPES = Object.keys(TETROMINOES);

/** 한 번에 지운 줄 수에 따른 점수 */
const LINE_SCORES = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

/** 점수·라인·다음 블록 DOM */
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const nextCanvas = document.getElementById('next-piece');
const nextCtx = nextCanvas.getContext('2d');

/** 다음 블록 미리보기 칸 크기 (120px 캔버스 ÷ 5칸 여유 공간) */
const NEXT_CELL_SIZE = nextCanvas.width / 5;

/** 현재 점수 */
let score = 0;

/** 누적 클리어 라인 수 */
let totalLines = 0;

/** 현재 레벨 */
let level = 1;

/** 대기 중인 다음 테트로미노 종류 */
let nextPiece = '';


// --- 현재 떨어지는 블록 ---

/**
 * 현재 활성 피스 정보
 * type: TETROMINOES 키 중 하나 ('I', 'O', 'T', ...)
 * x, y: 보드 그리드 기준 왼쪽 상단 위치 (칸 단위)
 */
const currentPiece = {
  type: '',
  x: 0,
  y: 0,
  /** 시계방향 회전 횟수 (0~3) */
  rotation: 0,
};

/** 게임 오버 여부 (스폰 불가 시 true) */
let gameOver = false;

/**
 * 테트로미노를 보드 맨 위 중앙에 배치할 x 좌표를 계산한다.
 * @param {string} type - 테트로미노 종류
 * @returns {number} 보드 기준 x 좌표
 */
function getSpawnX(type) {
  const shapeWidth = TETROMINOES[type].shape[0].length;
  return Math.floor((COLS - shapeWidth) / 2);
}

// --- 레벨·낙하 속도 ---

/**
 * 현재 점수에 따른 레벨을 계산한다.
 * @returns {number}
 */
function getLevelFromScore() {
  return Math.floor(score / SCORE_PER_LEVEL) + 1;
}

/**
 * 현재 레벨에 따른 자동 낙하 간격을 계산한다.
 * @returns {number} 밀리초
 */
function getDropInterval() {
  const currentLevel = getLevelFromScore();
  return Math.max(
    MIN_DROP_INTERVAL,
    BASE_DROP_INTERVAL - (currentLevel - 1) * DROP_SPEED_DECREMENT,
  );
}

/** 자동 낙하 타이머 ID */
let dropTimer;

/**
 * 현재 레벨에 맞춰 자동 낙하 타이머를 재시작한다.
 */
function startDropTimer() {
  clearInterval(dropTimer);
  dropTimer = setInterval(dropPiece, getDropInterval());
}


// --- 회전 ---

/**
 * 2차원 배열(테트로미노 모양)을 시계방향 90도 회전한다.
 * @param {number[][]} matrix
 * @returns {number[][]}
 */
function rotateClockwise(matrix) {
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

/**
 * 기본 모양에서 rotation 횟수만큼 시계방향 회전한 모양을 반환한다.
 * @param {string} type - 테트로미노 종류
 * @param {number} rotation - 회전 횟수 (0~3)
 * @returns {number[][]}
 */
function getShape(type, rotation) {
  let shape = TETROMINOES[type].shape;

  for (let i = 0; i < rotation % 4; i++) {
    shape = rotateClockwise(shape);
  }

  return shape;
}


// --- 충돌 판정 ---

/**
 * 주어진 피스가 차지하는 보드 칸 좌표 목록을 반환한다.
 * @param {string} type - 테트로미노 종류
 * @param {number} x - 보드 기준 x 좌표
 * @param {number} y - 보드 기준 y 좌표
 * @param {number[][]} [shape] - 검사할 모양 (생략 시 현재 rotation 적용)
 * @returns {{ col: number, row: number }[]}
 */
function getPieceCells(type, x, y, shape) {
  const activeShape = shape ?? getShape(type, currentPiece.rotation);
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

/**
 * 보드 경계(좌·우·바닥)와 충돌하는지 판정한다.
 * - 위쪽(row < 0)은 스폰 시 일시적으로 허용한다.
 * @param {string} type - 테트로미노 종류
 * @param {number} x - 보드 기준 x 좌표
 * @param {number} y - 보드 기준 y 좌표
 * @param {number[][]} [shape] - 검사할 모양
 * @returns {boolean} 경계와 겹치면 true
 */
function collidesWithBounds(type, x, y, shape) {
  const cells = getPieceCells(type, x, y, shape);

  for (const { col, row } of cells) {
    if (col < 0 || col >= COLS || row >= ROWS) {
      return true;
    }
  }

  return false;
}

/**
 * 이미 고정된 블록과 충돌하는지 판정한다.
 * - 보드 위쪽(row < 0) 칸은 아직 고정 블록이 없으므로 검사하지 않는다.
 * @param {string} type - 테트로미노 종류
 * @param {number} x - 보드 기준 x 좌표
 * @param {number} y - 보드 기준 y 좌표
 * @param {number[][]} [shape] - 검사할 모양
 * @returns {boolean} 고정 블록과 겹치면 true
 */
function collidesWithBoard(type, x, y, shape) {
  const cells = getPieceCells(type, x, y, shape);

  for (const { col, row } of cells) {
    if (row < 0) continue;

    if (board[row][col]) {
      return true;
    }
  }

  return false;
}

/**
 * 해당 위치에 피스를 둘 수 있는지 종합 판정한다.
 * @param {string} type - 테트로미노 종류
 * @param {number} x - 보드 기준 x 좌표
 * @param {number} y - 보드 기준 y 좌표
 * @param {number} [rotation] - 검사할 회전 상태 (생략 시 현재 rotation)
 * @returns {boolean} 이동·낙하 가능하면 true
 */
function isValidPosition(type, x, y, rotation = currentPiece.rotation) {
  const shape = getShape(type, rotation);
  return !collidesWithBounds(type, x, y, shape) && !collidesWithBoard(type, x, y, shape);
}


// --- 라인 클리어·점수 ---

/**
 * 가득 찬 줄을 삭제하고 위 블록을 아래로 내린다.
 * 동시에 여러 줄이 지워질 수 있다.
 * @returns {number} 이번에 지운 줄 수
 */
function clearLines() {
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

/**
 * 지운 줄 수에 따라 점수를 더하고 화면을 갱신한다.
 * @param {number} clearedCount - 이번에 지운 줄 수
 */
function addLineScore(clearedCount) {
  if (clearedCount <= 0) return;

  const points = LINE_SCORES[clearedCount] ?? LINE_SCORES[4];
  score += points;
  totalLines += clearedCount;
  updateScoreDisplay();
}

/**
 * 우측 점수 패널을 실시간으로 갱신한다.
 */
function updateScoreDisplay() {
  scoreEl.textContent = score;
  linesEl.textContent = totalLines;

  const newLevel = getLevelFromScore();
  levelEl.textContent = newLevel;

  // 레벨이 오르면 낙하 속도를 높인다
  if (newLevel !== level) {
    level = newLevel;
    if (!gameOver) {
      startDropTimer();
    }
  }
}


// --- 블록 고정·스폰·낙하 ---

/**
 * 랜덤 테트로미노 종류를 반환한다.
 * @returns {string}
 */
function randomPieceType() {
  return PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
}

/**
 * 현재 피스를 보드에 고정한다.
 */
function lockPiece() {
  const { type, x, y } = currentPiece;
  const cells = getPieceCells(type, x, y);

  for (const { col, row } of cells) {
    if (row >= 0) {
      board[row][col] = type;
    }
  }
}

/**
 * 피스를 고정하고 다음 블록을 스폰한다.
 */
function lockAndSpawnNext() {
  lockPiece();

  const clearedCount = clearLines();
  addLineScore(clearedCount);

  if (!spawnPiece()) {
    gameOver = true;
    clearInterval(dropTimer);
    draw();
  }
}

/**
 * 랜덤 테트로미노를 맨 위 중앙에 스폰한다.
 * @returns {boolean} 스폰 성공 시 true, 겹쳐서 실패(게임 오버) 시 false
 */
function spawnPiece() {
  const type = nextPiece;

  currentPiece.type = type;
  currentPiece.x = getSpawnX(type);
  currentPiece.y = 0;
  currentPiece.rotation = 0;

  nextPiece = randomPieceType();
  drawNextPiece();

  return isValidPosition(type, currentPiece.x, currentPiece.y);
}

/**
 * 피스를 한 칸 아래로 이동 시도한다.
 * 막히면 고정 후 새 블록을 스폰한다.
 */
function dropPiece() {
  if (gameOver) return;

  const { type, x, y } = currentPiece;
  const nextY = y + 1;

  if (isValidPosition(type, x, nextY)) {
    currentPiece.y = nextY;
  } else {
    lockAndSpawnNext();
  }

  draw();
}

/**
 * 피스를 좌(-1) 또는 우(+1)로 한 칸 이동한다.
 * @param {number} dx - 이동 방향 (-1: 왼쪽, 1: 오른쪽)
 */
function movePiece(dx) {
  if (gameOver) return;

  const { type, x, y } = currentPiece;
  const nextX = x + dx;

  if (isValidPosition(type, nextX, y)) {
    currentPiece.x = nextX;
    draw();
  }
}

/**
 * 시계방향으로 90도 회전한다.
 * 벽이나 고정 블록에 막히면 회전하지 않는다 (벽 차기 없음).
 */
function rotatePiece() {
  if (gameOver) return;

  const { type, x, y } = currentPiece;
  const nextRotation = (currentPiece.rotation + 1) % 4;

  if (isValidPosition(type, x, y, nextRotation)) {
    currentPiece.rotation = nextRotation;
    draw();
  }
}

/**
 * 피스를 가능한 최하단까지 즉시 떨어뜨린다 (hard drop).
 */
function hardDrop() {
  if (gameOver) return;

  const { type, x } = currentPiece;

  while (isValidPosition(type, x, currentPiece.y + 1)) {
    currentPiece.y++;
  }

  lockAndSpawnNext();
  draw();
}


// --- 그리기 헬퍼 ---

/**
 * 지정한 컨텍스트에 한 칸을 채운다.
 * @param {CanvasRenderingContext2D} context
 * @param {number} col
 * @param {number} row
 * @param {string} color
 * @param {number} cellSize
 */
function drawCellOn(context, col, row, color, cellSize) {
  const padding = 1;
  const x = col * cellSize;
  const y = row * cellSize;

  context.fillStyle = color;
  context.fillRect(
    x + padding,
    y + padding,
    cellSize - padding * 2,
    cellSize - padding * 2,
  );
}

/**
 * 메인 보드 그리드의 한 칸을 채운다.
 * @param {number} col - 열 인덱스 (0 ~ COLS-1)
 * @param {number} row - 행 인덱스 (0 ~ ROWS-1)
 * @param {string} color - 채울 색상
 */
function drawCell(col, row, color) {
  drawCellOn(ctx, col, row, color, CELL_SIZE);
}

/**
 * 다음 블록 미리보기 캔버스를 그린다.
 */
function drawNextPiece() {
  nextCtx.fillStyle = '#000';
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

  const shape = getShape(nextPiece, 0);
  const { color } = TETROMINOES[nextPiece];

  // 4×4 기준 영역 안에서 블록을 중앙 정렬
  const offsetX = Math.floor((5 - shape[0].length) / 2);
  const offsetY = Math.floor((5 - shape.length) / 2);

  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (shape[row][col]) {
        drawCellOn(nextCtx, offsetX + col, offsetY + row, color, NEXT_CELL_SIZE);
      }
    }
  }
}

/**
 * 보드 배경과 격자선을 그린다.
 */
function drawGrid() {
  // 배경을 검은색으로 초기화
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 세로·가로 격자선
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1;

  for (let col = 0; col <= COLS; col++) {
    const x = col * CELL_SIZE;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let row = 0; row <= ROWS; row++) {
    const y = row * CELL_SIZE;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

/**
 * board 배열에 고정된 블록들을 그린다.
 */
function drawBoard() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = board[row][col];
      if (cell) {
        // cell에 타입 문자열이 저장되어 있으면 해당 색상 사용
        const color = TETROMINOES[cell].color;
        drawCell(col, row, color);
      }
    }
  }
}

/**
 * 현재 떨어지는 블록(활성 피스)을 그린다.
 */
function drawCurrentPiece() {
  const { type, x: offsetX, y: offsetY, rotation } = currentPiece;
  const shape = getShape(type, rotation);
  const { color } = TETROMINOES[type];

  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (shape[row][col]) {
        drawCell(offsetX + col, offsetY + row, color);
      }
    }
  }
}


// --- (3) 메인 draw() 함수 ---

/**
 * 캔버스 전체를 다시 그린다.
 * 1) 격자 배경
 * 2) 보드에 고정된 블록
 * 3) 현재 떨어지는 블록
 */
function draw() {
  drawGrid();
  drawBoard();
  drawCurrentPiece();
  drawGameOverOverlay();
}

/**
 * 게임 오버 시 보드 위에 안내 문구를 표시한다.
 */
function drawGameOverOverlay() {
  if (!gameOver) return;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#e94560';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 16);

  ctx.fillStyle = '#eee';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Enter 또는 R 키로 다시 시작', canvas.width / 2, canvas.height / 2 + 20);
}


// --- 게임 초기화·재시작 ---

/**
 * 보드·점수·블록 상태를 초기화하고 게임을 새로 시작한다.
 */
function restartGame() {
  for (let row = 0; row < ROWS; row++) {
    board[row].fill(0);
  }

  score = 0;
  totalLines = 0;
  level = 1;
  gameOver = false;

  updateScoreDisplay();

  nextPiece = randomPieceType();
  spawnPiece();
  draw();
  startDropTimer();
}


// --- 키보드 조작 ---

document.addEventListener('keydown', (e) => {
  if (gameOver) {
    if (e.code === 'Enter' || e.code === 'KeyR') {
      e.preventDefault();
      restartGame();
    }
    return;
  }

  switch (e.code) {
    case 'ArrowLeft':
      e.preventDefault();
      movePiece(-1);
      break;
    case 'ArrowRight':
      e.preventDefault();
      movePiece(1);
      break;
    case 'ArrowDown':
      e.preventDefault();
      dropPiece(); // soft drop: 한 칸 빠르게 낙하
      break;
    case 'ArrowUp':
      e.preventDefault();
      rotatePiece();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
});


// --- 초기화 및 게임 시작 ---

nextPiece = randomPieceType();
spawnPiece();
draw();
startDropTimer();
