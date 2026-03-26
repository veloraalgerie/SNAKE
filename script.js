const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const hiScoreElement = document.getElementById('hi-score');
const gameOverScreen = document.getElementById('game-over-screen');
const returnMenuBtn = document.getElementById('return-menu-btn');
const pauseBtn = document.getElementById('pause-btn');
const pauseScreen = document.getElementById('pause-screen');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const viewLeaderboardBtn = document.getElementById('view-leaderboard-btn');
const leaderboardScreen = document.getElementById('leaderboard-screen');
const closeLeaderboardBtn = document.getElementById('close-leaderboard-btn');
const leaderboardList = document.getElementById('leaderboard-list');
const submitScoreBtn = document.getElementById('submit-score-btn');
const playerInitialsInput = document.getElementById('player-initials');
const submitStatus = document.getElementById('submit-status');
const scoreSubmitContainer = document.getElementById('score-submit-container');

// Supabase Setup
const supabaseUrl = 'https://shydwzmekjjpjruumzmj.supabase.co';
const supabaseKey = 'sb_publishable_gB65K8uoU4Y7W41wpbYqPw_LJlVTZxK';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

// Localization
const i18n = {
    fr: { 'press_space': 'APPUYEZ SUR ESPACE', 'btn_start': 'JOUER', 'btn_leaderboard': 'CLASSEMENT', 'btn_close': 'FERMER', 'lbl_record': 'SAUVER SCORE:', 'plh_initials': 'AAAAA', 'btn_submit': 'VALIDER', 'btn_menu': 'MENU', 'lbl_game_over': 'FIN DE JEU', 'lbl_paused': 'PAUSE', 'lbl_top7': 'CLASSEMENT', 'score': 'SCORE: ', 'hi': 'MAX: ', 'final_score': 'SCORE FINAL: ', 'loading': 'Chargement...', 'no_scores': 'Aucun score!', 'err_loading': 'ERREUR CLASSEMENT!', 'enter_initials': 'INITIALES!', 'saving': 'SAUVEGARDE...', 'saved': 'SAUVEGARDÉ!', 'err_table': 'TABLE NON CRÉÉE!', 'err_generic': 'ERREUR!', 'btn_pause': 'PAUSE', 'btn_resume': 'REPRENDRE' },
    en: { 'press_space': 'PRESS SPACE', 'btn_start': 'START', 'btn_leaderboard': 'LEADERBOARD', 'btn_close': 'CLOSE', 'lbl_record': 'RECORD SCORE:', 'plh_initials': 'AAAAA', 'btn_submit': 'SUBMIT', 'btn_menu': 'MENU', 'lbl_game_over': 'GAME OVER', 'lbl_paused': 'PAUSED', 'lbl_top7': 'LEADERBOARD', 'score': 'SCORE: ', 'hi': 'HI: ', 'final_score': 'FINAL SCORE: ', 'loading': 'Loading...', 'no_scores': 'No scores yet!', 'err_loading': 'ERROR LOADING SCORES!', 'enter_initials': 'ENTER INITIALS!', 'saving': 'SAVING...', 'saved': 'SAVED!', 'err_table': 'TABLE NOT CREATED!', 'err_generic': 'ERROR!', 'btn_pause': 'PAUSE', 'btn_resume': 'RESUME' }
};

let currentLang = 'fr';

function setLanguage(lang) {
    currentLang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (i18n[lang][key]) {
            if (el.tagName === 'INPUT') el.placeholder = i18n[lang][key];
            else el.innerText = i18n[lang][key];
        }
    });

    document.getElementById('lang-btn-en').classList.toggle('active-lang', lang === 'en');
    document.getElementById('lang-btn-fr').classList.toggle('active-lang', lang === 'fr');

    if (isPaused) pauseBtn.innerText = i18n[currentLang]['btn_resume'];
    else pauseBtn.innerText = i18n[currentLang]['btn_pause'];
}

let isPaused = false;
let gameStarted = false;

// Virtual Resolution & Grid
// Canvas is hardcoded to 400x400 in HTML, meaning 20x20 grid cells of 20px each.
const gridTileSize = 20;
const tileCountX = canvas.width / gridTileSize;
const tileCountY = canvas.height / gridTileSize;

// Nokia Snake Color Theme
const COLOR_FG = '#303e27';

let snake = [];
let length = 4;
let appleX = 15;
let appleY = 15;
let dx = 1;
let dy = 0;
let nextDx = 1;
let nextDy = 0;
let score = 0;
let hiScore = localStorage.getItem('retroSnakeHiScore') || 0;
hiScoreElement.innerText = hiScore;

