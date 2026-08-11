const canvas = document.getElementById('tetromino');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nCtx = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('holdCanvas');
const hCtx = holdCanvas.getContext('2d');

const SCALE = 28;
context.scale(SCALE, SCALE);
nCtx.scale(SCALE, SCALE);
hCtx.scale(SCALE, SCALE);

const colors = [
    null,
    '#8E44AD', '#F1C40F', '#D35400', '#2980B9', '#3498DB', '#27AE60', '#A93226'
];

function createPiece(type) {
    if (type === 'T') return [[0, 1, 0], [1, 1, 1], [0, 0, 0]];
    if (type === 'O') return [[2, 2], [2, 2]];
    if (type === 'L') return [[0, 0, 3], [3, 3, 3], [0, 0, 0]];
    if (type === 'J') return [[4, 0, 0], [4, 4, 4], [0, 0, 0]];
    if (type === 'I') return [[0, 0, 0, 0], [5, 5, 5, 5], [0, 0, 0, 0], [0, 0, 0, 0]];
    if (type === 'S') return [[0, 6, 6], [6, 6, 0], [0, 0, 0]];
    if (type === 'Z') return [[7, 7, 0], [0, 7, 7], [0, 0, 0]];
}

function createMatrix(w, h) {
    const matrix = [];
    while (h--) matrix.push(new Array(w).fill(0));
    return matrix;
}

function getGhostPosition() {
    let ghost = { pos: { x: player.pos.x, y: player.pos.y }, matrix: player.matrix };
    while (!collide(arena, ghost)) { ghost.pos.y++; }
    ghost.pos.y--;
    return ghost.pos;
}

function draw() {
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    context.lineWidth = 0.05;
    context.setLineDash([0.2, 0.2]);
    context.beginPath();
    context.moveTo(0, 5);
    context.lineTo(12, 5);
    context.stroke();
    context.setLineDash([]);

    drawMatrix(arena, { x: 0, y: 0 }, context);
    drawMatrix(player.matrix, getGhostPosition(), context, true);
    drawMatrix(player.matrix, player.pos, context);
}

function drawMatrix(matrix, offset, ctx, isGhost = false) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                if (isGhost) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                    ctx.fillRect(x + offset.x, y + offset.y, 0.95, 0.95);
                } else {
                    ctx.fillStyle = colors[value];
                    ctx.fillRect(x + offset.x, y + offset.y, 0.95, 0.95);
                    ctx.lineWidth = 0.04;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                    ctx.strokeRect(x + offset.x, y + offset.y, 0.95, 0.95);
                }
            }
        });
    });
}

function collide(arena, playerObj) {
    const [m, o] = [playerObj.matrix, playerObj.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) return true;
        }
    }
    return false;
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) arena[y + player.pos.y][x + player.pos.x] = value;
        });
    });
}

function checkGameOver() {
    for (let y = 0; y < 5; y++) {
        for (let x = 0; x < arena[y].length; x++) {
            if (arena[y][x] !== 0) return true;
        }
    }
    return false;
}

function arenaSweep() {
    let rowCount = 0;
    outer: for (let y = arena.length - 1; y > 0; --y) {
        for (let x = 0; x < arena[y].length; ++x) { if (arena[y][x] === 0) continue outer; }
        const row = arena.splice(y, 1)[0].fill(0);
        arena.unshift(row);
        ++y;
        rowCount++;
    }
    if (rowCount > 0) {
        const scores = [0, 10, 20, 40, 80];
        player.score += scores[rowCount] || 80;
        updateScore();
    }
}

function playerDrop() {
    if (isGameOver) return;
    player.pos.y++;
    if (collide(arena, player)) {
        player.pos.y--;
        merge(arena, player);
        if (checkGameOver()) {
            gameOver();
            return;
        }
        playerReset();
        arenaSweep();
    }
    dropCounter = 0;
}

function playerHardDrop() {
    if (isGameOver) return;
    while (!collide(arena, player)) { player.pos.y++; }
    player.pos.y--;
    merge(arena, player);
    if (checkGameOver()) {
        gameOver();
        return;
    }
    playerReset();
    arenaSweep();
    dropCounter = 0;
}

function playerMove(dir) {
    if (isGameOver) return;
    player.pos.x += dir;
    if (collide(arena, player)) player.pos.x -= dir;
}

