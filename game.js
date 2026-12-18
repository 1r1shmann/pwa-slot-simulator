/* =========================================================
 Sweet Bonanza 1000 — Эмулятор слота (Hardcore Edition)
 Баланс смещен в сторону казино для реализма
 ========================================================= */

// ===== Константы игры =====
const SYMBOLS = ['💗', '❤️', '💜', '🍎', '🍇', '🍌', '💚', '💙'];
// Таблица выплат: СНИЖЕННЫЕ множители для баланса
const PAYTABLE = {
    '💗': {8: 25, 9: 50, 10: 100},
    '❤️': {8: 12, 9: 25, 10: 50},
    '💜': {8: 8, 9: 15, 10: 30},
    '🍎': {8: 6, 9: 12, 10: 25},
    '🍇': {8: 5, 9: 10, 10: 20},
    '🍌': {8: 4, 9: 8, 10: 15},
    '💚': {8: 2, 9: 5, 10: 10},
    '💙': {8: 1, 9: 3, 10: 6}
};

// Шансы на бомбочки
const BOMB_CHANCE_NORMAL = 15;
const BOMB_CHANCE_FREE = 40;

const MULTIPLIERS = [
    {value: 2, chance: 35},
    {value: 3, chance: 25},
    {value: 5, chance: 15},
    {value: 10, chance: 10},
    {value: 25, chance: 7},
    {value: 50, chance: 5},
    {value: 100, chance: 2},
    {value: 200, chance: 0.8},
    {value: 500, chance: 0.2}
];

const START_BALANCE = 1000;
const GRID_COLS = 6;
const GRID_ROWS = 5;
const GRID_SIZE = GRID_COLS * GRID_ROWS;

// ===== Состояние игры =====
let state = {
    balance: START_BALANCE,
    betIndex: 2,
    history: [],
    stats: {spins: 0, totalWin: 0, bestWin: 0, totalLoss: 0},
    isSpinning: false,
    freeSpins: 0,
    freeSpinsMode: false,
    superBonus: false,
    autoPlay: false
};

// ===== DOM-элементы =====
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

// Кнопки быстрого выбора ставок
const btnMinBet = $('btnMinBet');
const btnMaxBet = $('btnMaxBet');