let gameLoopInterval;
let deathInterval;
const baseSpeed = 120; // Default ms per frame
let speed = baseSpeed;

function resetGame() {
    if (deathInterval) clearInterval(deathInterval);
    gameStarted = true;
    snake = [];
    length = 4;
    dx = 1; dy = 0;
    nextDx = 1; nextDy = 0;
    score = 0;
    speed = baseSpeed;
    scoreElement.innerText = score;
    gameOverScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    isPaused = false;
    pauseBtn.innerText = 'PAUSE';
    
    const startX = Math.floor(tileCountX / 4);
    const startY = Math.floor(tileCountY / 2);
    
    for(let i=0; i<length; i++){
        snake.push({x: startX - i, y: startY});
    }

    placeApple();
    
    if(gameLoopInterval) clearInterval(gameLoopInterval);
    gameLoopInterval = setInterval(gameLoop, speed);
    
    // Initial paint so it doesn't flash empty
    draw();
}

function placeApple() {
    let valid = false;
    while (!valid) {
        appleX = Math.floor(Math.random() * tileCountX);
        appleY = Math.floor(Math.random() * tileCountY);
        valid = true;
        // Ensure apple doesn't spawn ON the snake
        for (let i = 0; i < snake.length; i++) {
            if (snake[i].x === appleX && snake[i].y === appleY) {
                valid = false;
                break;
            }
        }
    }
}

function updateSpeed() {
    // Increase speed slightly up to a maximum
    if (speed > 50) {
        speed -= 2; 
        clearInterval(gameLoopInterval);
        gameLoopInterval = setInterval(gameLoop, speed);
    }
}

function gameLoop() {
    dx = nextDx;
    dy = nextDy;
    
    let head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall collision
    if (head.x < 0 || head.x >= tileCountX || head.y < 0 || head.y >= tileCountY) {
        return gameOver(head);
    }

    // Self collision (Death)
    // Start loop from 1 since head is snake[0] and it moves forward anyway,
    // actually, we must check if head hits any existing body segment
    for (let i = 0; i < snake.length - 1; i++) {
        // snake.length - 1 because the tail tip will move out of the way!
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return gameOver(head);
        }
    }

    snake.unshift(head); // create new head

    // Apple collision logic
    if (head.x === appleX && head.y === appleY) {
        score += 10;
        scoreElement.innerText = score;
        if(score > hiScore) {
            hiScore = score;
            hiScoreElement.innerText = hiScore;
            localStorage.setItem('retroSnakeHiScore', hiScore);
        }
        placeApple();
        updateSpeed();
    } else {
        snake.pop(); // Remove the tail tip
    }

    draw();
}

function gameOver(collidedHead) {
    clearInterval(gameLoopInterval);
    gameStarted = false;
    
    // Add the collided head so it shows EXACTLY where the snake crashed
    if (collidedHead) {
        snake.unshift(collidedHead); 
    }

    let blinkCount = 0;
    const maxBlinks = 6;
    
    if (deathInterval) clearInterval(deathInterval);
    
    deathInterval = setInterval(() => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = COLOR_FG;
        // Draw apple
        ctx.fillRect(appleX * gridTileSize + 4, appleY * gridTileSize + 4, gridTileSize - 8, gridTileSize - 8);

        // Flash snake
        if (blinkCount % 2 === 0) {
            for (let i = 0; i < snake.length; i++) {
                ctx.fillRect(snake[i].x * gridTileSize + 1, snake[i].y * gridTileSize + 1, gridTileSize - 2, gridTileSize - 2);
            }
        }
        
        blinkCount++;
        
        if (blinkCount > maxBlinks) {
            clearInterval(deathInterval);
            document.getElementById('final-score-display').innerText = `${i18n[currentLang]['final_score']}${score}`;
            
            // Show submit container only if score > 0
            if (score > 0) {
                scoreSubmitContainer.style.display = 'flex';
                submitStatus.innerText = '';
                submitStatus.style.color = '#303e27';
                playerInitialsInput.value = '';
                submitScoreBtn.disabled = false;
                
                gameOverScreen.classList.remove('hidden');
                setTimeout(() => playerInitialsInput.focus(), 50); 
            } else {
                // Bounce straight to start screen if score is 0
                gameOverScreen.classList.add('hidden');
                startScreen.classList.remove('hidden');
                setTimeout(() => startBtn.focus(), 50);
            }
        }
    }, 150);
}