function playerRotate(dir) {
    if (isGameOver) return;
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(arena, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) { [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]]; }
    }
    dir > 0 ? matrix.forEach(row => row.reverse()) : matrix.reverse();
}

function playerReset() {
    if (isGameOver) return;
    const pieces = 'ILJOTSZ';
    player.matrix = player.next || createPiece(pieces[pieces.length * Math.random() | 0]);
    player.next = createPiece(pieces[pieces.length * Math.random() | 0]);
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
    player.canHold = true;

    if (collide(arena, player)) {
        gameOver();
    }
    drawSideCanvases();
}

function playerHold() {
    if (isGameOver || !player.canHold) return;
    if (player.hold === null) {
        player.hold = JSON.parse(JSON.stringify(player.matrix));
        playerReset();
    } else {
        const temp = JSON.parse(JSON.stringify(player.matrix));
        player.matrix = player.hold;
        player.hold = temp;
        player.pos.y = 0;
        player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
    }
    player.canHold = false;
    drawSideCanvases();
}

function getCenteredOffset(matrix, panelSize) {
    let minX = matrix[0].length, maxX = 0, minY = matrix.length, maxY = 0;
    let hasContent = false;

    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                hasContent = true;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        });
    });

    if (!hasContent) return { x: 0, y: 0 };

    const contentWidth = maxX - minX + 1;
    const contentHeight = maxY - minY + 1;

    return {
        x: (panelSize / 2) - (contentWidth / 2) - minX,
        y: (panelSize / 2) - (contentHeight / 2) - minY
    };
}

function drawSideCanvases() {
    const panelSize = 5;

    nCtx.fillStyle = '#18181f';
    nCtx.fillRect(0, 0, 6, 6);
    const nOffset = getCenteredOffset(player.next, panelSize);
    drawMatrix(player.next, nOffset, nCtx);

    hCtx.fillStyle = '#18181f';
    hCtx.fillRect(0, 0, 6, 6);
    if (player.hold) {
        const hOffset = getCenteredOffset(player.hold, panelSize);
        drawMatrix(player.hold, hOffset, hCtx);
    }
}

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let startTime = Date.now();
let paused = false;
let isGameOver = false;

function update(time = 0) {
    if (isGameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    if (!paused) {
        dropCounter += deltaTime;
        if (dropCounter > dropInterval) playerDrop();
        updateGameLogic();
        draw();
    } else {
        startTime += deltaTime;
    }

    requestAnimationFrame(update);
}

function updateGameLogic() {
    const now = Date.now();
    const totalSeconds = Math.floor((now - startTime) / 1000);

    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    document.getElementById('timer').innerText = `${m}:${s}`;

    const newLevel = Math.floor(totalSeconds / 180) + 1;
    if (newLevel !== player.level) {
        player.level = newLevel;
        document.getElementById('level').innerText = player.level;
    }

    const speedMult = 1 + (player.level - 1) * 0.40;
    document.getElementById('speed').innerText = speedMult.toFixed(2) + "x";

    dropInterval = 1000 / speedMult;
}

function updateScore() {
    document.getElementById('score').innerText = player.score;
}

function gameOver() {
    isGameOver = true;
    document.getElementById('game-over').style.display = 'flex';
    document.getElementById('final-score').innerText = "Puan: " + player.score;
}

const arena = createMatrix(12, 30);
const player = { pos: { x: 0, y: 0 }, matrix: null, next: null, hold: null, canHold: true, score: 0, level: 1 };

document.addEventListener('keydown', event => {
    if (isGameOver) return;

    if (event.keyCode === 80) { // "P" tuşu
        paused = !paused;
        document.getElementById('pause-overlay').style.display = paused ? 'flex' : 'none';
        return;
    }

    if (paused) return;

    if (event.keyCode === 37) playerMove(-1);
    else if (event.keyCode === 39) playerMove(1);
    else if (event.keyCode === 40) playerDrop();
    else if (event.keyCode === 38) playerRotate(1);
    else if (event.keyCode === 32) playerHardDrop();
    else if (event.keyCode === 67) playerHold();
});

// "Sağ tık ile menü açma" özelliği devre dışı
document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
});

playerReset();
updateScore();
update();