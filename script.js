const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let score = 0;
let gameOver = false;
let timeLeft = 30;
let level = 1;
let displayMessage = ''; // For level-up messages
let messageTimer = 0;

let enemySpawnInterval; // To hold interval IDs
let bombSpawnInterval;

// Player
const player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 60,
    width: 50,
    height: 50,
    color: 'blue',
    speed: 5,
    dx: 0
};

// Bullets
const bullets = [];
const bulletSpeed = 7;

// Enemies
const enemies = [];
const enemyWidth = 50;
const enemyHeight = 50;
const enemySpeed = 2;

// Bombs
const bombs = [];
const bombRadius = 15;
const bombSpeed = 1.5;

// Stars/Debris for background
const stars = [];
const numStars = 100;
for (let i = 0; i < numStars; i++) {
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 0.5 + 0.1
    });
}

function drawPlayer() {
    ctx.fillStyle = player.color;
    ctx.beginPath();
    // Main body
    ctx.moveTo(player.x + player.width / 2, player.y);
    ctx.lineTo(player.x + player.width * 0.2, player.y + player.height * 0.8);
    ctx.lineTo(player.x + player.width * 0.2, player.y + player.height);
    ctx.lineTo(player.x + player.width * 0.8, player.y + player.height);
    ctx.lineTo(player.x + player.width * 0.8, player.y + player.height * 0.8);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = 'lightblue';
    ctx.beginPath();
    ctx.arc(player.x + player.width / 2, player.y + player.height * 0.4, player.width * 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Wings
    ctx.fillStyle = 'gray';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y + player.height * 0.7);
    ctx.lineTo(player.x - player.width * 0.3, player.y + player.height * 0.9);
    ctx.lineTo(player.x - player.width * 0.3, player.y + player.height);
    ctx.lineTo(player.x + player.width * 0.2, player.y + player.height);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(player.x + player.width, player.y + player.height * 0.7);
    ctx.lineTo(player.x + player.width * 1.3, player.y + player.height * 0.9);
    ctx.lineTo(player.x + player.width * 1.3, player.y + player.height);
    ctx.lineTo(player.x + player.width * 0.8, player.y + player.height);
    ctx.closePath();
    ctx.fill();
}

function movePlayer() {
    if (gameOver) return;
    player.x += player.dx;

    // Wall detection
    if (player.x < 0) {
        player.x = 0;
    }

    if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }
}

function drawBullets() {
    for (let i = 0; i < bullets.length; i++) {
        const bullet = bullets[i];
        
        // Set shadow for glow effect
        ctx.shadowColor = 'lime';
        ctx.shadowBlur = 20;

        // Draw the bullet core
        ctx.fillStyle = 'white';
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        
        // Reset shadow for other elements
        ctx.shadowBlur = 0;
    }
}

function moveBullets() {
    if (gameOver) return;
    for (let i = 0; i < bullets.length; i++) {
        bullets[i].y -= bulletSpeed;
        if (bullets[i].y < 0) {
            bullets.splice(i, 1);
            i--;
        }
    }
}

function drawEnemies() {
    for (let i = 0; i < enemies.length; i++) {
        ctx.fillStyle = enemies[i].hit ? 'orange' : 'red';
        ctx.beginPath();
        // Main body of enemy ship (e.g., a reverse triangle)
        ctx.moveTo(enemies[i].x + enemyWidth / 2, enemies[i].y + enemyHeight);
        ctx.lineTo(enemies[i].x, enemies[i].y);
        ctx.lineTo(enemies[i].x + enemyWidth, enemies[i].y);
        ctx.closePath();
        ctx.fill();

        // Small details (e.g., cannons)
        ctx.fillStyle = 'darkred';
        ctx.fillRect(enemies[i].x + enemyWidth * 0.1, enemies[i].y + enemyHeight * 0.2, enemyWidth * 0.1, enemyHeight * 0.3);
        ctx.fillRect(enemies[i].x + enemyWidth * 0.8, enemies[i].y + enemyHeight * 0.2, enemyWidth * 0.1, enemyHeight * 0.3);
    }
}

function moveEnemies() {
    if (gameOver) return;
    for (let i = 0; i < enemies.length; i++) {
        enemies[i].y += enemySpeed;
        if (enemies[i].y > canvas.height) {
            gameOver = true; // Game over if any enemy reaches bottom
            enemies.splice(i, 1);
            i--;
        }
    }
}

function spawnEnemy() {
    if (gameOver) return;
    const x = Math.random() * (canvas.width - enemyWidth);
    const y = -enemyHeight;
    enemies.push({ x, y, health: 3, hit: false, hitTimer: 0 });
}

function spawnBomb() {
    if (gameOver) return;
    const x = Math.random() * (canvas.width - bombRadius * 2) + bombRadius;
    const y = -bombRadius;
    bombs.push({ x, y, radius: bombRadius });
}

function detectCollisions() {
    if (gameOver) return;
    for (let i = 0; i < bullets.length; i++) {
        for (let j = 0; j < enemies.length; j++) {
            if (
                bullets[i].x < enemies[j].x + enemyWidth &&
                bullets[i].x + bullets[i].width > enemies[j].x &&
                bullets[i].y < enemies[j].y + enemyHeight &&
                bullets[i].y + bullets[i].height > enemies[j].y
            ) {
                bullets.splice(i, 1);
                i--;

                enemies[j].health--;
                enemies[j].hit = true;
                enemies[j].hitTimer = 10; // Flash for 10 frames
                score += 10; // Score for each hit

                if (enemies[j].health <= 0) {
                    enemies.splice(j, 1);
                    j--;
                }
                break;
            }
        }
    }

    // Bullet-bomb collision
    for (let i = 0; i < bullets.length; i++) {
        for (let k = 0; k < bombs.length; k++) {
            const dist = Math.sqrt(
                (bullets[i].x - bombs[k].x) ** 2 + (bullets[i].y - bombs[k].y) ** 2
            );
            if (dist < bombs[k].radius + bullets[i].width / 2) { // Simplified collision for bullet shape
                gameOver = true; // Game over if bullet hits bomb
                bullets.splice(i, 1);
                i--;
                break;
            }
        }
    }
}