function draw() {
    // Clear canvas - relying on CSS background color for the screen color
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = COLOR_FG;

    // Draw snake body (with 1px inner gap for grid-like block display)
    for (let i = 0; i < snake.length; i++) {
        // Draw main block
        ctx.fillRect(snake[i].x * gridTileSize + 1, snake[i].y * gridTileSize + 1, gridTileSize - 2, gridTileSize - 2);
    }

    // Draw apple (A little smaller than the body to differentiate)
    ctx.fillRect(appleX * gridTileSize + 4, appleY * gridTileSize + 4, gridTileSize - 8, gridTileSize - 8);
}

function togglePause() {
    if (!gameStarted) return;
    if (!gameOverScreen.classList.contains('hidden')) return;
    
    isPaused = !isPaused;
    
    if (isPaused) {
        clearInterval(gameLoopInterval);
        pauseScreen.classList.remove('hidden');
        pauseBtn.innerText = i18n[currentLang]['btn_resume'];
    } else {
        gameLoopInterval = setInterval(gameLoop, speed);
        pauseScreen.classList.add('hidden');
        pauseBtn.innerText = i18n[currentLang]['btn_pause'];
    }
}

pauseBtn.addEventListener('click', () => { togglePause(); window.focus(); });
pauseBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); togglePause(); window.focus(); });

// UI Menu Navigation Logic
function navigateUI(directionKey) {
    const focusables = Array.from(document.querySelectorAll('button:not(.sys-btn), input')).filter(el => {
         return el.offsetWidth > 0 && el.offsetHeight > 0 && !el.closest('.hidden');
    });
    if (focusables.length > 0) {
        let idx = focusables.indexOf(document.activeElement);
        if (idx === -1) idx = 0;
        else if (directionKey === 'ArrowRight' || directionKey === 'ArrowDown') idx = (idx + 1) % focusables.length;
        else if (directionKey === 'ArrowLeft' || directionKey === 'ArrowUp') idx = (idx - 1 + focusables.length) % focusables.length;
        focusables[idx].focus();
    }
}

// Input Handling
function changeDirection(newDx, newDy) {
    if (isPaused) return;
    // Elegant check to prevent self-reversal mapping
    if (dx === 0 && newDx !== 0) {
        nextDx = newDx;
        nextDy = 0;
    }
    if (dy === 0 && newDy !== 0) {
        nextDx = 0;
        nextDy = newDy;
    }
}

document.addEventListener('keydown', (e) => {
    // 1. Text input handling
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        if (e.key === 'Enter' || e.code === 'Space' || e.key === ' ') {
            e.preventDefault(); // forbid spaces, act as submit/confirm
            submitScoreBtn.click();
            return; 
        }
        // Allow left/right to move cursor naturally
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            return;
        }
        // Let up/down fall through to UI Menu Navigation
    }

    // 2. UI Menu Navigation (Arrows)
    if (!gameStarted) {
        if (e.key.startsWith('Arrow')) {
            e.preventDefault();
            navigateUI(e.key);
            return;
        }
    } else if (isPaused) {
        if (e.key.startsWith('Arrow')) {
            e.preventDefault(); // Ignore arrows entirely during pause
            return;
        }
    }

    // 3. Global Space/Enter confirming
    if (e.code === 'Space' || e.code === 'Spacebar' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        
        // Global Space/Enter confirming
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
             document.activeElement.click();
             return;
        }
        if (!leaderboardScreen.classList.contains('hidden')) {
            closeLeaderboardBtn.click();
            return;
        }
        if (!gameStarted) {
            if (!startScreen.classList.contains('hidden')) {
                 startBtn.click();
            } else if (!gameOverScreen.classList.contains('hidden')) {
                 // Game Over screen default Space bypass
                 returnMenuBtn.click(); 
            }
        } else {
            togglePause();
        }
        return;
    }

    // 4. Snake Movement Logic
    if (gameStarted && !isPaused) {
        switch (e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                changeDirection(0, -1);
                e.preventDefault();
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                changeDirection(0, 1);
                e.preventDefault();
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                changeDirection(-1, 0);
                e.preventDefault();
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                changeDirection(1, 0);
                e.preventDefault();
                break;
        }
    }
});

// DPAD Touch / Mouse Support
const bindButton = (id, directionKey, nDx, nDy) => {
    const btn = document.getElementById(id);
    const trigger = (e) => {
        e.preventDefault();
        
        // Visual feedback class
        btn.classList.add('active');
        setTimeout(() => btn.classList.remove('active'), 100);

        if (!gameStarted) {
            if (document.activeElement && document.activeElement.tagName === 'INPUT') {
                if (directionKey === 'ArrowLeft' || directionKey === 'ArrowRight') return;
            }
            navigateUI(directionKey);
        } else if (isPaused) {
            return; // Ignore D-Pad entirely during pause
        } else {
            changeDirection(nDx, nDy);
        }
    };
    btn.addEventListener('pointerdown', trigger);
};

