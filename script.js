// 棋盘固定为 4 × 4。
const SIZE = 4;

const boardElement = document.querySelector("#board");
const scoreElement = document.querySelector("#score");
const bestScoreElement = document.querySelector("#best-score");
const finalScoreElement = document.querySelector("#final-score");
const gameOverElement = document.querySelector("#game-over");
const fireworksElement = document.querySelector("#fireworks");
const restartButton = document.querySelector("#restart-button");
const playAgainButton = document.querySelector("#play-again-button");

let board = [];
let score = 0;
let bestScore = Number(localStorage.getItem("2048-best-score")) || 0;
let hasCelebrated2048 = false;

// 开始或重新开始一局游戏。
function startGame() {
  board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  score = 0;
  hasCelebrated2048 = false;
  gameOverElement.classList.add("hidden");
  fireworksElement.classList.add("hidden");

  if (new URLSearchParams(window.location.search).get("test") === "2048") {
    board[0][0] = 1024;
    board[0][1] = 1024;
  } else {
    addRandomTile();
    addRandomTile();
  }

  drawBoard();
}

// 在随机空格中生成一个数字，大多数时候是 2，少数时候是 4。
function addRandomTile() {
  const emptyCells = [];

  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      if (board[row][column] === 0) {
        emptyCells.push({ row, column });
      }
    }
  }

  if (emptyCells.length === 0) return;

  const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  board[randomCell.row][randomCell.column] = Math.random() < 0.9 ? 2 : 4;
}

// 把棋盘数据画到页面上，并让发生移动的数字沿真实距离滑动。
function drawBoard(movements = {}, mergedCells = []) {
  boardElement.innerHTML = "";

  board.flat().forEach((number, index) => {
    const tile = document.createElement("div");
    tile.className = "tile";

    if (number !== 0) {
      const row = Math.floor(index / SIZE);
      const column = index % SIZE;
      const movement = movements[`${row}-${column}`];

      tile.textContent = number;
      tile.classList.add(number <= 2048 ? `tile-${number}` : "tile-super");

      if (movement) {
        const horizontalSteps = movement.fromColumn - column;
        const verticalSteps = movement.fromRow - row;

        tile.style.setProperty("--start-x", `calc(${horizontalSteps * 100}% + ${horizontalSteps * 12}px)`);
        tile.style.setProperty("--start-y", `calc(${verticalSteps * 100}% + ${verticalSteps * 12}px)`);
        tile.classList.add(mergedCells[row][column] ? "tile-merged" : "tile-moving");
      }
    }

    boardElement.appendChild(tile);
  });

  scoreElement.textContent = score;
  bestScoreElement.textContent = bestScore;
}

function boardsAreEqual(firstBoard, secondBoard) {
  return JSON.stringify(firstBoard) === JSON.stringify(secondBoard);
}

// 按移动方向返回一行或一列的坐标，最靠近目标方向的位置排在前面。
function getLineCoordinates(direction, line) {
  const coordinates = [];

  for (let position = 0; position < SIZE; position++) {
    if (direction === "left") coordinates.push({ row: line, column: position });
    if (direction === "right") coordinates.push({ row: line, column: SIZE - 1 - position });
    if (direction === "up") coordinates.push({ row: position, column: line });
    if (direction === "down") coordinates.push({ row: SIZE - 1 - position, column: line });
  }

  return coordinates;
}

function move(direction) {
  const boardBeforeMove = board.map((row) => [...row]);
  const nextBoard = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  const mergedCells = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
  const movements = {};
  let created2048 = false;

  for (let line = 0; line < SIZE; line++) {
    const coordinates = getLineCoordinates(direction, line);
    const numbers = coordinates
      .filter(({ row, column }) => board[row][column] !== 0)
      .map(({ row, column }) => ({ number: board[row][column], row, column }));

    let targetIndex = 0;

    for (let index = 0; index < numbers.length; index++) {
      const current = numbers[index];
      const target = coordinates[targetIndex];
      const next = numbers[index + 1];

      if (next && current.number === next.number) {
        const mergedNumber = current.number * 2;
        nextBoard[target.row][target.column] = mergedNumber;
        mergedCells[target.row][target.column] = true;
        movements[`${target.row}-${target.column}`] = {
          fromRow: next.row,
          fromColumn: next.column,
        };
        score += mergedNumber;
        created2048 = created2048 || mergedNumber === 2048;
        index++;
      } else {
        nextBoard[target.row][target.column] = current.number;

        if (current.row !== target.row || current.column !== target.column) {
          movements[`${target.row}-${target.column}`] = {
            fromRow: current.row,
            fromColumn: current.column,
          };
        }
      }

      targetIndex++;
    }
  }

  if (!boardsAreEqual(nextBoard, boardBeforeMove)) {
    board = nextBoard;
    updateBestScore();
    addRandomTile();
    drawBoard(movements, mergedCells);

    if (created2048 && !hasCelebrated2048) {
      hasCelebrated2048 = true;
      showFireworks();
    }

    if (!canMove()) {
      showGameOver();
    }
  }
}

function updateBestScore() {
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("2048-best-score", bestScore);
  }
}

// 首次合成 2048 时，创建一组短暂的彩色烟花粒子。
function showFireworks() {
  const colors = ["#f65e3b", "#edc22e", "#f2b179", "#8f7a66", "#ffffff"];
  fireworksElement.querySelectorAll(".firework-particle").forEach((particle) => particle.remove());
  fireworksElement.classList.remove("hidden");

  for (let index = 0; index < 42; index++) {
    const particle = document.createElement("span");
    const angle = (Math.PI * 2 * index) / 14;
    const distance = 80 + Math.random() * 160;
    const originX = index < 21 ? 35 : 65;
    const originY = 38 + Math.random() * 18;

    particle.className = "firework-particle";
    particle.style.setProperty("--origin-x", `${originX}%`);
    particle.style.setProperty("--origin-y", `${originY}%`);
    particle.style.setProperty("--travel-x", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--travel-y", `${Math.sin(angle) * distance}px`);
    particle.style.setProperty("--particle-color", colors[index % colors.length]);
    particle.style.setProperty("--delay", `${(index % 3) * 0.08}s`);
    fireworksElement.appendChild(particle);
  }

  window.setTimeout(() => fireworksElement.classList.add("hidden"), 1600);
}

// 只要还有空格，或有两个相邻数字相同，游戏就可以继续。
function canMove() {
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      const current = board[row][column];

      if (current === 0) return true;
      if (column < SIZE - 1 && current === board[row][column + 1]) return true;
      if (row < SIZE - 1 && current === board[row + 1][column]) return true;
    }
  }

  return false;
}

function showGameOver() {
  finalScoreElement.textContent = score;
  gameOverElement.classList.remove("hidden");
}

document.addEventListener("keydown", (event) => {
  const directions = {
    ArrowLeft: "left",
    ArrowDown: "down",
    ArrowRight: "right",
    ArrowUp: "up",
  };

  if (event.key in directions) {
    event.preventDefault();
    move(directions[event.key]);
  }
});

restartButton.addEventListener("click", startGame);
playAgainButton.addEventListener("click", startGame);

startGame();