// ===== Звуки через Web Audio API =====
let audioCtx = null;
function initAudio() {
    if (!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio не поддерживается');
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
function soundLose() {
    playTone(150, 0.3, 'sawtooth', 0.1);
}

// ===== Загрузка/сохранение состояния =====
function loadState() {
    try {
        const saved = localStorage.getItem('sweetBonanzaState');
        if (saved) {
            const parsed = JSON.parse(saved);
            state = {...state, ...parsed};
        }
        const bal = localStorage.getItem('sweetBonanzaBalance');
        if (bal !== null)
            state.balance = parseFloat(bal);
    } catch (e) {
        console.warn('Ошибка загрузки:', e);
    }
}

function saveState() {
    try {
        localStorage.setItem('sweetBonanzaState', JSON.stringify({
            balance: state.balance,
            betIndex: state.betIndex,
            history: state.history,
            stats: state.stats
        }));
        localStorage.setItem('sweetBonanzaBalance', state.balance);
    } catch (e) {
        console.warn('Ошибка сохранения:', e);
    }
}

// ===== Расчет доступных ставок =====
function getAvailableBets() {
    // Минимальная ставка: 0.2% от баланса (но не меньше 0.20)
    // Максимальная ставка: 10% от баланса (но не больше 1000)
    const minRaw = Math.max(0.20, state.balance * 0.002);
    const maxRaw = Math.min(1000, Math.max(1, state.balance * 0.10));

    // Генерируем список ставок вокруг текущего баланса
    // Используем стандартные шаги, но фильтруем их
    const steps = [0.20, 0.50, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

    // Если баланс очень маленький, добавляем микро-ставки
    if (state.balance < 1) {
        steps.unshift(0.01, 0.05, 0.10);
    }

    let validBets = steps.filter(b => b >= minRaw && b <= maxRaw);

    // Если фильтр отрезал всё (например, баланс 0.50, а мин шаг 1), берем ближайшую
    if (validBets.length === 0) {
        validBets = [Math.min(...steps.filter(s => s <= state.balance)) || 0.20];
    }

    // Убираем дубликаты и сортируем
    return [...new Set(validBets)].sort((a, b) => a - b);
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
        // Весовая вероятность выпадения символов
        let r = Math.random();
        let sym;
        if (r < 0.05)
            sym = '💗';       // 5%
        else if (r < 0.12)
            sym = '❤️';  // 7%
        else if (r < 0.20)
            sym = '💜';  // 8%
        else if (r < 0.30)
            sym = '🍎';  // 10%
        else if (r < 0.42)
            sym = '🍇';  // 12%
        else if (r < 0.55)
            sym = '🍌';  // 13%
        else if (r < 0.70)
            sym = '💚';  // 15%
        else
            sym = '💙';                // 30%

        grid.push(sym);
    }
    return grid;
}

// ===== Отрисовка сетки =====
function renderGrid(grid, animate = false) {
    const cells = gridEl.querySelectorAll('.cell');
    cells.forEach((cell, i) => {
        // Если анимация, сначала запускаем спин, потом меняем контент
        if (animate) {
            cell.classList.add('spinning');
            cell.classList.remove('landed', 'win');

            // Меняем символ в середине анимации (невидимо)
            setTimeout(() => {
                cell.textContent = grid[i];
            }, 200); // Половина времени анимации спина

            // Останавливаем спин и показываем приземление
            setTimeout(() => {
                cell.classList.remove('spinning');
                cell.classList.add('landed');
                // Убираем класс landed после завершения анимации
                setTimeout(() => cell.classList.remove('landed'), 300);
            }, 400 + (i % GRID_COLS) * 50); // Каскадная остановка по колонкам

        } else {
            // Без анимации (первый запуск)
            cell.textContent = grid[i];
            cell.classList.remove('win', 'spinning', 'landed');
        }
    });
}

// ===== Проверка выигрышных комбинаций =====
function checkWins(grid) {
    const counts = {};
    SYMBOLS.forEach(s => counts[s] = 0);
    grid.forEach(s => counts[s]++);

    const wins = [];
    let totalMultiplier = 0;

    for (const sym of SYMBOLS) {
        const count = counts[sym];
        if (count >= 8) {
            let mult;
            if (count >= 10)
                mult = PAYTABLE[sym][10];
            else if (count === 9)
                mult = PAYTABLE[sym][9];
            else
                mult = PAYTABLE[sym][8];

            wins.push({symbol: sym, count, multiplier: mult});
            totalMultiplier += mult;
        }
    }

    return {wins, totalMultiplier};
}

// ===== Подсветка выигрышных символов =====
function highlightWins(grid, winningSymbols) {
    const cells = gridEl.querySelectorAll('.cell');
    cells.forEach((cell, i) => {
        if (winningSymbols.includes(grid[i])) {
            cell.classList.add('win');
        }
    });
}

// ===== Генерация бомбочек-множителей =====
function generateBombs(chancePercent, guaranteeHigh = false) {
    if (Math.random() * 100 >= chancePercent)
        return [];

    const count = Math.floor(Math.random() * 5) + 1;
    const bombs = [];

    for (let i = 0; i < count; i++) {
        let value;
        if (guaranteeHigh) {
            const highMultipliers = MULTIPLIERS.filter(m => m.value >= 10);
            const total = highMultipliers.reduce((s, m) => s + m.chance, 0);
            let r = Math.random() * total;
            for (const m of highMultipliers) {
                if (r < m.chance) {
                    value = m.value; break;
                }
                r -= m.chance;
            }
        } else {
            const total = MULTIPLIERS.reduce((s, m) => s + m.chance, 0);
            let r = Math.random() * total;
            for (const m of MULTIPLIERS) {
                if (r < m.chance) {
                    value = m.value; break;
                }
                r -= m.chance;
            }
        }
        bombs.push(value);
    }
    return bombs;
}

// ===== Отрисовка бомбочек =====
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

    // Получаем актуальный список ставок
    const availableBets = getAvailableBets();
    // Проверяем, что текущий индекс валиден для нового списка
    if (state.betIndex >= availableBets.length)
        state.betIndex = availableBets.length - 1;
    if (state.betIndex < 0)
        state.betIndex = 0;

    const bet = availableBets[state.betIndex];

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
        if (state.freeSpins === 0) {
            state.freeSpinsMode = false;
            state.superBonus = false;
            freeSpinsInfo.style.display = 'none';
        }
    }

    clearBombs();
    gridEl.querySelectorAll('.cell').forEach(c => c.classList.remove('win'));
    winOverlay.classList.remove('active');

    const newGrid = generateGrid();
    // Запускаем анимацию
    renderGrid(newGrid, true);

    // Ждем окончания анимации (максимальная задержка в renderGrid + запас)
    await sleep(800);

    const {wins, totalMultiplier} = checkWins(newGrid);
    let winAmount = 0;
    let isWin = false;

    if (wins.length > 0) {
        const winningSymbols = wins.map(w => w.symbol);
        highlightWins(newGrid, winningSymbols);

        winAmount = bet * totalMultiplier;

        const bombChance = state.freeSpinsMode ? BOMB_CHANCE_FREE : BOMB_CHANCE_NORMAL;
        const bombs = generateBombs(bombChance, state.superBonus);

        if (bombs.length > 0) {
            renderBombs(bombs);
            await sleep(900);
            const bombSum = bombs.reduce((s, b) => s + b, 0);
            winAmount *= bombSum;
        }

        isWin = true;

        if (winAmount > 0) {
            showWinOverlay(winAmount);
            if (winAmount >= bet * 20)
                soundBigWin();
            else
                soundWin();
            await sleep(1800);
            winOverlay.classList.remove('active');
        }
    }

    // Начисляем выигрыш
    state.balance += winAmount;

    // Статистика
    state.stats.spins++;
    state.stats.totalWin += winAmount;
    if (winAmount > 0) {
        state.stats.totalLoss -= (bet - winAmount);
    } else {
        state.stats.totalLoss += bet;
    }

    if (winAmount > state.stats.bestWin)
        state.stats.bestWin = winAmount;

    // История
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
    if (state.betIndex >= availableBets.length)
        state.betIndex = availableBets.length - 1;
    const bet = availableBets[state.betIndex];

    const cost = bet * (isSuper ? 500 : 100);

    if (state.balance < cost) {
        showInfo('Недостаточно средств', `Нужно ${cost.toFixed(2)}₽, у вас ${state.balance.toFixed(2)}₽`);
        return;
    }

    state.balance -= cost;
    state.freeSpins = 10;
    state.freeSpinsMode = true;
    state.superBonus = isSuper;

    freeSpinsInfo.style.display = 'block';
    freeSpinsCount.textContent = state.freeSpins;

    saveState();
    updateUI();

    showInfo(
            isSuper ? '🌟 СУПЕР БОНУС!' : '🎁 БОНУС АКТИВИРОВАН!',
            `10 бесплатных спинов${isSuper ? ' с гарантированными x10+ бомбочками' : ''}!`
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
    let newIndex = state.betIndex + direction;

    // Ограничиваем индекс границами доступных ставок
    if (newIndex < 0)
        newIndex = 0;
    if (newIndex >= availableBets.length)
        newIndex = availableBets.length - 1;

    state.betIndex = newIndex;
    saveState();
    updateUI();
}

function setBet(type) {
    if (state.isSpinning || state.freeSpinsMode)
        return;
    const availableBets = getAvailableBets();

    if (type === 'min')
        state.betIndex = 0;
    if (type === 'max')
        state.betIndex = availableBets.length - 1;

    saveState();
    updateUI();
}

function updateUI() {
    const availableBets = getAvailableBets();
    // Защита от выхода за границы массива
    if (state.betIndex >= availableBets.length)
        state.betIndex = availableBets.length - 1;
    if (state.betIndex < 0)
        state.betIndex = 0;

    const bet = availableBets[state.betIndex];

    balanceEl.textContent = state.balance.toFixed(2) + '₽';
    currentBetEl.textContent = bet.toFixed(2) + '₽';
    betValueEl.textContent = bet.toFixed(2) + '₽';
    bonusPriceEl.textContent = (bet * 100).toFixed(0) + '₽';
    superPriceEl.textContent = (bet * 500).toFixed(0) + '₽';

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
    if (state.betIndex >= availableBets.length)
        state.betIndex = availableBets.length - 1;
    const bet = availableBets[state.betIndex];

    const canSpin = !state.isSpinning && (state.freeSpinsMode || state.balance >= bet);
    spinBtn.disabled = !canSpin;
    buyBonusBtn.disabled = state.isSpinning || state.freeSpinsMode || state.balance < bet * 100;
    buySuperBtn.disabled = state.isSpinning || state.freeSpinsMode || state.balance < bet * 500;
}

function showGameOver() {
    soundGameOver();
    gameOverModal.classList.add('active');
}

function restartGame() {
    state = {
        balance: START_BALANCE,
        betIndex: 2,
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
                .then(reg => console.log('✅ SW зарегистрирован:', reg.scope))
                .catch(err => console.warn('❌ Ошибка SW:', err));
    });
}