bindButton('btn-up', 'ArrowUp', 0, -1);
bindButton('btn-down', 'ArrowDown', 0, 1);
bindButton('btn-left', 'ArrowLeft', -1, 0);
bindButton('btn-right', 'ArrowRight', 1, 0);

// Supabase Leaderboard Logic
async function fetchLeaderboard() {
    leaderboardList.innerHTML = i18n[currentLang]['loading'];
    try {
        const { data, error } = await supabaseClient
            .from('leaderboard')
            .select('player_name, score')
            .order('score', { ascending: false })
            .limit(7);
            
        if (error) throw error;
        
        if (data && data.length > 0) {
            leaderboardList.innerHTML = data.map((entry, index) => 
                `<div class="leaderboard-entry"><span>${index + 1}. ${entry.player_name.toUpperCase()}</span> <span>${entry.score}</span></div>`
            ).join('');
        } else {
            leaderboardList.innerHTML = i18n[currentLang]['no_scores'];
        }
    } catch (err) {
        leaderboardList.innerHTML = i18n[currentLang]['err_loading'];
        console.error('Supabase Error:', err);
    }
}

viewLeaderboardBtn.addEventListener('click', () => {
    fetchLeaderboard();
    leaderboardScreen.classList.remove('hidden');
});

closeLeaderboardBtn.addEventListener('click', () => {
    leaderboardScreen.classList.add('hidden');
});

playerInitialsInput.addEventListener('input', (e) => {
    // Forbid spaces and non-alphanumeric chars
    e.target.value = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
});

submitScoreBtn.addEventListener('click', async () => {
    const initials = playerInitialsInput.value.trim().toUpperCase().slice(0, 5);
    if (initials.length === 0) {
        submitStatus.innerText = i18n[currentLang]['enter_initials'];
        return;
    }
    
    submitScoreBtn.disabled = true;
    submitStatus.innerText = i18n[currentLang]['saving'];
    
    try {
        const { error } = await supabaseClient
            .from('leaderboard')
            .insert([{ player_name: initials, score: score }]);
            
        if (error) {
            // Very likely table missing if error
            if (error.code === '42P01') {
                 submitStatus.innerText = i18n[currentLang]['err_table'];
                 throw new Error("Table 'leaderboard' does not exist on Supabase!");
            }
            throw error;
        }
        
        submitStatus.innerText = i18n[currentLang]['saved'];

        
        // Return to Start Screen after successful save
        setTimeout(() => {
            gameOverScreen.classList.add('hidden');
            startScreen.classList.remove('hidden');
            startBtn.focus();
        }, 1200);
        
    } catch (err) {
        if(submitStatus.innerText === i18n[currentLang]['saving']) {
             // Show raw error substring natively on screen for debugging
             submitStatus.innerText = err.message ? err.message.slice(0, 20) : i18n[currentLang]['err_generic'];
             submitStatus.style.color = '#303e27';
        }
        submitScoreBtn.disabled = false;
        console.error('Supabase Save Error:', err);
    }
});

document.getElementById('lang-btn-fr').addEventListener('click', () => setLanguage('fr'));
document.getElementById('lang-btn-en').addEventListener('click', () => setLanguage('en'));

// Menu Routing Logic
returnMenuBtn.addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    startBtn.focus();
});
startBtn.addEventListener('click', () => {
    resetGame();
});

// Global High Score Sync
async function fetchGlobalHiScore() {
    try {
        const { data, error } = await supabaseClient
            .from('leaderboard')
            .select('score')
            .order('score', { ascending: false })
            .limit(1);
            
        if (error) throw error;
        
        let targetHi = 0;
        if (data && data.length > 0) {
            targetHi = data[0].score;
        }
        
        // Strictly sync local display to Supabase authoritative state
        hiScore = targetHi;
        hiScoreElement.innerText = hiScore;
        localStorage.setItem('retroSnakeHiScore', hiScore);
        
    } catch(err) {
        console.warn('Network error fetching high score, retaining local cache.', err);
    }
}

// Auto focus on load just in case
window.focus();

// Kickoff
function init() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    fetchGlobalHiScore();
    
    // Boot up sequence timeout
    setTimeout(() => {
        const bootScreen = document.getElementById('boot-screen');
        if (bootScreen) bootScreen.classList.add('hidden');
        startScreen.classList.remove('hidden');
        startBtn.focus();
    }, 3200);
}
init();
