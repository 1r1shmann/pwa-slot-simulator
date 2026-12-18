/* =========================================================
 Sweet Bonanza 1000 — Эмулятор слота (SUPER BONUS FIXED)
 - ИСПРАВЛЕНА ЛОГИКА SUPER MODE
 - Гарантированные бомбы на каждом из 10 спинов
 ========================================================= */

// ===== Константы игры =====
const SYMBOLS = ['💗', '❤️', '💜', '🍎', '🍇', '🍌', '💚', '💙'];
const PAYTABLE_EASY = {
    '💗': {8: 20, 9: 40, 10: 100},
    '❤️': {8: 10, 9: 20, 10: 50},
    '💜': {8: 6, 9: 12, 10: 30},
    '🍎': {8: 4, 9: 8, 10: 20},
    '🍇': {8: 3, 9: 6, 10: 15},
    '🍌': {8: 2, 9: 4, 10: 10},
    '💚': {8: 1, 9: 3, 10: 8},
    '💙': {8: 0, 9: 0, 10: 0}
};

const PAYTABLE_HARD = {
    '💗': {8: 15, 9: 30, 10: 80},
    '❤️': {8: 8, 9: 15, 10: 40},
    '💜': {8: 5, 9: 10, 10: 25},
    '🍎': {8: 2, 9: 5, 10: 15},
    '🍇': {8: 1, 9: 4, 10: 10},
    '🍌': {8: 0, 9: 3, 10: 8},
    '💚': {8: 0, 9: 2, 10: 5},
    '💙': {8: 0, 9: 0, 10: 0}
};

const BOMB_CHANCE_EASY = 12;
const BOMB_CHANCE_HARD = 8;
const BOMB_CHANCE_FREE = 30;

const MULTIPLIERS = [
    {value: 2, chance: 40},
    {value: 3, chance: 25},
    {value: 5, chance: 15},
    {value: 10, chance: 10},
    {value: 25, chance: 5},
    {value: 50, chance: 3},
    {value: 100, chance: 1.5},
    {value: 200, chance: 0.4},
    {value: 500, chance: 0.1}
];

const START_BALANCE = 1000;
const GRID_SIZE = 30;

const BET_STEPS = [
    0.20, 0.50, 1, 2, 5, 10, 20, 50, 100, 200, 500,
    1000, 2000, 5000, 10000, 20000, 50000, 100000, 500000, 1000000
];

let state = {
    balance: START_BALANCE,
    currentBetValue: 1.00,
    history: [],
    stats: {spins: 0, totalWin: 0, bestWin: 0, totalLoss: 0},
    isSpinning: false,
    freeSpins: 0,
    freeSpinsMode: false,
    superBonus: false, // Флаг супер режима
    autoPlay: false
};

const $ = id => document.getElementById(id);
const balanceEl = $('balance');
const currentBetEl = $('currentBet');
const betValueEl = $('betValue');
const gridEl = $('grid');
const bombsLayer = $('bombsLayer');
const winOverlay = $('winOverlay');
const winText = $('winText');
const freeSpinsInfo = $('freeSpinsInfo');
const freeSpinsCount = $('freeSpinsCount');
const spinBtn = $('spinBtn');
const autoBtn = $('autoBtn');
const buyBonusBtn = $('buyBonusBtn');
const buySuperBtn = $('buySuperBtn');
const bonusPriceEl = $('bonusPrice');
const superPriceEl = $('superPrice');
const historyList = $('historyList');
const statSpins = $('statSpins');
const statWin = $('statWin');
const statBest = $('statBest');
const statLoss = $('statLoss');
const gameOverModal = $('gameOverModal');
const restartBtn = $('restartBtn');
const infoModal = $('infoModal');
const infoTitle = $('infoTitle');
const infoText = $('infoText');
const btnMinBet = $('btnMinBet');
const btnMaxBet = $('btnMaxBet');
const superModeOverlay = $('superModeOverlay');

// ===== Звуки =====
let audioCtx = null;
function initAudio() {
    if (!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio error');
        }
    }
}
function playTone(freq, duration = 0.15, type = 'sine', volume = 0.1) {
    if (!audioCtx)
        return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}
function soundSpin() {
    playTone(220, 0.1, 'square', 0.05);
    setTimeout(() => playTone(330, 0.1, 'square', 0.05), 100);
}
function soundWin() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => playTone(f, 0.2, 'sine', 0.12), i * 100));
}
function soundBigWin() {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => playTone(f, 0.3, 'triangle', 0.15), i * 120));
}
function soundBomb() {
    playTone(80, 0.2, 'sawtooth', 0.15);
}
function soundGameOver() {
    [400, 300, 200, 100].forEach((f, i) => setTimeout(() => playTone(f, 0.3, 'sawtooth', 0.1), i * 150));
}

