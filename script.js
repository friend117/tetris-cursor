import {
  COLS,
  ROWS,
  TETROMINOES,
  PIECE_TYPES,
  applyLineScore,
  clearLines,
  createEmptyBoard,
  getDropInterval,
  getLevelFromScore,
  getPieceCells,
  getShape,
  getSpawnX,
  isValidPosition,
} from './gameLogic.js';

/** 캔버스 DOM 요소 */
const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const CELL_SIZE = canvas.width / COLS;

/** 점수·라인·다음 블록 DOM */
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const nextCanvas = document.getElementById('next-piece');
const nextCtx = nextCanvas.getContext('2d');
const NEXT_CELL_SIZE = nextCanvas.width / 5;

/** 게임 보드 */
const board = createEmptyBoard();

/** 현재 점수 */
let score = 0;
let totalLines = 0;
let level = 1;
let nextPiece = '';

const currentPiece = {
  type: '',
  x: 0,
  y: 0,
  rotation: 0,
};

let gameOver = false;
let dropTimer;

function randomPieceType() {
  return PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
}

/** 자동 낙하 타이머를 재시작한다 (수동 낙하 후 간격 리셋). */
function startDropTimer() {
  clearInterval(dropTimer);
  if (!gameOver) {
    dropTimer = setInterval(dropPiece, getDropInterval(score));
  }
}

function stopDropTimer() {
  clearInterval(dropTimer);
}

function canPlace(type, x, y, rotation = currentPiece.rotation) {
  return isValidPosition(board, type, x, y, rotation);
}

function updateScoreDisplay() {
  scoreEl.textContent = score;
  linesEl.textContent = totalLines;
  level = getLevelFromScore(score);
  levelEl.textContent = level;
}

function lockPiece() {
  const { type, x, y, rotation } = currentPiece;
  const cells = getPieceCells(type, x, y, rotation);

  for (const { col, row } of cells) {
    if (row >= 0) {
      board[row][col] = type;
    }
  }
}

function spawnPiece() {
  const type = nextPiece;

  currentPiece.type = type;
  currentPiece.x = getSpawnX(type);
  currentPiece.y = 0;
  currentPiece.rotation = 0;

  nextPiece = randomPieceType();
  drawNextPiece();

  return canPlace(type, currentPiece.x, currentPiece.y, 0);
}

function handleSpawnFailure() {
  gameOver = true;
  currentPiece.type = '';
  stopDropTimer();
}

function lockAndSpawnNext() {
  lockPiece();

  const clearedCount = clearLines(board);
  ({ score, totalLines } = applyLineScore(score, totalLines, clearedCount));

  if (!spawnPiece()) {
    handleSpawnFailure();
  } else {
    updateScoreDisplay();
    startDropTimer();
  }

  draw();
}

function dropPiece() {
  if (gameOver) return;

  const { type, x, y } = currentPiece;
  const nextY = y + 1;

  if (canPlace(type, x, nextY)) {
    currentPiece.y = nextY;
    startDropTimer();
    draw();
  } else {
    lockAndSpawnNext();
  }
}

function movePiece(dx) {
  if (gameOver) return;

  const { type, x, y } = currentPiece;
  const nextX = x + dx;

  if (canPlace(type, nextX, y)) {
    currentPiece.x = nextX;
    draw();
  }
}

function rotatePiece() {
  if (gameOver) return;

  const { type, x, y } = currentPiece;
  const nextRotation = (currentPiece.rotation + 1) % 4;

  if (canPlace(type, x, y, nextRotation)) {
    currentPiece.rotation = nextRotation;
    draw();
  }
}

function hardDrop() {
  if (gameOver) return;

  const { type, x } = currentPiece;

  while (canPlace(type, x, currentPiece.y + 1)) {
    currentPiece.y++;
  }

  lockAndSpawnNext();
}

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

function drawCell(col, row, color) {
  drawCellOn(ctx, col, row, color, CELL_SIZE);
}

function drawNextPiece() {
  nextCtx.fillStyle = '#000';
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

  const shape = getShape(nextPiece, 0);
  const { color } = TETROMINOES[nextPiece];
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

function drawGrid() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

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

function drawBoard() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = board[row][col];
      if (cell) {
        drawCell(col, row, TETROMINOES[cell].color);
      }
    }
  }
}

function drawCurrentPiece() {
  if (gameOver || !currentPiece.type) return;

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

function draw() {
  drawGrid();
  drawBoard();
  drawCurrentPiece();
  drawGameOverOverlay();
}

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
  if (!spawnPiece()) {
    handleSpawnFailure();
  } else {
    startDropTimer();
  }

  draw();
}

document.addEventListener('keydown', (e) => {
  if (gameOver) {
    if (!e.repeat && (e.code === 'Enter' || e.code === 'KeyR')) {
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
      dropPiece();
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

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopDropTimer();
  } else if (!gameOver) {
    startDropTimer();
  }
});

window.addEventListener('pagehide', stopDropTimer);

nextPiece = randomPieceType();
if (!spawnPiece()) {
  handleSpawnFailure();
} else {
  startDropTimer();
}
draw();