function updateEnemyFlash() {
    for (let i = 0; i < enemies.length; i++) {
        if (enemies[i].hit) {
            enemies[i].hitTimer--;
            if (enemies[i].hitTimer <= 0) {
                enemies[i].hit = false;
            }
        }
    }
}

function drawScore() {
    ctx.font = '20px Arial';
    ctx.fillStyle = 'white';
    ctx.fillText('Score: ' + score, 10, 30);
}

function drawTimer() {
    ctx.font = '20px Arial';
    ctx.fillStyle = 'white';
    ctx.fillText('Time: ' + timeLeft, canvas.width - 100, 30);
}

function drawLevel() {
    ctx.font = '20px Arial';
    ctx.fillStyle = 'white';
    ctx.fillText('Level: ' + level, canvas.width / 2 - 40, 30);
}

// New function to draw messages
function drawMessage() {
    if (messageTimer > 0) {
        ctx.font = '80px Arial';
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText(displayMessage, canvas.width / 2, canvas.height / 2);
        ctx.textAlign = 'left'; // Reset alignment
        messageTimer--;
    }
}

function drawGameOver() {
    if (gameOver) {
        ctx.font = '60px Arial';
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);
        ctx.font = '30px Arial';
        ctx.fillText('Final Score: ' + score, canvas.width / 2, canvas.height / 2 + 50);
        ctx.textAlign = 'left';
    }
}

function drawStars() {
    ctx.fillStyle = 'white';
    for (let i = 0; i < numStars; i++) {
        const star = stars[i];
        ctx.fillRect(star.x, star.y, star.size, star.size);

        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
    }
}

function drawBombs() {
    for (let i = 0; i < bombs.length; i++) {
        ctx.fillStyle = 'indigo';
        ctx.beginPath();
        ctx.arc(bombs[i].x, bombs[i].y, bombs[i].radius, 0, Math.PI * 2);
        ctx.fill();
        // Draw a simple fuse
        ctx.strokeStyle = 'gray';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bombs[i].x + bombs[i].radius * 0.7, bombs[i].y - bombs[i].radius * 0.7);
        ctx.lineTo(bombs[i].x + bombs[i].radius * 0.9, bombs[i].y - bombs[i].radius * 1.2);
        ctx.stroke();
    }
}

function moveBombs() {
    for (let i = 0; i < bombs.length; i++) {
        bombs[i].y += bombSpeed;
        if (bombs[i].y - bombs[i].radius > canvas.height) {
            bombs.splice(i, 1);
            i--;
        }
    }
}

function update() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawStars();

    if (!gameOver) {
        drawPlayer();
        movePlayer();
        drawBullets();
        moveBullets();
        drawEnemies();
        moveEnemies();
        updateEnemyFlash();
        drawBombs();
        moveBombs();
        detectCollisions();
    }

    drawScore();
    drawTimer();
    drawLevel();
    drawMessage(); // Draw level up message
    drawGameOver();

    requestAnimationFrame(update);
}

function keyDown(e) {
    if (gameOver) return;
    if (e.key === 'ArrowRight' || e.key === 'Right') {
        player.dx = player.speed;
    } else if (e.key === 'ArrowLeft' || e.key === 'Left') {
        player.dx = -player.speed;
    } else if (e.key === ' ') {
        bullets.push({
            x: player.x + player.width / 2 - 2.5,
            y: player.y,
            width: 5,
            height: 10
        });
        // Simple recoil effect
        player.y += 5;
        setTimeout(() => {
            player.y -= 5;
        }, 100);
    }
}

function keyUp(e) {
    if (
        e.key === 'ArrowRight' ||
        e.key === 'Right' ||
        e.key === 'ArrowLeft' ||
        e.key === 'Left'
    ) {
        player.dx = 0;
    }
}

// New function to control level difficulty
function startLevel(levelNumber) {
    if (enemySpawnInterval) clearInterval(enemySpawnInterval);
    if (bombSpawnInterval) clearInterval(bombSpawnInterval);

    let enemyRate, bombRate;

    if (levelNumber === 1) {
        enemyRate = 2000;
        bombRate = 5000;
    } else if (levelNumber === 2) {
        enemyRate = 1000; // Faster enemies
        bombRate = 2500; // Faster bombs
    }

    enemySpawnInterval = setInterval(spawnEnemy, enemyRate);
    bombSpawnInterval = setInterval(spawnBomb, bombRate);
}

// Modified timer interval to trigger message
const timerInterval = setInterval(() => {
    if (gameOver) {
        clearInterval(timerInterval);
        clearInterval(enemySpawnInterval);
        clearInterval(bombSpawnInterval);
        return;
    }

    if (timeLeft > 0) {
        timeLeft--;
    } else { // Time is up
        if (level === 1) {
            level++;
            timeLeft = 60;
            enemies.length = 0; // Clear screen for new level
            bombs.length = 0;
            displayMessage = 'Level 2'; // Set message
            messageTimer = 180; // Set message duration (3 seconds)
            startLevel(2);
        } else {
            gameOver = true; // Game over after level 2
            clearInterval(timerInterval);
            clearInterval(enemySpawnInterval);
            clearInterval(bombSpawnInterval);
        }
    }
}, 1000);

document.addEventListener('keydown', keyDown);
document.addEventListener('keyup', keyUp);

startLevel(1); // Start the game at level 1
update();