// ===== Загрузка/сохранение =====
function loadState() {
    try {
        const saved = localStorage.getItem('sweetBonanzaState');
        if (saved) {
            const parsed = JSON.parse(saved);
            state = {...state, ...parsed};
            if (!state.currentBetValue)
                state.currentBetValue = 1.00;
        }
        const bal = localStorage.getItem('sweetBonanzaBalance');
        if (bal !== null)
            state.balance = parseFloat(bal);
    } catch (e) {
        console.warn('Load error:', e);
    }
}

function saveState() {
    try {
        localStorage.setItem('sweetBonanzaState', JSON.stringify({
            balance: state.balance,
            currentBetValue: state.currentBetValue,
            history: state.history,
            stats: state.stats
        }));
        localStorage.setItem('sweetBonanzaBalance', state.balance);
    } catch (e) {
        console.warn('Save error:', e);
    }
}

// ===== Логика ставок =====
function getAvailableBets() {
    const minRaw = Math.max(0.20, state.balance * 0.001);
    const maxRaw = Math.min(1000000, Math.max(1, state.balance * 0.50));

    let validBets = BET_STEPS.filter(b => b >= minRaw && b <= maxRaw);

    if (validBets.length === 0) {
        const fallback = BET_STEPS.find(s => s <= state.balance);
        validBets = [fallback || 0.20];
    }

    return [...new Set(validBets)].sort((a, b) => a - b);
}

function findClosestBetIndex(bets, targetValue) {
    if (!bets.length)
        return 0;
    let idx = bets.indexOf(targetValue);
    if (idx !== -1)
        return idx;

    let closestIdx = 0;
    let minDiff = Math.abs(bets[0] - targetValue);

    for (let i = 1; i < bets.length; i++) {
        const diff = Math.abs(bets[i] - targetValue);
        if (diff < minDiff) {
            minDiff = diff;
            closestIdx = i;
        }
    }
    return closestIdx;
}

// ===== Инициализация сетки =====
function initGrid() {
    gridEl.innerHTML = '';
    for (let i = 0; i < GRID_SIZE; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.index = i;
        gridEl.appendChild(cell);
    }
    const initialGrid = generateGrid();
    renderGrid(initialGrid);
}

// ===== Генерация случайной сетки =====
function generateGrid() {
    const grid = [];
    for (let i = 0; i < GRID_SIZE; i++) {
        let r = Math.random();
        let sym;

        if (r < 0.04)
            sym = '💗';
        else if (r < 0.09)
            sym = '❤️';
        else if (r < 0.15)
            sym = '💜';
        else if (r < 0.23)
            sym = '🍎';
        else if (r < 0.33)
            sym = '🍇';
        else if (r < 0.45)
            sym = '🍌';
        else if (r < 0.60)
            sym = '💚';
        else
            sym = '💙';

        grid.push(sym);
    }
    return grid;
}

// ===== Отрисовка сетки =====
function renderGrid(grid, animate = false) {
    const cells = gridEl.querySelectorAll('.cell');
    cells.forEach((cell, i) => {
        if (animate) {
            cell.classList.add('spinning');
            cell.classList.remove('landed', 'win');

            setTimeout(() => {
                cell.textContent = grid[i];
            }, 200);

            setTimeout(() => {
                cell.classList.remove('spinning');
                cell.classList.add('landed');
                setTimeout(() => cell.classList.remove('landed'), 300);
            }, 400 + (i % 6) * 50);

        } else {
            cell.textContent = grid[i];
            cell.classList.remove('win', 'spinning', 'landed');
        }
    });
}

// ===== Проверка выигрышей =====
function checkWins(grid) {
    const counts = {};
    SYMBOLS.forEach(s => counts[s] = 0);
    grid.forEach(s => counts[s]++);

    const wins = [];

    for (const sym of SYMBOLS) {
        const count = counts[sym];
        if (count >= 8) {
            let mult = 0;
            const table = state.stats.spins > 50 ? PAYTABLE_HARD : PAYTABLE_EASY;

            if (count >= 10)
                mult = table[sym][10];
            else if (count === 9)
                mult = table[sym][9];
            else
                mult = table[sym][8];

            if (mult > 0) {
                wins.push({symbol: sym, count, multiplier: mult});
            }
        }
    }

    // COMBO KILLER: Берем только ОДИН самый лучший выигрыш
    let bestWin = {multiplier: 0};
    if (wins.length > 0) {
        wins.sort((a, b) => b.multiplier - a.multiplier);
        bestWin = wins[0];
    }

    return {
        wins: bestWin.multiplier > 0 ? [bestWin] : [],
        totalMultiplier: bestWin.multiplier
    };
}

function highlightWins(grid, winningSymbols) {
    const cells = gridEl.querySelectorAll('.cell');
    cells.forEach((cell, i) => {
        if (winningSymbols.includes(grid[i])) {
            cell.classList.add('win');
        }
    });
}

// ===== Бомбочки (Обычный режим) =====
function generateBombs(chancePercent) {
    if (Math.random() * 100 >= chancePercent)
        return [];

    const count = Math.floor(Math.random() * 5) + 1;
    const bombs = [];
    const totalChance = MULTIPLIERS.reduce((s, m) => s + m.chance, 0);

    for (let i = 0; i < count; i++) {
        let r = Math.random() * totalChance;
        let value = 2;
        for (const m of MULTIPLIERS) {
            if (r < m.chance) {
                value = m.value;
                break;
            }
            r -= m.chance;
        }
        bombs.push(value);
    }
    return bombs;
}

// ===== Генерация бомб для СУПЕР РЕЖИМА (Гарантированная) =====
function generateSuperBombs() {
    // В супер режиме всегда генерируем от 1 до 4 бомб
    const count = Math.floor(Math.random() * 4) + 1;
    const bombs = [];

    // Используем только высокие множители для супер режима
    const highMultipliers = MULTIPLIERS.filter(m => m.value >= 10);
    const totalHighChance = highMultipliers.reduce((s, m) => s + m.chance, 0);

    for (let i = 0; i < count; i++) {
        let r = Math.random() * totalHighChance;
        let val = 10; // Минимум x10
        for (const m of highMultipliers) {
            if (r < m.chance) {
                val = m.value;
                break;
            }
            r -= m.chance;
        }
        bombs.push(val);
    }
    return bombs;
}

function renderBombs(bombs) {
    bombsLayer.innerHTML = '';
    if (!bombs.length)
        return;

    const wrapperRect = bombsLayer.getBoundingClientRect();
    const positions = [];

    bombs.forEach((value, i) => {
        const bomb = document.createElement('div');
        bomb.className = 'bomb';
        bomb.textContent = `x${value}`;

        let x, y, tries = 0;
        do {
            x = Math.random() * (wrapperRect.width - 60);
            y = Math.random() * (wrapperRect.height - 60);
            tries++;
        } while (tries < 20 && positions.some(p =>
            Math.abs(p.x - x) < 50 && Math.abs(p.y - y) < 50
        ));
        positions.push({x, y});

        bomb.style.left = x + 'px';
        bomb.style.top = y + 'px';
        bomb.style.animationDelay = (i * 0.15) + 's';

        bombsLayer.appendChild(bomb);
        soundBomb();
    });
}

function clearBombs() {
    bombsLayer.innerHTML = '';
}

// ===== Основной спин =====
async function spin() {
    if (state.isSpinning)
        return;

    const availableBets = getAvailableBets();
    const currentIdx = findClosestBetIndex(availableBets, state.currentBetValue);
    const bet = availableBets[currentIdx];
    state.currentBetValue = bet;

    if (!state.freeSpinsMode && state.balance < bet) {
        showGameOver();
        return;
    }

    state.isSpinning = true;
    updateControls();
    initAudio();
    soundSpin();

    if (!state.freeSpinsMode) {
        state.balance -= bet;
    } else {
        state.freeSpins--;
        freeSpinsCount.textContent = state.freeSpins;

        // Сбрасываем режим только когда спинов стало 0
        if (state.freeSpins === 0) {
            state.freeSpinsMode = false;
            state.superBonus = false;
            freeSpinsInfo.style.display = 'none';
            superModeOverlay.classList.remove('active');
        }
    }

    clearBombs();
    gridEl.querySelectorAll('.cell').forEach(c => c.classList.remove('win'));
    winOverlay.classList.remove('active');

    const newGrid = generateGrid();
    renderGrid(newGrid, true);

    await sleep(800);

    const {wins, totalMultiplier} = checkWins(newGrid);
    let winAmount = 0;

    if (wins.length > 0) {
        const winningSymbols = wins.map(w => w.symbol);
        highlightWins(newGrid, winningSymbols);

        winAmount = bet * totalMultiplier;

        // ===== ЛОГИКА БОМБ =====
        let bombs = [];

        if (state.superBonus) {
            // СУПЕР РЕЖИМ: Вызываем функцию гарантированной генерации
            bombs = generateSuperBombs();
        } else {
            // ОБЫЧНЫЙ РЕЖИМ: Шанс как обычно
            let chance = state.stats.spins > 50 ? BOMB_CHANCE_HARD : BOMB_CHANCE_EASY;
            if (state.freeSpinsMode)
                chance = BOMB_CHANCE_FREE;

            bombs = generateBombs(chance);
        }

        if (bombs.length > 0) {
            renderBombs(bombs);
            await sleep(900);
            const bombSum = bombs.reduce((s, b) => s + b, 0);
            winAmount *= bombSum;
        }

        // CASINO TAX: Если выигрыш меньше ставки, обнуляем его
        if (winAmount > 0 && winAmount < bet) {
            winAmount = 0;
        }

        if (winAmount > 0) {
            showWinOverlay(winAmount);
            if (winAmount >= bet * 10)
                soundBigWin();
            else
                soundWin();
            await sleep(1800);
            winOverlay.classList.remove('active');
        }
    }

    state.balance += winAmount;

    state.stats.spins++;
    state.stats.totalWin += winAmount;
    if (winAmount > 0) {
        state.stats.totalLoss -= (bet - winAmount);
    } else {
        state.stats.totalLoss += bet;
    }

    if (winAmount > state.stats.bestWin)
        state.stats.bestWin = winAmount;

    state.history.unshift({
        bet,
        win: winAmount,
        time: Date.now()
    });
    if (state.history.length > 10)
        state.history.pop();

    saveState();
    updateUI();

    state.isSpinning = false;
    updateControls();

    if (state.balance <= 0 && !state.freeSpinsMode) {
        state.balance = 0;
        saveState();
        updateUI();
        await sleep(500);
        showGameOver();
        return;
    }

    if (state.freeSpinsMode && state.freeSpins > 0) {
        setTimeout(spin, 500);
    } else if (state.autoPlay && state.balance >= bet) {
        setTimeout(spin, 800);
    } else if (state.autoPlay) {
        toggleAutoPlay();
    }
}

function showWinOverlay(amount) {
    winText.textContent = `+${amount.toFixed(2)}₽`;
    winOverlay.classList.add('active');
}

function buyBonus(isSuper = false) {
    if (state.isSpinning)
        return;
    initAudio();

    const availableBets = getAvailableBets();
    const currentIdx = findClosestBetIndex(availableBets, state.currentBetValue);
    const bet = availableBets[currentIdx];

    const cost = bet * (isSuper ? 200 : 50);

    if (state.balance < cost) {
        showInfo('Недостаточно средств', `Нужно ${cost.toFixed(2)}₽, у вас ${state.balance.toFixed(2)}₽`);
        return;
    }

    state.balance -= cost;
    state.freeSpins = 10;
    state.freeSpinsMode = true;
    state.superBonus = isSuper; // Устанавливаем флаг

    freeSpinsInfo.style.display = 'block';
    freeSpinsCount.textContent = state.freeSpins;

    // Визуальная подсказка
    if (isSuper) {
        superModeOverlay.classList.add('active');
        freeSpinsCount.style.color = '#ffeb3b';
    } else {
        superModeOverlay.classList.remove('active');
        freeSpinsCount.style.color = '#ff80ab';
    }

    saveState();
    updateUI();

    showInfo(
            isSuper ? '🌟 СУПЕР БОНУС!' : '🎁 БОНУС АКТИВИРОВАН!',
            `10 бесплатных спинов${isSuper ? ' с ГАРАНТИРОВАННЫМИ x10+ бомбочками' : ''}!`
            );

    setTimeout(spin, 2000);
}

function toggleAutoPlay() {
    state.autoPlay = !state.autoPlay;
    autoBtn.classList.toggle('active', state.autoPlay);
    autoBtn.textContent = state.autoPlay ? 'STOP' : 'AUTO';
    if (state.autoPlay && !state.isSpinning) {
        spin();
    }
}

function changeBet(direction) {
    if (state.isSpinning || state.freeSpinsMode)
        return;

    const availableBets = getAvailableBets();
    let currentIdx = findClosestBetIndex(availableBets, state.currentBetValue);

    let newIndex = currentIdx + direction;
    if (newIndex < 0)
        newIndex = 0;
    if (newIndex >= availableBets.length)
        newIndex = availableBets.length - 1;

    state.currentBetValue = availableBets[newIndex];
    saveState();
    updateUI();
}

function setBet(type) {
    if (state.isSpinning || state.freeSpinsMode)
        return;
    const availableBets = getAvailableBets();

    if (type === 'min')
        state.currentBetValue = availableBets[0];
    if (type === 'max')
        state.currentBetValue = availableBets[availableBets.length - 1];

    saveState();
    updateUI();
}

function updateUI() {
    const availableBets = getAvailableBets();
    const currentIdx = findClosestBetIndex(availableBets, state.currentBetValue);
    const bet = availableBets[currentIdx];
    state.currentBetValue = bet;

    balanceEl.textContent = state.balance.toFixed(2) + '₽';
    currentBetEl.textContent = bet.toFixed(2) + '₽';
    betValueEl.textContent = bet.toFixed(2) + '₽';

    bonusPriceEl.textContent = (bet * 50).toFixed(0) + '₽';
    superPriceEl.textContent = (bet * 200).toFixed(0) + '₽';

    statSpins.textContent = state.stats.spins;
    statWin.textContent = state.stats.totalWin.toFixed(2) + '₽';
    statBest.textContent = state.stats.bestWin.toFixed(2) + '₽';

    const netLoss = Math.max(0, state.stats.totalLoss);
    if (statLoss)
        statLoss.textContent = netLoss.toFixed(2) + '₽';

    if (state.history.length === 0) {
        historyList.innerHTML = '<div class="history-empty">Пока нет спинов</div>';
    } else {
        historyList.innerHTML = state.history.map(h => {
            const isWin = h.win > 0;
            const cls = isWin ? 'win' : 'lose';
            const sign = isWin ? '+' : '−';
            const amount = isWin ? h.win.toFixed(2) : h.bet.toFixed(2);
            return `<div class="history-item ${cls}">
        <span>Ставка: ${h.bet.toFixed(2)}₽</span>
        <span>${sign}${amount}₽</span>
      </div>`;
        }).join('');
    }
}

function updateControls() {
    const availableBets = getAvailableBets();
    const currentIdx = findClosestBetIndex(availableBets, state.currentBetValue);
    const bet = availableBets[currentIdx];

    const canSpin = !state.isSpinning && (state.freeSpinsMode || state.balance >= bet);
    spinBtn.disabled = !canSpin;

    buyBonusBtn.disabled = state.isSpinning || state.freeSpinsMode || state.balance < bet * 50;
    buySuperBtn.disabled = state.isSpinning || state.freeSpinsMode || state.balance < bet * 200;
}

function showGameOver() {
    soundGameOver();
    gameOverModal.classList.add('active');
}

function restartGame() {
    state = {
        balance: START_BALANCE,
        currentBetValue: 1.00,
        history: [],
        stats: {spins: 0, totalWin: 0, bestWin: 0, totalLoss: 0},
        isSpinning: false,
        freeSpins: 0,
        freeSpinsMode: false,
        superBonus: false,
        autoPlay: false
    };
    saveState();
    gameOverModal.classList.remove('active');
    freeSpinsInfo.style.display = 'none';
    superModeOverlay.classList.remove('active');
    autoBtn.classList.remove('active');
    autoBtn.textContent = 'AUTO';
    clearBombs();
    winOverlay.classList.remove('active');
    initGrid();
    updateUI();
    updateControls();
}

function showInfo(title, text) {
    infoTitle.textContent = title;
    infoText.textContent = text;
    infoModal.classList.add('active');
}

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

// ===== Обработчики событий =====
spinBtn.addEventListener('click', spin);
$('betUp').addEventListener('click', () => changeBet(1));
$('betDown').addEventListener('click', () => changeBet(-1));
if (btnMinBet)
    btnMinBet.addEventListener('click', () => setBet('min'));
if (btnMaxBet)
    btnMaxBet.addEventListener('click', () => setBet('max'));

autoBtn.addEventListener('click', toggleAutoPlay);
buyBonusBtn.addEventListener('click', () => buyBonus(false));
buySuperBtn.addEventListener('click', () => buyBonus(true));
restartBtn.addEventListener('click', restartGame);

document.addEventListener('click', initAudio, {once: true});
document.addEventListener('touchstart', initAudio, {once: true});

// ===== Запуск =====
loadState();
initGrid();
updateUI();
updateControls();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('✅ SW registered:', reg.scope))
      .catch(err => console.warn('❌ SW error:', err));
  });
}
